const assert = require('node:assert/strict');
const { createServer } = require('../scripts/serve-demo.cjs');

async function main() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    for (const route of [
      '/',
      '/give',
      '/dogs',
      '/dogs/luna?view=supporters',
      '/members',
      '/members/impact',
      '/members/badges',
      '/members/caregiver?dog=milo',
      '/hall-of-fame/',
      '/needs',
      '/no-such-page',
    ]) {
      const response = await fetch(base + route);
      assert.equal(response.status, 200, route);
      assert.match(await response.text(), /Paws of Georgia/, route);
    }
    for (const file of [
      '/assets/styles.css',
      '/assets/router.js',
      '/assets/badges.js',
      '/assets/i18n.js',
      '/assets/lang-ka.js',
      '/assets/lang-ru.js',
    ]) {
      const response = await fetch(base + file);
      assert.equal(response.status, 200, file);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    }
    for (const name of ['hero', 'luna', 'milo', 'sunny']) {
      const response = await fetch(base + '/assets/photos/' + name + '.webp');
      assert.equal(response.status, 200, name);
      assert.equal(response.headers.get('content-type'), 'image/webp');
    }
    for (const forbidden of [
      '/.git/config',
      '/.env',
      '/README.md',
      '/assets/invalid.js',
      '/assets/%2e%2e/.git/config',
    ]) {
      assert.equal((await fetch(base + forbidden)).status, 404, forbidden);
    }
    assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
    const head = await fetch(base + '/', { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
    console.log('Local server checks passed: deep links, resources and private-file exclusion.');
  } finally {
    server.closeAllConnections?.();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
