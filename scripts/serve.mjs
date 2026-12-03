import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const formats={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};

export function createServer(base='/') {
  return http.createServer(async(req,res)=>{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    try {
      const url=new URL(req.url,'http://127.0.0.1');
      if(base!=='/'&&url.pathname===base.slice(0,-1)){res.writeHead(308,{Location:base});res.end();return;}
      if(!url.pathname.startsWith(base)){res.writeHead(404);res.end();return;}
      const pathname=decodeURIComponent(url.pathname.slice(base.length));
      const full=path.resolve(root,pathname||'index.html');
      if(!full.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
      const info=await stat(full);
      if(!info.isFile()){res.writeHead(404);res.end();return;}
      res.writeHead(200,{'Content-Type':formats[path.extname(full)]??'application/octet-stream','Content-Length':info.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
      if(req.method==='HEAD'){res.end();return;}
      const stream=createReadStream(full);
      stream.on('error',()=>res.destroy());
      stream.pipe(res);
    } catch {
      if(!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  await stat(path.join(root,'index.html')).catch(()=>{console.error('Run node scripts/build.mjs before starting the game.');process.exit(1);});
  const port=Math.max(0,Number(process.argv[2])||4173);
  const base=process.argv[3]==='pages'?'/MAKAK-DEFENSE/':'/';
  createServer(base).listen(port,'127.0.0.1',()=>console.log('MAKAK DEFENSE · http://127.0.0.1:'+port+base));
}
