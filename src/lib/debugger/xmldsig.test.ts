// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkSignatures, trustedCertificates } from './xmldsig';
import { fingerprint } from '../metadata/certificate';

// Signed with lxml (libxml2 canonicalization) and OpenSSL, independently of the code under test.
const fixture = (name: string) => readFileSync(`src/lib/debugger/fixtures/${name}`, 'utf8');
const RSA = fixture('idp-rsa.pem');
const EC = fixture('idp-ec.pem');
const OTHER = fixture('other.pem');
const DS = 'http://www.w3.org/2000/09/xmldsig#';

const metadata = (signing: string, encryption = OTHER) => {
  const key = (use: string, pem: string) =>
    `<md:KeyDescriptor use="${use}"><ds:KeyInfo xmlns:ds="${DS}"><ds:X509Data><ds:X509Certificate>${pem.replace(/-----[^-]+-----|\s/g, '')}</ds:X509Certificate></ds:X509Data></ds:KeyInfo></md:KeyDescriptor>`;
  return `<md:EntityDescriptor xmlns:md="urn:oasis:names:tc:SAML:2.0:metadata" entityID="https://idp.test"><md:IDPSSODescriptor protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">${key('signing', signing)}${key('encryption', encryption)}<md:SingleSignOnService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST" Location="https://idp.test/sso"/></md:IDPSSODescriptor></md:EntityDescriptor>`;
};

const evilAssertion = (id: string) =>
  `<saml:Assertion ID="${id}" Version="2.0" IssueInstant="2026-11-16T10:00:00Z"><saml:Issuer>https://idp.test</saml:Issuer><saml:Subject><saml:NameID>admin@example.com</saml:NameID></saml:Subject></saml:Assertion>`;

