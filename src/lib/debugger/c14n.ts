/**
 * Exclusive XML Canonicalization 1.0 (https://www.w3.org/TR/xml-exc-c14n/), the form SAML signs.
 * Works on a parsed DOM, so entities, line endings and attribute values are already normalised by the parser.
 */

const XMLNS = 'http://www.w3.org/2000/xmlns/';

export interface CanonicalOptions {
  /** A node left out with everything inside it: the signature itself, for the enveloped-signature transform. */
  exclude?: Node;
  /** Prefixes rendered as in inclusive canonicalization (the InclusiveNamespaces PrefixList); #default is the default namespace. */
  inclusivePrefixes?: string[];
  withComments?: boolean;
}

const escapeText = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r/g, '&#xD;');

const escapeAttribute = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
    .replace(/\t/g, '&#x9;')
    .replace(/\n/g, '&#xA;')
    .replace(/\r/g, '&#xD;');

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const qualified = (node: Element | Attr) => (node.prefix ? `${node.prefix}:${node.localName}` : node.localName);

export function canonicalize(apex: Element, options: CanonicalOptions = {}): string {
  const inclusive = (options.inclusivePrefixes ?? []).map((prefix) => (prefix === '#default' ? '' : prefix));
  const out: string[] = [];

  function element(node: Element, rendered: Map<string, string>) {
    // Namespaces the element visibly uses: its own prefix and the prefixes of its attributes.
    const used = new Map<string, string>([[node.prefix ?? '', node.namespaceURI ?? '']]);
    const attributes: Attr[] = [];
    for (const attribute of Array.from(node.attributes)) {
      if (attribute.namespaceURI === XMLNS) continue;
      attributes.push(attribute);
      if (attribute.prefix && attribute.prefix !== 'xml') used.set(attribute.prefix, attribute.namespaceURI ?? '');
    }
    for (const prefix of inclusive) {
      if (used.has(prefix)) continue;
      const uri = node.lookupNamespaceURI(prefix || null);
      if (uri) used.set(prefix, uri);
    }

    // Only declarations an output ancestor has not already made with the same value.
    const next = new Map(rendered);
    const declarations: [string, string][] = [];
    for (const [prefix, uri] of used) {
      if ((rendered.get(prefix) ?? '') === uri) continue;
      declarations.push([prefix, uri]);
      next.set(prefix, uri);
    }
    declarations.sort(([a], [b]) => compare(a, b));
    attributes.sort((a, b) => compare(a.namespaceURI ?? '', b.namespaceURI ?? '') || compare(a.localName, b.localName));

    const name = qualified(node);
    out.push(`<${name}`);
    for (const [prefix, uri] of declarations) out.push(` ${prefix ? `xmlns:${prefix}` : 'xmlns'}="${escapeAttribute(uri)}"`);
    for (const attribute of attributes) out.push(` ${qualified(attribute)}="${escapeAttribute(attribute.value)}"`);
    out.push('>');
    for (const child of Array.from(node.childNodes)) visit(child, next);
    out.push(`</${name}>`);
  }

  function visit(node: Node, rendered: Map<string, string>) {
    if (node === options.exclude) return;
    switch (node.nodeType) {
      case 1:
        return element(node as Element, rendered);
      case 3:
      case 4:
        out.push(escapeText(node.nodeValue ?? ''));
        return;
      case 7: {
        const instruction = node as ProcessingInstruction;
        out.push(`<?${instruction.target}${instruction.data ? ` ${instruction.data}` : ''}?>`);
        return;
      }
      case 8:
        if (options.withComments) out.push(`<!--${node.nodeValue}-->`);
    }
  }

  visit(apex, new Map());
  return out.join('');
}
