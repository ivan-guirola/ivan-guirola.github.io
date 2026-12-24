import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:4399';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const PATH = '/tools/token-exchange/';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const te = (name) => `[data-te="${name}"]`;

async function scenario(name, run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(BASE + PATH);
    await page.waitForSelector(`${te('chain')} li:nth-child(4) dl`);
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

const tryIt = async (page, id) => {
  await page.click(`[data-attempt="${id}"]`);
  return page.innerText(`${te('result')} .rx-verdict`);
};

await scenario('delegation narrows each token and records the chain', async (page) => {
  const airline = await page.innerText(`${te('chain')} li:nth-child(4)`);
  assert.match(airline, /flights:book/);
  assert.match(airline, /agent:booking ← agent:assistant/);
  assert.match(await page.innerText(te('audit')), /laura\.martin via agent:booking via agent:assistant/);
  assert.equal(await page.locator(`${te('calls')} > li`).count(), 4);
});

await scenario('delegation refuses the other API, a wider scope and a rogue plugin', async (page) => {
  assert.match(await tryIt(page, 'otherApi'), /^Rejected/);
  assert.match(await tryIt(page, 'widerScope'), /Scopes only shrink/);
  assert.match(await tryIt(page, 'rogue'), /names agent:booking in may_act/);
});

await scenario('impersonation hides the agents and lets the rogue plugin through', async (page) => {
  await page.click('[data-mode="impersonation"]');
  await page.waitForFunction(() => !document.querySelector('[data-te="audit"]').textContent.includes('via'));
  assert.match(await page.innerText(te('audit')), /for laura\.martin$/);
  assert.match(await tryIt(page, 'rogue'), /^Accepted\. Nothing in the token says who may exchange it/);
  assert.equal(await page.getAttribute('[data-attempt="rogue"]', 'data-picked'), 'warn');
});

await browser.close();
console.log(results.join('\n'));
