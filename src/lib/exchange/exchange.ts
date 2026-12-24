import { decodeJwt, generateKey, randomId, signJwt, verifyJwt, type KeyPair } from '../jose';

export type Mode = 'delegation' | 'impersonation';
export type AttemptId = 'otherApi' | 'widerScope' | 'rogue';

export const SERVER = 'https://auth.example';
export const USER = 'laura.martin';
export const APIS = { airline: 'https://api.airline.example', expenses: 'https://api.expenses.example' };
export const TOKEN_EXCHANGE = 'urn:ietf:params:oauth:grant-type:token-exchange';
const ACCESS_TOKEN_TYPE = 'urn:ietf:params:oauth:token-type:access_token';
const LIFETIME = 300;
const MAX_ACTORS = 2;
const clock = (seconds: number) => `${new Date(seconds * 1000).toISOString().slice(11, 19)} UTC`;

export interface Agent {
  clientId: string;
  sub: string;
  url?: string;
}

export const AGENTS = {
  assistant: { clientId: 'assistant', sub: 'agent:assistant', url: 'https://assistant.example' },
  booking: { clientId: 'booking-agent', sub: 'agent:booking', url: 'https://booking-agent.example' },
  rogue: { clientId: 'notes-plugin', sub: 'agent:notes-plugin' },
} satisfies Record<string, Agent>;

/**
 * The server's policy: which agent may exchange a token for which audience, and which scope of the incoming token
 * becomes which scope of the new one. A scope missing from the map cannot be passed on.
 */
const RULES = [
  { actor: AGENTS.assistant.sub, audience: AGENTS.booking.url, scopes: { 'trips:book': 'trips:book' } as Record<string, string> },
  { actor: AGENTS.booking.sub, audience: APIS.airline, scopes: { 'trips:book': 'flights:book' } as Record<string, string> },
];

export interface Call {
  label: 'signIn' | 'exchange' | 'api';
  by: string;
  method: 'POST';
  url: string;
  form?: Record<string, string>;
  body?: unknown;
  headers?: Record<string, string>;
  status: number;
  response: unknown;
}

export type Field = 'signature' | 'expiry' | 'client' | 'mayAct' | 'audience' | 'scope' | 'depth' | 'actor';

export interface Check {
  field: Field;
  expected: string;
  actual: string;
  ok: boolean;
}

export interface Result {
  accepted: boolean;
  checks: Check[];
  call: Call;
  token?: string;
}

export interface Act {
  sub: string;
  act?: Act;
}

/** The agents in an act claim, the one acting now first. */
export const actors = (act: Act | undefined): string[] => (act ? [act.sub, ...actors(act.act)] : []);

export interface ExchangeSession {
  mode: Mode;
  calls: Call[];
  tokens: string[];
  audit: string[];
  run(): Promise<void>;
  attempt(id: AttemptId): Promise<Result>;
}

