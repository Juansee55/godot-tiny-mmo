const http=require('http'),fs=require('fs'),path=require('path'),net=require('net');
const root='/app/game/build/web';const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.png':'image/png','.pck':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 if(req.method==='POST'){const up=http.request({host:'127.0.0.1',port:8088,path:req.url,method:'POST',headers:req.headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});up.on('error',()=>{res.writeHead(502);res.end();});req.pipe(up);return;}
 let f=path.join(root,req.url==='/'?'index.html':req.url.split('?')[0]);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'});
 if(f.endsWith('index.html')){let h=d.toString().replace('</body>',`
</body>`);res.end(h);}else res.end(d);});});
server.on('upgrade',(req,socket,head)=>{const port=req.url.startsWith('/world')?8087:8088;
 const up=net.connect(port,'127.0.0.1',()=>{up.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n`+Object.entries(req.headers).filter(([k])=>k!=='host').map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');if(head.length)up.write(head);socket.pipe(up);up.pipe(socket);});
 up.on('error',()=>socket.destroy());socket.on('error',()=>up.destroy());});
server.listen(process.env.PORT||10000,()=>console.log('proxy ok'));
