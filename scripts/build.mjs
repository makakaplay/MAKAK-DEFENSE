import { cp,mkdir,readFile,readdir,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

async function build() {
  const root=fileURLToPath(new URL('../',import.meta.url));
  const dist=path.join(root,'dist');
  await mkdir(dist,{recursive:true});
  for(const entry of ['index.html','styles.css','manifest.webmanifest','assets','src']) {
    await cp(path.join(root,entry),path.join(dist,entry),{recursive:true});
  }
  await writeFile(path.join(dist,'.nojekyll'),'');
  async function crawl(dir) {
    const list=await readdir(path.join(root,dir),{withFileTypes:true});
    const names=await Promise.all(list.map(item=>item.isDirectory()?crawl(dir+'/'+item.name):dir+'/'+item.name));
    return names.flat();
  }
  const offline=['index.html','styles.css','manifest.webmanifest',...await crawl('assets'),...await crawl('src')].sort();
  const hash=createHash('sha256');
  const template=await readFile(path.join(root,'scripts/service-worker.js'),'utf8');
  hash.update(template);
  for(const file of offline) hash.update(file).update(await readFile(path.join(root,file)));
  const revision=hash.digest('hex').slice(0,14);
  const worker=template.replace('/*REVISION*/',JSON.stringify(revision)).replace('/*ASSETS*/',JSON.stringify(offline));
  await writeFile(path.join(dist,'sw.js'),worker);
  console.log('Built '+offline.length+' offline resources, revision '+revision);
}

await build();
