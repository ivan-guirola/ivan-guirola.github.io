// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { samlSamples } from './sample';
import { checkSignatures } from './xmldsig';
import { parseSaml } from './saml';
import { parseCertificate } from '../metadata/certificate';

describe('samlSamples', async () => {
  const now = Date.parse('2026-12-25T10:00:00Z');
  const samples = await samlSamples(now);

  it('signs the assertion so that it checks out against the sample certificate', async () => {
    const report = await checkSignatures(samples.signed, [samples.certificate]);
    expect(report.verdict).toBe('valid');
    expect(report.checks[0]).toMatchObject({ covers: 'assertion', id: '_assert1', algorithm: 'ECDSA with SHA-256' });
  });

  it('makes a certificate the metadata parser can read', () => {
    const certificate = parseCertificate(samples.certificate);
    expect(certificate).toMatchObject({ subject: 'login.example.com', key: 'EC P-256', selfSigned: true });
    expect(certificate.notAfter).toBeGreaterThan(now);
  });

  it('changes the identity after signing in the changed sample', async () => {
    expect(parseSaml(samples.changed).nameId).toBe('admin@example.com');
    expect((await checkSignatures(samples.changed, [samples.certificate])).verdict).toBe('changed');
  });

  it('puts a forged assertion first in the wrapped sample', async () => {
    expect(parseSaml(samples.wrapped).nameId).toBe('admin@example.com');
    const report = await checkSignatures(samples.wrapped, [samples.certificate]);
    expect(report.verdict).toBe('wrapped');
    expect(report.checks[0]).toMatchObject({ digest: 'ok', signature: 'ok' });
  });
});
