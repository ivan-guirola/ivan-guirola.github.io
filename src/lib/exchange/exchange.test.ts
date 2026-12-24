import { describe, expect, it } from 'vitest';
import { decodeJwt } from '../jose';
import { AGENTS, APIS, TOKEN_EXCHANGE, actors, startExchange, type Mode } from './exchange';

const NOW = Date.UTC(2026, 11, 24, 10);
const ready = async (mode: Mode) => {
  const session = await startExchange(mode, NOW);
  await session.run();
  return session;
};
const claims = (token: string) => decodeJwt(token).payload;
const failed = (checks: { field: string; ok: boolean }[]) => checks.filter((check) => !check.ok).map((check) => check.field);

describe('delegation', () => {
  it('narrows the token at every hop and records who acts for Laura', async () => {
    const session = await ready('delegation');
    const [signIn, toBooking, toAirline] = session.tokens.map(claims);
    expect(signIn).toMatchObject({ sub: 'laura.martin', aud: AGENTS.assistant.url, scope: 'trips:plan trips:book profile', may_act: { sub: 'agent:assistant' } });
    expect(toBooking).toMatchObject({ sub: 'laura.martin', aud: AGENTS.booking.url, scope: 'trips:book', act: { sub: 'agent:assistant' }, may_act: { sub: 'agent:booking' } });
    expect(toAirline).toMatchObject({ sub: 'laura.martin', aud: APIS.airline, scope: 'flights:book', act: { sub: 'agent:booking', act: { sub: 'agent:assistant' } } });
    expect(toAirline.may_act).toBeUndefined();
    expect(actors(toAirline.act)).toEqual(['agent:booking', 'agent:assistant']);
  });

  it('sends a token exchange request with the actor token', async () => {
    const session = await ready('delegation');
    const exchange = session.calls.find((call) => call.label === 'exchange')!;
    expect(exchange.form).toMatchObject({ grant_type: TOKEN_EXCHANGE, audience: AGENTS.booking.url, scope: 'trips:book', actor_token_type: 'urn:ietf:params:oauth:token-type:jwt' });
    expect(session.calls.map((call) => [call.label, call.status])).toEqual([
      ['signIn', 200],
      ['exchange', 200],
      ['exchange', 200],
      ['api', 201],
    ]);
  });

  it('writes the whole chain in the audit log', async () => {
    expect((await ready('delegation')).audit).toEqual(['laura.martin via agent:booking via agent:assistant']);
  });

  it('refuses the token at another API, a wider scope and an agent nobody allowed', async () => {
    const session = await ready('delegation');
    expect(failed((await session.attempt('otherApi')).checks)).toEqual(['audience', 'scope']);
    const wider = await session.attempt('widerScope');
    expect(failed(wider.checks)).toEqual(['scope']);
    expect(wider.call.response).toMatchObject({ error: 'invalid_scope' });
    const rogue = await session.attempt('rogue');
    expect(failed(rogue.checks)).toEqual(['mayAct', 'audience', 'scope']);
    expect(rogue.token).toBeUndefined();
  });
});

describe('impersonation', () => {
  it('issues tokens that look as if Laura did everything', async () => {
    const session = await ready('impersonation');
    for (const token of session.tokens) {
      expect(claims(token).act).toBeUndefined();
      expect(claims(token).may_act).toBeUndefined();
    }
    expect(session.audit).toEqual(['laura.martin']);
    expect(session.calls[1].form?.actor_token).toBeUndefined();
  });

  it('still narrows audience and scope, but lets any registered agent exchange a stolen token', async () => {
    const session = await ready('impersonation');
    expect((await session.attempt('widerScope')).accepted).toBe(false);
    expect((await session.attempt('otherApi')).accepted).toBe(false);
    const rogue = await session.attempt('rogue');
    expect(rogue.accepted).toBe(true);
    expect(claims(rogue.token!)).toMatchObject({ sub: 'laura.martin', aud: APIS.airline, client_id: 'notes-plugin' });
  });

  it('needs the chain before trying anything', async () => {
    const session = await startExchange('impersonation', NOW);
    await expect(session.attempt('rogue')).rejects.toThrow('run the chain first');
  });
});
