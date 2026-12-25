import { canonicalize } from './c14n';
import { fingerprint, parseCertificate, publicKey } from '../metadata/certificate';
import { parseSamlMetadata } from '../metadata/saml';

const DS = 'http://www.w3.org/2000/09/xmldsig#';
const ASSERTION = 'urn:oasis:names:tc:SAML:2.0:assertion';
const EXCLUSIVE = 'http://www.w3.org/2001/10/xml-exc-c14n#';
const EXCLUSIVE_COMMENTS = `${EXCLUSIVE}WithComments`;
const ENVELOPED = `${DS}enveloped-signature`;

interface Method {
  name: string;
  hash: string;
  key?: 'RSA' | 'EC';
  weak?: boolean;
}

const SIGNATURE_METHODS: Record<string, Method> = {
  [`${DS}rsa-sha1`]: { name: 'RSA with SHA-1', key: 'RSA', hash: 'SHA-1', weak: true },
  'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256': { name: 'RSA with SHA-256', key: 'RSA', hash: 'SHA-256' },
  'http://www.w3.org/2001/04/xmldsig-more#rsa-sha384': { name: 'RSA with SHA-384', key: 'RSA', hash: 'SHA-384' },
  'http://www.w3.org/2001/04/xmldsig-more#rsa-sha512': { name: 'RSA with SHA-512', key: 'RSA', hash: 'SHA-512' },
  'http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha1': { name: 'ECDSA with SHA-1', key: 'EC', hash: 'SHA-1', weak: true },
  'http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha256': { name: 'ECDSA with SHA-256', key: 'EC', hash: 'SHA-256' },
  'http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha384': { name: 'ECDSA with SHA-384', key: 'EC', hash: 'SHA-384' },
  'http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha512': { name: 'ECDSA with SHA-512', key: 'EC', hash: 'SHA-512' },
};

const DIGEST_METHODS: Record<string, Method> = {
  [`${DS}sha1`]: { name: 'SHA-1', hash: 'SHA-1', weak: true },
  'http://www.w3.org/2001/04/xmlenc#sha256': { name: 'SHA-256', hash: 'SHA-256' },
  'http://www.w3.org/2001/04/xmldsig-more#sha384': { name: 'SHA-384', hash: 'SHA-384' },
  'http://www.w3.org/2001/04/xmlenc#sha512': { name: 'SHA-512', hash: 'SHA-512' },
};

/** Problems with one signature. The first four are how signature wrapping attacks show up. */
export type Problem =
  | 'duplicateId'
  | 'notEnveloped'
  | 'referenceCount'
  | 'referenceNotId'
  | 'missingTarget'
  | 'transform'
  | 'canonicalization'
  | 'algorithm'
  | 'weakAlgorithm';

export interface SignatureCheck {
  /** What the signature sits in: the whole message (Response, AuthnRequest…) or an assertion. */
  covers: 'message' | 'assertion';
  element: string;
  id?: string;
  algorithm?: string;
  /** Whether the signed content still hashes to the value in the signature. */
  digest: 'ok' | 'changed' | 'unchecked';
  signature: 'ok' | 'invalid' | 'unchecked';
  /** Which certificate the signature was checked against. */
  key: 'trusted' | 'embedded' | 'none';
  fingerprint?: string;
  problems: Problem[];
}

export type Finding =
  | { code: 'multipleAssertions'; count: number }
  | { code: 'unsignedRead'; id: string }
  | { code: 'comment'; element: string; before: string }
  | { code: 'embeddedDiffers' };

export type Verdict = 'valid' | 'embeddedOnly' | 'noKey' | 'unchecked' | 'invalid' | 'changed' | 'wrapped' | 'unsigned';

export interface SignatureReport {
  verdict: Verdict;
  checks: SignatureCheck[];
  findings: Finding[];
}

const children = (parent: Element | undefined, localName: string, namespace = DS) =>
  Array.from(parent?.children ?? []).filter((element) => element.localName === localName && element.namespaceURI === namespace);
const child = (parent: Element | undefined, localName: string, namespace = DS) => children(parent, localName, namespace)[0];
const algorithmOf = (element: Element | undefined) => element?.getAttribute('Algorithm') ?? '';
const prefixesOf = (element: Element | undefined) =>
  Array.from(element?.children ?? [])
    .find((item) => item.localName === 'InclusiveNamespaces')
    ?.getAttribute('PrefixList')
    ?.split(/\s+/)
    .filter(Boolean) ?? [];