export async function startExchange(mode: Mode, now = Date.now()): Promise<ExchangeSession> {
  const server: KeyPair = await generateKey('auth.example-1');
  const seconds = Math.floor(now / 1000);
  const session: ExchangeSession = { mode, calls: [], tokens: [], audit: [], run, attempt };

  const issue = (claims: Record<string, unknown>) =>
    signJwt({ typ: 'at+jwt' }, { iss: SERVER, sub: USER, iat: seconds, exp: seconds + LIFETIME, jti: randomId(), ...claims }, server);

  /** The server's side of RFC 8693: checks the incoming token and who is asking, then mints a narrower token. */
  async function exchange(agent: Agent, subjectToken: string, audience: string, scope: string): Promise<Result> {
    const subject = decodeJwt(subjectToken).payload;
    const valid = await verifyJwt(subjectToken, server.publicJwk);
    const rule = RULES.find((item) => item.audience === audience && (mode === 'impersonation' || item.actor === agent.sub));
    const granted = String(subject.scope ?? '')
      .split(' ')
      .map((item) => rule?.scopes[item])
      .filter((item): item is string => !!item);
    const chain = [agent.sub, ...actors(subject.act)];
    const checks: Check[] = [
      { field: 'signature', expected: 'signed by the server', actual: valid ? 'valid' : 'invalid', ok: valid },
      { field: 'expiry', expected: `after ${clock(seconds)}`, actual: clock(subject.exp), ok: subject.exp > seconds },
      { field: 'client', expected: 'a registered client', actual: agent.clientId, ok: true },
    ];
    if (mode === 'delegation') {
      const allowed: string | undefined = subject.may_act?.sub;
      checks.push({ field: 'mayAct', expected: allowed ?? 'nobody', actual: agent.sub, ok: allowed === agent.sub });
    }
    checks.push(
      { field: 'audience', expected: rule ? rule.audience : 'no rule for this agent', actual: audience, ok: !!rule },
      { field: 'scope', expected: granted.join(' ') || 'nothing', actual: scope, ok: scope.split(' ').every((item) => granted.includes(item)) },
    );
    if (mode === 'delegation') {
      checks.push({ field: 'depth', expected: `at most ${MAX_ACTORS} agents`, actual: String(chain.length), ok: chain.length <= MAX_ACTORS });
    }

    const accepted = checks.every((check) => check.ok);
    let token: string | undefined;
    if (accepted) {
      const next = audience === AGENTS.booking.url ? AGENTS.booking.sub : undefined;
      token = await issue({
        aud: audience,
        client_id: agent.clientId,
        scope,
        ...(mode === 'delegation'
          ? { act: subject.act ? { sub: agent.sub, act: subject.act } : { sub: agent.sub }, ...(next ? { may_act: { sub: next } } : {}) }
          : {}),
      });
    }
    const failed = checks.find((check) => !check.ok);
    const error = failed?.field === 'scope' ? 'invalid_scope' : failed?.field === 'audience' ? 'invalid_target' : 'invalid_grant';
    const call: Call = {
      label: 'exchange',
      by: agent.sub,
      method: 'POST',
      url: `${SERVER}/token`,
      form: {
        grant_type: TOKEN_EXCHANGE,
        subject_token: subjectToken,
        subject_token_type: ACCESS_TOKEN_TYPE,
        ...(mode === 'delegation' ? { actor_token: `(client assertion of ${agent.sub})`, actor_token_type: 'urn:ietf:params:oauth:token-type:jwt' } : {}),
        audience,
        scope,
        requested_token_type: ACCESS_TOKEN_TYPE,
      },
      status: accepted ? 200 : 400,
      response: accepted
        ? { access_token: token, issued_token_type: ACCESS_TOKEN_TYPE, token_type: 'Bearer', expires_in: LIFETIME, scope }
        : { error, error_description: `${failed!.field}: expected ${failed!.expected}, got ${failed!.actual}` },
    };
    session.calls.push(call);
    return { accepted, checks, call, token };
  }

  /** What the API checks before acting on a token, and the line it writes in its audit log. */
  async function callApi(agent: Agent, token: string, api: string, scope: string, body: unknown): Promise<Result> {
    const { payload } = decodeJwt(token);
    const valid = await verifyJwt(token, server.publicJwk);
    const checks: Check[] = [
      { field: 'signature', expected: 'signed by the server', actual: valid ? 'valid' : 'invalid', ok: valid },
      { field: 'audience', expected: api, actual: payload.aud, ok: payload.aud === api },
      { field: 'scope', expected: scope, actual: payload.scope, ok: String(payload.scope).split(' ').includes(scope) },
    ];
    if (mode === 'delegation') {
      const outer = payload.act?.sub ?? 'none';
      checks.push({ field: 'actor', expected: AGENTS.booking.sub, actual: outer, ok: outer === AGENTS.booking.sub });
    }
    const accepted = checks.every((check) => check.ok);
    if (accepted) session.audit.push([USER, ...actors(payload.act)].join(' via '));
    const failed = checks.find((check) => !check.ok);
    const call: Call = {
      label: 'api',
      by: agent.sub,
      method: 'POST',
      url: `${api}/${scope.split(':')[0]}`,
      headers: { Authorization: `Bearer ${token}` },
      body,
      status: accepted ? 201 : 403,
      response: accepted
        ? { id: `bk-${randomId(4)}`, status: 'booked' }
        : { error: 'insufficient_scope', error_description: `${failed!.field}: expected ${failed!.expected}, got ${failed!.actual}` },
    };
    session.calls.push(call);
    return { accepted, checks, call };
  }

  async function run() {
    const scope = 'trips:plan trips:book profile';
    const signIn = await issue({
      aud: AGENTS.assistant.url,
      client_id: AGENTS.assistant.clientId,
      scope,
      ...(mode === 'delegation' ? { may_act: { sub: AGENTS.assistant.sub } } : {}),
    });
    session.calls.push({
      label: 'signIn',
      by: USER,
      method: 'POST',
      url: `${SERVER}/token`,
      form: { grant_type: 'authorization_code', code: randomId(12), code_verifier: randomId(24), client_id: AGENTS.assistant.clientId },
      status: 200,
      response: { access_token: signIn, token_type: 'Bearer', expires_in: LIFETIME, scope },
    });
    const toBooking = await exchange(AGENTS.assistant, signIn, AGENTS.booking.url, 'trips:book');
    const toAirline = await exchange(AGENTS.booking, toBooking.token!, APIS.airline, 'flights:book');
    session.tokens = [signIn, toBooking.token!, toAirline.token!];
    await callApi(AGENTS.booking, toAirline.token!, APIS.airline, 'flights:book', { from: 'MAD', to: 'LIS', date: '2027-01-15', passenger: USER });
  }

  async function attempt(id: AttemptId): Promise<Result> {
    if (session.tokens.length < 3) throw new Error('run the chain first');
    const [, toBooking, toAirline] = session.tokens;
    switch (id) {
      case 'otherApi':
        return callApi(AGENTS.booking, toAirline, APIS.expenses, 'expenses:submit', { amount: '289.00', currency: 'EUR' });
      case 'widerScope':
        return exchange(AGENTS.booking, toBooking, APIS.airline, 'flights:book expenses:submit');
      case 'rogue':
        return exchange(AGENTS.rogue, toBooking, APIS.airline, 'flights:book');
    }
  }

  return session;
}