describe('checkSignatures', () => {
  it('accepts an assertion signed with RSA-SHA256 and the trusted certificate', async () => {
    const report = await checkSignatures(fixture('assertion-rsa.xml'), trustedCertificates(RSA));
    expect(report).toEqual({
      verdict: 'valid',
      findings: [],
      checks: [
        {
          covers: 'assertion',
          element: 'Assertion',
          id: '_a1',
          algorithm: 'RSA with SHA-256',
          digest: 'ok',
          signature: 'ok',
          key: 'trusted',
          fingerprint: await fingerprint(RSA),
          problems: [],
        },
      ],
    });
  });

  it('accepts a whole response signed with ECDSA', async () => {
    const report = await checkSignatures(fixture('response-ec.xml'), trustedCertificates(EC));
    expect(report.verdict).toBe('valid');
    expect(report.checks[0]).toMatchObject({ covers: 'message', element: 'Response', id: '_r1', algorithm: 'ECDSA with SHA-256' });
  });

  it('checks both signatures when the response and the assertion are signed', async () => {
    const report = await checkSignatures(fixture('both.xml'), trustedCertificates(RSA));
    expect(report.verdict).toBe('valid');
    expect(report.checks.map((check) => [check.covers, check.digest, check.signature])).toEqual([
      ['message', 'ok', 'ok'],
      ['assertion', 'ok', 'ok'],
    ]);
  });

  it('only vouches for the certificate inside the message when nothing is trusted', async () => {
    const report = await checkSignatures(fixture('assertion-rsa.xml'));
    expect(report.verdict).toBe('embeddedOnly');
    expect(report.checks[0]).toMatchObject({ key: 'embedded', signature: 'ok' });
  });

  it('takes the signing certificates from metadata', async () => {
    const report = await checkSignatures(fixture('response-ec.xml'), trustedCertificates(metadata(EC)));
    expect(report.verdict).toBe('valid');
  });

  it('rejects a signature made with a different key from the trusted one', async () => {
    const report = await checkSignatures(fixture('assertion-rsa.xml'), trustedCertificates(OTHER));
    expect(report.verdict).toBe('invalid');
    expect(report.checks[0]).toMatchObject({ digest: 'ok', signature: 'invalid', key: 'trusted' });
    expect(report.findings).toContainEqual({ code: 'embeddedDiffers' });
  });

  it('rejects an RSA signature checked against an EC certificate', async () => {
    expect((await checkSignatures(fixture('assertion-rsa.xml'), trustedCertificates(EC))).verdict).toBe('invalid');
  });

  it('flags SHA-1 as weak but still checks it', async () => {
    const report = await checkSignatures(fixture('assertion-sha1.xml'), trustedCertificates(RSA));
    expect(report.verdict).toBe('valid');
    expect(report.checks[0]).toMatchObject({ algorithm: 'RSA with SHA-1', problems: ['weakAlgorithm'] });
  });

  it('detects content changed after signing', async () => {
    const xml = fixture('assertion-rsa.xml').replace('ana@example.com</saml:NameID>', 'admin@example.com</saml:NameID>');
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('changed');
    expect(report.checks[0]).toMatchObject({ digest: 'changed' });
  });

  it('detects a signature value that was tampered with', async () => {
    const xml = fixture('assertion-rsa.xml').replace(/<ds:SignatureValue>(.)/, (_, first) => `<ds:SignatureValue>${first === 'A' ? 'B' : 'A'}`);
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('invalid');
    expect(report.checks[0]).toMatchObject({ digest: 'ok', signature: 'invalid' });
  });

  it('catches an unsigned assertion placed before the signed one', async () => {
    const xml = fixture('assertion-rsa.xml').replace('<saml:Assertion ID="_a1"', `${evilAssertion('_evil')}<saml:Assertion ID="_a1"`);
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('wrapped');
    expect(report.checks[0]).toMatchObject({ digest: 'ok', signature: 'ok', problems: [] });
    expect(report.findings).toEqual([
      { code: 'multipleAssertions', count: 2 },
      { code: 'unsignedRead', id: '_evil' },
    ]);
  });

  it('catches a forged assertion that reuses the signed ID', async () => {
    const xml = fixture('assertion-rsa.xml').replace('<saml:Assertion ID="_a1"', `${evilAssertion('_a1')}<saml:Assertion ID="_a1"`);
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('wrapped');
    expect(report.checks[0].problems).toEqual(expect.arrayContaining(['duplicateId', 'notEnveloped']));
  });

  it('catches a signed copy of the response hidden inside the signature', async () => {
    const document = new DOMParser().parseFromString(fixture('response-ec.xml'), 'application/xml');
    const root = document.documentElement;
    const signature = Array.from(root.children).find((element) => element.localName === 'Signature')!;
    const copy = root.cloneNode(true) as Element;
    Array.from(copy.children)
      .find((element) => element.localName === 'Signature')!
      .remove();
    const object = document.createElementNS(DS, 'ds:Object');
    object.append(copy);
    signature.append(object);
    root.setAttribute('ID', '_evil');
    const visible = Array.from(root.children).find((element) => element.localName === 'Assertion')!;
    visible.getElementsByTagNameNS('urn:oasis:names:tc:SAML:2.0:assertion', 'NameID')[0].textContent = 'admin@example.com';

    const report = await checkSignatures(new XMLSerializer().serializeToString(document), trustedCertificates(EC));
    expect(report.verdict).toBe('wrapped');
    expect(report.checks[0]).toMatchObject({ digest: 'ok', signature: 'ok', problems: ['notEnveloped'] });
  });

  it('warns about a comment inside the NameID, which the signature ignores', async () => {
    const xml = fixture('assertion-rsa.xml').replace('ana@example.com</saml:NameID>', 'ana@example<!---->.com</saml:NameID>');
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('valid');
    expect(report.findings).toEqual([{ code: 'comment', element: 'NameID', before: 'ana@example' }]);
  });

  it('reports a message with no signature', async () => {
    const xml = fixture('assertion-rsa.xml').replace(/<ds:Signature[\s\S]*<\/ds:Signature>/, '');
    expect(await checkSignatures(xml)).toEqual({ verdict: 'unsigned', checks: [], findings: [] });
  });

  it('cannot check the signature without any certificate', async () => {
    const xml = fixture('assertion-rsa.xml').replace(/<ds:KeyInfo>[\s\S]*<\/ds:KeyInfo>/, '');
    const report = await checkSignatures(xml);
    expect(report.verdict).toBe('noKey');
    expect(report.checks[0]).toMatchObject({ digest: 'ok', signature: 'unchecked', key: 'none' });
  });

  it('does not check transforms SAML does not allow', async () => {
    const xml = fixture('assertion-rsa.xml').replace(
      /(<ds:Reference[\s\S]*?)http:\/\/www\.w3\.org\/2001\/10\/xml-exc-c14n#/,
      '$1http://www.w3.org/TR/1999/REC-xpath-19991116',
    );
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('unchecked');
    expect(report.checks[0].problems).toEqual(['transform', 'canonicalization']);
  });

  it('requires exactly one reference', async () => {
    const xml = fixture('assertion-rsa.xml').replace('</ds:SignedInfo>', '<ds:Reference URI="#_r1"/></ds:SignedInfo>');
    const report = await checkSignatures(xml, trustedCertificates(RSA));
    expect(report.verdict).toBe('invalid');
    expect(report.checks[0].problems).toContain('referenceCount');
  });

  it('rejects malformed XML', async () => {
    await expect(checkSignatures('<samlp:Response')).rejects.toThrow(/XML/);
  });
});

describe('trustedCertificates', () => {
  it('accepts a PEM or bare Base64 certificate', () => {
    const bare = RSA.replace(/-----[^-]+-----|\s/g, '');
    expect(trustedCertificates(RSA)).toEqual([bare]);
    expect(trustedCertificates(bare)).toEqual([bare]);
  });

  it('takes only signing keys from metadata', () => {
    expect(trustedCertificates(metadata(EC, OTHER))).toEqual([EC.replace(/-----[^-]+-----|\s/g, '')]);
  });

  it('returns nothing for empty input', () => {
    expect(trustedCertificates('  ')).toEqual([]);
  });

  it('rejects text that is not a certificate', () => {
    expect(() => trustedCertificates('hello')).toThrow();
  });

  it('rejects metadata without a signing certificate', () => {
    const empty = '<md:EntityDescriptor xmlns:md="urn:oasis:names:tc:SAML:2.0:metadata" entityID="x"><md:IDPSSODescriptor/></md:EntityDescriptor>';
    expect(() => trustedCertificates(empty)).toThrow(/signing/);
  });
});
