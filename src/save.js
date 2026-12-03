import { buildings, commanders, defenders, enemies, modes, worlds } from './content.js';
import { defenderUnlocked } from './progression.js';
export { defenderUnlocked } from './progression.js';

const KEY='makak.save';
const tactics=['collected','abilities','shatters','spores','ignitions','chains','guards','salvages','healed','airKills','metalKills','breaches'];
const BACKUP='makak.save.backup';
const asObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value:{};
const integer=(n,max=1e9)=>typeof n==='number'&&Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
const filterRecord=(source,keys,max)=>Object.fromEntries(keys.flatMap(key=>{
  const n=integer(asObject(source)[key],max);
  return n?[[key,n]]:[];
}));

export function createSave() {
  return {
    version:2, unlocked:1,
    wallet:{coins:0,stars:0,crystals:0,parts:0,seeds:0},
    stars:{},upgrades:{},buildings:{},records:{},deck:['farmer','thrower','archer','gorilla','frost','flower'],
    commander:'supply', settings:{language:'ru',master:75,music:36,sfx:75,quality:'high',vibration:true,hints:true},
    stats:{seconds:0,battles:0,wins:0,losses:0,kills:0,bosses:0,survival:0,uses:0,perfect:0,clearWeather:{},playedModes:{},used:{},earned:{},seen:{},...Object.fromEntries(tactics.map(key=>[key,0]))}
  };
}

export function normalizeSave(input) {
  input=asObject(input);
  const old=input.version===1||!input.version;
  const save=createSave();
  save.unlocked=Math.max(1,integer(old?(input.unlocked??input.level):input.unlocked,200));
  const wallet=asObject(input.wallet);
  for(const key in save.wallet) save.wallet[key]=integer(wallet[key]??(old?input[key]:undefined));
  save.stars=filterRecord(input.stars,Array.from({length:200},(_,i)=>String(i+1)),3);
  if(old) for(let level=1;level<save.unlocked;level++) save.stars[level]??=1;
  save.wallet.stars=Math.max(save.wallet.stars,Object.values(save.stars).reduce((total,stars)=>total+stars,0));
  const bounded=filterRecord(input.buildings,buildings.map(([id])=>id),3);
  save.buildings=bounded;
  for(const id of Object.keys(defenders)) {
    const upgrade=asObject(asObject(input.upgrades)[id]);
    const level=integer(upgrade.level,3);
    if(level&&defenderUnlocked(save,id)) save.upgrades[id]={level,path:upgrade.path==='guard'?'guard':'power'};
  }
  save.records=filterRecord(input.records,modes.map(mode=>mode.id),2000);
  save.stats.used=filterRecord(asObject(input.stats).used,Object.keys(defenders));
  save.stats.earned=filterRecord(asObject(input.stats).earned,Object.keys(save.wallet));
  save.stats.seen=filterRecord(asObject(input.stats).seen,Object.keys(enemies));
  save.stats.clearWeather=filterRecord(asObject(input.stats).clearWeather,['day','night','rain','storm','fog','snow','sand','heat','wind']);
  save.stats.playedModes=filterRecord(asObject(input.stats).playedModes,modes.map(mode=>mode.id));
  for(const key in save.stats) if(typeof save.stats[key]==='number') save.stats[key]=integer(asObject(input.stats)[key]);
  const settings=asObject(input.settings);
  for(const key of ['master','music','sfx']) if(typeof settings[key]==='number') save.settings[key]=integer(settings[key],100);
  for(const key of ['hints','vibration']) if(typeof settings[key]==='boolean') save.settings[key]=settings[key];
  save.settings.language=settings.language==='en'?'en':'ru';
  save.settings.quality=settings.quality==='low'?'low':'high';
  const commander=commanders.find(c=>c.id===input.commander&&c.unlock<=save.unlocked);
  if(commander) save.commander=commander.id;
  const deck=Array.isArray(input.deck)?[...new Set(input.deck)].filter(id=>defenderUnlocked(save,id)).slice(0,6):[];
  if(deck.length) save.deck=deck;
  return save;
}

