export interface PolicyFile {
  name: string;
  policyId: string;
  basePolicyId?: string;
}

export interface ClaimType {
  id: string;
  displayName?: string;
  dataType?: string;
  userInputType?: string;
  file: string;
}

export interface TechnicalProfile {
  id: string;
  displayName?: string;
  provider?: string;
  protocol?: string;
  handler?: string;
  includes?: string;
  metadata: Record<string, string>;
  keys: string[];
  inputClaims: string[];
  outputClaims: string[];
  persistedClaims: string[];
  validations: string[];
  transformations: string[];
  sessionManagement?: string;
  files: string[];
}

export interface Precondition {
  type: string;
  executeIfMatch: boolean;
  values: string[];
  action: string;
}

export interface Exchange {
  id: string;
  profile: string;
}

export interface Step {
  order: number;
  type: string;
  exchanges: Exchange[];
  selections: string[];
  subJourney?: string;
  preconditions: Precondition[];
  file: string;
}

export interface Journey {
  id: string;
  kind: 'journey' | 'subjourney';
  steps: Step[];
  files: string[];
}

export interface RelyingParty {
  file: string;
  policyId: string;
  journey?: string;
  protocol?: string;
  outputClaims: string[];
}

export interface Policy {
  files: PolicyFile[];
  order: string[];
  claims: Map<string, ClaimType>;
  profiles: Map<string, TechnicalProfile>;
  journeys: Map<string, Journey>;
  relyingParties: RelyingParty[];
  missingBases: { file: string; base: string }[];
}

export interface Source {
  name: string;
  text: string;
}

const children = (parent: Element | undefined, name: string) =>
  parent ? [...parent.children].filter((child) => child.localName === name) : [];
const child = (parent: Element | undefined, name: string) => children(parent, name)[0];
const text = (element: Element | undefined) => element?.textContent?.trim() || undefined;
const references = (parent: Element | undefined, list: string, item: string, attribute: string) =>
  children(child(parent, list), item)
    .map((element) => element.getAttribute(attribute) ?? '')
    .filter(Boolean);

function parseXml(source: Source): Document {
  const document = new DOMParser().parseFromString(source.text, 'application/xml');
  if (document.getElementsByTagName('parsererror').length > 0 || document.documentElement.localName !== 'TrustFrameworkPolicy') {
    throw new Error(`${source.name} is not a B2C policy file`);
  }
  return document;
}

/** Puts the files in inheritance order: a base always comes before the policies built on it. */
function inheritanceOrder(files: PolicyFile[]): string[] {
  const byId = new Map(files.map((file) => [file.policyId, file]));
  const seen = new Set<string>();
  const order: string[] = [];
  const visit = (file: PolicyFile, trail: Set<string>) => {
    if (seen.has(file.policyId) || trail.has(file.policyId)) return;
    trail.add(file.policyId);
    const base = file.basePolicyId ? byId.get(file.basePolicyId) : undefined;
    if (base) visit(base, trail);
    seen.add(file.policyId);
    order.push(file.policyId);
  };
  for (const file of files) visit(file, new Set());
  return order;
}

const union = (target: string[], extra: string[]) => {
  for (const value of extra) if (!target.includes(value)) target.push(value);
};

