// Dependency-free, loopback-only server for developing the synthetic-data demo.
// Intentionally serve only app routes and explicit bundled assets (no repo files).
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const files = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/assets/styles.css', 'text/css; charset=utf-8'],
  ...[
    'demo-store',
    'lang-ka',
    'lang-ru',
    'i18n',
    'demo-data',
    'catalog',
    'impact',
    'badges',
    'router',
  ].map(name => ['/assets/' + name + '.js', 'text/javascript; charset=utf-8']),
  ...['hero', 'luna', 'milo', 'sunny'].map(name => [
    '/assets/photos/' + name + '.jpg',
    'image/jpeg',
  ]),
]);
const routeConfig = require('../vercel.json');
const routePatterns = routeConfig.rewrites
  .filter(rule => rule.destination === '/index.html')
  .map(rule => new RegExp('^' + rule.source.replace(/:[A-Za-z]+/g, '[A-Za-z0-9_-]+') + '/?$'));

function createServer() {
  return http.createServer(async (req, res) => {
    const finish = (status, text) => {
      res.writeHead(status, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : text);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      return finish(405, 'Method not allowed');
    }
    try {
      const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
      const file =
        pathname === '/' || routePatterns.some(pattern => pattern.test(pathname))
          ? '/index.html'
          : pathname;
      if (!files.has(file)) return finish(404, 'Not found');
      const body = await fs.readFile(path.join(root, file));
      res.writeHead(200, {
        'Content-Type': files.get(file),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Length': body.byteLength,
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      return finish(500, 'Unable to serve demo');
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT must be an integer between 1 and 65535.');
    process.exitCode = 1;
  } else {
    createServer().listen(port, '127.0.0.1', () =>
      console.log('Paws of Georgia demo: http://127.0.0.1:' + port),
    );
  }
}
module.exports = { createServer };
