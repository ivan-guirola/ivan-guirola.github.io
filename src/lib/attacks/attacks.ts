export type Attack = 'reuse' | 'aitm' | 'fatigue' | 'simswap' | 'devicecode' | 'consent' | 'cookie' | 'qr';
export type Method = 'password' | 'sms' | 'totp' | 'push' | 'number' | 'passkey';
export type Lane = 'victim' | 'attacker' | 'service';
export type Outcome = 'compromised' | 'blocked';

export const ATTACKS: Attack[] = ['reuse', 'aitm', 'fatigue', 'simswap', 'devicecode', 'consent', 'cookie', 'qr'];
export const METHODS: Method[] = ['password', 'sms', 'totp', 'push', 'number', 'passkey'];

export interface Step {
  from: Lane;
  to: Lane;
  /** Key of the sentence in the page text. */
  says: string;
  state?: 'bad' | 'stop';
}

export interface Scenario {
  attack: Attack;
  method: Method;
  outcome: Outcome;
  steps: Step[];
  /** Why it ends the way it does: key of the sentence in the page text. */
  because: string;
}

const step = (from: Lane, to: Lane, says: string, state?: Step['state']): Step => ({ from, to, says, state });
const usesPush = (method: Method) => method === 'push' || method === 'number';

/** How the victim proves the second factor to wherever they believe they are signing in. */
function secondFactor(method: Method, to: Lane): Step[] {
  switch (method) {
    case 'sms':
      return [step('service', 'victim', 'smsSent'), step('victim', to, 'typesSms')];
    case 'totp':
      return [step('victim', to, 'typesTotp')];
    case 'push':
      return [step('service', 'victim', 'pushSent'), step('victim', 'service', 'approvesPush')];
    case 'number':
      return [step('service', to, 'numberShown'), step('attacker', 'victim', 'numberRelayed'), step('victim', 'service', 'typesNumber')];
    default:
      return [];
  }
}

function reuse(method: Method): Scenario {
  const steps = [step('attacker', 'attacker', 'buysPasswords'), step('attacker', 'service', 'triesPassword')];
  if (method === 'passkey') {
    return { attack: 'reuse', method, outcome: 'blocked', steps: [...steps, step('service', 'attacker', 'noPassword', 'stop')], because: 'passkeyNoPassword' };
  }
  if (method === 'password') {
    return { attack: 'reuse', method, outcome: 'compromised', steps: [...steps, step('service', 'attacker', 'signedIn', 'bad')], because: 'passwordAlone' };
  }
  return {
    attack: 'reuse',
    method,
    outcome: 'blocked',
    steps: [
      ...steps,
      step('service', usesPush(method) ? 'victim' : 'attacker', usesPush(method) ? 'unexpectedPush' : 'asksSecondFactor'),
      step('attacker', 'attacker', 'cannotAnswer', 'stop'),
    ],
    because: 'reuseMfa',
  };
}

/** A fake page in the middle relays everything to the real one. Shared by the email and the QR versions. */
function relay(attack: 'aitm' | 'qr', method: Method): Scenario {
  const lure = step('attacker', 'victim', attack === 'qr' ? 'qrLure' : 'emailLure');
  const open = step('victim', 'attacker', attack === 'qr' ? 'scansQr' : 'opensFake');
  const proxy = step('attacker', 'service', 'proxiesPage');
  if (method === 'passkey') {
    return {
      attack,
      method,
      outcome: 'blocked',
      steps: [lure, open, proxy, step('attacker', 'victim', 'passkeyAsked'), step('victim', 'victim', 'passkeyRefuses', 'stop')],
      because: 'passkeyOrigin',
    };
  }
  const steps = [lure, open, proxy, step('victim', 'attacker', 'typesPassword'), step('attacker', 'service', 'relaysPassword'), ...secondFactor(method, 'attacker')];
  if (method === 'sms' || method === 'totp') steps.push(step('attacker', 'service', 'relaysCode'));
  steps.push(step('service', 'attacker', 'cookieToAttacker', 'bad'));
  return { attack, method, outcome: 'compromised', steps, because: method === 'number' ? 'relayNumber' : method === 'password' ? 'passwordAlone' : 'relayCode' };
}

