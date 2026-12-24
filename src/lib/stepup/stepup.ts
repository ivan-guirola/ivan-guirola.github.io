import { decodeJwt, generateKey, randomId, signJwt, verifyJwt } from '../jose';

/** How Laura signed in. basic and mfa are this server's own names; phr comes from OpenID EAP ACR Values. */
export type Acr = 'basic' | 'mfa' | 'phr';
export type Action = 'balance' | 'transfer' | 'payee';
export type Lane = 'user' | 'app' | 'api' | 'server';

export const ACRS: Acr[] = ['basic', 'mfa', 'phr'];
/** The methods behind each level, with names from the IANA amr registry (RFC 8176). */
export const AMR: Record<Acr, string[]> = { basic: ['pwd'], mfa: ['pwd', 'otp'], phr: ['pop', 'fpt'] };
export const ACTIONS: Action[] = ['balance', 'transfer', 'payee'];
/** Seconds since Laura signed in. */
export const AGES = [120, 3 * 3600];

export const SERVER = 'https://login.bank.example';
export const API = 'https://api.bank.example';
export const APP = 'https://app.bank.example';
export const CLIENT_ID = 'bank-app';
export const USER = 'laura.martin';
const SCOPE = 'openid accounts payments';
const LIFETIME = 600;
export const ERROR = 'insufficient_user_authentication';

export interface Rule {
  method: 'GET' | 'POST';
  path: string;
  /** Sign-in levels the API accepts, in order of preference. */
  acr: Acr[];
  /** How recent the sign-in must be, in seconds. */
  maxAge?: number;
  body?: unknown;
  response: Record<string, string>;
}

/** What the bank API asks for before each action. RFC 9470 leaves this policy to the API. */
export const POLICY: Record<Action, Rule> = {
  balance: { method: 'GET', path: '/accounts/main/balance', acr: ['basic', 'mfa', 'phr'], response: { account: 'main', balance: '2340.18', currency: 'EUR' } },
  transfer: {
    method: 'POST',
    path: '/transfers',
    acr: ['mfa', 'phr'],
    body: { payee: 'py-marta-ruiz', amount: '50.00', currency: 'EUR' },
    response: { status: 'accepted' },
  },
  payee: {
    method: 'POST',
    path: '/payees',
    acr: ['phr'],
    maxAge: 300,
    body: { name: 'Jordi Puig', iban: 'ES91 2100 0418 4502 0005 1332' },
    response: { status: 'added' },
  },
};

export type Field = 'signature' | 'expiry' | 'audience' | 'acr' | 'authTime';

export interface Check {
  field: Field;
  expected: string;
  actual: string;
  ok: boolean;
}

export interface Step {
  from: Lane;
  to: Lane;
  /** Key of the sentence in the page text. */
  says: string;
  state?: 'warn' | 'ok';
}

export interface Call {
  label: 'api' | 'authorize' | 'token' | 'retry';
  method: 'GET' | 'POST';
  url: string;
  headers?: Record<string, string>;
  form?: Record<string, string>;
  body?: unknown;
  status: number;
  responseHeaders?: Record<string, string>;
  response?: unknown;
}

export type Reason = 'enough' | 'weak' | 'old' | 'weakOld';

export interface StepUp {
  outcome: 'allowed' | 'steppedUp';
  reason: Reason;
  rule: Rule;
  checks: Check[];
  retryChecks?: Check[];
  steps: Step[];
  calls: Call[];
  before: string;
  after?: string;
  challenge?: string;
  /** How the server signs Laura in again: the first acr value she was asked for. */
  asked?: Acr;
}

export const clock = (seconds: number) => `${new Date(seconds * 1000).toISOString().slice(11, 16)} UTC`;

/** The API's side: is this token good enough for this action? */
export function checkToken(payload: Record<string, any>, signed: boolean, rule: Rule, seconds: number): Check[] {
  const checks: Check[] = [
    { field: 'signature', expected: 'signed by the server', actual: signed ? 'valid' : 'invalid', ok: signed },
    { field: 'expiry', expected: `after ${clock(seconds)}`, actual: clock(payload.exp), ok: payload.exp > seconds },
    { field: 'audience', expected: API, actual: payload.aud, ok: payload.aud === API },
    { field: 'acr', expected: rule.acr.join(' or '), actual: payload.acr, ok: rule.acr.includes(payload.acr) },
  ];
  if (rule.maxAge) {
    checks.push({
      field: 'authTime',
      expected: `after ${clock(seconds - rule.maxAge)}`,
      actual: clock(payload.auth_time),
      ok: seconds - payload.auth_time <= rule.maxAge,
    });
  }
  return checks;
}

