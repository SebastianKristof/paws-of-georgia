// Static checks that run with Node only, no dependencies or credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML IDs');
const resources = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="(\/assets\/[^"]+)"/g)]
  .map(match => match[1]);
assert.ok(resources.length >= 6, 'Expected modular scripts and stylesheet');
for (const resource of resources) {
  assert.ok(fs.existsSync(path.join(root, resource)), 'Missing resource: ' + resource);
}
for (const dir of ['assets', 'scripts', 'tests']) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (/\.(?:js|cjs)$/.test(name)) execFileSync(process.execPath, ['--check', path.join(root, dir, name)], { stdio: 'inherit' });
  }
}
const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
for (const route of ['/dogs/:dog', '/members/:page', '/members', '/give', '/dogs', '/fundraise', '/hall-of-fame', '/transparency']) {
  assert.ok(config.rewrites.some(rule => rule.source === route && rule.destination === '/index.html'), 'Missing app rewrite: ' + route);
}
console.log('Demo source checks passed: JS syntax, HTML IDs, resources and route rewrites.');