function readProfile(element: Element, provider: string | undefined, file: string): TechnicalProfile {
  const protocol = child(element, 'Protocol');
  const metadata: Record<string, string> = {};
  for (const item of children(child(element, 'Metadata'), 'Item')) metadata[item.getAttribute('Key') ?? ''] = text(item) ?? '';
  return {
    id: element.getAttribute('Id') ?? '',
    displayName: text(child(element, 'DisplayName')),
    provider,
    protocol: protocol?.getAttribute('Name') ?? undefined,
    handler: protocol?.getAttribute('Handler')?.split(',')[0]?.split('.').pop() ?? undefined,
    includes: child(element, 'IncludeTechnicalProfile')?.getAttribute('ReferenceId') ?? undefined,
    metadata,
    keys: children(child(element, 'CryptographicKeys'), 'Key').map((key) => key.getAttribute('Id') ?? ''),
    inputClaims: references(element, 'InputClaims', 'InputClaim', 'ClaimTypeReferenceId'),
    outputClaims: references(element, 'OutputClaims', 'OutputClaim', 'ClaimTypeReferenceId'),
    persistedClaims: references(element, 'PersistedClaims', 'PersistedClaim', 'ClaimTypeReferenceId'),
    validations: references(element, 'ValidationTechnicalProfiles', 'ValidationTechnicalProfile', 'ReferenceId'),
    transformations: [
      ...references(element, 'InputClaimsTransformations', 'InputClaimsTransformation', 'ReferenceId'),
      ...references(element, 'OutputClaimsTransformations', 'OutputClaimsTransformation', 'ReferenceId'),
    ],
    sessionManagement: child(element, 'UseTechnicalProfileForSessionManagement')?.getAttribute('ReferenceId') ?? undefined,
    files: [file],
  };
}

/** A profile defined again in a later file adds to it: new metadata wins, claim lists grow. */
function mergeProfile(into: TechnicalProfile, next: TechnicalProfile) {
  into.displayName = next.displayName ?? into.displayName;
  into.protocol = next.protocol ?? into.protocol;
  into.handler = next.handler ?? into.handler;
  into.includes = next.includes ?? into.includes;
  into.sessionManagement = next.sessionManagement ?? into.sessionManagement;
  Object.assign(into.metadata, next.metadata);
  union(into.keys, next.keys);
  union(into.inputClaims, next.inputClaims);
  union(into.outputClaims, next.outputClaims);
  union(into.persistedClaims, next.persistedClaims);
  union(into.validations, next.validations);
  union(into.transformations, next.transformations);
  union(into.files, next.files);
}

function readStep(element: Element, file: string): Step {
  return {
    order: Number(element.getAttribute('Order')),
    type: element.getAttribute('Type') ?? '',
    exchanges: children(child(element, 'ClaimsExchanges'), 'ClaimsExchange').map((exchange) => ({
      id: exchange.getAttribute('Id') ?? '',
      profile: exchange.getAttribute('TechnicalProfileReferenceId') ?? '',
    })),
    selections: children(child(element, 'ClaimsProviderSelections'), 'ClaimsProviderSelection')
      .map((selection) => selection.getAttribute('TargetClaimsExchangeId') ?? selection.getAttribute('ValidationClaimsExchangeId') ?? '')
      .filter(Boolean),
    subJourney: child(child(element, 'JourneyList'), 'Candidate')?.getAttribute('SubJourneyReferenceId') ?? undefined,
    preconditions: children(child(element, 'Preconditions'), 'Precondition').map((precondition) => ({
      type: precondition.getAttribute('Type') ?? '',
      executeIfMatch: precondition.getAttribute('ExecuteActionsIf') !== 'false',
      values: children(precondition, 'Value').map((value) => text(value) ?? ''),
      action: text(child(precondition, 'Action')) ?? '',
    })),
    file,
  };
}

function mergeJourney(journeys: Map<string, Journey>, element: Element, kind: Journey['kind'], file: string) {
  const id = element.getAttribute('Id') ?? '';
  const steps = children(child(element, 'OrchestrationSteps'), 'OrchestrationStep').map((step) => readStep(step, file));
  const existing = journeys.get(id);
  if (!existing) {
    journeys.set(id, { id, kind, steps: steps.sort((a, b) => a.order - b.order), files: [file] });
    return;
  }
  for (const step of steps) {
    const at = existing.steps.findIndex((item) => item.order === step.order);
    if (at >= 0) existing.steps[at] = step;
    else existing.steps.push(step);
  }
  existing.steps.sort((a, b) => a.order - b.order);
  union(existing.files, [file]);
}

