import { canonicalize } from './c14n';

/**
 * Sample SAML responses for the debugger, really signed in the browser with a key made on the spot, so the
 * signature check has something genuine to verify. Nothing here is kept after the page closes.
 */

const DS = 'http://www.w3.org/2000/09/xmldsig#';
const ASSERTION = 'urn:oasis:names:tc:SAML:2.0:assertion';
const DAY = 86_400_000;

const utf8 = (text: string) => new TextEncoder().encode(text);
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function der(tag: number, ...parts: Uint8Array[]) {
  const body = concat(...parts);
  const size = body.length;
  const length = size < 0x80 ? Uint8Array.of(size) : size < 0x100 ? Uint8Array.of(0x81, size) : Uint8Array.of(0x82, size >> 8, size & 0xff);
  return concat(Uint8Array.of(tag), length, body);
}

const sequence = (...parts: Uint8Array[]) => der(0x30, ...parts);
const oid = (...bytes: number[]) => der(0x06, Uint8Array.from(bytes));
function integer(bytes: Uint8Array) {
  let start = 0;
  while (start < bytes.length - 1 && bytes[start] === 0) start++;
  const value = bytes.subarray(start);
  return der(0x02, value[0] & 0x80 ? concat(Uint8Array.of(0), value) : value);
}

const ECDSA_SHA256 = oid(0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02);
const COMMON_NAME = oid(0x55, 0x04, 0x03);
const name = (common: string) => sequence(der(0x31, sequence(COMMON_NAME, der(0x0c, utf8(common)))));
const utcTime = (ms: number) => der(0x17, utf8(`${new Date(ms).toISOString().replace(/[-:T]/g, '').slice(2, 14)}Z`));

/** A minimal self-signed X.509 certificate for the sample identity provider. */
async function selfSigned(keys: CryptoKeyPair, common: string, now: number) {
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', keys.publicKey));
  const serial = crypto.getRandomValues(new Uint8Array(8));
  serial[0] &= 0x7f;
  const tbs = sequence(
    der(0xa0, integer(Uint8Array.of(2))),
    integer(serial),
    sequence(ECDSA_SHA256),
    name(common),
    sequence(utcTime(now - DAY), utcTime(now + 365 * DAY)),
    name(common),
    spki,
  );
  const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, tbs as BufferSource));
  const signature = sequence(integer(raw.subarray(0, 32)), integer(raw.subarray(32)));
  return toBase64(sequence(tbs, sequence(ECDSA_SHA256), der(0x03, Uint8Array.of(0), signature)));
}

const SIGNATURE = (certificate: string) =>
  `<ds:Signature xmlns:ds="${DS}"><ds:SignedInfo><ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/><ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha256"/><ds:Reference URI="#_assert1"><ds:Transforms><ds:Transform Algorithm="${DS}enveloped-signature"/><ds:Transform Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/></ds:Transforms><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/><ds:DigestValue></ds:DigestValue></ds:Reference></ds:SignedInfo><ds:SignatureValue></ds:SignatureValue><ds:KeyInfo><ds:X509Data><ds:X509Certificate>${certificate}</ds:X509Certificate></ds:X509Data></ds:KeyInfo></ds:Signature>`;

function response(now: number, certificate: string) {
  const iso = (offset: number) => new Date(now + offset * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  const values = (items: string[]) => items.map((item) => `<saml:AttributeValue>${item}</saml:AttributeValue>`).join('');
  return `<samlp:Response xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" xmlns:saml="${ASSERTION}" ID="_resp1" Version="2.0" IssueInstant="${iso(0)}" Destination="https://app.example.com/saml/acs" InResponseTo="_req1"><saml:Issuer>https://login.example.com</saml:Issuer><samlp:Status><samlp:StatusCode Value="urn:oasis:names:tc:SAML:2.0:status:Success"/></samlp:Status><saml:Assertion ID="_assert1" Version="2.0" IssueInstant="${iso(0)}"><saml:Issuer>https://login.example.com</saml:Issuer>${SIGNATURE(certificate)}<saml:Subject><saml:NameID Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress">ana@example.com</saml:NameID><saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer"><saml:SubjectConfirmationData InResponseTo="_req1" NotOnOrAfter="${iso(300)}" Recipient="https://app.example.com/saml/acs"/></saml:SubjectConfirmation></saml:Subject><saml:Conditions NotBefore="${iso(-60)}" NotOnOrAfter="${iso(300)}"><saml:AudienceRestriction><saml:Audience>https://app.example.com</saml:Audience></saml:AudienceRestriction></saml:Conditions><saml:AuthnStatement AuthnInstant="${iso(0)}" SessionIndex="_session1"/><saml:AttributeStatement><saml:Attribute Name="email">${values(['ana@example.com'])}</saml:Attribute><saml:Attribute Name="name">${values(['Ana García'])}</saml:Attribute><saml:Attribute Name="roles">${values(['user', 'editor'])}</saml:Attribute></saml:AttributeStatement></saml:Assertion></samlp:Response>`;
}

const FORGED = `<saml:Assertion ID="_forged" Version="2.0"><saml:Issuer>https://login.example.com</saml:Issuer><saml:Subject><saml:NameID Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress">admin@example.com</saml:NameID></saml:Subject><saml:AttributeStatement><saml:Attribute Name="roles"><saml:AttributeValue>admin</saml:AttributeValue></saml:Attribute></saml:AttributeStatement></saml:Assertion>`;

export interface SamlSamples {
  /** A response with a signed assertion. */
  signed: string;
  /** The same response with the NameID changed after signing. */
  changed: string;
  /** The signed response with a forged, unsigned assertion placed before the signed one. */
  wrapped: string;
  /** The sample identity provider's certificate, in Base64. */
  certificate: string;
}

export async function samlSamples(now = Date.now()): Promise<SamlSamples> {
  const keys = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])) as CryptoKeyPair;
  const certificate = await selfSigned(keys, 'login.example.com', now);

  const document = new DOMParser().parseFromString(response(now, certificate), 'application/xml');
  const assertion = document.getElementsByTagNameNS(ASSERTION, 'Assertion')[0];
  const signature = assertion.getElementsByTagNameNS(DS, 'Signature')[0];
  const part = (localName: string) => signature.getElementsByTagNameNS(DS, localName)[0];

  const digest = await crypto.subtle.digest('SHA-256', utf8(canonicalize(assertion, { exclude: signature })) as BufferSource);
  part('DigestValue').textContent = toBase64(new Uint8Array(digest));
  const value = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    keys.privateKey,
    utf8(canonicalize(part('SignedInfo'))) as BufferSource,
  );
  part('SignatureValue').textContent = toBase64(new Uint8Array(value));

  const signed = new XMLSerializer().serializeToString(document);
  return {
    signed,
    changed: signed.replace('>ana@example.com</saml:NameID>', '>admin@example.com</saml:NameID>'),
    wrapped: signed.replace('<saml:Assertion ID="_assert1"', `${FORGED}<saml:Assertion ID="_assert1"`),
    certificate,
  };
}
