import { describe, expect, it } from 'vitest';
import { ATTACKS, METHODS, matrix, scenario } from './attacks';
import { ATTACK_LABELS, ATTACK_SUMMARIES, BECAUSE, DEFENCES, METHOD_LABELS, NO_METHOD, STEPS } from './text';

describe('the summary table', () => {
  const table = matrix();
  const row = (attack: keyof typeof table) => METHODS.map((method) => (table[attack][method] === 'blocked' ? 'x' : 'o')).join('');

  it('a reused password only works where it is all there is', () => {
    expect(row('reuse')).toBe('oxxxxx');
  });

  it('a proxy in the middle beats every method except the passkey, by email or QR', () => {
    expect(row('aitm')).toBe('ooooox');
    expect(row('qr')).toBe('ooooox');
  });

  it('push fatigue only beats a plain approve button', () => {
    expect(row('fatigue')).toBe('oxxoxx');
  });

  it('a SIM swap only beats SMS', () => {
    expect(row('simswap')).toBe('ooxxxx');
  });

  it('gives a non-MFA defence for the attacks no method stops', () => {
    expect(NO_METHOD).toBeTruthy();
    expect(DEFENCES.devicecode).toMatch(/RFC 8628/);
    expect(DEFENCES.consent).toMatch(/offline_access/);
    expect(DEFENCES.cookie).toMatch(/DBSC/);
    expect(Object.values(DEFENCES).join(' ')).not.toMatch(/Microsoft|Conditional Access|Entra|Okta/);
  });

  it('device code, consent and cookie theft beat even a passkey', () => {
    expect(row('devicecode')).toBe('oooooo');
    expect(row('consent')).toBe('oooooo');
    expect(row('cookie')).toBe('oooooo');
  });
});

describe('every scenario', () => {
  for (const attack of ATTACKS) {
    for (const method of METHODS) {
      it(`${attack} against ${method} tells a complete story`, () => {
        const story = scenario(attack, method);
        expect(story.steps.length).toBeGreaterThan(1);
        for (const step of story.steps) expect(STEPS[step.says], step.says).toBeTruthy();
        expect(BECAUSE[story.because], story.because).toBeTruthy();
        const last = story.steps.at(-1)!;
        expect(last.state).toBe(story.outcome === 'blocked' ? 'stop' : 'bad');
        expect(story.steps.filter((step) => step.state).length).toBe(1);
      });
    }
  }

  it('has a label, a summary and a defence for every attack and method', () => {
    for (const attack of ATTACKS) {
      expect(ATTACK_LABELS[attack]).toBeTruthy();
      expect(ATTACK_SUMMARIES[attack]).toBeTruthy();
      expect(DEFENCES[attack]).toBeTruthy();
    }
    for (const method of METHODS) expect(METHOD_LABELS[method]).toBeTruthy();
  });

  it('shows the number on the copy when it relays a push with number matching', () => {
    expect(scenario('aitm', 'number').steps.map((step) => step.says)).toContain('numberRelayed');
    expect(scenario('aitm', 'passkey').steps.map((step) => step.says)).not.toContain('typesPassword');
  });
});
