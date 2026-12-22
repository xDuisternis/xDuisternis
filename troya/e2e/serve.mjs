// Servidor estático mínimo para dist/ con las cabeceras que necesita SQLite en el navegador.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
export const serve = (root, port) => new Promise((done) => {
  const s = createServer((q, r) => {
    let f = join(root, normalize(decodeURIComponent(q.url.split('?')[0])));
    if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) f = join(root, 'index.html');
    r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'credentialless', 'cache-control': 'no-store' });
    createReadStream(f).pipe(r);
  }).listen(port, '127.0.0.1', () => done(s));
});