function read(payload) {
  const data=JSON.parse(payload);
  if(!data||typeof data!=='object'||Array.isArray(data)||![1,2].includes(data.version)) throw Error('Unsupported save');
  if(data.version===2&&(!Number.isInteger(data.unlocked)||data.unlocked<1||data.unlocked>200||!data.wallet||typeof data.wallet!=='object'||Array.isArray(data.wallet))) throw Error('Invalid save');
  if(data.version===1&&!Number.isInteger(data.unlocked??data.level)) throw Error('Invalid save');
  return normalizeSave(data);
}

export function importSave(payload) {
  if(typeof payload!=='string'||payload.length>512000) throw Error('Save too large');
  return read(payload);
}

export function loadSave(storage) {
  for(const key of [KEY,BACKUP]) {
    try {const value=storage.getItem(key);if(value) return read(value);} catch {}
  }
  return createSave();
}

export function storeSave(storage,save) {
  try {
    const previous=storage.getItem(KEY);
    if(previous) {
      let valid=false;
      try {read(previous);valid=true;} catch {}
      if(valid) storage.setItem(BACKUP,previous);
    }
    storage.setItem(KEY,JSON.stringify(save));
    return true;
  } catch {return false;}
}

export function nextCampaign(save) {
  for(let n=1;n<=save.unlocked;n++) if(!save.stars[n]) return n;
  return save.unlocked;
}

export function award(save,result,number,mode) {
  const victory=result.status==='won';
  const earned={coins:0,stars:0,crystals:0,parts:0,seeds:0};
  const stats=save.stats;
  stats.seconds+=Math.round(result.time);
  stats.battles++;
  stats[victory?'wins':'losses']++;
  stats.kills+=result.kills;
  stats.bosses+=result.bossKills??0;
  stats.playedModes[mode]=(stats.playedModes[mode]??0)+1;
  for(const key of tactics) stats[key]+=integer(result.facts?.[key]);
  if(!['reverse','sandbox'].includes(mode)) for(const [id,total] of Object.entries(result.seen??{})) {
    if(Object.hasOwn(enemies,id)) stats.seen[id]=(stats.seen[id]??0)+integer(total);
  }
  if(victory&&mode==='campaign'&&result.integrity===3&&!result.facts?.guards) stats.perfect++;
  if(victory&&result.level?.weather) {
    const weather=result.level.weather;
    stats.clearWeather[weather]=(stats.clearWeather[weather]??0)+1;
  }
  for(const [id,n] of Object.entries(result.placed)) {
    stats.uses+=n;
    stats.used[id]=(stats.used[id]??0)+n;
  }
  if(mode==='survival') stats.survival=Math.max(stats.survival,result.wave);
  if(mode!=='sandbox') {
    earned.coins=Math.min(210,Math.floor(result.kills*.68)+(victory?28+Math.floor(number/8):9)+((save.buildings.library??0)*5));
    earned.parts=Math.min(18,Math.floor(result.kills/9)+(victory?2:0));
    earned.seeds=Math.min(14,Math.floor(result.kills/7)+(victory?2:0));
    earned.crystals=(result.bossKills??0)*3+(victory&&mode==='challenge'?1:0);
  }
  if(victory) {
    save.records[mode]=Math.max(save.records[mode]??0,number);
    if(mode==='campaign') {
      const stars=Math.min(3,Math.max(1,result.integrity));
      const prev=save.stars[number]??0;
      earned.stars=Math.max(0,stars-prev);
      save.stars[number]=Math.max(stars,prev);
      save.unlocked=Math.max(save.unlocked,Math.min(200,number+1));
    }
  }
  for(const [id,amount] of Object.entries(earned)) {
    save.wallet[id]+=amount;
    stats.earned[id]=(stats.earned[id]??0)+amount;
  }
  return earned;
}

