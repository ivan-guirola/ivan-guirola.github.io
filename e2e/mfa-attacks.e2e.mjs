import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:4399';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const PATH = '/tools/mfa-attacks/';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const ma = (name) => `[data-ma="${name}"]`;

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

const pick = async (page, attack, method) => {
  await page.click(`[data-attack="${attack}"]`);
  await page.click(`[data-method="${method}"]`);
  return page.innerText(ma('verdict'));
};

await scenario('opens on phishing with a proxy against an SMS code, and the account falls', async (page) => {
  assert.equal(await page.innerText(ma('verdict')), 'Account taken over');
  const steps = await page.locator(`${ma('steps')} > li`).allInnerTexts();
  assert.ok(steps.some((step) => /Types the SMS code into the copy/.test(step)));
  assert.match(steps.at(-1), /session cookie to the copy/);
});

await scenario('a passkey stops the proxy, but not device code phishing', async (page) => {
  assert.equal(await pick(page, 'aitm', 'passkey'), 'Attack stopped');
  assert.match(await page.innerText(ma('because')), /tied to the real address/);
  assert.equal(await pick(page, 'devicecode', 'passkey'), 'Account taken over');
  assert.match(await page.innerText(ma('defence')), /RFC 8628/);
  assert.match(await page.innerText(ma('defence-line')), /^No sign-in method stops this attack/);
  await pick(page, 'aitm', 'sms');
  assert.match(await page.innerText(ma('defence-line')), /^What stops it/);
});

await scenario('number matching stops fatigue and a SIM swap only beats SMS', async (page) => {
  assert.equal(await pick(page, 'fatigue', 'push'), 'Account taken over');
  assert.equal(await pick(page, 'fatigue', 'number'), 'Attack stopped');
  assert.equal(await pick(page, 'simswap', 'sms'), 'Account taken over');
  assert.equal(await pick(page, 'simswap', 'totp'), 'Attack stopped');
});

await scenario('a passkey with an SMS backup is downgraded, and security questions always fall', async (page) => {
  assert.equal(await pick(page, 'aitm', 'backup'), 'Account taken over');
  assert.match(await page.innerText(ma('steps')), /passkeys are not available/);
  assert.equal(await pick(page, 'simswap', 'backup'), 'Account taken over');
  assert.equal(await pick(page, 'reuse', 'questions'), 'Account taken over');
  assert.match(await page.innerText(ma('because')), /anyone can look up/);
});

await scenario('the table matches each case and a cell opens it', async (page) => {
  assert.equal(await page.locator('.ma-cell').count(), 64);
  assert.equal(await page.locator('.ma-cell[data-outcome="blocked"]').count(), 17);
  await page.click('[data-cell="cookie:passkey"]');
  assert.equal(await page.getAttribute('[data-attack="cookie"]', 'aria-pressed'), 'true');
  assert.equal(await page.getAttribute('[data-method="passkey"]', 'aria-pressed'), 'true');
  assert.equal(await page.innerText(ma('verdict')), 'Account taken over');
  assert.equal(await page.getAttribute('[data-cell="cookie:passkey"]', 'aria-current'), 'true');
});

await browser.close();
console.log(results.join('\n'));
