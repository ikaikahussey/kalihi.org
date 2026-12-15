import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const kama = path.join(site, 'kama');
const pages = ['index.html', 'youth-corps/index.html', 'workdays/index.html', 'thanks/index.html'];
const read = (p) => fs.readFileSync(path.join(kama, p), 'utf8');

function resolveUrl(u) {
  let p = path.join(site, u.split(/[?#]/)[0]);
  if (u.endsWith('/')) p = path.join(p, 'index.html');
  return p;
}

test('every internal link, script and stylesheet is under /kama/ and exists', () => {
  for (const page of pages) {
    const html = read(page);
    const refs = [...html.matchAll(/(?:href|src|action)="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(refs.length > 0, page);
    for (const r of refs) {
      if (/^https?:|^mailto:|^#/.test(r)) continue;
      assert.ok(r.startsWith('/kama/'), `${page}: ${r} is not under /kama/`);
      assert.ok(fs.existsSync(resolveUrl(r)), `${page}: ${r} does not exist`);
    }
  }
});

test('scripts fetch data from /kama/ paths that exist', () => {
  for (const js of ['progress.js', 'workdays.js']) {
    const src = read(js);
    for (const m of src.matchAll(/fetch\('([^']+)'/g)) {
      assert.ok(m[1].startsWith('/kama/'), m[1]);
      assert.ok(fs.existsSync(resolveUrl(m[1])), m[1]);
    }
  }
});

for (const [page, name, required] of [
  ['youth-corps/index.html', 'youth-corps', ['name', 'age', 'email', 'availability']],
  ['workdays/index.html', 'stream-workday', ['workday', 'name', 'email', 'group_size', 'waiver']],
]) {
  test(`${name} form is set up for Netlify Forms`, () => {
    const html = read(page);
    const form = html.match(/<form[^>]*>[\s\S]*?<\/form>/)[0];
    assert.match(form, new RegExp(`<form name="${name}"`));
    assert.match(form, /method="POST"/);
    assert.match(form, /data-netlify="true"/);
    assert.match(form, /netlify-honeypot="bot-field"/);
    assert.match(form, new RegExp(`<input type="hidden" name="form-name" value="${name}">`));
    assert.match(form, /name="bot-field"/);
    for (const f of required) {
      assert.match(form, new RegExp(`name="${f}"[^>]*required`), `${name}: ${f} should be required`);
    }
    assert.match(form, /type="submit"/);
  });
}

test('every form field has a label', () => {
  for (const page of pages) {
    const html = read(page);
    for (const m of html.matchAll(/<(input|select|textarea)\b[^>]*\bid="([^"]+)"/g)) {
      assert.match(html, new RegExp(`for="${m[2]}"`), `${page}: #${m[2]} has no label`);
    }
  }
});

test('progress.json has the expected shape', () => {
  const d = JSON.parse(read('data/progress.json'));
  assert.equal(typeof d.placeholder, 'boolean');
  assert.match(d.updated, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Array.isArray(d.metrics) && d.metrics.length > 0);
  for (const m of d.metrics) {
    assert.equal(typeof m.label, 'string');
    assert.equal(typeof m.value, 'number');
    if ('goal' in m) assert.ok(m.goal > 0);
  }
  for (const m of d.milestones) {
    assert.match(m.date, /^\d{4}-\d{2}(-\d{2})?$/);
    assert.equal(typeof m.done, 'boolean');
  }
  assert.ok(Array.isArray(d.updates));
});

test('workdays.json has the expected shape', () => {
  const d = JSON.parse(read('data/workdays.json'));
  const ids = new Set();
  for (const w of d.workdays) {
    assert.match(w.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(w.id && !ids.has(w.id), `duplicate or missing id ${w.id}`);
    ids.add(w.id);
  }
});

test('netlify.toml publishes site/ and sends / to /kama/', () => {
  const toml = fs.readFileSync(path.join(site, '..', 'netlify.toml'), 'utf8');
  assert.match(toml, /publish = "site"/);
  assert.match(toml, /from = "\/"\s+to = "\/kama\/"/);
});
