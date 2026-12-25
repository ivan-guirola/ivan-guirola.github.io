import { decodeJwt, generateKey, randomId, signJwt, verifyJwt, type KeyPair } from '../jose';

/**
 * OpenID Shared Signals Framework 1.0 with CAEP 1.0 and RISC 1.0 events (Final since September 2025).
 * The identity provider (transmitter) sends a Security Event Token (RFC 8417) to each app (receiver) that set up a
 * stream, by push (RFC 8935) or poll (RFC 8936). Each app checks it and decides what to do.
 */

export type EventId = 'sessionRevoked' | 'credentialChange' | 'deviceCompliance' | 'accountDisabled';
export type AppId = 'mail' | 'crm' | 'expenses' | 'hr';
export type Delivery = 'push' | 'poll' | 'none';
export type AttemptId = 'forged' | 'replayed' | 'otherAudience';

export const TRANSMITTER = 'https://idp.example.com';
export const USER = 'laura.martin@example.com';
export const PUSH = 'urn:ietf:rfc:8935';
export const POLL = 'urn:ietf:rfc:8936';
const CAEP = 'https://schemas.openid.net/secevent/caep/event-type/';
const RISC = 'https://schemas.openid.net/secevent/risc/event-type/';

/** Laura signed in at 9:00 and the event happens at 10:00. */
export const SIGNED_IN_BEFORE = 3600;
const PUSH_DELAY = 2;
const HOUR = 3600;

export interface App {
  id: AppId;
  url: string;
  delivery: Delivery;
  /** How long a session lasts in the app, from sign-in. */
  session: number;
  pollEvery?: number;
  /** Seconds from the event to the app's next poll. */
  nextPoll?: number;
}

export const APPS: App[] = [
  { id: 'mail', url: 'https://mail.example.com', delivery: 'push', session: 10 * HOUR },
  { id: 'crm', url: 'https://crm.example.com', delivery: 'poll', session: 8 * HOUR, pollEvery: 300, nextPoll: 180 },
  { id: 'expenses', url: 'https://expenses.example.com', delivery: 'none', session: 12 * HOUR },
  { id: 'hr', url: 'https://hr.example.com', delivery: 'none', session: 8 * HOUR },
];

const appOf = (id: AppId) => APPS.find((app) => app.id === id)!;

export const EVENT_TYPES: Record<EventId, string> = {
  sessionRevoked: `${CAEP}session-revoked`,
  credentialChange: `${CAEP}credential-change`,
  deviceCompliance: `${CAEP}device-compliance-change`,
  accountDisabled: `${RISC}account-disabled`,
};

const SUBJECT = { format: 'email', email: USER };

function eventBody(event: EventId, at: number): { subject: Record<string, unknown>; body: Record<string, unknown> } {
  switch (event) {
    case 'sessionRevoked':
      return {
        subject: SUBJECT,
        body: {
          event_timestamp: at,
          initiating_entity: 'policy',
          reason_admin: { en: 'Session used from two countries within ten minutes' },
          reason_user: { en: 'We ended your session to protect your account. Please sign in again.' },
        },
      };
    case 'credentialChange':
      return {
        subject: SUBJECT,
        body: { event_timestamp: at, credential_type: 'password', change_type: 'update', initiating_entity: 'user' },
      };
    case 'deviceCompliance':
      return {
        subject: { format: 'complex', user: SUBJECT, device: { format: 'opaque', id: 'laptop-4821' } },
        body: {
          event_timestamp: at,
          previous_status: 'compliant',
          current_status: 'not-compliant',
          initiating_entity: 'policy',
          reason_admin: { en: 'Disk encryption turned off' },
        },
      };
    case 'accountDisabled':
      return { subject: SUBJECT, body: {} };
  }
}

/** Each app's stream, as the transmitter keeps it: which events the app asked for and how they reach it. */
export function streamOf(app: App) {
  const supported = Object.values(EVENT_TYPES);
  return {
    stream_id: `${app.id}-7f3a`,
    iss: TRANSMITTER,
    aud: app.url,
    events_supported: supported,
    events_requested: supported,
    events_delivered: supported,
    delivery:
      app.delivery === 'push'
        ? { method: PUSH, endpoint_url: `${app.url}/ssf/events` }
        : { method: POLL, endpoint_url: `${TRANSMITTER}/ssf/poll/${app.id}` },
  };
}

export interface Lane {
  app: AppId;
  delivery: Delivery;
  /** Seconds from the event until the app ends Laura's session. */
  endsAfter: number;
  by: 'push' | 'poll' | 'expiry';
}

export type Field = 'signature' | 'typ' | 'issuer' | 'audience' | 'claims' | 'jti' | 'event' | 'subject';

export interface Check {
  field: Field;
  expected: string;
  actual: string;
  ok: boolean;
}

export interface Call {
  label: 'push' | 'poll' | 'ack';
  by: AppId | 'transmitter';
  method: 'POST';
  url: string;
  headers: Record<string, string>;
  body: unknown;
  status: number;
  response?: unknown;
}

export interface Delivered {
  /** The SET passed every check that rejects it outright (RFC 8935 error codes). */
  accepted: boolean;
  /** The app acted on it: accepted and not seen before. */
  acted: boolean;
  checks: Check[];
  call: Call;
}

export interface SignalsSession {
  event: EventId;
  enabled: boolean;
  lanes: Lane[];
  /** One SET per receiving app: same event and txn, different aud and jti. */
  sets: Partial<Record<AppId, string>>;
  calls: Call[];
  /** What Mail checked on the SET it received. */
  checks: Check[];
  attempt(id: AttemptId): Promise<Delivered>;
}

