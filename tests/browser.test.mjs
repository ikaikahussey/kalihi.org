// Renders each page in headless Chrome against a local server and checks
// for JS errors, rendered data, and that the forms submit.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { start } from './serve.mjs';

let server, browser, base;
before(async () => {
  server = await start(0);
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
});
after(async () => { await browser?.close(); server?.close(); });

async function open(path) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(base + path, { waitUntil: 'networkidle' });
  return { page, errors };
}

test('root redirects to /kama/', async () => {
  const { page } = await open('/');
  assert.equal(new URL(page.url()).pathname, '/kama/');
});

test('progress page renders metrics and milestones', async () => {
  const { page, errors } = await open('/kama/');
  assert.deepEqual(errors, []);
  assert.equal(await page.locator('#metrics .card').count(), 4);
  assert.equal(await page.locator('#milestones li').count(), 4);
  assert.ok(await page.locator('#placeholder-notice').isVisible());
  assert.equal(await page.locator('#updated').textContent(), '2026-12-15');
});

test('youth corps form requires guardian for minors and submits', async () => {
  const { page, errors } = await open('/kama/youth-corps/');
  assert.deepEqual(errors, []);
  await page.fill('#yc-name', 'Test Keiki');
  await page.fill('#yc-email', 'test@example.com');
  await page.selectOption('#yc-avail', 'Saturdays');
  await page.fill('#yc-age', '15');
  assert.equal(await page.locator('#yc-gname').evaluate((e) => e.required), true);
  assert.equal(await page.locator('form').evaluate((f) => f.checkValidity()), false);
  await page.fill('#yc-gname', 'Test Parent');
  await page.fill('#yc-gphone', '808-555-0100');
  assert.equal(await page.locator('form').evaluate((f) => f.checkValidity()), true);
  await page.fill('#yc-age', '19');
  assert.equal(await page.locator('#yc-gname').evaluate((e) => e.required), false);
  await Promise.all([page.waitForURL('**/kama/thanks/'), page.click('button[type=submit]')]);
  assert.match(await page.locator('h1').textContent(), /Mahalo/);
});

test('workday form lists dates and submits', async () => {
  const { page, errors } = await open('/kama/workdays/');
  assert.deepEqual(errors, []);
  const opts = await page.locator('#wd-date option').count();
  assert.ok(opts >= 2);
  await page.selectOption('#wd-date', 'next-available');
  await page.fill('#wd-name', 'Test Volunteer');
  await page.fill('#wd-email', 'test@example.com');
  assert.equal(await page.locator('form').evaluate((f) => f.checkValidity()), false, 'waiver must be required');
  await page.check('input[name=waiver]');
  await Promise.all([page.waitForURL('**/kama/thanks/'), page.click('button[type=submit]')]);
});

test('pages fit a phone screen without horizontal scroll', async () => {
  for (const p of ['/kama/', '/kama/youth-corps/', '/kama/workdays/']) {
    const page = await browser.newPage({ viewport: { width: 375, height: 800 } });
    await page.goto(base + p, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, p);
  }
});