/** The WWW-Authenticate header of RFC 9470. It always names the levels, so a recent but weaker sign-in can't pass. */
export function challenge(rule: Rule, reason: Reason): string {
  const description = reason === 'old' ? 'A more recent sign-in is required' : 'A stronger sign-in is required';
  const maxAge = rule.maxAge ? `, max_age="${rule.maxAge}"` : '';
  return `Bearer error="${ERROR}", error_description="${description}", acr_values="${rule.acr.join(' ')}"${maxAge}`;
}

export async function runStepUp(signedIn: Acr, ago: number, action: Action, now = Date.now()): Promise<StepUp> {
  const key = await generateKey('login.bank.example-1');
  const seconds = Math.floor(now / 1000);
  const rule = POLICY[action];
  const issue = (acr: Acr, authTime: number) =>
    signJwt(
      { typ: 'at+jwt' },
      { iss: SERVER, sub: USER, aud: API, client_id: CLIENT_ID, scope: SCOPE, acr, amr: AMR[acr], auth_time: authTime, iat: seconds, exp: seconds + LIFETIME, jti: randomId() },
      key,
    );
  const inspect = async (token: string) => checkToken(decodeJwt(token).payload, await verifyJwt(token, key.publicJwk), rule, seconds);
  const apiCall = (label: 'api' | 'retry', token: string, checks: Check[], header?: string): Call => {
    const ok = checks.every((check) => check.ok);
    return {
      label,
      method: rule.method,
      url: API + rule.path,
      headers: { Authorization: `Bearer ${token}` },
      body: rule.body,
      status: ok ? (rule.method === 'POST' ? 201 : 200) : 401,
      responseHeaders: ok ? undefined : { 'WWW-Authenticate': header! },
      response: ok ? { ...rule.response, ...(rule.method === 'POST' ? { id: randomId(6) } : {}) } : undefined,
    };
  };

  const before = await issue(signedIn, seconds - ago);
  const checks = await inspect(before);
  const acrOk = checks.find((check) => check.field === 'acr')!.ok;
  const ageOk = checks.find((check) => check.field === 'authTime')?.ok ?? true;
  const reason: Reason = acrOk && ageOk ? 'enough' : !acrOk && !ageOk ? 'weakOld' : acrOk ? 'old' : 'weak';
  const start: Step[] = [
    { from: 'user', to: 'app', says: `taps.${action}` },
    { from: 'app', to: 'api', says: 'calls' },
    { from: 'api', to: 'api', says: `reason.${reason}` },
  ];

  if (reason === 'enough') {
    return {
      outcome: 'allowed',
      reason,
      rule,
      checks,
      steps: [...start, { from: 'api', to: 'app', says: `done.${action}`, state: 'ok' }],
      calls: [apiCall('api', before, checks)],
      before,
    };
  }

  const header = challenge(rule, reason);
  const asked = rule.acr[0];
  const state = randomId(8);
  const code = randomId(12);
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: `${APP}/callback`,
    scope: SCOPE,
    state,
    code_challenge: randomId(32),
    code_challenge_method: 'S256',
    acr_values: rule.acr.join(' '),
    ...(rule.maxAge ? { max_age: String(rule.maxAge) } : {}),
  });
  const after = await issue(asked, seconds);
  const retryChecks = await inspect(after);
  return {
    outcome: 'steppedUp',
    reason,
    rule,
    checks,
    retryChecks,
    steps: [
      ...start,
      { from: 'api', to: 'app', says: 'challenge', state: 'warn' },
      { from: 'app', to: 'server', says: 'redirect' },
      { from: 'server', to: 'user', says: `ask.${asked}` },
      { from: 'user', to: 'server', says: `prove.${asked}` },
      { from: 'server', to: 'app', says: 'newToken' },
      { from: 'app', to: 'api', says: 'retry' },
      { from: 'api', to: 'app', says: `done.${action}`, state: 'ok' },
    ],
    calls: [
      apiCall('api', before, checks, header),
      { label: 'authorize', method: 'GET', url: `${SERVER}/authorize?${query}`, status: 302, responseHeaders: { Location: `${APP}/callback?code=${code}&state=${state}` } },
      {
        label: 'token',
        method: 'POST',
        url: `${SERVER}/token`,
        form: { grant_type: 'authorization_code', code, redirect_uri: `${APP}/callback`, client_id: CLIENT_ID, code_verifier: randomId(32) },
        status: 200,
        response: { access_token: after, token_type: 'Bearer', expires_in: LIFETIME },
      },
      apiCall('retry', after, retryChecks),
    ],
    before,
    after,
    challenge: header,
    asked,
  };
}
