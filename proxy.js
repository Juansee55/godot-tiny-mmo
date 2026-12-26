// Single public port for Northflank: serves the Godot web client and
// proxies gateway HTTP POSTs + world/gateway WebSocket upgrades to the
// three Godot servers running inside the same container.
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');

const root = process.env.WEB_ROOT || '/app/game/build/web';
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.pck': 'application/octet-stream',
};

function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
    s.setTimeout(1500);
    s.on('connect', () => { s.destroy(); resolve(true); });
    s.on('error', () => resolve(false));
    s.on('timeout', () => { s.destroy(); resolve(false); });
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = req.url.split('?')[0];

  if (urlPath === '/health') {
    const [world, gateway] = await Promise.all([portOpen(8087), portOpen(8088)]);
    const ok = world && gateway;
    res.writeHead(ok ? 200 : 503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok, world, gateway }));
    return;
  }

  if (req.method === 'POST') {
    const up = http.request(
      { host: '127.0.0.1', port: 8088, path: req.url, method: 'POST', headers: req.headers },
      (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }
    );
    up.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(up);
    return;
  }

  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) {
    res.writeHead(403); res.end(); return;
  }
  fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    });
    if (file.endsWith('index.html')) {
      const h = d.toString().replace('</body>', `
<button id=kbbtn style='position:fixed;right:10px;bottom:10px;z-index:99;font-size:22px;padding:12px 16px;border-radius:14px;border:0;background:rgba(20,20,30,.85);color:#fff'>⌨️</button>
 <input id=kbin autocomplete=off style='position:fixed;left:-9999px;top:0;font-size:16px'>
 <script>
 const kbin=document.getElementById('kbin');
 document.getElementById('kbbtn').addEventListener('click',()=>{kbin.value='';kbin.focus();});
 kbin.addEventListener('input',()=>{const v=kbin.value;if(!v)return;const ch=v[v.length-1];
  document.dispatchEvent(new KeyboardEvent('keydown',{key:ch,code:'Key'+ch.toUpperCase(),bubbles:true}));
  document.dispatchEvent(new KeyboardEvent('keyup',{key:ch,bubbles:true}));});
 kbin.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Backspace'){document.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,code:e.key,bubbles:true}));}});
 window.addEventListener('blur',()=>{for(const k of ['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])document.dispatchEvent(new KeyboardEvent('keyup',{key:k,bubbles:true}));});
 </script></body>`);
      res.end(h);
    } else {
      res.end(d);
    }
  });
});

server.on('upgrade', (req, socket, head) => {
  const port = req.url.startsWith('/world') ? 8087 : 8088;
  const up = net.connect(port, '127.0.0.1', () => {
    up.write(
      `GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n` +
      Object.entries(req.headers)
        .filter(([k]) => k !== 'host')
        .map(([k, v]) => `${k}: ${v}`)
        .join('\r\n') +
      '\r\n\r\n'
    );
    if (head.length) up.write(head);
    socket.pipe(up);
    up.pipe(socket);
  });
  up.on('error', () => socket.destroy());
  socket.on('error', () => up.destroy());
});

const port = process.env.PORT || 10000;
server.listen(port, '0.0.0.0', () => console.log(`proxy ok on ${port}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
