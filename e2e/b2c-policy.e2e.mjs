import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:4399';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const PATH = '/tools/b2c-policy/';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const bc = (name) => `[data-bc="${name}"]`;

async function scenario(name, run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(BASE + PATH);
    await run(page);
    assert.deepEqual(errors, [], 'the page must not throw');
    results.push(`PASS  ${name}`);
  } catch (error) {
    results.push(`FAIL  ${name}\n      ${error.message.split('\n')[0]}`);
    process.exitCode = 1;
  } finally {
    await context.close();
  }
}

await scenario('the example shows the merged journey and its three findings', async (page) => {
  await page.click(bc('sample'));
  await page.waitForSelector(`${bc('result')}:not([hidden])`);
  assert.equal(await page.locator(`${bc('list')} li`).count(), 3);
  const findings = await page.locator(`${bc('findings')} li`).allInnerTexts();
  assert.equal(findings.length, 3);
  assert.match(findings[0], /loyaltyNumber, which is not declared/);
  assert.equal(await page.locator(`${bc('steps')} > li`).count(), 8);
  assert.match(await page.innerText(`${bc('steps')} > li:nth-child(2)`), /Skipped when objectId exists[\s\S]*Google[\s\S]*OAuth 2\.0/);
});

await scenario('a profile shows what it includes, reads and writes', async (page) => {
  await page.click(bc('sample'));
  await page.click('.bc-chip[data-profile="AAD-UserReadUsingObjectId"]');
  const panel = await page.innerText(bc('profile'));
  assert.match(panel, /Read the account/);
  assert.match(panel, /Directory/);
  assert.match(panel, /Includes\s+AAD-Common/);
  assert.match(panel, /strongAuthenticationPhoneNumber/);
  await page.click(`${bc('profile')} .bc-link >> text=AAD-Common`);
  assert.match(await page.innerText(`${bc('profile')} h3`), /Directory/);
});

await scenario('files can be added from disk, and a missing base is reported', async (page) => {
  const dir = mkdtempSync(join(tmpdir(), 'b2c-'));
  await page.click(bc('sample'));
  await page.click(`${bc('list')} li:first-child .bc-remove`);
  const findings = await page.innerText(bc('findings'));
  assert.match(findings, /builds on B2C_1A_TrustFrameworkBase, which is not loaded/);
  assert.match(await page.innerText(bc('list')), /not loaded/);
  writeFileSync(join(dir, 'broken.xml'), '<notapolicy/>');
  await page.setInputFiles(bc('input'), join(dir, 'broken.xml'));
  assert.match(await page.innerText(bc('error')), /broken\.xml is not a B2C policy file/);
});

await scenario('removing everything goes back to the empty state', async (page) => {
  await page.click(bc('sample'));
  await page.click(bc('clear'));
  assert.equal(await page.isVisible(bc('result')), false);
  assert.equal(await page.isVisible(bc('empty')), true);
});

await browser.close();
console.log(results.join('\n'));
