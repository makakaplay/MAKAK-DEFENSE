import { Battle } from '../src/engine.js';
import { defenders,enemies,makeLevel,worlds } from '../src/content.js';
import { performance } from 'node:perf_hooks';

function evaluateCampaign() {
  const started=performance.now();
  const results=[];
  const bossCounters=['thrower','flower','fern','frost','mage','flower','iceturret','coil','energy','relic'];
  const crowdControl=['frost','flower','fern','sand','mage','flower','iceturret','coil','energy','catapult'];
  const shield=['gorilla','gorilla','gorilla','gorilla','gorilla','nut','nut','barrier','barrier','barrier'];
  for(let number=1;number<=200;number++){
    const level=makeLevel(number);
    const counter=[level.boss?bossCounters[level.world]:crowdControl[level.world],'frost'].find(id=>defenders[id].unlock<=number);
    const heavy=level.world===8&&level.trial!=='nature'?'energy':number>=defenders.catapult.unlock&&level.trial!=='nature'?'catapult':'thrower';
    const air=level.world===8&&level.trial!=='nature'?'coil':number>=defenders.laser.unlock&&level.trial!=='nature'?'laser':'archer';
    const economy=level.world===2&&number>=defenders.banana.unlock?'banana':'farmer';
    const wall=defenders[shield[level.world]].unlock<=number&&level.trial!=='nature'?shield[level.world]:'gorilla';
    const ward=level.world===9?'lantern':wall;
    const deck=[...new Set([economy,heavy,air,ward,counter,wall,'frost','thrower'])].slice(0,6);
    const upgradeRank=number>=110?3:number>=55?2:number>=28?1:0;
    const upgrades=Object.fromEntries(deck.map(id=>[id,{level:upgradeRank,path:id===wall?'guard':'power'}]));
    const development=Math.min(3,Math.floor(number/45));
    const buildings={hq:development,farm:development,workshop:development,training:development};
    const battle=new Battle(level,deck,{upgrades,buildings});
    const schedule=level.waves.flatMap(wave=>wave.units.map(unit=>({...unit,at:unit.at+wave.at,x:9})));
    for(let i=0;i<4200&&battle.status==='running';i++){
      if(i%5===0){
        for(const drop of battle.drops.slice()) battle.collect(drop.id);
        if(battle.bananas<240) battle.ability();
        const incoming=schedule.filter(e=>e.at>=battle.time&&e.at<battle.time+16);
        const priorities=battle.grid.map((lane,row)=>{
          const active=battle.enemies.filter(e=>e.row===row);
          const future=incoming.filter(e=>e.row===row);
          const pressure=active.reduce((a,e)=>a+(9-e.x)/3+(e.spec.boss?9:1),0)+future.length*.82;
          return {row,active,future,pressure,lane};
        }).sort((a,b)=>b.pressure-a.pressure);
        for(const {row,active,future,pressure,lane} of priorities){
          const units=[...active,...future].map(e=>enemies[e.enemy??e.id]);
          const flying=units.some(e=>e.air);
          const armor=units.some(e=>(e.armor??0)>.29);
          const front=active.reduce((min,e)=>Math.min(min,e.x),9);
          const attacks=lane.filter(t=>t?.spec.damage);
          const put=(id,cols)=>cols.some(col=>col<=front+.24&&battle.place(id,row,col)==='ok');
          const towers=[1,2,3,0,4,5,6];
          if(pressure>0&&!attacks.length) put(flying||armor?air:heavy,towers)||put('thrower',towers);
          if(battle.time<75&&!lane.some(t=>t?.id===economy)&&(battle.bananas>=110||attacks.length)) put(economy,[0,1,2,3]);
          if(pressure>=1.6&&!lane.some(t=>t?.id===air)&&flying) put(air,towers);
          if(pressure>=1.4&&deck.includes('lantern')&&units.some(e=>e.hidden||e.burrow)&&!lane.some(t=>t?.id==='lantern')) put('lantern',[6,5,4,3,2,1]);
          if(pressure>=1.4&&!lane.some(t=>t?.id===wall)&&front<6) put(wall,[6,5,4,3,2,1,0]);
          if(pressure>=2.6&&attacks.length<4) put(armor||flying?air:heavy,towers)||put('thrower',towers);
          if(pressure>=3.3&&!lane.some(t=>t?.id===counter)&&!(defenders[counter].metal&&level.trial==='nature')) put(counter,[4,3,5,2,6,1,0]);
          if(pressure>=4.2) put(flying?air:heavy,towers);
          if(pressure>=5.4&&deck.includes(counter)) put(counter,towers);
        }
      }
      battle.step(.1);
    }
    results.push({number,status:battle.status,integrity:battle.integrity,bossDefeated:battle.bossKills>0});
  }
  for(const world of worlds){
    const stages=results.slice(world.id*20,(world.id+1)*20);
    const wins=stages.filter(stage=>stage.status==='won').length;
    const losses=stages.filter(stage=>stage.status!=='won').map(stage=>stage.number);
    console.log(world.name[1]+': '+wins+'/20; boss '+stages.at(-1).status+(losses.length?' · revisit '+losses.join(', '):''));
  }
  console.log(results.filter(result=>result.status==='won').length+'/200 heuristic victories; '+Math.round(performance.now()-started)+' ms');
}

evaluateCampaign();
