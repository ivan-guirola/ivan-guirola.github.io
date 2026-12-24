import { describe, expect, it } from 'vitest';
import { decodeJwt } from '../jose';
import { ACRS, ACTIONS, AGES, API, ERROR, runStepUp, type Acr, type Action } from './stepup';

const NOW = Date.UTC(2026, 11, 24, 12);
const seconds = NOW / 1000;
const run = (acr: Acr, ago: number, action: Action) => runStepUp(acr, ago, action, NOW);

describe('which actions need a step-up', () => {
  it('matches the policy for every sign-in, age and action', async () => {
    const table: Record<string, string> = {};
    for (const action of ACTIONS) {
      for (const acr of ACRS) {
        for (const ago of AGES) table[`${action}:${acr}:${ago}`] = (await run(acr, ago, action)).reason;
      }
    }
    expect(table).toEqual({
      'balance:basic:120': 'enough',
      'balance:basic:10800': 'enough',
      'balance:mfa:120': 'enough',
      'balance:mfa:10800': 'enough',
      'balance:phr:120': 'enough',
      'balance:phr:10800': 'enough',
      'transfer:basic:120': 'weak',
      'transfer:basic:10800': 'weak',
      'transfer:mfa:120': 'enough',
      'transfer:mfa:10800': 'enough',
      'transfer:phr:120': 'enough',
      'transfer:phr:10800': 'enough',
      'payee:basic:120': 'weak',
      'payee:basic:10800': 'weakOld',
      'payee:mfa:120': 'weak',
      'payee:mfa:10800': 'weakOld',
      'payee:phr:120': 'enough',
      'payee:phr:10800': 'old',
    });
  });
});

describe('the challenge', () => {
  it('answers 401 with insufficient_user_authentication, acr_values and max_age', async () => {
    const result = await run('basic', 120, 'payee');
    expect(result.calls[0].status).toBe(401);
    expect(result.challenge).toBe(`Bearer error="${ERROR}", error_description="A stronger sign-in is required", acr_values="phr", max_age="300"`);
    expect(result.checks.filter((check) => !check.ok).map((check) => check.field)).toEqual(['acr']);
  });

  it('still names the level when only the age fails', async () => {
    const result = await run('phr', 3 * 3600, 'payee');
    expect(result.challenge).toContain('acr_values="phr"');
    expect(result.challenge).toContain('A more recent sign-in is required');
    expect(result.checks.filter((check) => !check.ok).map((check) => check.field)).toEqual(['authTime']);
  });

  it('lists every level the API accepts, the preferred one first, and leaves out max_age when there is none', async () => {
    const result = await run('basic', 120, 'transfer');
    expect(result.challenge).toContain('acr_values="mfa phr"');
    expect(result.challenge).not.toContain('max_age');
    expect(result.asked).toBe('mfa');
  });
});

describe('the step-up', () => {
  it('sends Laura back to sign in with acr_values and max_age, then retries with a fresh token', async () => {
    const result = await run('mfa', 3 * 3600, 'payee');
    expect(result.calls.map((call) => [call.label, call.status])).toEqual([
      ['api', 401],
      ['authorize', 302],
      ['token', 200],
      ['retry', 201],
    ]);
    const authorize = new URL(result.calls[1].url);
    expect(authorize.searchParams.get('acr_values')).toBe('phr');
    expect(authorize.searchParams.get('max_age')).toBe('300');
    expect(decodeJwt(result.before).payload).toMatchObject({ acr: 'mfa', amr: ['pwd', 'otp'], auth_time: seconds - 3 * 3600, aud: API });
    expect(decodeJwt(result.after!).payload).toMatchObject({ acr: 'phr', amr: ['pop', 'fpt'], auth_time: seconds });
    expect(result.retryChecks!.every((check) => check.ok)).toBe(true);
    expect(result.steps.map((step) => step.says)).toEqual([
      'taps.payee',
      'calls',
      'reason.weakOld',
      'challenge',
      'redirect',
      'ask.phr',
      'prove.phr',
      'newToken',
      'retry',
      'done.payee',
    ]);
  });

  it('goes straight through when the sign-in is enough', async () => {
    const result = await run('basic', 3 * 3600, 'balance');
    expect(result.outcome).toBe('allowed');
    expect(result.calls).toHaveLength(1);
    expect(result.calls[0]).toMatchObject({ method: 'GET', status: 200 });
    expect(result.after).toBeUndefined();
    expect(result.steps.at(-1)).toMatchObject({ says: 'done.balance', state: 'ok' });
  });

  it('issues a token that is fresh even when the sign-in behind it is old', async () => {
    const payload = decodeJwt((await run('phr', 3 * 3600, 'transfer')).before).payload;
    expect(payload.iat).toBe(seconds);
    expect(seconds - payload.auth_time).toBe(3 * 3600);
  });
});
