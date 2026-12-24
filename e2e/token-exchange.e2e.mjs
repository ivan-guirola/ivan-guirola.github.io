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
    await page.waitForSelector(`${te('ticket-2')} dl`);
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
  const last = await page.innerText(te('ticket-2'));
  assert.match(last, /book flights/);
  assert.match(last, /Booking agent, sent by AI assistant/);
  assert.match(await page.innerText(te('ticket-1')), /May swap it\s*may_act\s*Booking agent/);
  assert.match(await page.innerText(te('audit')), /laura\.martin via agent:booking via agent:assistant/);
  assert.equal(await page.locator(`${te('calls')} > li`).count(), 4);
});

await scenario('delegation refuses the other API, a wider scope and a rogue plugin', async (page) => {
  assert.match(await tryIt(page, 'otherApi'), /expenses API refuses it/);
  assert.match(await tryIt(page, 'widerScope'), /Scopes only shrink/);
  assert.match(await tryIt(page, 'rogue'), /only the booking agent may swap it/);
  assert.match(await page.innerText(`${te('result')} .te-flow`), /Notes plugin[\s\S]*Refused/);
});

await scenario('impersonation hides the agents and lets the rogue plugin through', async (page) => {
  await page.click('[data-mode="impersonation"]');
  await page.waitForFunction(() => !document.querySelector('[data-te="audit"]').textContent.includes('via'));
  assert.match(await page.innerText(te('audit')), /for laura\.martin$/);
  assert.match(await page.innerText(te('ticket-2')), /not recorded[\s\S]*anyone who has it/);
  assert.match(await tryIt(page, 'rogue'), /^Nothing in token 2 says who may swap it/);
  assert.match(await page.innerText(`${te('result')} .te-flow`), /Airline API[\s\S]*Books a flight as Laura/);
  assert.equal(await page.getAttribute('[data-attempt="rogue"]', 'data-picked'), 'warn');
});

await browser.close();
console.log(results.join('\n'));
