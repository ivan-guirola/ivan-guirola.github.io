import { describe, expect, it } from 'vitest';
import { ATTACKS, METHODS, matrix, scenario } from './attacks';
import { ATTACK_LABELS, ATTACK_SUMMARIES, BECAUSE, DEFENCES, METHOD_LABELS, NO_METHOD, STEPS } from './text';

describe('the summary table', () => {
  const table = matrix();
  const row = (attack: keyof typeof table) => METHODS.map((method) => (table[attack][method] === 'blocked' ? 'x' : 'o')).join('');

  it('a reused password works where it is alone or with questions', () => {
    expect(row('reuse')).toBe('ooxxxxxx');
  });

  it('a proxy in the middle beats everything but a passkey with no backup, by email or QR', () => {
    expect(row('aitm')).toBe('ooooooox');
    expect(row('qr')).toBe('ooooooox');
  });

  it('push fatigue beats a plain approve button, and questions fall anyway', () => {
    expect(row('fatigue')).toBe('ooxxoxxx');
  });

  it('a SIM swap beats SMS, including SMS as a backup', () => {
    expect(row('simswap')).toBe('oooxxxox');
  });

  it('gives a non-MFA defence for the attacks no method stops', () => {
    expect(NO_METHOD).toBeTruthy();
    expect(DEFENCES.devicecode).toMatch(/RFC 8628/);
    expect(DEFENCES.consent).toMatch(/offline_access/);
    expect(DEFENCES.cookie).toMatch(/DBSC/);
    expect(Object.values(DEFENCES).join(' ')).not.toMatch(/Microsoft|Conditional Access|Entra|Okta/);
  });

  it('device code, consent and cookie theft beat even a passkey', () => {
    expect(row('devicecode')).toBe('oooooooo');
    expect(row('consent')).toBe('oooooooo');
    expect(row('cookie')).toBe('oooooooo');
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

  it('security questions fall to every attack', () => {
    expect(ATTACKS.every((attack) => scenario(attack, 'questions').outcome === 'compromised')).toBe(true);
  });

  it('downgrades a passkey with a backup: the copy hides the passkey and asks for the SMS', () => {
    const says = scenario('aitm', 'backup').steps.map((step) => step.says);
    expect(says.slice(3, 5)).toEqual(['hidesPasskey', 'typesPassword']);
    expect(scenario('aitm', 'backup').because).toBe('downgrade');
  });

  it('shows the number on the copy when it relays a push with number matching', () => {
    expect(scenario('aitm', 'number').steps.map((step) => step.says)).toContain('numberRelayed');
    expect(scenario('aitm', 'passkey').steps.map((step) => step.says)).not.toContain('typesPassword');
  });
});
