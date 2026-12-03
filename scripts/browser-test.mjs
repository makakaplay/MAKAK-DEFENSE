import assert from 'node:assert/strict';
import { mkdir,readFile } from 'node:fs/promises';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { createServer } from './serve.mjs';

async function testBrowser() {
  const local=process.env.MAKAK_PLAYWRIGHT;
  const {chromium}=await import(local?pathToFileURL(local).href:'playwright');
  const artifacts=new URL('../artifacts/',import.meta.url);
  await mkdir(artifacts,{recursive:true});
  const destination=name=>fileURLToPath(new URL(name,artifacts));
  const service=createServer('/MAKAK-DEFENSE/');
  let serveUpdate=false;
  const worker=await readFile(new URL('../dist/sw.js',import.meta.url),'utf8');
  const normal=service.listeners('request')[0];
  service.removeListener('request',normal);
  service.on('request',(request,response)=>{
    if(serveUpdate&&request.url==='/MAKAK-DEFENSE/sw.js'){
      response.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'});
      response.end(worker.replace(/const revision = "([^"]+)";/,'const revision = "$1-update";'));
    } else normal(request,response);
  });
  await new Promise(resolve=>service.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+service.address().port+'/MAKAK-DEFENSE/';
  const edge=process.env.MAKAK_BROWSER;
  const browser=await chromium.launch({executablePath:edge||undefined,headless:true,args:['--disable-gpu']}).catch(error=>{service.close();throw error;});
  const errors=[];
  const attach=page=>{
    page.on('pageerror',err=>errors.push(String(err)));
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    page.on('response',resp=>{if(resp.status()>=400&&resp.url().startsWith(url)) errors.push(String(resp.status())+' '+resp.url());});
  };
  async function noOverflow(page,label) {
    const limits=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
    assert.ok(limits[0]<=limits[1]+1,label+' horizontal overflow '+limits);
  }
  async function snap(page,name) { await page.screenshot({path:destination(name+'.png'),animations:'disabled'}); }
  try {
    const desktop=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await desktop.newPage();
    attach(page);
    const action=(id,key)=>page.locator('[data-action="'+id+'"]'+(key?'[data-id="'+key+'"]':'')).first();
    await page.goto(url);
    await page.locator('h1.game-title').waitFor();
    await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    await noOverflow(page,'desktop home');
    await snap(page,'desktop-home');
    await action('language').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    await action('map').click();
    assert.equal(await page.locator('.world-tab').count(),10);
    await action('world','1').click();
    assert.equal(await page.locator('.level:disabled').count(),20);
    await action('world','0').click();
    await action('level','1').click();
    assert.equal(await page.locator('.pick[aria-pressed=true]').count(),6);
    await action('pick','flower').click();
    assert.equal(await page.locator('.pick[aria-pressed=true]').count(),5);
    await action('pick','flower').click();
    await action('start').click();
    const canvas=page.locator('#battlefield');
    await canvas.waitFor();
    await action('card','thrower').click();
    const area=await canvas.boundingBox();
    const clickCell=(row,col)=>page.mouse.click(area.x+area.width*(.105+(col+.5)*.835/9),area.y+area.height*(.115+(row+.51)*.8/5));
    const starting=Number(await page.locator('#bananas').innerText());
    await clickCell(1,2);
    assert.equal(Number(await page.locator('#bananas').innerText()),starting-90);
    await clickCell(1,3);
    assert.match(await page.locator('#live').innerText(),/cooling/);
    await action('ability').click();
    assert.equal(Number(await page.locator('#bananas').innerText()),starting+20);
    await action('speed').click();
    assert.equal(await action('speed').innerText(),'1.5×');
    await action('card','farmer').click();
    await clickCell(0,0);
    await action('pause').click();
    assert.equal(await page.getByRole('dialog').count(),1);
    await action('resume').click();
    await snap(page,'desktop-battle');
    const fps=await page.evaluate(async()=>{
      let previous=performance.now();
      const intervals=[];
      await new Promise(resolve=>{
        function frame(time) {
          intervals.push(time-previous);previous=time;
          if(intervals.length>=100) resolve();
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      const durations=intervals.slice(1).sort((a,b)=>a-b);
      return {meanFps:1000/(durations.reduce((a,b)=>a+b)/durations.length),p95FrameMs:durations[Math.floor(durations.length*.95)]};
    });
    console.log('Desktop headless rendering '+JSON.stringify(fps));
    await action('pause').click();
    await action('leave').click();
    await action('resume-saved').click();
    await page.getByRole('dialog').waitFor();
    assert.equal(await page.locator('#bananas').innerText(),String(starting-30));
    await action('restart').click();
    assert.equal(Number(await page.locator('#bananas').innerText()),starting);
    await action('pause').click();
    await action('leave').click();

    await desktop.setOffline(true);
    await page.reload();
    await page.getByRole('heading',{name:'MAKAK DEFENSE'}).waitFor();
    await action('continue').click();
    await action('start').click();
    await canvas.waitFor();
    assert.ok(await canvas.evaluate(element=>element.width>200));
    await action('pause').click();
    await action('leave').click();
    await action('settings').click();
    const exported=page.waitForEvent('download');
    await action('export').click();
    const file=await exported;
    assert.equal(file.suggestedFilename(),'makak-defense-save.json');
    await page.locator('#save-file').setInputFiles({
      name:'battle-test.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify({version:1,level:21,coins:140,settings:{language:'en'},stars:{20:2}})),
    });
    await page.locator('#live').getByText('Save imported.').waitFor();
    await action('home').click();
    await action('continue').click();
    assert.match(await page.locator('.brief-banner h2').innerText(),/21/);
    await action('modes').click();
    assert.equal(await page.locator('[data-action=mode]:enabled').count(),8);
    await action('mode','sandbox').click();
    await page.locator('[data-option=sandbox-world]').selectOption('5');
    await page.locator('[data-option=sandbox-waves]').fill('2');
    await page.locator('[data-option=sandbox-bananas]').fill('850');
    await action('start').click();
    assert.equal(await page.locator('#bananas').innerText(),'850');
    assert.match(await page.locator('.battle-brand strong').innerText(),/Frozen/);
    await action('pause').click();
    await action('leave').click();
    await action('modes').click();
    await action('mode','reverse').click();
    await action('start').click();
    await action('card','hyena').click();
    const reverseArea=await canvas.boundingBox();
    await page.mouse.click(reverseArea.x+reverseArea.width*.6,reverseArea.y+reverseArea.height*.35);
    assert.equal(await page.locator('#bananas').innerText(),'235');
    await desktop.setOffline(false);
    serveUpdate=true;
    await page.evaluate(async()=>{ await (await navigator.serviceWorker.ready).update(); });
    await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.ready).waiting));
    await page.close();
    const updated=await desktop.newPage();
    attach(updated);
    await updated.goto(url);
    await updated.waitForFunction(async()=>{
      const keys=(await caches.keys()).filter(key=>key.startsWith('makak-defense:'));
      return navigator.serviceWorker.controller&&keys.length===1&&keys[0].endsWith('-update');
    });
    assert.equal(await updated.locator('html').getAttribute('lang'),'en');
    await desktop.setOffline(true);
    await updated.reload();
    await updated.locator('[data-action=continue]').first().click();
    assert.match(await updated.locator('.brief-banner h2').innerText(),/21/);
    await desktop.close();
    serveUpdate=false;

    for(const [name,width,height] of [['phone-portrait',390,844],['phone-landscape',844,390],['tablet',820,1180],['multitasking',430,770]]) {
      const context=await browser.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:1});
      const device=await context.newPage();
      attach(device);
      await device.goto(url);
      await device.locator('h1.game-title').waitFor();
      await noOverflow(device,name+' home');
      if(name==='phone-portrait') await snap(device,name+'-home');
      await device.locator('[data-action=continue]').tap();
      await device.locator('[data-action=start]').tap();
      const field=await device.locator('#battlefield').boundingBox();
      assert.ok(field.width>250&&field.height>150, name+' field dimensions');
      await device.locator('[data-action=card][data-id=farmer]').tap();
      await device.touchscreen.tap(field.x+field.width*.2,field.y+field.height*.2);
      assert.equal(await device.locator('#bananas').innerText(),'250');
      await noOverflow(device,name+' battle');
      await snap(device,name+'-battle');
      await context.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Browser passed: desktop flow, language, deck, placement, cooldown, ability, pause, restart, checkpoint, offline, Service Worker update, save export/import, sandbox, reverse and 4 touch viewports.');
  } finally {await browser.close();await new Promise(resolve=>service.close(resolve));}
}

await testBrowser();
