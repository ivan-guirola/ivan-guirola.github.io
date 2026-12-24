import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:4399';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const PATH = '/tools/step-up/';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const su = (name) => `[data-su="${name}"]`;

async function scenario(name, run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(BASE + PATH);
    await page.waitForSelector(`${su('steps')} li`);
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

/** Clicks the buttons in order and waits until the diagram has the expected number of steps. */
async function pick(page, selectors, steps) {
  for (const selector of selectors) await page.click(selector);
  await page.waitForFunction((count) => document.querySelectorAll('[data-su="steps"] li').length === count, steps);
}

await scenario('a password is not enough to add a payee: challenge, passkey, retry', async (page) => {
  assert.match(await page.innerText(su('verdict')), /One extra sign-in/);
  assert.equal(await page.locator(`${su('steps')} li`).count(), 10);
  assert.match(await page.innerText('[data-says="challenge"]'), /acr_values="phr" max_age="300"/);
  assert.match(await page.innerText('[data-says="ask.phr"]'), /passkey/);
  assert.match(await page.innerText(su('after')), /fingerprint \(fpt\)[\s\S]*phr, phishing-resistant[\s\S]*just now/);
  assert.match(await page.innerText(su('before')), /password \(pwd\)[\s\S]*basic, one factor/);
  assert.equal(await page.locator(`${su('calls')} > li`).count(), 4);
  assert.equal(await page.getAttribute('[data-policy="payee"]', 'data-current'), '');
  const scale = await page.innerText('.su-scale');
  for (const value of ['phrh', 'https://refeds.org/profile/', 'urn:okta:loa:', '2fa:any:ifpossible', 'Two factors (AAL2)']) assert.ok(scale.includes(value), value);
  assert.equal(await page.getAttribute('.su-chip[title="urn:okta:loa:2fa:any"]', 'data-level'), '2');
  assert.equal(await page.locator('.su-amr li').count(), 21);
  assert.deepEqual(await page.locator('.su-amr li[data-used="true"] code').allInnerTexts(), ['pwd', 'otp', 'pop', 'fpt']);
  assert.match(await page.innerText('.su-amr-other'), /wiaormfa/);
  const own = await page.innerText('.su-own');
  for (const value of ['http://eidas.europa.eu/LoA/', 'urn:acr.login.gov:', 'InC-Silver', 'Keycloak', 'acrs claim']) assert.ok(own.includes(value), value);
  assert.equal(await page.getAttribute('.su-chip[title="http://idmanagement.gov/ns/assurance/aal/2?phishing_resistant=true"]', 'data-level'), '3');
});

await scenario('a recent passkey goes straight through', async (page) => {
  await pick(page, ['[data-acr="phr"]'], 4);
  assert.match(await page.innerText(su('verdict')), /no extra sign-in/);
  assert.match(await page.innerText(su('after')), /keeps using this token/);
  assert.equal(await page.locator(`${su('calls')} > li`).count(), 1);
});

await scenario('an old passkey is challenged with max_age and still names the level', async (page) => {
  await pick(page, ['[data-acr="phr"]', '[data-age="10800"]'], 10);
  assert.match(await page.innerText(su('because')), /She did use a passkey, but 3 hours ago/);
  assert.match(await page.innerText('[data-says="challenge"]'), /acr_values="phr" max_age="300"/);
  assert.match(await page.innerText(su('before')), /3 hours ago/);
});

await scenario('a transfer after a password asks for a code, with no max_age', async (page) => {
  await pick(page, ['[data-action="transfer"]'], 10);
  const challenge = await page.innerText('[data-says="challenge"]');
  assert.match(challenge, /acr_values="mfa phr"/);
  assert.doesNotMatch(challenge, /max_age/);
  assert.match(await page.innerText('[data-says="ask.mfa"]'), /authenticator app/);
  await pick(page, ['[data-action="balance"]'], 4);
  assert.match(await page.innerText('[data-says="done.balance"]'), /200/);
});

await browser.close();
console.log(results.join('\n'));
