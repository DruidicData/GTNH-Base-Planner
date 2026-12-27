// Makes the pictures of the mod's Plan, Details and Tiles galleries from the planner's (docs/img/details and docs/img/choices, WebP, which Java
// can't read) and its two drawings. See README.md beside this.  node tools/pictures/serve.mjs ../Base-Generator
import http from 'node:http';
import { readFile, writeFile, readdir, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 8775, here = fileURLToPath(new URL('.', import.meta.url)), planner = path.resolve(process.argv[2] || '.');
const out = path.join(here, '../../src/main/resources/assets/baseplanner/pictures');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json' };
const list = async () => (await Promise.all(['details', 'choices'].map(async d => (await readdir(path.join(planner, 'docs/img', d))).filter(f => f.endsWith('.webp')).map(f => `${d}/${f.slice(0, -5)}`)))).flat();
http.createServer(async (q, r) => {
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (q.method === 'POST') {
      if (q.headers.origin !== `http://127.0.0.1:${PORT}` || !/^\/(details|choices)\/[\w-]+\.jpg$|^\/(room|building)\.png$/.test(u)) return r.writeHead(403).end();
      const b = []; for await (const c of q) b.push(c);
      await mkdir(path.dirname(path.join(out, u)), { recursive: true }); await writeFile(path.join(out, u), Buffer.concat(b)); return r.end('ok');
    }
    if (u === '/list') return r.writeHead(200, { 'content-type': TYPE['.json'] }).end(JSON.stringify(await list()));
    // pictures the planner no longer has go
    if (u === '/tidy') { const keep = new Set(await list()); let n = 0; for (const d of ['details', 'choices']) for (const f of await readdir(path.join(out, d))) if (!keep.has(`${d}/${f.slice(0, -4)}`)) { await rm(path.join(out, d, f)); n++; } return r.end(String(n)); }
    const f = u === '/' ? path.join(here, 'convert.html') : path.join(planner, u); if (u !== '/' && !f.startsWith(planner + path.sep)) return r.writeHead(403).end();
    const b = await readFile(f);
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b);
  } catch { r.writeHead(404).end(); }
}).listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}/`));
