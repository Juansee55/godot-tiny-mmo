const http=require('http'),fs=require('fs'),path=require('path'),net=require('net');
const root='/app/game/build/web';const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.png':'image/png','.pck':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 if(req.method==='POST'){const up=http.request({host:'127.0.0.1',port:8088,path:req.url,method:'POST',headers:req.headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});up.on('error',()=>{res.writeHead(502);res.end();});req.pipe(up);return;}
 let f=path.join(root,req.url==='/'?'index.html':req.url.split('?')[0]);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'});
 if(f.endsWith('index.html')){let h=d.toString().replace('</body>',`<script>
 document.addEventListener('touchstart',e=>{const t=e.touches[0];const c=document.querySelector('canvas');if(c){c.focus();c.dispatchEvent(new MouseEvent('mousedown',{clientX:t.clientX,clientY:t.clientY,bubbles:true}));}},{passive:true});
 document.addEventListener('touchend',e=>{const t=e.changedTouches[0];const c=document.querySelector('canvas');if(c){c.dispatchEvent(new MouseEvent('mouseup',{clientX:t.clientX,clientY:t.clientY,bubbles:true}));c.dispatchEvent(new MouseEvent('click',{clientX:t.clientX,clientY:t.clientY,bubbles:true}));}},{passive:true});
 </script>
 <div id=kb style='position:fixed;left:8px;bottom:8px;z-index:99;display:flex;gap:6px;flex-wrap:wrap;max-width:96vw'>
 <input id=kbname placeholder='Nombre / chat' style='font-size:16px;padding:10px;border-radius:10px;border:0;min-width:140px'>
 <button id=kbsend style='font-size:16px;padding:10px 14px;border-radius:10px;border:0'>Enviar</button>
 <button data-k=w style='font-size:18px;padding:10px 14px;border-radius:10px;border:0'>▲</button>
 <button data-k=a style='font-size:18px;padding:10px 14px;border-radius:10px;border:0'>◀</button>
 <button data-k=s style='font-size:18px;padding:10px 14px;border-radius:10px;border:0'>▼</button>
 <button data-k=d style='font-size:18px;padding:10px 14px;border-radius:10px;border:0'>▶</button>
 <button data-k=' ' style='font-size:16px;padding:10px 14px;border-radius:10px;border:0'>Saltar</button>
 <button data-k=Enter style='font-size:16px;padding:10px 14px;border-radius:10px;border:0'>Enter</button></div>
 <script>
 const key=(k,t)=>{const c=document.querySelector('canvas');if(c)c.focus();document.dispatchEvent(new KeyboardEvent(t,{key:k,code:k.length===1?'Key'+k.toUpperCase():k,bubbles:true}));};
 document.querySelectorAll('[data-k]').forEach(b=>{b.addEventListener('touchstart',e=>{e.preventDefault();key(b.dataset.k,'keydown');});b.addEventListener('touchend',()=>key(b.dataset.k,'keyup'));b.addEventListener('mousedown',()=>key(b.dataset.k,'keydown'));b.addEventListener('mouseup',()=>key(b.dataset.k,'keyup'));});
 document.getElementById('kbsend').onclick=()=>{const v=document.getElementById('kbname').value;for(const ch of v){key(ch,'keydown');key(ch,'keyup');}key('Enter','keydown');key('Enter','keyup');document.getElementById('kbname').value='';};
 </script></body>`);res.end(h);}else res.end(d);});});
server.on('upgrade',(req,socket,head)=>{const port=req.url.startsWith('/world')?8087:8088;
 const up=net.connect(port,'127.0.0.1',()=>{up.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n`+Object.entries(req.headers).filter(([k])=>k!=='host').map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');if(head.length)up.write(head);socket.pipe(up);up.pipe(socket);});
 up.on('error',()=>socket.destroy());socket.on('error',()=>up.destroy());});
server.listen(process.env.PORT||10000,()=>console.log('proxy ok'));
