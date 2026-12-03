import { VERSION,buildings,bossIds,commanders,defenders,enemies,enemyIds,makeLevel,modes,trials,weatherRules,worlds } from './content.js';
import { Battle,battleSnapshot,restoreBattle,tickFrame } from './engine.js';
import { achievements,award,createSave,importSave,loadSave,nextCampaign,storeSave } from './save.js';
import { artFrame,buildingFrame,worldPath } from './art.js';
import { defenderUnlocked,research,previewMastery,rankEffect,villageBenefits } from './progression.js';
import { bossTactics,chapterEnds } from './operations.js';
import { fieldLesson } from './tutorial.js';
import { ArenaRenderer } from './render.js';
import { GameAudio } from './audio.js';
import { createViews } from './views.js';
import { bossWarnings,combos,effects,failures,traits,weaknesses } from './copy.js';

function bootstrap() {
  const app=document.querySelector('#app');
  const live=document.querySelector('#live');
  const overlay=document.createElement('div'),toast=document.createElement('div');
  overlay.id='overlay';
  toast.className='toast';
  toast.setAttribute('aria-hidden','true');
  app.after(overlay,toast);

  let storage;
  try {storage=localStorage;} catch {}
  let profile=loadSave(storage);
  let page='home', world=Math.floor((nextCampaign(profile)-1)/20), catalog='defenders';
  let briefing=null, picks=[], commander=profile.commander, sandbox={};
  let bossRun=false,bossSequence=[];
  let battle=null,renderer=null,ui=null,selected=null,cursor=null,salvaging=false,speed=1;
  let previousFrame=performance.now(),hudAfter=0,frame={accumulator:0},visibleClock=0;
  let paused=false, modal='',dialogOrigin=null,result=null,announcementUntil=0,toastTimer=0;
  let installPrompt=null,tutorialSkipped=false,shownLesson=null;
  const audio=new GameAudio(profile.settings);
  const t=(ru,en)=>profile.settings.language==='ru'?ru:en;
  const n=pair=>pair?.[t(0,1)]??'';
  const views=createViews({t,n,s:()=>profile,artFrame,buildingFrame,worldPath,VERSION,worlds,defenders,enemies,enemyIds,bossIds,commanders,modes,buildings,weatherRules,trials,traits,weaknesses,combos,effects,achievements,nextCampaign,defenderUnlocked,research,previewMastery,rankEffect,villageBenefits,bossTactics});
  const checkpointKey='makak.battle.v1';
  const checkpointVersion=1;
  let checkpoint=readCheckpoint();

  function readCheckpoint(){
    try {
      const value=JSON.parse(storage.getItem(checkpointKey));
      const compatible=value?.version===checkpointVersion||value?.version==='0.9.0-beta.1';
      return compatible&&value?.battle?.status==='running'?value:null;
    } catch {return null;}
  }

  function recordBattle() {
    if(!battle || battle.status!=='running') return;
    try {
      checkpoint={version:checkpointVersion,battle:battleSnapshot(battle),speed, selected, bossSequence, bossRun, tutorialSkipped};
      storage.setItem(checkpointKey,JSON.stringify(checkpoint));
    } catch {}
  }

  function discardCheckpoint() {
    checkpoint=null;
    try {storage.removeItem(checkpointKey);} catch {}
  }

  function note(message) {
    toast.textContent=message;
    live.textContent=message;
    window.clearTimeout(toastTimer);
    toastTimer=window.setTimeout(()=>{toast.textContent='';},2900);
  }

  function persist() {
    if(!storeSave(storage,profile)) note(t('Хранилище недоступно. Экспортируйте сохранение.','Storage is unavailable. Export your save to keep it.'));
  }

  function clearDialog() {
    overlay.replaceChildren();
    modal='';
    if(dialogOrigin?.isConnected) dialogOrigin.focus({preventScroll:true});
    dialogOrigin=null;
  }

  function showDialog(kind,details) {
    if(!modal) dialogOrigin=document.activeElement;
    modal=kind;
    overlay.innerHTML=views.dialog(kind,details);
    overlay.querySelector('button')?.focus({preventScroll:true});
  }

  function render() {
    document.documentElement.lang=profile.settings.language;
    document.body.classList.toggle('battling',page==='battle');
    if(page==='battle') {
      app.innerHTML=views.battlePage(battle,selected,speed);
      bindArena();
      return;
    }
    const screens={
      home:()=>views.home(Boolean(checkpoint)),
      map:()=>views.map(world),
      briefing:()=>views.briefing(briefing,picks,commander,sandbox,bossRun),
      modes:views.modeScreen, settlement:views.settlement, upgrades:views.upgrades,
      codex:()=>views.codex(catalog), profile:()=>views.profile(), achievements:()=>views.profile(true),
      settings:()=>views.settings(installPrompt), about:views.about
    };
    app.innerHTML=views.header(page)+screens[page]()+views.footer();
  }

  function nav(target,{scroll=true}={}) {
    clearDialog();
    page=target;
    render();
    if(scroll) window.scrollTo(0,0);
  }

  function refreshAt(identifier,id) {
    render();
    if(identifier) {
      const item=[...app.querySelectorAll('[data-action],[data-option]')].find(el=>
        (el.dataset.action===identifier&&el.dataset.id===id)||el.dataset.option===identifier);
      item?.focus({preventScroll:true});
    }
  }

  function setBriefing(number,mode='campaign',options={}) {
    if(mode!=='boss') bossRun=false;
    const trial=mode==='challenge'?options.trial??trials[(number-1)%trials.length][0]:undefined;
    briefing=makeLevel(number,mode,mode==='sandbox'?sandbox:{trial});
    commander=profile.commander;
    picks=[...profile.deck].filter(id=>briefing.trial!=='nature'||!defenders[id].metal);
    if(!picks.length) picks=['thrower'];
    if(mode==='random') draft();
    nav('briefing');
  }

  function draft() {
    const pool=Object.values(defenders).filter(d=>defenderUnlocked(profile,d.id));
    for(let i=pool.length-1;i>0;i--) {
      const where=Math.floor(Math.random()*(i+1));
      [pool[i],pool[where]]=[pool[where],pool[i]];
    }
    picks=pool.slice(0,6).map(unit=>unit.id);
  }

  function openMode(id) {
    const mode=modes.find(m=>m.id===id);
    if(!mode||mode.unlock>profile.unlocked&&id!=='boss') return;
    const current=nextCampaign(profile);
    if(id==='campaign') {world=Math.floor((current-1)/20);nav('map');return;}
    if(id==='reverse') {setBriefing(1,id);return;}
    if(id==='sandbox') {sandbox={};setBriefing(Math.min(current,19),id);return;}
    if(id==='boss'){
      const cleared=worlds.filter((_,index)=>profile.stars[(index+1)*20]);
      if(!cleared.length) return;
      setBriefing((cleared[0].id+1)*20,id);
      return;
    }
    setBriefing(current,id);
  }

  function prepareBattle() {
    if(briefing.mode==='sandbox'){
      const formValues=Object.fromEntries([...app.querySelectorAll('[data-option]')].map(e=>[e.dataset.option,e.value]));
      sandbox.bananas=Number(formValues['sandbox-bananas']);
      sandbox.waves=Number(formValues['sandbox-waves']);
      briefing=makeLevel(briefing.number,'sandbox',sandbox);
    }
    if(briefing.mode==='boss') {
      bossSequence=bossRun?worlds.map(w=>(w.id+1)*20).filter(n=>n>briefing.number&&profile.stars[n]):[];
    } else bossSequence=[];
    if(briefing.mode==='campaign'||briefing.mode==='hardcore') {
      profile.deck=[...picks];
      profile.commander=commander;
      persist();
    }
    begin(new Battle(briefing,picks,{commander,upgrades:profile.upgrades,buildings:profile.buildings}));
  }

  function begin(next,returning=false) {
    renderer?.destroy();
    battle=next;
    paused=false;
    result=null;
    salvaging=false;
    selected=returning&&next.deck.includes(selected)?selected:null;
    cursor=null;

    frame.accumulator=0;
    hudAfter=0;
    announcementUntil=0;
    if(!returning) {speed=1;tutorialSkipped=false;}
    shownLesson=null;
    nav('battle');
    recordBattle();
  }

  function bindArena() {
    const $=selector=>app.querySelector(selector);
    const canvas=$('#battlefield');
    renderer=new ArenaRenderer(canvas,battle.level,profile.settings.quality);
    ui={canvas,bananas:$('#bananas'),meter:$('#wave-meter'),wave:$('#wave-progress'),integrity:$('#integrity'),
      banner:$('#battle-announcement'),tip:$('#battle-tip'),skip:$('.tutorial-skip'),cards:[...app.querySelectorAll('.deck .pick')],ability:$('#ability'),
      speed:$('#battle-speed'),salvage:$('#salvage'),bossbar:$('#bossbar'),bossName:$('#boss-name'),bossHp:$('#boss-hp'),bossPhase:$('#boss-phase')};
    const target=ev=>{
      const rect=canvas.getBoundingClientRect();
      return renderer.hit(ev.clientX-rect.left,ev.clientY-rect.top,battle);
    };
    canvas.addEventListener('pointermove',ev=>{
      if(paused||ev.pointerType==='touch') return;
      hoverCell(target(ev));
    });
    canvas.addEventListener('pointerleave',()=>{cursor=null;});
    canvas.addEventListener('pointerdown',ev=>{
      if(ev.button!==0||paused||modal||battle.status!=='running') return;
      ev.preventDefault();
      audio.unlock();
      actOnTile(target(ev));
    });
    canvas.addEventListener('keydown',ev=>{
      if(paused||modal) return;
      const movement={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[ev.key];
      if(movement){
        ev.preventDefault();
        const pos=cursor??{row:0,col:0};
        const row=Math.min(battle.level.rows-1,Math.max(0,pos.row+movement[0]));
        const col=Math.min(battle.level.cols-1,Math.max(0,pos.col+movement[1]));
        hoverCell({row,col});
      } else if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();actOnTile(cursor??{row:0,col:0});}
    });
    ui.defaultTip=ui.tip.textContent;
    updateHud();
  }

  function hoverCell(where) {
    if(!where||where.row===undefined) {cursor=null;return;}
    const {row,col}=where;
    const valid=battle.reverse?Boolean(selected):salvaging?Boolean(battle.grid[row][col]||battle.terrain[row][col]==='rubble'):selected?battle.canPlace(selected,row,col)==='ok':true;
    cursor={row,col,valid};
  }

  function actOnTile(where) {
    if(!where) return;
    if(where.drop) {battle.collect(where.drop);recordBattle();return;}
    hoverCell(where);
    if(salvaging){
      if(!battle.remove(where.row,where.col)) note(t('Нечего разобрать или клетку нужно защитить.','There is nothing to salvage, or this tile must be protected.'));
      else recordBattle();
      return;
    }
    if(!selected){
      note(battle.reverse?t('Сначала выберите захватчика.','Choose a raider first.'):t('Сначала выберите карточку защитника.','Choose a defender card first.'));
      return;
    }
    const state=battle.reverse?battle.summon(selected,where.row):battle.place(selected,where.row,where.col);
    if(state!=='ok') note(n(failures[state]));
    else { if(profile.settings.vibration) navigator.vibrate?.(18); recordBattle(); }
    updateHud();
  }

  function choose(id) {
    if(!ui) return;
    selected=selected===id?null:id;
    salvaging=false;
    if(cursor) hoverCell(cursor);
    updateHud();
  }

  function announce(message,seconds=2.6) {
    if(!ui) return;
    ui.banner.textContent=message;
    announcementUntil=performance.now()+seconds*1000;
  }

  function updateLesson() {
    const lesson=!tutorialSkipped&&profile.settings.hints?fieldLesson(battle,selected):null;
    const reserve=battle.level.actionLimit
      ? t('Осталось размещений','Placements left')+' · '+Math.max(0,battle.level.actionLimit-battle.actions)
      : '';
    const display=lesson?n(lesson.text):reserve||ui.defaultTip;
    if(ui.tip.textContent!==display) ui.tip.textContent=display;
    ui.tip.parentElement.classList.toggle('active-lesson',Boolean(lesson));
    if(ui.skip) ui.skip.hidden=!lesson;
    if(lesson?.id!==shownLesson){
      shownLesson=lesson?.id;
      if(lesson) live.textContent=n(lesson.text);
    }
    for(const card of ui.cards) card.classList.toggle('lesson-target',lesson?.target===card.dataset.id);
    ui.ability?.classList.toggle('lesson-target',lesson?.target==='commander');
  }

  function updateHud() {
    if(!ui||!battle) return;
    updateLesson();
    const text=(element,value)=>{
      const str=String(value);
      if(element.textContent!==str) element.textContent=str;
    };
    text(ui.bananas,battle.bananas);
    const total=battle.level.waves.length;
    const wave=battle.reverse?Math.max(0,Math.ceil(145-battle.time))+t(' с',' s'):battle.level.mode==='survival'?battle.wave+' / ∞':battle.wave+' / '+total;
    text(ui.wave,wave);
    const next=battle.level.waves[battle.wave]?.at;
    const previous=battle.level.waves[battle.wave-1]?.at??0;
    ui.meter.value=battle.reverse?Math.min(1,battle.time/145):next?Math.max(0,Math.min(1,(battle.time-previous)/(next-previous))):1;
    text(ui.integrity,battle.integrity+'/'+battle.maxIntegrity);
    text(ui.speed,speed+'×');
    ui.salvage?.setAttribute('aria-pressed',String(salvaging));
    const cards=battle.reverse?battle.summonCooldowns:battle.cooldowns;
    for(const card of ui.cards) {
      const id=card.dataset.id;
      const remaining=Math.max(0,(cards[id]??0)-battle.time);
      const cost=battle.reverse?battle.summonCost(id):defenders[id].cost;
      card.classList.toggle('unaffordable',cost>battle.bananas||remaining>0);
      card.setAttribute('aria-pressed',String(id===selected));
      const timer=card.querySelector('.card-timer');
      timer.classList.toggle('visible',remaining>.04);
      if(remaining>.04) text(timer,Math.ceil(remaining));
    }
    if(ui.ability) {
      const rest=Math.max(0,battle.abilityAt-battle.time);
      text(ui.ability,n(battle.commander.name)+(rest>.02?' · '+Math.ceil(rest):''));
      ui.ability.disabled=rest>.02;
    }
    const boss=battle.enemies.find(unit=>unit.spec.boss);
    ui.bossbar.hidden=!boss;
    if(boss){
      text(ui.bossName,n(boss.spec.name));
      text(ui.bossPhase,t('Фаза','Phase')+' '+boss.phase+'/3');
      ui.bossHp.value=Math.max(0,boss.hp/boss.maxHp);
    }
    if(announcementUntil&&performance.now()>announcementUntil){
      ui.banner.textContent='';
      announcementUntil=0;
    }
  }

  function applyEvents() {
    if(!battle.events.length) return;
    const events=battle.events.splice(0,battle.events.length);
    renderer.feed(events);
    for(const e of events) {
      audio.effect(e.type==='wave'&&e.final?'final':e.type,e.kind);
      if(e.type==='wave') announce(e.final?t('Финальная волна!','Final wave!'):t('Волна','Wave')+' '+e.wave);
      else if(e.type==='guard') announce(t('Сработал защитный заслон.','A last-line guard deployed.'));
      else if(e.type==='bossArrival') announce(n(e.enemy.spec.name)+' · '+t('Босс на поле','Boss approaching'));
      else if(e.type==='boss') announce(n(bossWarnings[e.power]),2.5);
      else if(e.type==='combo') announce(n({shatter:['Раскол!','Shatter!'],spores:['Взрыв спор!','Spore burst!'],ignite:['Горящий кокос!','Flaming coconut!']}[e.combo]),1.2);
      else if(e.type==='breach') announce(t('Прорыв!','Breach!'));
      if((e.type==='guard'||e.type==='explode'&&e.heavy)&&profile.settings.vibration) navigator.vibrate?.([26,23,26]);
    }
  }

  function finish() {
    if(result||battle.status==='running') return;
    discardCheckpoint();
    const badges=achievements(profile).filter(x=>x.done).length;
    const before=profile.unlocked;
    const earned=award(profile,battle,battle.level.number,battle.level.mode);
    persist();
    const won=battle.status==='won';
    const chapter=won&&battle.level.boss&&battle.level.mode==='campaign'?chapterEnds[battle.level.world]:null;
    result={won,earned,kills:battle.kills,wave:battle.wave,chapter,reverse:battle.reverse,survival:battle.level.mode==='survival',
      next:won&&((battle.level.mode==='campaign'&&battle.level.number<200)||(battle.level.mode==='boss'&&bossSequence.length>0))};
    const after=achievements(profile).filter(x=>x.done).length;
    if(after>badges) {audio.effect('achievement');note(t('Открыто достижение!','Achievement unlocked!'));}
    else if(profile.unlocked>before) audio.effect('unlock');
    audio.effect(won?'win':'loss');
    showDialog('result',result);
  }

  function step(now) {
    const delta=Math.min(.09,Math.max(0,(now-previousFrame)/1000));
    previousFrame=now;
    if(!document.hidden) {
      if(page==='battle'&&battle&&renderer) {
        if(!paused&&battle.status==='running') {
          visibleClock+=delta;
          frame.accumulator+=delta*speed;
          frame.accumulator=tickFrame(battle,frame);
          applyEvents();
          if(battle.status!=='running') finish();
        } else frame.accumulator=0;
        renderer.draw(battle,cursor,paused?0:delta,visibleClock);
        if(now>hudAfter){hudAfter=now+95;updateHud();}
        if(!paused&&battle.status==='running') audio.music(battle.level.world,battle.enemies.some(e=>e.spec.boss));
      } else audio.music();
    }
    requestAnimationFrame(step);
  }

  function pause() {
    if(paused||!battle||battle.status!=='running') return;
    paused=true;
    recordBattle();
    showDialog('pause');
  }

  function leave() {
    if(battle?.status==='running') recordBattle();
    renderer?.destroy();
    renderer=null;
    battle=null;
    ui=null;
    paused=false;
    nav('home');
  }

  function restoreCheckpoint() {
    if(!checkpoint) return;
    const pending=checkpoint;
    try {
      const restored=restoreBattle(pending.battle);
      briefing=restored.level;
      picks=[...restored.deck];
      commander=restored.commander.id;
      const chain=Array.isArray(pending.bossSequence)?pending.bossSequence:[];
      bossSequence=chain.filter(value=>Number.isInteger(value)&&value>=20&&value<=200&&value%20===0);
      bossRun=Boolean(pending.bossRun);
      speed=[1,1.5,2].includes(pending.speed)?pending.speed:1;
      selected=pending.selected;
      tutorialSkipped=Boolean(pending.tutorialSkipped);
      begin(restored,true);
      pause();
    } catch {
      discardCheckpoint();
      nav('home');
      note(t('Не удалось восстановить бой. Прогресс кампании доступен.','Could not restore the battle. Campaign progress is available.'));
    }
  }

  function restart() {
    const config=battle.level;
    const base=makeLevel(config.number,config.mode,{waves:config.waveCount,weather:config.weather,bananas:config.bananas,trial:config.trial,enemyPool:config.enemyPool});
    begin(new Battle(base,battle.deck,battle.options));
  }

  function nextResult() {
    const {mode,number}=battle.level;
    if(mode==='boss'&&bossSequence.length) {
      briefing=makeLevel(bossSequence.shift(),'boss');
      begin(new Battle(briefing,battle.deck,battle.options));
    } else {
      renderer?.destroy();
      renderer=null;
      ui=null;
      battle=null;
      paused=false;
      setBriefing(number+1,'campaign');
    }
  }

  function purchase(id) {
    const entry=buildings.find(b=>b[0]===id);
    if(!entry) return;
    const [,,,,,coin,base]=entry;
    const rank=profile.buildings[id]??0,cost=base*(rank+1);
    if(rank>=3||profile.wallet[coin]<cost) return;
    profile.wallet[coin]-=cost;
    profile.buildings[id]=rank+1;
    persist();
    refreshAt('build',id);
  }

  function improve(id,path) {
    if(!defenderUnlocked(profile,id)||!['power','guard'].includes(path)) return;
    const current=profile.upgrades[id];
    const rank=current?.level??0,cost=35*(rank+1);
    if(rank>=3||profile.wallet.coins<cost||current&&current.path!==path) return;
    profile.wallet.coins-=cost;
    profile.upgrades[id]={level:rank+1,path};
    persist();
    refreshAt('upgrade',id);
  }

  function download() {
    const payload=JSON.stringify(profile,null,2);
    if(window.MakakFiles?.exportSave) {window.MakakFiles.exportSave(payload);return;}
    const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
    const anchor=document.createElement('a');
    anchor.download='makak-defense-save.json';
    anchor.href=url;
    anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),2000);
    note(t('Сохранение экспортировано.','Save exported.'));
  }

  async function importProfile(file) {
    if(!file) return;
    try {
      if(file.size>512000) throw Error();
      const next=importSave(await file.text());
      profile=next;
      audio.settings=profile.settings;
      persist();
      discardCheckpoint();
      refreshAt();
      note(t('Сохранение загружено.','Save imported.'));
    } catch { note(t('Файл сохранения повреждён или несовместим.','The save file is invalid or incompatible.')); }
  }

  function switchLanguage(language) {
    profile.settings.language=language==='en'?'en':'ru';
    persist();
    refreshAt();
  }

  async function install() {
    if(!installPrompt) return;
    const request=installPrompt;
    installPrompt=null;
    try {await request.prompt();await request.userChoice;} catch {}
    if(page==='settings') refreshAt();
  }

  const links=new Set(['home','map','modes','codex','settlement','upgrades','profile','achievements','settings','about']);
  document.addEventListener('click',ev=>{
    const button=ev.target.closest('button[data-action]');
    if(!button||button.disabled) return;
    if(modal&&!overlay.contains(button)) return;
    audio.unlock();
    const {action,id,path}=button.dataset;
    if(action!=='card') audio.effect('click');
    if(links.has(action)){nav(action);return;}
    switch(action) {
      case 'continue':setBriefing(nextCampaign(profile));break;
      case 'resume-saved':restoreCheckpoint();break;
      case 'world':world=Number(id);refreshAt('world',id);break;
      case 'level':if(Number(id)<=profile.unlocked) setBriefing(Number(id));break;
      case 'mode':openMode(id);break;
      case 'pick':
        if(picks.includes(id)) picks=picks.filter(entry=>entry!==id);
        else if(picks.length<6) picks.push(id);
        else {note(t('Снимите одну карту, чтобы добавить другую.','Remove a card before adding another.'));break;}
        refreshAt('pick',id);
        break;
      case 'reroll':draft();refreshAt('reroll');break;
      case 'start':if(picks.length||briefing.mode==='reverse') prepareBattle();break;
      case 'card':choose(id);break;
      case 'skip-lesson':tutorialSkipped=true;updateHud();recordBattle();break;
      case 'ability':
        if(battle.ability()){announce(n(battle.commander.text));recordBattle();updateHud();}
        else if(battle.commander.id==='restore') note(t('Для восстановления нужна свободная клетка павшего защитника.','Restoring a fallen defender requires its original cell to be empty.'));
        break;
      case 'salvage':salvaging=!salvaging;selected=null;updateHud();break;
      case 'speed':speed=speed===1?1.5:speed===1.5?2:1;updateHud();recordBattle();break;
      case 'pause':pause();break;
      case 'resume':paused=false;clearDialog();recordBattle();break;
      case 'restart':restart();break;
      case 'leave':leave();break;
      case 'result-next':nextResult();break;
      case 'build':purchase(id);break;
      case 'upgrade':improve(id,path);break;
      case 'codex-tab':catalog=id;refreshAt('codex-tab',id);break;
      case 'language':switchLanguage(t('en','ru'));break;
      case 'export':download();break;
      case 'import':app.querySelector('#save-file')?.click();break;
      case 'reset':showDialog('reset');break;
      case 'cancel-dialog':clearDialog();break;
      case 'confirm-reset':
        profile=createSave();audio.settings=profile.settings;world=0;
        try { storage.removeItem('makak.save');storage.removeItem('makak.save.backup'); } catch {}
        discardCheckpoint();
        persist();
        nav('settings');
        note(t('Прогресс сброшен.','Progress reset.'));
        break;
      case 'install':void install();break;
    }
  });

  function applyOption(input) {
    const key=input.dataset.option;
    const value=input.value;
    if(key==='language') {switchLanguage(value);return;}
    if(key==='quality'){profile.settings.quality=value==='low'?'low':'high';persist();return;}
    if(key==='commander'){commander=value;refreshAt('commander');return;}
    if(key==='trial') {
      briefing=makeLevel(briefing.number,'challenge',{trial:value});
      if(value==='nature') picks=picks.filter(id=>!defenders[id].metal);
      if(!picks.length) picks=['thrower'];
      refreshAt('trial');return;
    }
    if(key==='boss-world'){briefing=makeLevel((Number(value)+1)*20,'boss');refreshAt('boss-world');return;}
    if(key==='boss-run'){bossRun=input.checked;return;}
    if(!key?.startsWith('sandbox-')) return;
    let number=briefing.number;
    if(key==='sandbox-world') number=Number(value)*20+7;
    if(key==='sandbox-weather') sandbox.weather=value==='auto'?undefined:value;
    if(key==='sandbox-bananas') sandbox.bananas=Number(value);
    if(key==='sandbox-waves') sandbox.waves=Number(value);
    if(key==='sandbox-enemy') sandbox.enemyPool=value==='auto'?undefined:[value];
    briefing=makeLevel(number,'sandbox',sandbox);
    if(!['sandbox-bananas','sandbox-waves'].includes(key)) refreshAt(key);
  }

  document.addEventListener('change',ev=>{
    const input=ev.target;
    if(input.id==='save-file'){void importProfile(input.files?.[0]);input.value='';return;}
    if(input.dataset.setting) {
      profile.settings[input.dataset.setting]=input.type==='checkbox'?input.checked:Number(input.value);
      persist();
    } else applyOption(input);
  });
  document.addEventListener('input',ev=>{
    const input=ev.target;
    if(input.type==='range'&&input.dataset.setting&&page==='settings') profile.settings[input.dataset.setting]=Number(input.value);
  });

  function systemBack() {
    if(modal==='reset') {clearDialog();return true;}
    if(modal==='result') {leave();return true;}
    if(page==='battle') {
      if(paused){paused=false;clearDialog();}
      else pause();
      return true;
    }
    if(page==='home') return false;
    nav(page==='briefing'?(briefing.mode==='campaign'?'map':'modes'):page==='upgrades'?'settlement':page==='achievements'?'profile':'home');
    return true;
  }
  window.makakBack=systemBack;
  window.makakPause=()=>{if(page==='battle') pause();};
  window.makakExported=ok=>note(ok?t('Сохранение экспортировано.','Save exported.'):t('Не удалось записать файл.','Could not write the file.'));
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){
      if(systemBack()) ev.preventDefault();
      return;
    }
    if(modal&&ev.key==='Tab') {
      const focusable=[...overlay.querySelectorAll('button:not(:disabled)')],first=focusable.at(0),last=focusable.at(-1);
      if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last?.focus();}
      else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first?.focus();}
      return;
    }
    if(page!=='battle'||paused||modal||battle.status!=='running') return;
    if(/^[1-6]$/.test(ev.key)) {
      const card=ui.cards[Number(ev.key)-1];
      if(card){ev.preventDefault();choose(card.dataset.id);}
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&page==='battle') pause();
  });
  window.addEventListener('pagehide',recordBattle);
  window.addEventListener('beforeinstallprompt',ev=>{
    ev.preventDefault();
    installPrompt=ev;
    if(page==='settings') refreshAt();
  });
  window.addEventListener('appinstalled',()=>{installPrompt=null;if(page==='settings') refreshAt();});
  if('serviceWorker' in navigator&&location.hostname!=='appassets.androidplatform.net') {
    window.addEventListener('load',()=>{
      navigator.serviceWorker.register('./sw.js').then(reg=>{void reg.update().catch(()=>{});}).catch(()=>{});
    });
  }
  render();
  requestAnimationFrame(step);
}

bootstrap();
