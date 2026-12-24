import { effectiveProfile, type Policy } from './parse';

export type Level = 'error' | 'warn' | 'info';
export type Code =
  | 'missingBase'
  | 'missingJourney'
  | 'missingProfile'
  | 'missingClaim'
  | 'selectionWithoutExchange'
  | 'stepOrder'
  | 'noSendClaims'
  | 'restWithoutAuth'
  | 'insecureInProduction'
  | 'secretInMetadata';

export interface Finding {
  level: Level;
  code: Code;
  subject: string;
  detail?: string;
  file?: string;
}

const SECRET_KEY = /secret|password|apikey|api_key/i;

/** The checks B2C runs when a policy is uploaded, plus the risks it lets through. */
export function checkPolicy(policy: Policy): Finding[] {
  const findings: Finding[] = [];
  const claimMissing = (claim: string, subject: string, file?: string) => {
    if (!policy.claims.has(claim)) findings.push({ level: 'error', code: 'missingClaim', subject, detail: claim, file });
  };
  const profileMissing = (id: string, subject: string, file?: string) => {
    if (!policy.profiles.has(id)) findings.push({ level: 'error', code: 'missingProfile', subject, detail: id, file });
  };

  for (const missing of policy.missingBases) {
    findings.push({ level: 'error', code: 'missingBase', subject: missing.file, detail: missing.base, file: missing.file });
  }

  for (const rp of policy.relyingParties) {
    if (rp.journey && !policy.journeys.has(rp.journey)) {
      findings.push({ level: 'error', code: 'missingJourney', subject: rp.policyId, detail: rp.journey, file: rp.file });
    }
    for (const claim of rp.outputClaims) claimMissing(claim, rp.policyId, rp.file);
  }

  for (const profile of policy.profiles.values()) {
    const file = profile.files.at(-1);
    for (const claim of new Set([...profile.inputClaims, ...profile.outputClaims, ...profile.persistedClaims])) {
      claimMissing(claim, profile.id, file);
    }
    for (const validation of profile.validations) profileMissing(validation, profile.id, file);
    if (profile.includes) profileMissing(profile.includes, profile.id, file);
    if (profile.sessionManagement) profileMissing(profile.sessionManagement, profile.id, file);

    const effective = effectiveProfile(policy, profile.id)!;
    if (effective.handler === 'RestfulProvider' && (effective.metadata.AuthenticationType ?? 'None') === 'None') {
      findings.push({ level: 'warn', code: 'restWithoutAuth', subject: profile.id, detail: effective.metadata.ServiceUrl, file });
    }
    if (effective.metadata.AllowInsecureAuthInProduction === 'true') {
      findings.push({ level: 'warn', code: 'insecureInProduction', subject: profile.id, file });
    }
    for (const [key, value] of Object.entries(profile.metadata)) {
      if (SECRET_KEY.test(key) && !/^UserMessage/i.test(key) && value && !/^\{.*\}$/.test(value)) {
        findings.push({ level: 'warn', code: 'secretInMetadata', subject: profile.id, detail: key, file });
      }
    }
  }

  for (const journey of policy.journeys.values()) {
    const orders = journey.steps.map((step) => step.order);
    if (orders.some((order, index) => order !== index + 1)) {
      findings.push({ level: 'warn', code: 'stepOrder', subject: journey.id, detail: orders.join(', ') });
    }
    if (journey.kind === 'journey' && journey.steps.at(-1)?.type !== 'SendClaims') {
      findings.push({ level: 'warn', code: 'noSendClaims', subject: journey.id });
    }
    journey.steps.forEach((step, index) => {
      for (const exchange of step.exchanges) profileMissing(exchange.profile, `${journey.id} step ${step.order}`, step.file);
      const reachable = new Set([...step.exchanges, ...(journey.steps[index + 1]?.exchanges ?? [])].map((exchange) => exchange.id));
      for (const selection of step.selections) {
        if (!reachable.has(selection)) {
          findings.push({ level: 'error', code: 'selectionWithoutExchange', subject: `${journey.id} step ${step.order}`, detail: selection, file: step.file });
        }
      }
      if (step.subJourney && !policy.journeys.has(step.subJourney)) {
        findings.push({ level: 'error', code: 'missingJourney', subject: `${journey.id} step ${step.order}`, detail: step.subJourney, file: step.file });
      }
    });
  }

  const rank: Record<Level, number> = { error: 0, warn: 1, info: 2 };
  return findings.sort((a, b) => rank[a.level] - rank[b.level]);
}

/** Every profile a journey can run, directly or through validation, inclusion and session management. */
export function profilesUsedBy(policy: Policy, journeyId: string): Set<string> {
  const used = new Set<string>();
  const visit = (id: string | undefined) => {
    if (!id || used.has(id)) return;
    used.add(id);
    const profile = policy.profiles.get(id);
    if (!profile) return;
    for (const validation of profile.validations) visit(validation);
    visit(profile.includes);
    visit(profile.sessionManagement);
  };
  for (const step of policy.journeys.get(journeyId)?.steps ?? []) for (const exchange of step.exchanges) visit(exchange.profile);
  return used;
}
