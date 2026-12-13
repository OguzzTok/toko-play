import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const lan = process.argv.includes('--lan');
const listenHost = lan ? '0.0.0.0' : '127.0.0.1';
const port = Number(process.argv.find(arg => /^\d+$/.test(arg)) || 8080);

const server = createServer(async (request, response) => {
  try {
    const location = new URL(request.url, 'http://localhost');
    const path = decodeURIComponent(location.pathname);
    const asset = resolve(root, `.${path === '/' ? '/index.html' : path}`);
    if (!asset.startsWith(`${root}${sep}`) || !mime[extname(asset)] || !(await stat(asset)).isFile()) throw new Error('Not found');
    response.writeHead(200, { 'Content-Type': mime[extname(asset)], 'Cache-Control': 'no-store' });
    createReadStream(asset).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Sayfa bulunamadı.');
  }
});

server.listen(port, listenHost, () => {
  console.log(`TOKO PLAY http://127.0.0.1:${port}`);
  if (lan) for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) console.log(`Yerel ağ http://${address.address}:${port}`);
    }
  }
});
