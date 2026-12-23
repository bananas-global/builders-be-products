// Static server with live reload, no dependencies. Local preview only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), port = +process.env.PORT || 4173, open = new Set();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const client = `<script>{let lost=false;const s=new EventSource('/__live');s.onmessage=()=>location.reload();s.onerror=()=>lost=true;s.onopen=()=>lost&&location.reload()}</script>`;

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  if (url === '/__live') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(':\n\n');
    open.add(res); req.on('close', () => open.delete(res)); return;
  }
  const file = path.join(root, url === '/' ? 'index-motion.html' : url), rel = path.relative(root, file);
  if (rel.split(path.sep).some(p => p.startsWith('.'))) { res.writeHead(404).end('Not found'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end('Not found'); return; }
    const ext = path.extname(file), type = types[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type + (/text|svg/.test(type) ? '; charset=utf-8' : ''), 'Cache-Control': 'no-store' });
    res.end(ext === '.html' ? data + client : data);
  });
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));

let wait;
fs.watch(root, { recursive: true }, (_, name) => {
  if (!name || name.split(path.sep).some(p => p.startsWith('.'))) return;
  clearTimeout(wait); wait = setTimeout(() => { console.log('reload', name); for (const r of open) r.write('data: 1\n\n'); }, 80);
});