/** Reads every file of a custom policy and builds the merged view that B2C builds from them. */
export function parsePolicy(sources: Source[]): Policy {
  const documents = sources.map((source) => ({ source, document: parseXml(source) }));
  const files: PolicyFile[] = documents.map(({ source, document }) => {
    const root = document.documentElement;
    return {
      name: source.name,
      policyId: root.getAttribute('PolicyId') ?? source.name,
      basePolicyId: text(child(child(root, 'BasePolicy'), 'PolicyId')),
    };
  });
  const order = inheritanceOrder(files);
  const byPolicy = new Map(documents.map((entry, index) => [files[index].policyId, { ...entry, file: files[index] }]));
  const ids = new Set(files.map((file) => file.policyId));

  const policy: Policy = {
    files,
    order,
    claims: new Map(),
    profiles: new Map(),
    journeys: new Map(),
    relyingParties: [],
    missingBases: files
      .filter((file) => file.basePolicyId && !ids.has(file.basePolicyId))
      .map((file) => ({ file: file.name, base: file.basePolicyId! })),
  };

  for (const policyId of order) {
    const { document, file } = byPolicy.get(policyId)!;
    const root = document.documentElement;
    for (const claim of children(child(child(root, 'BuildingBlocks'), 'ClaimsSchema'), 'ClaimType')) {
      const id = claim.getAttribute('Id') ?? '';
      const existing = policy.claims.get(id);
      policy.claims.set(id, {
        id,
        displayName: text(child(claim, 'DisplayName')) ?? existing?.displayName,
        dataType: text(child(claim, 'DataType')) ?? existing?.dataType,
        userInputType: text(child(claim, 'UserInputType')) ?? existing?.userInputType,
        file: existing?.file ?? file.name,
      });
    }
    for (const provider of children(child(root, 'ClaimsProviders'), 'ClaimsProvider')) {
      const providerName = text(child(provider, 'DisplayName'));
      for (const element of children(child(provider, 'TechnicalProfiles'), 'TechnicalProfile')) {
        const profile = readProfile(element, providerName, file.name);
        const existing = policy.profiles.get(profile.id);
        if (existing) mergeProfile(existing, profile);
        else policy.profiles.set(profile.id, profile);
      }
    }
    for (const journey of children(child(root, 'UserJourneys'), 'UserJourney')) mergeJourney(policy.journeys, journey, 'journey', file.name);
    for (const journey of children(child(root, 'SubJourneys'), 'SubJourney')) mergeJourney(policy.journeys, journey, 'subjourney', file.name);
    const rp = child(root, 'RelyingParty');
    if (rp) {
      const profile = child(rp, 'TechnicalProfile');
      policy.relyingParties.push({
        file: file.name,
        policyId,
        journey: child(rp, 'DefaultUserJourney')?.getAttribute('ReferenceId') ?? undefined,
        protocol: child(profile, 'Protocol')?.getAttribute('Name') ?? undefined,
        outputClaims: references(profile, 'OutputClaims', 'OutputClaim', 'ClaimTypeReferenceId'),
      });
    }
  }
  return policy;
}

/** The profile as it runs: what it includes first, then its own definition on top. */
export function effectiveProfile(policy: Policy, id: string, trail: string[] = []): TechnicalProfile | undefined {
  const own = policy.profiles.get(id);
  if (!own) return undefined;
  if (!own.includes || trail.includes(id)) return own;
  const base = effectiveProfile(policy, own.includes, [...trail, id]);
  if (!base) return own;
  const merged: TechnicalProfile = structuredClone(base);
  merged.id = own.id;
  merged.displayName = own.displayName ?? base.displayName;
  merged.provider = own.provider;
  merged.includes = own.includes;
  merged.files = [...own.files];
  mergeProfile(merged, { ...own, files: [] });
  return merged;
}

/** The chain of profiles a profile includes, nearest first. */
export function includeChain(policy: Policy, id: string): string[] {
  const chain: string[] = [];
  let current = policy.profiles.get(id)?.includes;
  while (current && !chain.includes(current)) {
    chain.push(current);
    current = policy.profiles.get(current)?.includes;
  }
  return chain;
}
