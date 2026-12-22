// Static checks that run with Node only, no dependencies or credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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
const photos = [...(html + demoData).matchAll(/\/assets\/photos\/[a-z]+\.webp/g)].map(m => m[0]);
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
// One rewrite sends every page address to index.html, so a page added to router.js needs
// no change in vercel.json. Files (anything in /assets/ or with a dot) are left alone.
assert.equal(config.rewrites.length, 1, 'Expected a single app rewrite');
assert.equal(config.rewrites[0].destination, '/index.html');
const rewritten = new RegExp('^' + config.rewrites[0].source + '$');
const routerSource = fs.readFileSync(path.join(root, 'assets/router.js'), 'utf8');
const routes = [...routerSource.matchAll(/^  '(\/[a-z/-]*)':/gm)].map(match => match[1]);
assert.ok(routes.length >= 15, 'Expected to find the page addresses in router.js');
for (const route of [...routes, '/dogs/luna', '/dogs/', '/new-page'])
  assert.match(route, rewritten, 'Page address not sent to index.html');
for (const file of ['/assets/router.js', '/assets/missing', '/README.md', '/.git/config'])
  assert.doesNotMatch(file, rewritten, 'File address must not be sent to index.html');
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
// Every visible text needs a Georgian and a Russian version. Collect the English text
// from the page, from tr('…') and msg('…') in the code, and from the example data.
const read = name => fs.readFileSync(path.join(root, 'assets', name + '.js'), 'utf8');
const english = new Set();
const addPageText = text => {
  const trimmed = text.replace(/^[\s←📷·]+|[\s→·]+$/gu, '');
  if (/\p{L}/u.test(trimmed)) english.add(trimmed);
};
const body = html.slice(html.indexOf('<body>'));
body
  .replace(/<(\w+)\b[^>]*\btranslate="no"[^>]*>[\s\S]*?<\/\1>/g, '<br>')
  .split(/<[^>]+>/)
  .forEach(addPageText);
for (const match of body.matchAll(/\b(?:aria-label|alt|placeholder)="([^"]+)"/g))
  addPageText(match[1]);
for (const name of ['router', 'catalog', 'impact', 'badges'])
  for (const match of read(name).matchAll(/\b(?:tr|msg)\(\s*'([^']+)'/g)) english.add(match[1]);
const data = vm.runInNewContext(
  read('demo-store') +
    read('demo-data') +
    ';({ demoAccounts, needs, fame, dogConfig, milestoneNames, stages, seedEvents })',
);
const addData = (...texts) => texts.filter(text => /\p{L}/u.test(text)).forEach(t => english.add(t));
for (const a of Object.values(data.demoAccounts)) addData(a.name, a.label);
for (const n of data.needs) addData(n.name, n.desc, n.gel, n.unit);
for (const f of Object.values(data.fame)) addData(f.title, f.desc, ...f.highlight, ...f.rows.flat());
for (const d of Object.values(data.dogConfig)) addData(d.name, d.bio);
for (const e of data.seedEvents) addData(e.title, e.note);
addData(...data.milestoneNames, ...data.stages);
const placeholders = text => [...new Set(text.match(/\{\w+\}/g) || [])].sort().join();
for (const [file, variable, forms] of [
  ['lang-ka', 'langKa', 1],
  ['lang-ru', 'langRu', 3],
]) {
  const table = vm.runInNewContext(read(file) + ';' + variable);
  const missing = [...english].filter(text => !Object.hasOwn(table, text));
  assert.deepEqual(missing, [], 'Missing translations in assets/' + file + '.js');
  const unused = Object.keys(table).filter(text => !english.has(text));
  assert.deepEqual(unused, [], 'Unused translations in assets/' + file + '.js');
  for (const [text, translated] of Object.entries(table)) {
    assert.ok(translated.trim(), file + ' has an empty translation: ' + text);
    assert.equal(placeholders(translated), placeholders(text), file + ' placeholders: ' + text);
    assert.equal(
      translated.split('|').length,
      text.includes('|') ? forms : 1,
      file + ' number forms: ' + text,
    );
  }
}
console.log(
  'Demo source checks passed: JS syntax, HTML IDs, resources, route rewrites, CSP and translations.',
);
