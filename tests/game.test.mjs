import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { defenders, enemies, makeLevel, modes } from '../src/content.js';
import { Battle, battleSnapshot, restoreBattle } from '../src/engine.js';
import { normalizeSave, award, createSave, loadSave, storeSave, importSave } from '../src/save.js';

const deck = ['farmer','thrower','archer','gorilla','frost','flower'];
const arena = { ...makeLevel(1), waves: [{ at: 0.1, units: [{ at: 0, enemy: 'boar', row: 0 }] }] };
test('200 deterministic scenarios reference existing units and use valid lanes', () => {
  const layouts = new Set();
  for (let i = 1; i <= 200; i++) {
    const level = makeLevel(i);
    assert.deepEqual(level, makeLevel(i));
    assert.equal(level.world, Math.floor((i - 1) / 20));
    assert.equal(Boolean(level.boss), i % 20 === 0);
    for (const wave of level.waves) for (const unit of wave.units) {
      assert.ok(enemies[unit.enemy], unit.enemy);
      assert.ok(unit.row >= 0 && unit.row < level.rows);
    }
    layouts.add(JSON.stringify(level.waves.map(w => w.units.map(u => [u.enemy,u.row]))));
  }
  assert.equal(layouts.size, 200);
});
test('placement charges once, checks occupancy and cooldown, and refunds salvage', () => {
  const battle = new Battle(arena, deck);
  assert.equal(battle.place('thrower',0,1), 'ok');
  assert.equal(battle.bananas, arena.bananas - defenders.thrower.cost);
  assert.equal(battle.place('thrower',1,1), 'cooldown');
  assert.equal(battle.place('farmer',0,1), 'occupied');
  assert.equal(battle.place('farmer',-1,1), 'invalid');
  assert.ok(battle.remove(0,1));
  assert.equal(battle.bananas, arena.bananas - Math.ceil(defenders.thrower.cost * .75));
});
test('defender wins with projectiles, and bare lines eventually lose', () => {
  const winning = new Battle(arena, deck);
  winning.place('thrower',0,0);
  for (let i=0;i<6000 && winning.status==='running';i++) winning.step(.05);
  assert.equal(winning.status,'won');
  assert.equal(winning.kills,1);
  const breach = { ...arena, waves: [{at:0, units:Array.from({length:5}, (_,i)=>({at:i*7,enemy:'boar',row:0}))}] };
  const losing = new Battle(breach, deck);
  for (let i=0;i<6000 && losing.status==='running';i++) losing.step(.05);
  assert.equal(losing.status,'lost');
  assert.equal(losing.guards[0],false);
});
test('status and combo damage respect armor, then thaw frozen targets', () => {
  const battle = new Battle(arena,deck);
  const enemy = battle.spawn({enemy:'rhino',row:0});
  const armored = enemy.hp;
  battle.hurt(enemy,20,'physical');
  assert.ok(enemy.hp > armored-20);
  battle.hurt(enemy,1,'ice',{freeze:2});
  const before = enemy.hp;
  battle.hurt(enemy,20,'heavy');
  assert.ok(before-enemy.hp > 20);
  assert.equal(enemy.effects.freeze,0);
});
test('commanders consume cooldown and manual resource collection is idempotent', () => {
  const battle = new Battle(arena,deck,{commander:'supply'});
  const before = battle.bananas;
  assert.ok(battle.ability());
  assert.equal(battle.ability(),false);
  assert.ok(battle.bananas > before);
  const token=battle.drop(0,0,20);
  assert.ok(battle.collect(token));
  assert.equal(battle.collect(token),false);
});
test('bosses change phase and survival keeps scheduling waves', () => {
  const level=makeLevel(20);
  const battle=new Battle(level,deck);
  const boss=battle.spawn({enemy:level.boss,row:2});
  battle.hurt(boss,boss.maxHp*.55,'pierce');
  for(let i=0;i<100;i++) battle.step(.05);
  assert.equal(boss.phase,2);
  assert.ok(battle.events.some(event=>event.type==='boss'));
  const endless=new Battle(makeLevel(1,'survival'),deck);
  const initialWaves=endless.level.waves.length;
  endless.wave=initialWaves;
  endless.time=200;
  endless.step(.05);
  assert.ok(endless.level.waves.length > initialWaves);
  assert.equal(modes.length,8);
});
test('campaign rewards unlock next briefing and stars cannot be farmed', () => {
  const save=createSave();
  const result={status:'won',kills:4,time:60,wave:2,integrity:3,placed:{thrower:2}};
  award(save,result,1,'campaign');
  award(save,result,1,'campaign');
  assert.equal(save.unlocked,2);
  assert.equal(save.wallet.stars,3);
  assert.equal(save.stats.wins,2);
  assert.equal(save.stats.used.thrower,4);
  award(save,result,5,'sandbox');
  assert.equal(save.unlocked,2);
});
test('save migration, validation and backup recovery preserve real progress', () => {
  const storage=new Map();
  const api={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  const migrated=normalizeSave({version:1,coins:140,level:4});
  assert.equal(migrated.wallet.coins,140);
  assert.equal(migrated.unlocked,4);
  storeSave(api,migrated);
  migrated.unlocked=5;
  storeSave(api,migrated);
  api.setItem('makak.save','{');
  assert.equal(loadSave(api).unlocked,4);
  assert.throws(()=>importSave('{"version":99}'));
  assert.throws(()=>importSave('{"version":2}'));
});
test('first three briefings can be cleared with basic tactical placement', () => {
  const started=performance.now();
  for(let n=1;n<=3;n++) {
    const battle=new Battle(makeLevel(n),deck);
    for(let i=0;i<12000 && battle.status==='running';i++){
      if(i%20===0) {
        for(const token of battle.drops.slice()) battle.collect(token.id);
        for(let row=0;row<5;row++){
          if(!battle.grid[row][0] && battle.time<35) battle.place('farmer',row,0);
          const pressure=battle.enemies.some(e=>e.row===row) || battle.pending.some(e=>e.row===row && e.at<battle.time+12);
          if(pressure && battle.bananas>=90){
            for(const col of [2,3]) if(!battle.grid[row][col]) battle.place('thrower',row,col);
          }
        }
      }
      battle.step(.05);
    }
    assert.equal(battle.status,'won', 'level '+n);
  }
  console.info('3 deterministic playthroughs: '+(performance.now()-started).toFixed(1)+' ms');
});

test('checkpoint restores simulation, occupied tiles, resources, and in-flight projectiles', () => {
  const b=new Battle(makeLevel(1),deck);
  b.place('farmer',0,0);
  b.place('thrower',1,1);
  b.spawn({enemy:'boar',row:1,x:6});
  for(let i=0;i<8;i++) b.step(.05);
  assert.ok(b.projectiles.length);
  const resumed=restoreBattle(JSON.parse(JSON.stringify(battleSnapshot(b))));
  assert.equal(resumed.grid[0][0].spec.id,'farmer');
  assert.equal(resumed.bananas,b.bananas);
  assert.equal(resumed.projectiles[0].target,resumed.enemies[0]);
  for(let i=0;i<400;i++) {b.step(.05);resumed.step(.05);}
  assert.deepEqual(battleSnapshot(resumed),battleSnapshot(b));
});
test('all content pools contain their declared sizes and every boss has a distinct warning', () => {
  assert.equal(Object.keys(defenders).length,60);
  assert.equal(Object.keys(enemies).length,50);
  const bosses=Object.values(enemies).filter(enemy=>enemy.boss);
  assert.equal(bosses.length,10);
  assert.equal(new Set(bosses.map(enemy=>enemy.power)).size,10);
  for(const boss of bosses) {
    const battle=new Battle(arena,deck);
    const target=battle.spawn({enemy:boss.id,row:2});
    battle.hurt(target,target.maxHp*.8,'poison');
    battle.step(.05);
    assert.ok(battle.events.some(event=>event.type==='boss'&&event.power===boss.power&&event.phase===3),boss.id);
  }
});

test('conductive water spreads a chain hit into another lane', () => {
  const b=new Battle(makeLevel(41),['fern']);
  const target=b.spawn({enemy:'croc',row:0,x:3});
  const nearby=b.spawn({enemy:'croc',row:1,x:4.7});
  const first=nearby.hp;
  b.terrain[0][3]='water';
  b.impact(target,defenders.fern);
  assert.ok(nearby.hp<first);
});

test('fire consumes poison and injures neighboring enemies', () => {
  const b=new Battle(arena,deck);
  const target=b.spawn({enemy:'boar',row:1,x:4});
  const nearby=b.spawn({enemy:'boar',row:1,x:4.5});
  b.hurt(target,1,'poison',{poison:5});
  const hp=nearby.hp;
  b.hurt(target,10,'fire',{burn:2});
  assert.equal(target.effects.poison,0);
  assert.equal(nearby.hp,hp-17);
  assert.ok(b.events.some(event=>event.combo==='spores'));
});
test('field lesson follows real actions and does not require missing cards', async () => {
  const { fieldLesson }=await import('../src/tutorial.js');
  const b=new Battle(makeLevel(1),deck);
  assert.equal(fieldLesson(b,null).id,'select-support');
  assert.equal(fieldLesson(b,'farmer').id,'place-support');
  b.place('farmer',0,0);
  assert.equal(fieldLesson(b,'farmer').id,'collect');
  b.collect(b.drop(0,0,20));
  assert.equal(fieldLesson(b,'farmer').id,'place-attacker');
  b.place('thrower',1,0);
  assert.equal(fieldLesson(b,'thrower').id,'cooldown');
  for(let i=0;i<45;i++) b.step(.1);
  assert.equal(fieldLesson(b,'thrower').id,'ability');
  b.ability();
  assert.equal(fieldLesson(b,'thrower'),null);
  const sparse=new Battle(makeLevel(1),['archer']);
  assert.equal(fieldLesson(sparse,null).id,'place-attacker');
});

test('three-star mastery changes behavior and village research survives save migration', async () => {
  const { defenderUnlocked }=await import('../src/save.js');
  const b=new Battle(arena,deck,{upgrades:{farmer:{level:3,path:'power'},gorilla:{level:3,path:'guard'}}});
  b.place('farmer',0,0);
  b.place('gorilla',1,0);
  assert.equal(b.grid[0][0].mastery,'harvest');
  assert.equal(b.grid[1][0].mastery,'fortify');
  assert.ok(b.grid[1][0].shield>0);
  for(let i=0;i<42;i++) b.step(.1);
  assert.ok(b.drops.some(drop=>drop.amount>defenders.farmer.income));
  const save=createSave();
  save.buildings.farm=3;
  assert.ok(defenderUnlocked(save,'banana'));
  save.deck=['farmer','banana'];
  save.upgrades.banana={level:2,path:'power'};
  const restored=normalizeSave(save);
  assert.deepEqual(restored.deck,['farmer','banana']);
  assert.equal(restored.upgrades.banana.level,2);
});

test('real encounters populate intel and reward distinct tactical feats', async () => {
  const { achievements }=await import('../src/save.js');
  const b=new Battle(arena,deck);
  const enemy=b.spawn({enemy:'rhino',row:0});
  b.hurt(enemy,1,'ice',{freeze:2});
  b.hurt(enemy,20,'heavy');
  const save=createSave();
  award(save,b,1,'campaign');
  assert.equal(save.stats.seen.rhino,1);
  assert.equal(save.stats.shatters,1);
  const awards=achievements(save);
  assert.equal(awards.length,80);
  assert.ok(awards.find(badge=>badge.id==='first-shatter').done);
});

test('all defenders, regular enemies and bosses have their own visual frame', async () => {
  const { artFrame }=await import('../src/art.js');
  const units=[...Object.values(defenders),...Object.values(enemies)];
  const art=units.map(unit=>artFrame(unit)).map(frame=>frame.path+':'+frame.index);
  assert.equal(new Set(art).size,110);
});

test('curated challenges explain limits and deploy their garrisons to valid tiles', () => {
  for(const n of [35,115,133,138,155,194,195]) assert.ok(makeLevel(n).operation.story);
  const level=makeLevel(115);
  const battle=new Battle(level,deck);
  assert.equal(battle.grid[2][3].id,'flower');
  assert.equal(battle.actions,0);
  battle.actions=level.actionLimit;
  assert.equal(battle.place('farmer',0,0),'limit');
});

test('reverse defense responds to a flight threat and can be outflanked', () => {
  const battle=new Battle(makeLevel(1,'reverse'),[]);
  battle.summon('bat',2);
  battle.step(.1);
  assert.equal(battle.grid[2][3].id,'archer');
  for(let i=0;i<1430&&battle.status==='running';i++){
    if(i%27===0){
      const weakest=battle.grid.map((lane,row)=>({
        row,score:lane.filter(tower=>tower?.spec.damage).length*2+lane.filter(Boolean).length+
          battle.enemies.filter(enemy=>enemy.row===row).length*.17,
      })).sort((a,b)=>a.score-b.score)[0].row;
      battle.summon('hyena',weakest);
    }
    battle.step(.1);
  }
  assert.equal(battle.status,'won');
});
