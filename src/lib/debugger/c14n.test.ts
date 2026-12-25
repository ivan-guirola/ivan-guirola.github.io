// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { canonicalize } from './c14n';

// Expected values produced by libxml2 (lxml's exclusive c14n), an independent implementation.
const vectors: { name: string; xml: string; apex: string; prefixes: string[]; comments: boolean; expected: string }[] = JSON.parse(
  readFileSync('src/lib/debugger/fixtures/c14n-vectors.json', 'utf8'),
);

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml');
const find = (document: Document, localName: string) =>
  Array.from(document.getElementsByTagName('*')).find((element) => element.localName === localName)!;

describe('canonicalize', () => {
  for (const vector of vectors) {
    it(`matches libxml2: ${vector.name}`, () => {
      const apex = find(parse(vector.xml), vector.apex);
      expect(canonicalize(apex, { inclusivePrefixes: vector.prefixes, withComments: vector.comments })).toBe(vector.expected);
    });
  }

  it('renders the default namespace when #default is in the inclusive list, as the W3C spec says', () => {
    // libxml2 ignores #default here; Exclusive C14N processes listed prefixes as inclusive canonicalization does.
    const apex = find(parse('<p xmlns="urn:d"><q:r xmlns:q="urn:q"><s/></q:r></p>'), 'r');
    expect(canonicalize(apex, { inclusivePrefixes: ['#default'] })).toBe('<q:r xmlns="urn:d" xmlns:q="urn:q"><s></s></q:r>');
  });

  it('leaves out the excluded node and everything inside it', () => {
    const document = parse('<r><keep/><ds:Signature xmlns:ds="urn:ds"><ds:Value>x</ds:Value></ds:Signature>\n</r>');
    expect(canonicalize(document.documentElement, { exclude: find(document, 'Signature') })).toBe('<r><keep></keep>\n</r>');
  });
});