const base64 = (text: string) => Uint8Array.from(atob(text.replace(/\s+/g, '')), (char) => char.charCodeAt(0));
const toBase64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const utf8 = (text: string) => new TextEncoder().encode(text);
const certificateText = (text: string) => text.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');

/**
 * Reads what the user trusts: one certificate (PEM or Base64) or SAML metadata, from which every signing
 * certificate is taken, so a key rollover with two certificates still works.
 */
export function trustedCertificates(text: string): string[] {
  const value = text.trim();
  if (!value) return [];
  if (value.startsWith('<')) {
    const found = parseSamlMetadata(value).flatMap((entity) =>
      entity.roles.flatMap((role) => role.keys.filter((key) => key.use !== 'encryption' && key.certificate).map((key) => key.source!)),
    );
    if (found.length === 0) throw new Error('No signing certificate');
    return found;
  }
  parseCertificate(value);
  return [certificateText(value)];
}

async function verifyWith(certificate: string, method: Method, data: Uint8Array, signature: Uint8Array): Promise<boolean> {
  try {
    const key = publicKey(certificate);
    if (key.type !== method.key) return false;
    const algorithm =
      key.type === 'RSA'
        ? { name: 'RSASSA-PKCS1-v1_5', hash: method.hash }
        : { name: 'ECDSA', namedCurve: key.curve ?? 'P-256', hash: method.hash };
    const imported = await crypto.subtle.importKey('spki', key.spki as BufferSource, algorithm, false, ['verify']);
    return await crypto.subtle.verify(algorithm, imported, signature as BufferSource, data as BufferSource);
  } catch {
    return false;
  }
}

async function checkSignature(signature: Element, document: Document, trusted: string[]) {
  const parent = signature.parentElement!;
  const check: SignatureCheck = {
    covers: parent.localName === 'Assertion' && parent.namespaceURI === ASSERTION ? 'assertion' : 'message',
    element: parent.localName,
    digest: 'unchecked',
    signature: 'unchecked',
    key: 'none',
    problems: [],
  };
  const embedded = signature.getElementsByTagNameNS(DS, 'X509Certificate')[0]?.textContent?.replace(/\s+/g, '') || undefined;
  const signedInfo = child(signature, 'SignedInfo');
  const references = children(signedInfo, 'Reference');

  // SAML Core 5.4.2: exactly one Reference, pointing at the ID of the element that holds the signature.
  if (references.length !== 1) check.problems.push('referenceCount');
  const reference = references[0];
  const uri = reference?.getAttribute('URI') ?? '';
  let target: Element | undefined;
  if (reference && !/^#./.test(uri)) check.problems.push('referenceNotId');
  else if (reference) {
    check.id = uri.slice(1);
    const matches = Array.from(document.getElementsByTagName('*')).filter((element) => element.getAttribute('ID') === check.id);
    if (matches.length === 0) check.problems.push('missingTarget');
    if (matches.length > 1) check.problems.push('duplicateId');
    target = matches[0];
    if (target && target !== parent) check.problems.push('notEnveloped');
  }

  // SAML Core 5.4.4: only the enveloped-signature and exclusive canonicalization transforms.
  let enveloped = false;
  let canonical = false;
  let prefixes: string[] = [];
  for (const transform of children(child(reference, 'Transforms'), 'Transform')) {
    const algorithm = algorithmOf(transform);
    if (algorithm === ENVELOPED) enveloped = true;
    else if (algorithm === EXCLUSIVE || algorithm === EXCLUSIVE_COMMENTS) {
      canonical = true;
      prefixes = prefixesOf(transform);
    } else check.problems.push('transform');
  }
  if (reference && !canonical) check.problems.push('canonicalization');

  const canonicalization = child(signedInfo, 'CanonicalizationMethod');
  const signedInfoForm = algorithmOf(canonicalization);
  if (signedInfoForm !== EXCLUSIVE && signedInfoForm !== EXCLUSIVE_COMMENTS) check.problems.push('canonicalization');

  const digestMethod = DIGEST_METHODS[algorithmOf(child(reference, 'DigestMethod'))];
  const signatureMethod = SIGNATURE_METHODS[algorithmOf(child(signedInfo, 'SignatureMethod'))];
  if (!digestMethod || !signatureMethod) check.problems.push('algorithm');
  if (digestMethod?.weak || signatureMethod?.weak) check.problems.push('weakAlgorithm');
  check.algorithm = signatureMethod?.name;

  const supported = !check.problems.some((problem) => ['transform', 'canonicalization', 'algorithm', 'referenceNotId'].includes(problem));
  if (!supported || !target || !digestMethod || !signatureMethod) return { check, target, embedded };

  // A bare "#id" reference drops comments whatever the transform says (XML Signature 4.3.3.3).
  const content = canonicalize(target, { exclude: enveloped ? signature : undefined, inclusivePrefixes: prefixes });
  const digest = toBase64(await crypto.subtle.digest(digestMethod.hash, utf8(content) as BufferSource));
  check.digest = digest === (child(reference, 'DigestValue')?.textContent ?? '').replace(/\s+/g, '') ? 'ok' : 'changed';

  const candidates = trusted.length > 0 ? trusted : embedded ? [embedded] : [];
  check.key = trusted.length > 0 ? 'trusted' : embedded ? 'embedded' : 'none';
  if (candidates.length > 0) {
    const data = utf8(
      canonicalize(signedInfo!, { inclusivePrefixes: prefixesOf(canonicalization), withComments: signedInfoForm === EXCLUSIVE_COMMENTS }),
    );
    let value: Uint8Array;
    try {
      value = base64(child(signature, 'SignatureValue')?.textContent ?? '');
    } catch {
      value = new Uint8Array();
    }
    check.signature = 'invalid';
    for (const certificate of candidates) {
      if (await verifyWith(certificate, signatureMethod, data, value)) {
        check.signature = 'ok';
        check.fingerprint = await fingerprint(certificate);
        break;
      }
    }
  }
  return { check, target, embedded };
}

/** True when the element sits inside a signed element and not inside a signature, which the enveloped transform drops. */
function covered(element: Element, signed: Element[]) {
  return signed.some((target) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (node === target) return true;
      if (node.localName === 'Signature' && node.namespaceURI === DS) return false;
    }
    return false;
  });
}

