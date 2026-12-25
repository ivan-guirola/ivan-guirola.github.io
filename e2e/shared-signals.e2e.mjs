import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:4399';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const ss = (name) => `[data-ss="${name}"]`;

async function scenario(name, run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(`${BASE}/tools/shared-signals/`);
    await page.waitForSelector(`${ss('lanes')} .ss-lane`);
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

const times = (page) => page.$$eval(`${ss('lanes')} .ss-lane`, (rows) => rows.map((row) => `${row.dataset.app} ${row.querySelector('.ss-time').textContent}`));
const verdictIs = (page, pattern) => page.waitForFunction((re) => new RegExp(re).test(document.querySelector('[data-ss="verdict"]').textContent), pattern.source);

await scenario('with signals on, push and poll apps end the session and the others keep it', async (page) => {
  await verdictIs(page, /2 of 4 apps end her session within 3 minutes/);
  assert.deepEqual(await times(page), ['mail 2 s', 'crm 3 min', 'expenses 11 h', 'hr 7 h']);
  assert.match(await page.innerText(ss('because')), /Expenses and HR portal do not receive signals, so they keep her signed in for another 11 and 7 hours/);
  assert.match(await page.innerText(ss('ticket')), /session-revoked/);
  const payload = JSON.parse(await page.textContent(ss('payload')));
  assert.equal(payload.aud, 'https://mail.example.com');
  assert.deepEqual(payload.sub_id, { format: 'email', email: 'laura.martin@example.com' });
  assert.equal(payload.sub, undefined);
});

await scenario('Mail runs every check and the calls show push, poll and ack', async (page) => {
  assert.equal(await page.locator(`${ss('checks')} tr[data-ok="true"]`).count(), 8);
  assert.deepEqual(await page.$$eval(`${ss('calls')} .sc-status`, (items) => items.map((item) => item.textContent)), ['202 Accepted', '200 OK', '200 OK']);
  assert.match(await page.textContent(ss('calls')), /application\/secevent\+jwt/);
  assert.match(await page.textContent(ss('calls')), /"ack": \[/);
  assert.match(await page.textContent(ss('stream')), /urn:ietf:rfc:8935/);
});

await scenario('with signals off every app keeps her signed in for hours', async (page) => {
  await page.click('[data-enabled="false"]');
  await verdictIs(page, /All four apps keep her signed in for at least 7 hours/);
  assert.deepEqual(await times(page), ['mail 9 h', 'crm 7 h', 'expenses 11 h', 'hr 7 h']);
  assert.equal(await page.isHidden(ss('on-only')), true);
  assert.equal(await page.isVisible(ss('off-note')), true);
});

await scenario('each situation sends its own CAEP or RISC event', async (page) => {
  await page.click('[data-event="deviceCompliance"]');
  await page.waitForFunction(() => document.querySelector('[data-ss="payload"]').textContent.includes('device-compliance-change'));
  const device = JSON.parse(await page.textContent(ss('payload')));
  assert.equal(device.sub_id.format, 'complex');
  assert.match(await page.innerText(ss('ticket')), /laptop laptop-4821/);
  await page.click('[data-event="accountDisabled"]');
  await page.waitForFunction(() => document.querySelector('[data-ss="payload"]').textContent.includes('risc/event-type/account-disabled'));
  assert.match(await page.innerText(ss('because')), /a RISC event/);
});

await scenario('forged, replayed and misaddressed events are not acted on', async (page) => {
  const attempt = async (id) => {
    await page.click(`[data-attempt="${id}"]`);
    await page.waitForFunction((name) => document.querySelector(`[data-attempt="${name}"]`).getAttribute('aria-pressed') === 'true', id);
    return page.innerText(ss('attempt'));
  };
  const forged = await attempt('forged');
  assert.match(forged, /Rejected/);
  assert.match(forged, /400 Bad Request/);
  assert.match(forged, /invalid_key/);
  const replayed = await attempt('replayed');
  assert.match(replayed, /Ignored/);
  assert.match(replayed, /202 Accepted/);
  assert.match(replayed, /seen before/);
  assert.match(await attempt('otherAudience'), /invalid_audience/);
});

await browser.close();
console.log(results.join('\n'));
console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} scenarios passed`);
