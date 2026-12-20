import { execFile } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const lan = process.argv.includes('--lan');
const play = process.argv.includes('--play');
const local = Object.entries(networkInterfaces()).filter(([name]) => /^en[0-9]+$/.test(name))
  .flatMap(([, list]) => list).find(item => item.family === 'IPv4' && !item.internal &&
    /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(item.address));
const listenHost = play && local ? local.address : lan ? '0.0.0.0' : '127.0.0.1';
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
  const url = `http://${lan ? '127.0.0.1' : listenHost}:${server.address().port}`;
  console.log('TOKO PLAY', url);
  if (play) {
    console.log(local ? 'Telefonları aynı ağa bağla ve odanın QR kodunu okut.' : 'Yerel ağ bulunamadı. Telefonla katılmak için Wi-Fi bağlantını kontrol et ve tekrar aç.');
    console.log('Oynarken bu pencereyi açık tut. Kapatmak için Ctrl+C.');
    if (process.platform === 'darwin') execFile('/usr/bin/open', [url]);
  }
  if (lan) for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) console.log(`Yerel ağ http://${address.address}:${port}`);
    }
  }
});
