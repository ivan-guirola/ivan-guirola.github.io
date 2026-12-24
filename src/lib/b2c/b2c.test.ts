// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { checkPolicy, profilesUsedBy } from './check';
import { effectiveProfile, includeChain, parsePolicy } from './parse';
import { BASE, EXTENSIONS, RELYING_PARTY, SAMPLE } from './samples';

const sample = () => parsePolicy(SAMPLE);

describe('parsePolicy', () => {
  it('orders the files by inheritance, whatever order they come in', () => {
    const policy = parsePolicy([...SAMPLE].reverse());
    expect(policy.order).toEqual(['B2C_1A_TrustFrameworkBase', 'B2C_1A_TrustFrameworkExtensions', 'B2C_1A_SignUpOrSignin']);
    expect(policy.missingBases).toEqual([]);
  });

  it('merges the journey: the extensions file replaces steps by order and adds new ones', () => {
    const journey = sample().journeys.get('SignUpOrSignIn')!;
    expect(journey.steps.map((step) => step.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(journey.steps[1].exchanges.map((exchange) => exchange.profile)).toEqual(['Google-OAuth2', 'LocalAccountSignUpWithLogonEmail']);
    expect(journey.steps[0].selections).toEqual(['GoogleExchange', 'LocalAccountSigninEmailExchange']);
    expect(journey.steps[2].preconditions[0]).toEqual({
      type: 'ClaimEquals',
      executeIfMatch: true,
      values: ['authenticationSource', 'localAccountAuthentication'],
      action: 'SkipThisOrchestrationStep',
    });
    expect(journey.files).toEqual(['TrustFrameworkBase.xml', 'TrustFrameworkExtensions.xml']);
  });

  it('merges a profile defined in two files', () => {
    const login = sample().profiles.get('login-NonInteractive')!;
    expect(login.files).toEqual(['TrustFrameworkBase.xml', 'TrustFrameworkExtensions.xml']);
    expect(login.metadata).toMatchObject({ scope: 'email openid', client_id: '00000000-0000-0000-0000-00000000aaaa' });
    expect(login.inputClaims).toEqual(['signInName', 'password', 'client_id', 'resource_id']);
  });

  it('reads the protocol handler, keys and relying party', () => {
    const policy = sample();
    expect(policy.profiles.get('REST-GetMembership')!.handler).toBe('RestfulProvider');
    expect(policy.profiles.get('Google-OAuth2')).toMatchObject({ protocol: 'OAuth2', keys: ['client_secret'], provider: 'Google' });
    expect(policy.relyingParties).toEqual([
      expect.objectContaining({ policyId: 'B2C_1A_SignUpOrSignin', journey: 'SignUpOrSignIn', protocol: 'OpenIdConnect' }),
    ]);
  });

  it('builds the effective profile from what it includes', () => {
    const policy = sample();
    const read = effectiveProfile(policy, 'AAD-UserReadUsingObjectId')!;
    expect(read.handler).toBe('AzureActiveDirectoryProvider');
    expect(read.keys).toEqual(['issuer_secret']);
    expect(read.metadata.Operation).toBe('Read');
    expect(read.sessionManagement).toBe('SM-Noop');
    expect(includeChain(policy, 'AAD-UserReadUsingObjectId')).toEqual(['AAD-Common']);
    expect(effectiveProfile(policy, 'nope')).toBeUndefined();
  });

  it('rejects a file that is not a policy', () => {
    expect(() => parsePolicy([{ name: 'x.xml', text: '<root/>' }])).toThrow('x.xml is not a B2C policy file');
    expect(() => parsePolicy([{ name: 'y.xml', text: 'not xml' }])).toThrow('y.xml');
  });
});

describe('checkPolicy', () => {
  it('finds the two mistakes in the sample and nothing else', () => {
    const findings = checkPolicy(sample());
    expect(findings.map((f) => [f.level, f.code, f.subject, f.detail])).toEqual([
      ['error', 'missingClaim', 'REST-GetMembership', 'loyaltyNumber'],
      ['warn', 'restWithoutAuth', 'REST-GetMembership', 'https://api.contoso.example/membership'],
      ['warn', 'insecureInProduction', 'REST-GetMembership', undefined],
    ]);
  });

  it('reports a missing base file and the references it would have resolved', () => {
    const findings = checkPolicy(parsePolicy([{ name: 'Ext.xml', text: EXTENSIONS }, { name: 'RP.xml', text: RELYING_PARTY }]));
    const codes = new Set(findings.map((f) => f.code));
    expect(findings[0]).toMatchObject({ code: 'missingBase', detail: 'B2C_1A_TrustFrameworkBase' });
    expect(codes).toContain('missingProfile');
    expect(codes).toContain('missingClaim');
  });

  it('catches a broken journey', () => {
    const broken = EXTENSIONS.replace('TechnicalProfileReferenceId="Google-OAuth2"', 'TechnicalProfileReferenceId="Facebook-OAUTH"')
      .replace('Id="GoogleExchange" Technical', 'Id="GoogleExchangeX" Technical')
      .replace('<OrchestrationStep Order="7"', '<OrchestrationStep Order="9"')
      .replace('<OrchestrationStep Order="8" Type="SendClaims"', '<OrchestrationStep Order="10" Type="SendClaims"');
    const findings = checkPolicy(parsePolicy([{ name: 'B.xml', text: BASE }, { name: 'E.xml', text: broken }, { name: 'R.xml', text: RELYING_PARTY }]));
    expect(findings).toContainEqual(expect.objectContaining({ code: 'missingProfile', detail: 'Facebook-OAUTH' }));
    expect(findings).toContainEqual(expect.objectContaining({ code: 'selectionWithoutExchange', detail: 'GoogleExchange' }));
    expect(findings).toContainEqual(expect.objectContaining({ code: 'stepOrder', detail: '1, 2, 3, 4, 5, 6, 9, 10' }));
  });

  it('flags a secret written in the metadata and a relying party pointing nowhere', () => {
    const leaky = EXTENSIONS.replace('<Item Key="ServiceUrl">', '<Item Key="BasicAuthenticationPassword">hunter2</Item><Item Key="ServiceUrl">');
    const rp = RELYING_PARTY.replace('ReferenceId="SignUpOrSignIn"', 'ReferenceId="ProfileEdit"');
    const findings = checkPolicy(parsePolicy([{ name: 'B.xml', text: BASE }, { name: 'E.xml', text: leaky }, { name: 'R.xml', text: rp }]));
    expect(findings).toContainEqual(expect.objectContaining({ code: 'secretInMetadata', detail: 'BasicAuthenticationPassword' }));
    expect(findings).toContainEqual(expect.objectContaining({ code: 'missingJourney', detail: 'ProfileEdit' }));
  });
});

describe('profilesUsedBy', () => {
  it('follows validation, inclusion and session profiles from the journey', () => {
    const used = profilesUsedBy(sample(), 'SignUpOrSignIn');
    for (const id of ['SelfAsserted-LocalAccountSignin-Email', 'login-NonInteractive', 'AAD-Common', 'SM-AAD', 'SM-Noop', 'REST-GetMembership']) {
      expect(used.has(id), id).toBe(true);
    }
    expect(used.has('JwtIssuer')).toBe(false);
  });
});
