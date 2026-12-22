// Static checks that run with Node only, no dependencies or credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML IDs');
const resources = [
  ...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="(\/assets\/[^"]+)"/g),
].map(match => match[1]);
assert.ok(resources.length >= 6, 'Expected modular scripts and stylesheet');
for (const resource of resources) {
  assert.ok(fs.existsSync(path.join(root, resource)), 'Missing resource: ' + resource);
}
// Photos are stored in this repo, not loaded from another website.
const demoData = fs.readFileSync(path.join(root, 'assets/demo-data.js'), 'utf8');
const photos = [...(html + demoData).matchAll(/\/assets\/photos\/[a-z]+\.jpg/g)].map(m => m[0]);
assert.ok(photos.length >= 7, 'Expected the dog photos to be local files');
for (const photo of photos) {
  assert.ok(fs.existsSync(path.join(root, photo)), 'Missing photo: ' + photo);
}
assert.doesNotMatch(html + demoData, /images\.pexels\.com/, 'Photos must not load from Pexels');
for (const dir of ['assets', 'scripts', 'tests']) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (/\.(?:js|cjs)$/.test(name))
      execFileSync(process.execPath, ['--check', path.join(root, dir, name)], { stdio: 'inherit' });
  }
}
const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
for (const route of [
  '/dogs/:dog',
  '/members/:page',
  '/members',
  '/give',
  '/dogs',
  '/fundraise',
  '/hall-of-fame',
  '/transparency',
]) {
  assert.ok(
    config.rewrites.some(rule => rule.source === route && rule.destination === '/index.html'),
    'Missing app rewrite: ' + route,
  );
}
// XSS hardening: the page must keep a Content Security Policy that blocks inline
// scripts, and markup must not reintroduce inline event handlers or inline <script>.
const cspMeta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
assert.ok(cspMeta, 'Missing Content Security Policy meta tag');
assert.match(
  cspMeta[1],
  /script-src 'self'(;|$)/,
  'CSP must restrict scripts to same-origin files',
);
assert.doesNotMatch(
  cspMeta[1],
  /script-src[^;]*'unsafe-(inline|eval)'/,
  'CSP must not allow inline or eval scripts',
);
const cspHeader = (config.headers || [])
  .flatMap(rule => rule.headers)
  .find(h => h.key === 'Content-Security-Policy');
assert.ok(
  cspHeader && cspHeader.value.startsWith(cspMeta[1]),
  'vercel.json CSP header must match the meta tag',
);
assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i, 'Inline <script> blocks are blocked by CSP');
for (const file of [
  'index.html',
  ...['catalog', 'impact', 'badges', 'router'].map(n => 'assets/' + n + '.js'),
]) {
  assert.doesNotMatch(
    fs.readFileSync(path.join(root, file), 'utf8'),
    /\son[a-z]+=["\\]/i,
    'Inline event handler in ' + file + ' (use data-action)',
  );
}
console.log('Demo source checks passed: JS syntax, HTML IDs, resources, route rewrites and CSP.');