function fatigue(method: Method): Scenario {
  const start = [step('attacker', 'attacker', 'hasPassword'), step('attacker', 'service', 'triesPassword')];
  if (method === 'password') {
    return { attack: 'fatigue', method, outcome: 'compromised', steps: [...start, step('service', 'attacker', 'signedIn', 'bad')], because: 'passwordAlone' };
  }
  if (method === 'passkey') {
    return { attack: 'fatigue', method, outcome: 'blocked', steps: [...start, step('service', 'attacker', 'noPassword', 'stop')], because: 'passkeyNoPassword' };
  }
  if (method === 'push') {
    return {
      attack: 'fatigue',
      method,
      outcome: 'compromised',
      steps: [...start, step('service', 'victim', 'pushStorm'), step('attacker', 'victim', 'fakeHelpdesk'), step('victim', 'service', 'approvesToStop'), step('service', 'attacker', 'signedIn', 'bad')],
      because: 'fatiguePush',
    };
  }
  if (method === 'number') {
    return {
      attack: 'fatigue',
      method,
      outcome: 'blocked',
      steps: [...start, step('service', 'victim', 'pushStorm'), step('victim', 'victim', 'noNumber', 'stop')],
      because: 'fatigueNumber',
    };
  }
  return {
    attack: 'fatigue',
    method,
    outcome: 'blocked',
    steps: [...start, step('service', method === 'sms' ? 'victim' : 'attacker', method === 'sms' ? 'smsSent' : 'asksSecondFactor'), step('attacker', 'attacker', 'cannotAnswer', 'stop')],
    because: 'fatigueCode',
  };
}

function simswap(method: Method): Scenario {
  const start = [step('attacker', 'attacker', 'hasPassword'), step('attacker', 'attacker', 'callsCarrier'), step('attacker', 'attacker', 'getsSim')];
  if (method === 'sms') {
    return {
      attack: 'simswap',
      method,
      outcome: 'compromised',
      steps: [...start, step('attacker', 'service', 'triesPassword'), step('service', 'attacker', 'smsToAttacker'), step('service', 'attacker', 'signedIn', 'bad')],
      because: 'simSms',
    };
  }
  if (method === 'password') {
    return {
      attack: 'simswap',
      method,
      outcome: 'compromised',
      steps: [start[0], step('attacker', 'service', 'triesPassword'), step('service', 'attacker', 'signedIn', 'bad')],
      because: 'passwordAlone',
    };
  }
  return {
    attack: 'simswap',
    method,
    outcome: 'blocked',
    steps: [...start, step('attacker', 'service', 'triesNewPhone'), step('attacker', 'attacker', 'phoneNotEnough', 'stop')],
    because: method === 'passkey' ? 'simPasskey' : 'simApp',
  };
}

/** The victim signs in for real, so whatever the method, the attacker ends up with what that sign-in produced. */
function afterRealSignIn(attack: 'devicecode' | 'consent' | 'cookie', method: Method, before: Step[], after: Step[]): Scenario {
  return {
    attack,
    method,
    outcome: 'compromised',
    steps: [...before, step('victim', 'service', method === 'passkey' ? 'signsInPasskey' : 'signsInReal'), ...after],
    because: attack,
  };
}

export function scenario(attack: Attack, method: Method): Scenario {
  switch (attack) {
    case 'reuse':
      return reuse(method);
    case 'aitm':
    case 'qr':
      return relay(attack, method);
    case 'fatigue':
      return fatigue(method);
    case 'simswap':
      return simswap(method);
    case 'devicecode':
      return afterRealSignIn(
        attack,
        method,
        [step('attacker', 'service', 'startsDeviceCode'), step('attacker', 'victim', 'sendsCode'), step('victim', 'service', 'entersCode')],
        [step('service', 'attacker', 'tokensToAttacker', 'bad')],
      );
    case 'consent':
      return afterRealSignIn(
        attack,
        method,
        [step('attacker', 'victim', 'appLure')],
        [step('service', 'victim', 'consentScreen'), step('victim', 'service', 'accepts'), step('service', 'attacker', 'appGetsToken', 'bad')],
      );
    case 'cookie':
      return afterRealSignIn(
        attack,
        method,
        [step('attacker', 'victim', 'malware')],
        [step('service', 'victim', 'sessionCookie'), step('victim', 'attacker', 'cookieStolen'), step('attacker', 'service', 'replaysCookie', 'bad')],
      );
  }
}

/** Every attack against every method, for the summary table. */
export function matrix(): Record<Attack, Record<Method, Outcome>> {
  return Object.fromEntries(
    ATTACKS.map((attack) => [attack, Object.fromEntries(METHODS.map((method) => [method, scenario(attack, method).outcome]))]),
  ) as Record<Attack, Record<Method, Outcome>>;
}
