import { describe, expect, it } from 'vitest';
import { decodeJwt } from '../jose';
import { APPS, EVENT_TYPES, POLL, PUSH, startSignals, streamOf, TRANSMITTER, USER, type EventId } from './signals';

const NOW = Date.parse('2027-01-15T10:00:00Z');
const AT = NOW / 1000;

describe('startSignals', () => {
  it('sends one SET per listening app, with the same event and txn but its own aud and jti', async () => {
    const session = await startSignals('sessionRevoked', true, NOW);
    expect(Object.keys(session.sets)).toEqual(['mail', 'crm']);
    const [mail, crm] = [session.sets.mail!, session.sets.crm!].map(decodeJwt);

    expect(mail.header).toMatchObject({ typ: 'secevent+jwt', alg: 'ES256' });
    expect(mail.payload).toMatchObject({
      iss: TRANSMITTER,
      iat: AT,
      aud: 'https://mail.example.com',
      sub_id: { format: 'email', email: USER },
      events: {
        [EVENT_TYPES.sessionRevoked]: {
          event_timestamp: AT,
          initiating_entity: 'policy',
          reason_admin: { en: expect.any(String) },
          reason_user: { en: expect.any(String) },
        },
      },
    });
    expect(mail.payload).not.toHaveProperty('sub');
    expect(mail.payload).not.toHaveProperty('exp');
    expect(crm.payload.aud).toBe('https://crm.example.com');
    expect(crm.payload.txn).toBe(mail.payload.txn);
    expect(crm.payload.jti).not.toBe(mail.payload.jti);
  });

  it.each([
    ['credentialChange', { credential_type: 'password', change_type: 'update', initiating_entity: 'user' }],
    ['deviceCompliance', { previous_status: 'compliant', current_status: 'not-compliant' }],
  ] as [EventId, object][])('fills the CAEP fields of %s', async (event, fields) => {
    const { payload } = decodeJwt((await startSignals(event, true, NOW)).sets.mail!);
    expect(payload.events[EVENT_TYPES[event]]).toMatchObject({ event_timestamp: AT, ...fields });
  });

  it('describes the laptop as part of a complex subject', async () => {
    const { payload } = decodeJwt((await startSignals('deviceCompliance', true, NOW)).sets.mail!);
    expect(payload.sub_id).toEqual({ format: 'complex', user: { format: 'email', email: USER }, device: { format: 'opaque', id: 'laptop-4821' } });
  });

  it('uses the RISC event when the account is disabled', async () => {
    const { payload } = decodeJwt((await startSignals('accountDisabled', true, NOW)).sets.mail!);
    expect(payload.events).toEqual({ 'https://schemas.openid.net/secevent/risc/event-type/account-disabled': {} });
  });

  it('pushes to Mail, which accepts with 202 after every check passes', async () => {
    const session = await startSignals('sessionRevoked', true, NOW);
    expect(session.checks.map((check) => [check.field, check.ok])).toEqual([
      ['signature', true],
      ['typ', true],
      ['issuer', true],
      ['audience', true],
      ['claims', true],
      ['jti', true],
      ['event', true],
      ['subject', true],
    ]);
    expect(session.calls[0]).toMatchObject({
      label: 'push',
      url: 'https://mail.example.com/ssf/events',
      headers: { 'Content-Type': 'application/secevent+jwt' },
      body: session.sets.mail,
      status: 202,
    });
  });

  it('lets CRM poll, then acknowledge the jti on the next poll', async () => {
    const session = await startSignals('sessionRevoked', true, NOW);
    const jti = decodeJwt(session.sets.crm!).payload.jti;
    expect(session.calls.slice(1)).toMatchObject([
      { label: 'poll', url: `${TRANSMITTER}/ssf/poll/crm`, body: { maxEvents: 10, returnImmediately: true }, response: { sets: { [jti]: session.sets.crm }, moreAvailable: false } },
      { label: 'ack', body: { ack: [jti] }, response: { sets: {}, moreAvailable: false } },
    ]);
  });

  it('cuts access in seconds by push, at the next poll by poll, and only at expiry elsewhere', async () => {
    const on = await startSignals('sessionRevoked', true, NOW);
    expect(on.lanes).toEqual([
      { app: 'mail', delivery: 'push', endsAfter: 2, by: 'push' },
      { app: 'crm', delivery: 'poll', endsAfter: 180, by: 'poll' },
      { app: 'expenses', delivery: 'none', endsAfter: 11 * 3600, by: 'expiry' },
      { app: 'hr', delivery: 'none', endsAfter: 7 * 3600, by: 'expiry' },
    ]);
    const off = await startSignals('sessionRevoked', false, NOW);
    expect(off.lanes.map((lane) => [lane.app, lane.endsAfter, lane.by])).toEqual([
      ['mail', 9 * 3600, 'expiry'],
      ['crm', 7 * 3600, 'expiry'],
      ['expenses', 11 * 3600, 'expiry'],
      ['hr', 7 * 3600, 'expiry'],
    ]);
    expect(off.sets).toEqual({});
    expect(off.calls).toEqual([]);
  });
});

describe('attempts against Mail', () => {
  it('rejects an event signed with another key with invalid_key', async () => {
    const result = await (await startSignals('sessionRevoked', true, NOW)).attempt('forged');
    expect(result).toMatchObject({ accepted: false, acted: false, call: { status: 400, response: { err: 'invalid_key' } } });
    expect(result.checks.find((check) => !check.ok)?.field).toBe('signature');
  });

  it('acknowledges a repeated event but does not act on it again', async () => {
    const result = await (await startSignals('sessionRevoked', true, NOW)).attempt('replayed');
    expect(result).toMatchObject({ accepted: true, acted: false, call: { status: 202 } });
    expect(result.checks.filter((check) => !check.ok).map((check) => check.field)).toEqual(['jti']);
  });

  it("rejects CRM's event with invalid_audience", async () => {
    const result = await (await startSignals('sessionRevoked', true, NOW)).attempt('otherAudience');
    expect(result).toMatchObject({ accepted: false, call: { status: 400, response: { err: 'invalid_audience' } } });
  });

  it('cannot be tried with signals off', async () => {
    await expect((await startSignals('sessionRevoked', false, NOW)).attempt('forged')).rejects.toThrow();
  });
});

describe('streamOf', () => {
  it('describes push and poll streams', () => {
    expect(streamOf(APPS[0])).toMatchObject({ iss: TRANSMITTER, aud: 'https://mail.example.com', delivery: { method: PUSH, endpoint_url: 'https://mail.example.com/ssf/events' } });
    expect(streamOf(APPS[1]).delivery).toEqual({ method: POLL, endpoint_url: `${TRANSMITTER}/ssf/poll/crm` });
  });
});