const milestoneGroups=[
 ['wins','Победы','Wins',[1,3,7,12,20,30,50,80,120,200]],
 ['kills','Поверженные враги','Enemies defeated',[10,30,60,100,200,400,700,1100,1600,2400]],
 ['bosses','Поверженные боссы','Bosses defeated',[1,2,3,4,5,6,7,8,9,10]],
 ['uses','Размещения','Defenders deployed',[5,12,25,40,70,100,170,250,400,600]],
 ['survival','Волны выживания','Survival waves',[2,3,4,5,7,9,12,15,20,25]],
];

export function achievements(save) {
  const {stats,buildings,records,stars,wallet}=save;
  const clearedWorlds=worlds.filter((_,i)=>stars[(i+1)*20]).length;
  const diverseDeck=Object.keys(stats.used).length;
  const intel=Object.keys(stats.seen).length;
  const deeds=[
    ['first-shatter','Первый раскол','First shatter',stats.shatters,1],
    ['icebreaker','Ледокол','Icebreaker',stats.shatters,12],
    ['first-spores','Вспышка спор','Spore flash',stats.spores,1],
    ['ignition','Огненный кокос','Flaming coconut',stats.ignitions,1],
    ['conductive','Мокрая цепь','Conductive water',stats.chains,1],
    ['captain','Приказ капитана','Captain’s order',stats.abilities,1],
    ['radio','На связи','On the radio',stats.abilities,20],
    ['first-harvest','Первая гроздь','First harvest',stats.collected,1],
    ['harvest','Сборщик урожая','Harvester',stats.collected,60],
    ['salvage','Разбор на месте','Field salvage',stats.salvages,5],
    ['field-medic','Полевой медик','Field medic',stats.healed,400],
    ['anti-air','Контроль воздуха','Air superiority',stats.airKills,20],
    ['scrap-yard','Груда деталей','Scrap yard',stats.metalKills,35],
    ['shut-gate','Целые ворота','Intact gates',stats.perfect,5],
    ['strike-back','Удар в тыл','Behind the lines',stats.breaches,3],
    ['storm','Гроза позади','Through the storm',stats.clearWeather.storm,1],
    ['heat','Жаркий рубеж','Scorching front',stats.clearWeather.heat,1],
    ['night','В темноте','After dark',stats.clearWeather.night,1],
    ['all-modes','Восемь маршрутов','Eight routes',Object.keys(stats.playedModes).length,8],
    ['trial','Зачёт испытания','Trial completed',records.challenge?1:0,1],
    ['hardcore','Последний рубеж','Last stand',records.hardcore?1:0,1],
    ['worlds','За горизонтом','Beyond the horizon',clearedWorlds,5],
    ['finale','Сердце мира','Heart of the world',stars[200]?1:0,1],
    ['stars','Полное созвездие','Constellation',wallet.stars,100],
    ['roster','Разведотряд','Field rotation',diverseDeck,24],
    ['intel','Полевой архив','Field archive',intel,30],
    ['village','Большая деревня','Growing village',Object.keys(buildings).length,9],
    ['research','Открытие мастерской','Village research',Object.values(buildings).filter(rank=>rank>=3).length,1],
    ['train','Школа мастерства','Master class',Object.values(save.upgrades).filter(upgrade=>upgrade.level===3).length,3],
    ['first-boss','Первая корона','First crown',clearedWorlds,1],
  ];
  const milestones=milestoneGroups.flatMap(([id,ru,en,marks])=>marks.map((target,index)=>[
    id+'-'+index,ru,en,stats[id],target
  ]));
  return [...deeds,...milestones].map(([id,ru,en,count,target])=>{
    const progress=integer(count);
    return {id,name:[ru,en],target,progress,done:progress>=target};
  });
}