function textBeforeComment(element: Element) {
  let before = '';
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType === 8) return before.trim();
    before += node.textContent ?? '';
  }
  return undefined;
}

/**
 * Checks the XML signatures of a SAML message the way a service provider should: the digest of the signed
 * element, the signature over SignedInfo, and the structure, so a valid signature over a different element
 * (signature wrapping) is caught.
 */
export async function checkSignatures(xml: string, trusted: string[] = []): Promise<SignatureReport> {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.getElementsByTagName('parsererror').length > 0) throw new Error('Malformed XML');

  const signatures = Array.from(document.getElementsByTagNameNS(DS, 'Signature')).filter(
    (signature) => signature.parentElement && signature.parentElement.namespaceURI !== DS,
  );
  const assertions = Array.from(document.getElementsByTagNameNS(ASSERTION, 'Assertion'));
  const findings: Finding[] = [];
  if (assertions.length > 1) findings.push({ code: 'multipleAssertions', count: assertions.length });

  for (const element of Array.from(document.getElementsByTagNameNS(ASSERTION, '*'))) {
    if (element.localName !== 'NameID' && element.localName !== 'AttributeValue') continue;
    const before = textBeforeComment(element);
    if (before !== undefined) findings.push({ code: 'comment', element: element.localName, before });
  }

  if (signatures.length === 0) return { verdict: 'unsigned', checks: [], findings };

  const results = [];
  for (const signature of signatures) results.push(await checkSignature(signature, document, trusted));
  const checks = results.map((result) => result.check);
  const signed = results.flatMap((result) => (result.target ? [result.target] : []));

  // The assertion an application reads first must sit inside an element a signature points to. This is about
  // structure: a changed digest is reported on its own, as content changed after signing.
  const read = assertions[0];
  if (read && !covered(read, signed)) findings.push({ code: 'unsignedRead', id: read.getAttribute('ID') ?? '' });
  if (trusted.length > 0 && results.some((result) => result.embedded && !trusted.includes(result.embedded))) {
    findings.push({ code: 'embeddedDiffers' });
  }

  const has = (problem: Problem) => checks.some((check) => check.problems.includes(problem));
  let verdict: Verdict;
  if (has('duplicateId') || has('notEnveloped') || findings.some((finding) => finding.code === 'unsignedRead')) verdict = 'wrapped';
  else if (checks.some((check) => check.digest === 'changed')) verdict = 'changed';
  else if (checks.some((check) => check.signature === 'invalid') || has('referenceCount') || has('missingTarget')) verdict = 'invalid';
  else if (checks.some((check) => check.digest === 'unchecked')) verdict = 'unchecked';
  else if (checks.some((check) => check.key === 'none')) verdict = 'noKey';
  else verdict = checks.every((check) => check.key === 'trusted') ? 'valid' : 'embeddedOnly';
  return { verdict, checks, findings };
}