const ERRORS: Partial<Record<Field, string>> = {
  signature: 'invalid_key',
  issuer: 'invalid_issuer',
  audience: 'invalid_audience',
  typ: 'invalid_request',
  claims: 'invalid_request',
};

export async function startSignals(event: EventId, enabled: boolean, now = Date.now()): Promise<SignalsSession> {
  const transmitter: KeyPair = await generateKey('idp-ssf-1');
  const at = Math.floor(now / 1000);
  const txn = randomId(8);
  const { subject, body } = eventBody(event, at);
  const type = EVENT_TYPES[event];
  const seen: Partial<Record<AppId, Set<string>>> = {};

  const issue = (aud: string, key = transmitter) =>
    signJwt({ typ: 'secevent+jwt' }, { iss: TRANSMITTER, jti: randomId(12), iat: at, aud, txn, sub_id: subject, events: { [type]: body } }, key);

  /** What a receiver does with a SET: RFC 8935 section 2 and the SSF rules on SETs. */
  async function receive(app: App, set: string): Promise<Omit<Delivered, 'call'>> {
    const { header, payload } = decodeJwt(set);
    const valid = await verifyJwt(set, transmitter.publicJwk);
    const stream = streamOf(app);
    const received = Object.keys(payload.events ?? {});
    const who = payload.sub_id?.email ?? payload.sub_id?.user?.email;
    const before = (seen[app.id] ??= new Set());
    const checks: Check[] = [
      { field: 'signature', expected: `a key from ${TRANSMITTER}/ssf/jwks`, actual: valid ? 'valid' : 'invalid', ok: valid },
      { field: 'typ', expected: 'secevent+jwt', actual: String(header.typ), ok: header.typ === 'secevent+jwt' },
      { field: 'issuer', expected: stream.iss, actual: String(payload.iss), ok: payload.iss === stream.iss },
      { field: 'audience', expected: stream.aud, actual: String(payload.aud), ok: payload.aud === stream.aud },
      {
        field: 'claims',
        expected: 'no sub, no exp',
        actual: ['sub', 'exp'].filter((claim) => claim in payload).join(', ') || 'none',
        ok: !('sub' in payload) && !('exp' in payload),
      },
      { field: 'jti', expected: 'not seen before', actual: before.has(payload.jti) ? 'seen before' : 'new', ok: !before.has(payload.jti) },
      {
        field: 'event',
        expected: 'an event the app asked for',
        actual: received.map((uri) => uri.split('/').pop()).join(', '),
        ok: received.length === 1 && stream.events_requested.includes(received[0]),
      },
      { field: 'subject', expected: 'a known user', actual: String(who), ok: who === USER },
    ];
    const blocking = checks.find((check) => !check.ok && check.field in ERRORS);
    const acted = checks.every((check) => check.ok);
    if (!blocking) before.add(payload.jti);
    return { accepted: !blocking, acted, checks };
  }

  async function push(app: App, set: string, label: Call['label'] = 'push') {
    const result = await receive(app, set);
    const failed = result.checks.find((check) => !check.ok && check.field in ERRORS);
    const call: Call = {
      label,
      by: 'transmitter',
      method: 'POST',
      url: `${app.url}/ssf/events`,
      headers: { 'Content-Type': 'application/secevent+jwt', Accept: 'application/json', Authorization: 'Bearer (token the app gave the transmitter)' },
      body: set,
      status: failed ? 400 : 202,
      response: failed ? { err: ERRORS[failed.field], description: `${failed.field}: expected ${failed.expected}, got ${failed.actual}` } : undefined,
    };
    return { ...result, call };
  }

  const sets: SignalsSession['sets'] = {};
  const calls: Call[] = [];
  let checks: Check[] = [];
  if (enabled) {
    for (const app of APPS.filter((item) => item.delivery !== 'none')) sets[app.id] = await issue(app.url);
    const mail = appOf('mail');
    const pushed = await push(mail, sets.mail!);
    checks = pushed.checks;
    calls.push(pushed.call);

    const crm = appOf('crm');
    const crmSet = sets.crm!;
    const crmJti = decodeJwt(crmSet).payload.jti as string;
    await receive(crm, crmSet);
    const poll = streamOf(crm).delivery.endpoint_url;
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Bearer (token the transmitter gave the app)' };
    calls.push(
      { label: 'poll', by: 'crm', method: 'POST', url: poll, headers, body: { maxEvents: 10, returnImmediately: true }, status: 200, response: { sets: { [crmJti]: crmSet }, moreAvailable: false } },
      { label: 'ack', by: 'crm', method: 'POST', url: poll, headers, body: { ack: [crmJti], maxEvents: 10, returnImmediately: true }, status: 200, response: { sets: {}, moreAvailable: false } },
    );
  }

  const lanes: Lane[] = APPS.map((app) => {
    if (enabled && app.delivery === 'push') return { app: app.id, delivery: app.delivery, endsAfter: PUSH_DELAY, by: 'push' };
    if (enabled && app.delivery === 'poll') return { app: app.id, delivery: app.delivery, endsAfter: app.nextPoll!, by: 'poll' };
    return { app: app.id, delivery: app.delivery, endsAfter: app.session - SIGNED_IN_BEFORE, by: 'expiry' };
  });

  async function attempt(id: AttemptId): Promise<Delivered> {
    if (!enabled) throw new Error('shared signals are off');
    const mail = appOf('mail');
    switch (id) {
      case 'forged': {
        // Someone who knows the format, but not the transmitter's key, tries to sign Laura out of Mail.
        const attacker = await generateKey('idp-ssf-1');
        return push(mail, await issue(mail.url, attacker));
      }
      case 'replayed':
        return push(mail, sets.mail!);
      case 'otherAudience':
        return push(mail, sets.crm!);
    }
  }

  return { event, enabled, lanes, sets, calls, checks, attempt };
}
