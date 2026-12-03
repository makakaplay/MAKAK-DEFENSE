import { commanders, defenders, enemies, makeWave, random } from './content.js';
import { masteryFor } from './progression.js';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const distance=(a,b)=>Math.max(Math.abs(a.row-b.row),Math.abs((a.col??a.x)-(b.col??b.x)));
const organic=d=>!d.spec.metal;

export class Battle {
  constructor(level,deck,options={}) {
    this.level={...level,waves:[...level.waves],actionLimit:level.actionLimit??(level.trial==='limited'?16:null)};
    this.deck=[...new Set(deck)].filter(id=>id in defenders);
    this.options=options;
    this.reverse=level.mode==='reverse';
    this.random=random(level.number*1473);
    this.grid=Array.from({length:level.rows},()=>Array(level.cols).fill(null));
    this.terrain=level.terrain.map(row=>[...row]);
    this.terrainRevision=0;
    this.bossPower=level.boss?enemies[level.boss].power:null;
    this.enemies=[];
    this.projectiles=[];
    this.projectilePool=[];
    this.pending=[];
    this.drops=[];
    this.events=[];
    this.guards=Array(level.rows).fill(true);
    this.integrity=level.integrity;
    this.maxIntegrity=this.integrity;
    this.cooldowns={};
    this.summonCooldowns={};
    this.bananas=level.bananas + (options.buildings?.hq??0)*20;
    this.time=0;
    this.wave=0;
    this.kills=0;
    this.bossKills=0;
    this.placed={};
    this.seen={};
    this.facts={collected:0,abilities:0,shatters:0,spores:0,ignitions:0,chains:0,guards:0,salvages:0,healed:0,airKills:0,metalKills:0,breaches:0};
    this.actions=0;
    this.status='running';
    this.incomeAt=8;
    this.commander=commanders.find(c=>c.id===options.commander)??commanders[0];
    this.abilityAt=0;
    this.haste=0;
    this.overclock=0;
    this.serial=0;
    this.reverseAIAt=0;
    for(const [id,row,col] of level.operation?.garrison??[]) {
      if(this.cell(row,col)&&Object.hasOwn(defenders,id)) this.addTower(id,row,col);
    }
    if(level.trial==='outpost') {
      this.outpost=this.addTower('turret',Math.floor(level.rows/2),2);
    }
  }

  emit(type, payload={}) {
    if(this.events.length>=256) this.events.shift();
    this.events.push({type,...payload});
  }

  cell(row,col) {
    return Number.isInteger(row)&&Number.isInteger(col)&&row>=0&&row<this.level.rows&&col>=0&&col<this.level.cols;
  }

  canPlace(id,row,col) {
    const spec=defenders[id];
    if(!this.cell(row,col)||!spec||!this.deck.includes(id)||this.status!=='running'||this.reverse) return 'invalid';
    if(this.grid[row][col]) return 'occupied';
    if(this.terrain[row][col]==='rubble') return 'rubble';
    if(this.terrain[row][col]==='water'&&!spec.aquatic) return 'water';
    if(this.terrain[row][col]==='lava'&&!spec.metal&&!spec.ignite) return 'lava';
    if(this.level.trial==='nature'&&spec.metal) return 'banned';
    if(this.level.actionLimit&&this.actions>=this.level.actionLimit) return 'limit';
    if((this.cooldowns[id]??0)>this.time+1e-6) return 'cooldown';
    if(this.bananas<spec.cost) return 'price';
    return 'ok';
  }

  addTower(id,row,col) {
    const spec=defenders[id];
    const upgrade=this.options.upgrades?.[id];
    const level=upgrade?.level??0;
    const buildings=this.options.buildings??{};
    const hp=spec.hp*Math.max(1,1+level*(upgrade?.path==='guard'?.13:.055)+(spec.metal?buildings.workshop??0:buildings.training??0)*.05);
    const mastery=level>=3?masteryFor(spec,upgrade?.path):null;
    const tower={id,spec,row,col,hp,maxHp:hp,mastery,shield:mastery==='fortify'?Math.ceil(hp*.16):0,attackAt:this.time+(spec.arm??.22),supportAt:this.time+(spec.income?4:.3),
      fired:0,flash:0,pose:0,suppress:0,damageScale:1+level*(upgrade?.path==='power'?.125:.065),supportScale:1+(upgrade?.path==='power'?level*.08:0)};
    this.grid[row][col]=tower;
    return tower;
  }

  place(id,row,col) {
    const state=this.canPlace(id,row,col);
    if(state!=='ok') return state;
    const tower=this.addTower(id,row,col);
    this.bananas-=tower.spec.cost;
    const reduction=tower.spec.metal?(this.options.buildings?.hangar??0)*.065:0;
    this.cooldowns[id]=this.time+tower.spec.cooldown*(1-reduction);
    this.actions++;
    this.placed[id]=(this.placed[id]??0)+1;
    this.emit('place',{row,x:col,tower});
    return 'ok';
  }

  remove(row,col) {
    if(!this.cell(row,col)||this.status!=='running'||this.reverse) return false;
    const tower=this.grid[row][col];
    if(!tower) {
      if(this.terrain[row][col]!=='rubble'||this.bananas<20) return false;
      this.bananas-=20;
      this.terrain[row][col]='ground';
      this.terrainRevision++;
      this.facts.salvages++;
      this.emit('salvage',{row,x:col,amount:-20});
      return true;
    }
    if(tower===this.outpost) return false;
    const refund=Math.floor(tower.spec.cost*(.25+(this.options.buildings?.storage??0)*.05));
    this.bananas+=refund;
    this.grid[row][col]=null;
    this.facts.salvages++;
    this.emit('salvage',{row,x:col,amount:refund,tower});
    return true;
  }

  drop(row,x,amount) {
    const id=++this.serial;
    this.drops.push({id,row,x,amount,expires:this.time+13});
    return id;
  }

  collect(id) {
    if(this.status!=='running') return false;
    const index=this.drops.findIndex(drop=>drop.id===id);
    if(index<0) return false;
    const [drop]=this.drops.splice(index,1);
    this.bananas+=drop.amount;
    this.facts.collected++;
    this.emit('collect',{...drop});
    return true;
  }

  spawn({enemy:id,row,x}) {
    const spec=enemies[id];
    const factor=(!spec.boss&&this.level.mode==='survival'?1+Math.min(3,this.wave*.044):1)*this.level.difficulty;
    const hp=spec.hp*factor;
    const unit={id,spec,row,x:x??this.level.cols-.05,hp,maxHp:hp,armor:spec.armor??0,shield:spec.shield??0,attackAt:0,
      actionAt:this.time+(spec.boss?8:5+this.random()*4),telegraph:0,phase:1,effects:{},flash:0,pose:0,uid:++this.serial};
    this.enemies.push(unit);
    this.seen[id]=(this.seen[id]??0)+1;
    if(spec.boss) this.emit('bossArrival',{enemy:unit});
    return unit;
  }

  ability() {
    if(this.reverse||this.status!=='running'||this.abilityAt>this.time) return false;
    const {id,cooldown}=this.commander;
    const towers=this.grid.flat().filter(Boolean);
    if(id==='restore'&&(!this.fallen||this.grid[this.fallen.row][this.fallen.col])) return false;
    this.abilityAt=this.time+cooldown*(1-(this.options.buildings?.temple??0)*.07);
    switch(id) {
      case 'supply': this.bananas+=110; break;
      case 'haste': this.haste=this.time+10; break;
      case 'mend': for(const tower of towers) tower.hp=Math.min(tower.maxHp,tower.hp+145); break;
      case 'aegis': for(const tower of towers) tower.shield=Math.max(tower.shield,115); break;
      case 'blizzard': for(const enemy of this.enemies) enemy.effects.freeze=enemy.spec.boss?1.5:5; break;
      case 'overclock':
        this.overclock=this.time+12;
        for(const tower of towers.filter(t=>t.spec.metal)) tower.hp=Math.min(tower.maxHp,tower.hp+135);
        break;
      case 'restore': this.addTower(this.fallen.id,this.fallen.row,this.fallen.col); this.fallen=null; break;
      case 'quell': for(const enemy of this.enemies) this.hurt(enemy,63,'electric',{stun:3.5}); break;
    }
    this.facts.abilities++;
    this.emit('ability',{id});
    return true;
  }

  hurt(enemy,raw,type='physical',effects={}) {
    if(enemy.hp<=0) return;
    let damage=raw;
    if(type==='heavy'&&enemy.effects.freeze>0) {
      damage*=2.6;
      enemy.effects.freeze=0;
      this.facts.shatters++;
      this.emit('combo',{row:enemy.row,x:enemy.x,combo:'shatter'});
    }
    if((effects.burn||type==='fire')&&enemy.effects.poison>0) {
      damage+=22;
      enemy.effects.poison=0;
      this.facts.spores++;
      this.emit('combo',{row:enemy.row,x:enemy.x,combo:'spores'});
      for(const other of this.enemies) {
        if(other!==enemy&&other.hp>0&&other.row===enemy.row&&Math.abs(other.x-enemy.x)<1.2) other.hp-=17;
      }
    }
    if(type==='physical'||type==='heavy') damage*=1-enemy.armor;
    if(enemy.spec.weak===type) damage*=1.33;
    if(enemy.spec.resist===type) damage*=.49;
    if(this.level.weather==='storm'&&type==='electric') damage*=1.19;
    if(enemy.effects.mark>0) damage*=1.2;
    if(effects.overload) enemy.shield=0;
    const absorbed=Math.min(enemy.shield,damage);
    enemy.shield-=absorbed;
    enemy.hp-=damage-absorbed;
    enemy.flash=.17;
    if(effects.corrode) enemy.armor=Math.max(0,enemy.armor-effects.corrode);
    if(effects.magnet&&enemy.spec.metal) {
      enemy.armor=Math.max(0,enemy.armor-.23);
      enemy.effects.stun=Math.max(enemy.effects.stun??0,.7);
    }
    if(effects.reveal) enemy.effects.reveal=6;
    for(const key of ['slow','freeze','burn','poison','stun','mark']) {
      const value=effects[key];
      if(value) enemy.effects[key]=Math.max(enemy.effects[key]??0,value*(enemy.spec.boss&&['freeze','stun','slow'].includes(key)?.39:1));
    }
    if(effects.push) enemy.x=Math.min(this.level.cols+.2,enemy.x+effects.push*(enemy.spec.boss?.1:1));
    if(effects.execute&&!enemy.spec.boss&&enemy.hp<enemy.maxHp*effects.execute) enemy.hp=0;
  }

  hurtTower(tower,raw) {
    const damage=raw*(1-(tower.spec.armor??0));
    const absorbed=Math.min(tower.shield,damage);
    tower.shield-=absorbed;
    tower.hp-=damage-absorbed;
    tower.flash=.2;
  }

  visible(tower,enemy,towers) {
    const hidden=(enemy.spec.hidden&&enemy.x>=3)||(enemy.spec.burrow&&enemy.x>2.6);
    if(!hidden||enemy.effects.reveal>0||
      (tower.spec.root&&enemy.spec.burrow)||(tower.spec.reveal&&!enemy.spec.burrow)) return true;
    return towers.some(t=>t.spec.revealAura&&Math.abs(t.row-enemy.row)<=1&&Math.abs(t.col-enemy.x)<=t.spec.light);
  }

  fire(tower,towers) {
    const spec=tower.spec;
    let range=spec.range;
    const lit=towers.some(t=>t.spec.light&&distance(t,tower)<=t.spec.aura);
    if(!spec.weatherproof&&this.level.weather==='sand'&&range>3) range=Math.max(3,range*.62);
    if(this.level.weather==='fog'&&!lit) range=Math.min(range,4.4);
    if(tower.suppress>0) range*=.75;
    const targets=this.enemies.filter(e=>e.hp>0&&(!e.spec.air||spec.air)&&this.visible(tower,e,towers)&&
      e.x>=tower.col-(spec.trap?.6:.36)&&e.x-tower.col<=range&&Math.abs(e.row-tower.row)<=(spec.cross?1:0));
    if(!targets.length) return;
    targets.sort((a,b)=>(spec.airFirst?Number(b.spec.air===true)-Number(a.spec.air===true):0)||
      (spec.far?b.x-a.x:a.x-b.x));
    tower.fired++;
    tower.pose=.22;
    const boost=spec.metal&&this.overclock>this.time?.66:1;
    const haste=towers.reduce((current,ally)=>{
      if(!ally.spec.haste||ally===tower||(ally.spec.metalBoost&&!spec.metal)||distance(ally,tower)>ally.spec.aura) return current;
      return Math.min(current,ally.spec.haste*(ally.mastery==='tempo'?.88:1));
    },1);
    const weatherDelay=this.level.weather==='snow'?1.16:this.level.weather==='wind'&&tower.col>3?1.25:1;
    const charge=this.terrain[tower.row][tower.col]==='power'?.8:1;
    tower.attackAt=this.time+spec.period*boost*haste*weatherDelay*charge*(tower.mastery==='tempo'?.85:1)*(this.haste>this.time?.55:1);
    const attack={...spec,damage:spec.damage*tower.damageScale,freeze:spec.freezeEvery&&tower.fired%spec.freezeEvery===0?2.45:0};
    const target=targets[0];
    if(spec.trap||spec.range<2.1||spec.type==='electric'||spec.type==='arcane'||spec.line) {
      this.impact(target,attack,targets);
    } else {
      const projectile=this.projectilePool.pop()??{};
      Object.assign(projectile,{x:tower.col+.22,from:tower.col,row:tower.row,target,attack,time:0,ttl:3,flaming:false});
      this.projectiles.push(projectile);
    }
    if(spec.once) {
      this.grid[tower.row][tower.col]=null;
      this.emit('explode',{row:target.row,x:target.x});
    } else this.emit('shoot',{row:tower.row,x:tower.col,targetX:target.x,targetRow:target.row,kind:spec.type});
  }

  impact(target,attack,targets) {
    this.hurt(target,attack.damage,attack.type,attack);
    const handled=new Set([target.uid]);
    if(attack.line) {
      const hits=(targets??this.enemies).filter(e=>e!==target&&e.hp>0&&e.row===target.row&&e.x>=target.x&&(!e.spec.air||attack.air));
      hits.sort((a,b)=>a.x-b.x);
      for(const enemy of hits.slice(0,attack.line-1)) {
        this.hurt(enemy,attack.damage*.72,attack.type,attack);
        handled.add(enemy.uid);
      }
    }
    if(attack.chain||attack.splash) {
      const wet=this.terrain[target.row]?.[Math.round(target.x)]==='water';
      const radius=attack.chain?(wet?3:1.75):attack.splash;
      const rowLimit=attack.cross||wet?1:0;
      const hits=this.enemies.filter(e=>!handled.has(e.uid)&&e.hp>0&&Math.abs(e.row-target.row)<=rowLimit&&Math.abs(e.x-target.x)<=radius&&(!e.spec.air||attack.air));
      if(attack.chain&&wet&&hits.length) this.facts.chains++;
      for(const enemy of hits.slice(0,attack.chain?attack.chain+(wet?1:0)-1:18)) {
        if(attack.pull) enemy.x+=(target.x-enemy.x)*.64;
        this.hurt(enemy,attack.damage*.63,attack.type,attack);
      }
    }
    this.emit('hit',{row:target.row,x:target.x,kind:attack.type});
  }

  stepProjectiles(dt) {
    for(let i=this.projectiles.length-1;i>=0;i--) {
      const p=this.projectiles[i];
      p.time+=dt;
      const oldX=p.x;
      p.x+=dt*(p.attack.type==='heavy'?6.6:12);
      if(!p.flaming&&p.attack.type==='heavy') {
        const col=Math.floor(p.x+.5);
        const torch=this.grid[p.row]?.[col];
        if(torch?.spec.ignite&&col>p.from&&oldX<col+.5) {
          p.flaming=true;
          p.attack={...p.attack,burn:4};
          this.facts.ignitions++;
          this.emit('combo',{row:p.row,x:col,combo:'ignite'});
        }
      }
      const target=p.target.hp>0?p.target:this.enemies.find(e=>e.hp>0&&e.row===p.row&&e.x>=oldX&&e.x<=p.x+.12&&(!e.spec.air||p.attack.air));
      const hit=target&&p.x>=target.x-.12;
      if(hit) this.impact(target,p.attack);
      if(hit||p.x>this.level.cols+.6||p.time>p.ttl) {
        const last=this.projectiles.pop();
        if(i<this.projectiles.length) this.projectiles[i]=last;
        this.projectilePool.push(p);
      }
    }
  }

  stepTower(tower,towers,dt) {
    if(tower.hp<=0) return;
    const spec=tower.spec;
    tower.flash=Math.max(0,tower.flash-dt);
    tower.pose=Math.max(0,tower.pose-dt);
    tower.suppress=Math.max(0,tower.suppress-dt);
    const regen=(spec.regen??0)+(tower.mastery==='fortify'?3:0);
    if(regen) tower.hp=Math.min(tower.maxHp,tower.hp+regen*dt);
    if(this.terrain[tower.row][tower.col]==='lava'&&spec.metal) this.hurtTower(tower,2*dt);
    if(this.time>=tower.supportAt&&(spec.income||spec.heal||spec.shield||spec.hex)) {
      const supportBoost=(tower.supportScale??1)*(tower.mastery==='medic'?1.25:1);
      tower.supportAt=this.time+spec.period*(tower.mastery==='tempo'?.85:1);
      if(spec.income&&!this.reverse) {
        const income=Math.round(spec.income*(tower.supportScale??1))+(tower.mastery==='harvest'?12:0);
        if(spec.automatic) { this.bananas+=income; this.emit('collect',{row:tower.row,x:tower.col,amount:income}); }
        else { this.drop(tower.row,tower.col,income); this.emit('grow',{row:tower.row,x:tower.col}); }
        tower.pose=.28;
      }
      if(spec.heal||spec.shield) for(const ally of towers) {
        if(distance(tower,ally)>spec.aura||ally.hp<=0||(spec.repair&&organic(ally))||(spec.organic&&!organic(ally))) continue;
        if(spec.heal) {
          const restored=Math.min(Math.max(0,ally.maxHp-ally.hp),spec.heal*supportBoost);
          ally.hp+=restored;
          this.facts.healed+=restored;
        }
        if(spec.shield) ally.shield=Math.max(ally.shield,spec.shield*supportBoost);
        if(spec.clean) ally.suppress=0;
      }
      if(spec.hex) for(const enemy of this.enemies) if(distance(tower,enemy)<=spec.aura) enemy.effects.weak=3;
    }
    if(spec.damage&&this.time>=tower.attackAt) this.fire(tower,towers);
  }

  bossAction(unit,towers) {
    const {spec,row,x,phase}=unit;
    if(!unit.telegraph) {
      const newPhase=unit.hp/unit.maxHp<.31?3:unit.hp/unit.maxHp<.67?2:1;
      if(newPhase>phase) { unit.phase=newPhase; unit.actionAt=this.time; }
      if(this.time<unit.actionAt) return;
      unit.telegraph=this.time+2.6;
      this.emit('boss',{row,x,power:spec.power,phase:unit.phase});
      return;
    }
    if(this.time<unit.telegraph) return;
    unit.telegraph=0;
    unit.actionAt=this.time+Math.max(7,15-unit.phase*2);
    const lane=towers.filter(t=>t.row===row && Math.abs(t.col-x)<=4);
    const nearest=lane.sort((a,b)=>b.col-a.col).slice(0,unit.phase+1);
    switch(spec.power) {
      case 'charge':
        for(const t of nearest) this.hurtTower(t,48+unit.phase*14);
        unit.effects.fury=4;
        break;
      case 'summon':
        for(let i=0;i<unit.phase+1;i++) this.spawn({enemy:spec.minion,row:(row+i+1)%this.level.rows});
        break;
      case 'flood':
        for(let r=0;r<this.level.rows;r++) {
          const col=2+(r+unit.phase)%Math.max(1,this.level.cols-3);
          this.terrain[r][col]='water';
          this.terrainRevision++;
          if(this.grid[r][col]) this.grid[r][col].suppress=6;
        }
        break;
      case 'sand': for(const t of towers) if(t.col>=3) t.suppress=7; break;
      case 'portal':
        unit.row=(row+1)%this.level.rows;
        this.spawn({enemy:spec.minion,row,x:Math.min(this.level.cols-.25,x+1.5)});
        break;
      case 'frost': for(const t of towers) if(Math.abs(t.row-row)<=1) t.attackAt=Math.max(t.attackAt,this.time+4); break;
      case 'magma':
        for(const t of nearest) { this.hurtTower(t,76); this.terrain[t.row][t.col]='lava'; this.terrainRevision++; }
        break;
      case 'barrage': for(const t of towers.filter(t=>t.col>4&&Math.abs(t.row-row)<=1)) this.hurtTower(t,70); break;
      case 'shield':
        unit.shield=65+unit.phase*30;
        for(const e of this.enemies) if(e!==unit) e.shield=Math.max(e.shield,40);
        break;
      case 'rift':
        for(const t of towers.filter(t=>Math.abs(t.row-row)<=1&&Math.abs(t.col-x)<3)) this.hurtTower(t,55+unit.phase*7);
        this.spawn({enemy:spec.minion,row:(row+unit.phase)%this.level.rows,x:Math.min(this.level.cols-.25,x+1.7)});
        break;
    }
    this.emit('explode',{row,x,heavy:true});
  }

  stepEnemy(unit,towers,dt) {
    if(unit.hp<=0) return;
    const {spec,effects}=unit;
    unit.moving=false;
    unit.flash=Math.max(0,unit.flash-dt);
    unit.pose=Math.max(0,unit.pose-dt);
    const burn=this.level.weather==='heat'?10:7;
    const statusBoost=1+(this.options.buildings?.lab??0)*.11;
    if(effects.burn>0) unit.hp-=burn*dt*statusBoost;
    if(effects.poison>0) unit.hp-=6.5*dt*statusBoost;
    if(unit.hp<=0) return;
    for(const key in effects) effects[key]=Math.max(0,effects[key]-dt*(key==='burn'&&this.level.weather==='rain'?1.8:1));
    if(spec.boss) this.bossAction(unit,towers);
    if(effects.freeze>0||effects.stun>0) return;
    if(this.time>=unit.actionAt&&!spec.boss) {
      unit.actionAt=this.time+6.6;
      if(spec.healer) for(const e of this.enemies) if(e!==unit&&distance(e,unit)<=1.8&&e.hp>0) e.hp=Math.min(e.maxHp,e.hp+46);
      if(spec.teleport&&unit.x>2.4) { unit.row=(unit.row+1)%this.level.rows; unit.x-=.4; }
      if(spec.rally) for(const e of this.enemies) if(distance(e,unit)<=1.4) e.effects.fury=3;
    }
    const reach=spec.ranged??.67;
    const canBite=!spec.air&&!((spec.burrow&&unit.x>2.6));
    let target=null;
    if(canBite||spec.ranged||unit.x<1.6){
      for(const tower of this.grid[unit.row]) {
        if(tower&&tower.hp>0&&!tower.spec.trap&&tower.col<=unit.x+.11&&unit.x-tower.col<=reach) target=tower;
      }
    }
    if(target&&spec.leap&&!unit.leapt) {unit.leapt=true;unit.x-=1.1;return;}
    if(target){
      if(this.time>=unit.attackAt) {
        unit.attackAt=this.time+(spec.boss?1.15:1.35);
        unit.pose=.26;
        const damage=spec.damage*(spec.smash&&target.spec.block?1.75:1)*(effects.weak>0?.6:1);
        this.hurtTower(target,damage);
        if(spec.venom||spec.chill||spec.mark) target.suppress=Math.max(target.suppress,spec.chill?4:2.5);
        if(spec.leech) unit.hp=Math.min(unit.maxHp,unit.hp+damage*.55);
        const reflection=(target.spec.thorns??0)+(target.mastery==='reflect'?16:0);
        if(reflection) this.hurt(unit,reflection,'pierce',{slow:target.spec.chillHit?3:0});
        this.emit('bite',{row:unit.row,x:target.col});
      }
      return;
    }
    const low=unit.hp<unit.maxHp*.5;
    const rush=(spec.sprint&&unit.x>5)||(spec.berserk&&low)||(spec.roll&&unit.x>4)||effects.fury>0;
    const tile=this.terrain[unit.row]?.[Math.max(0,Math.round(unit.x))];
    const flow=tile==='water'&&!spec.aquatic&&!spec.air?.86:1;
    unit.moving=true;
    unit.x-=dt*spec.speed*(effects.slow>0?.58:1)*(rush?1.35:1)*flow;
    if(unit.x<-.66) {
      unit.escaped=true;
      unit.hp=0;
      if(this.reverse) {
        this.facts.breaches++;
        this.integrity--;
        this.emit('breach',{row:unit.row,x:-.3});
        if(this.integrity<=0) this.status='won';
      } else if(this.guards[unit.row]&&!spec.boss) {
        this.guards[unit.row]=false;
        for(const other of this.enemies) if(other.row===unit.row&&other.x<2.8&&!other.spec.boss) other.hp=0;
        this.facts.guards++;
        this.emit('guard',{row:unit.row,x:0});
      } else {
        this.guards[unit.row]=false;
        this.integrity=Math.max(0,this.integrity-(spec.boss?2:1));
        this.emit('breach',{row:unit.row,x:-.3});
        if(this.integrity===0) this.status='lost';
      }
    }
  }

  reverseUnits() {
    return ['boar','hyena','rhino','bat','mole','croc'];
  }

  summon(id,row) {
    if(!this.reverse||!this.reverseUnits().includes(id)||this.status!=='running'||!this.cell(row,0)) return 'invalid';
    const cost=this.summonCost(id);
    if(this.bananas<cost) return 'price';
    if((this.summonCooldowns[id]??0)>this.time) return 'cooldown';
    this.bananas-=cost;
    this.summonCooldowns[id]=this.time+2.4;
    this.spawn({enemy:id,row});
    this.emit('place',{row,x:this.level.cols-1});
    return 'ok';
  }

  summonCost(id) {
    return {boar:55,hyena:65,rhino:115,bat:75,mole:90,croc:100}[id]??100;
  }

  updateReverse() {
    this.wave=Math.min(5,1+Math.floor(this.time/29));
    if(this.time>145) { this.status='lost'; return; }
    if(this.time>=this.incomeAt){this.incomeAt=this.time+5;this.bananas+=43;}
    if(this.time>=this.reverseAIAt){
      this.reverseAIAt=this.time+8;
      const planned=Array.from({length:this.level.rows},(_,row)=>{
        const lanes=this.grid[row];
        const raiders=this.enemies.filter(enemy=>enemy.row===row&&enemy.hp>0);
        const pressure=raiders.reduce((total,enemy)=>total+1+Math.max(0,7-enemy.x)*.45,0);
        const occupied=lanes.filter(Boolean).length;
        const flying=raiders.some(enemy=>enemy.spec.air);
        const armored=raiders.some(enemy=>enemy.armor>.25);
        return {row,score:pressure/(occupied+1)-occupied*.4,flying,armored};
      }).sort((left,right)=>right.score-left.score);
      for(const {row,flying,armored} of planned) {
        const tiles=this.grid[row];
        const col=[3,2,1,4,0].find(c=>!tiles[c]&&this.terrain[row][c]==='ground');
        if(col===undefined) continue;
        const towers=tiles.filter(Boolean);
        const onlySupport=towers.every(tower=>!tower.spec.damage);
        const choice=flying||armored?'archer':onlySupport?'thrower':
          towers.some(tower=>tower.spec.block)?'frost':'gorilla';
        this.addTower(choice,row,col);
        break;
      }
    }
  }

  step(dt) {
    if(this.status!=='running'||!Number.isFinite(dt)||dt<=0) return;
    dt=Math.min(.1,dt);
    this.time+=dt;
    if(this.reverse) this.updateReverse();
    else {
      if(this.time>=this.incomeAt) {
        this.incomeAt+=7.8;
        this.drop(Math.floor(this.random()*this.level.rows),.4+this.random()*(this.level.cols-2),this.level.income+(this.options.buildings?.farm??0)*6);
      }
      for(let i=this.drops.length-1;i>=0;i--) if(this.drops[i].expires<this.time) this.drops.splice(i,1);
      const schedule=this.level.waves;
      if(this.level.mode==='survival'&&this.wave>=schedule.length) schedule.push(makeWave(this.level,this.wave));
      while(this.wave<schedule.length&&this.time>=schedule[this.wave].at) {
        const next=schedule[this.wave++];
        for(const unit of next.units) this.pending.push({...unit,at:next.at+unit.at});
        this.emit('wave',{wave:this.wave,final:this.level.mode!=='survival'&&this.wave===schedule.length});
      }
      for(let i=this.pending.length-1;i>=0;i--) if(this.pending[i].at<=this.time) this.spawn(this.pending.splice(i,1)[0]);
    }
    const towers=this.grid.flat().filter(Boolean);
    for(const tower of towers) this.stepTower(tower,towers,dt);
    this.stepProjectiles(dt);
    for(const enemy of [...this.enemies]) this.stepEnemy(enemy,towers,dt);
    for(const tower of towers) if(tower.hp<=0&&this.grid[tower.row][tower.col]===tower) {
      this.grid[tower.row][tower.col]=null;
      this.fallen={id:tower.id,row:tower.row,col:tower.col};
      this.emit('fall',{row:tower.row,x:tower.col,tower});
      if(tower===this.outpost&&!this.reverse) this.status='lost';
    }
    for(let i=this.enemies.length-1;i>=0;i--) {
      const enemy=this.enemies[i];
      if(enemy.hp>0) continue;
      this.enemies.splice(i,1);
      if(!enemy.escaped) {
        this.kills++;
        if(enemy.spec.air) this.facts.airKills++;
        if(enemy.spec.metal) this.facts.metalKills++;
        if(enemy.spec.boss) this.bossKills++;
        this.emit('defeat',{row:enemy.row,x:enemy.x,enemy});
        if(enemy.spec.spawnOnDeath) this.spawn({enemy:enemy.spec.spawnOnDeath,row:enemy.row,x:enemy.x});
        if(enemy.spec.deathburst) for(const t of this.grid[enemy.row]) if(t&&Math.abs(t.col-enemy.x)<1.4) this.hurtTower(t,44);
        if(!this.reverse&&(enemy.spec.boss||this.kills%4===0)) this.drop(enemy.row,Math.max(0,enemy.x),enemy.spec.boss?100:23);
      }
    }
    if(this.status==='running'&&!this.reverse&&this.level.mode!=='survival'&&this.wave===this.level.waves.length&&!this.pending.length&&!this.enemies.length) {
      this.status=this.level.boss&&!this.bossKills?'lost':'won';
    }
  }
}

export function tickFrame(battle, frame, step = 1/30) {
  while (frame.accumulator + 1e-9 >= step && battle.status==='running') {
    battle.step(step);
    frame.accumulator=Math.max(0,frame.accumulator-step);
  }
  return clamp(frame.accumulator,0,step);
}


const stateFields=[
  'terrain','terrainRevision','pending','drops','guards','integrity','maxIntegrity','cooldowns','summonCooldowns','bananas',
  'time','wave','kills','bossKills','placed','seen','facts','actions','status','incomeAt','abilityAt','haste',
  'overclock','serial','reverseAIAt','fallen'
];

export function battleSnapshot(battle) {
  const towers=battle.grid.map(row=>row.map(tower=>{
    if(!tower) return null;
    const {spec,...data}=tower;
    return data;
  }));
  const units=battle.enemies.map(enemy=>{
    const {spec,...data}=enemy;
    return data;
  });
  const projectiles=battle.projectiles.map(({target,...projectile})=>({...projectile,targetId:target.uid}));
  return {
    ...Object.fromEntries(stateFields.filter(key=>battle[key]!==undefined).map(key=>[key,battle[key]])),
    level:battle.level, deck:battle.deck, options:battle.options, seed:battle.random.state(),
    towers, units, projectiles
  };
}

export function restoreBattle(snapshot) {
  const {level,deck,options,towers,units,projectiles}=snapshot;
  if(snapshot.status!=='running'||!Number.isFinite(snapshot.time)||!Number.isInteger(level?.number)||
    level.number<1||level.number>200||![4,5].includes(level.rows)||![8,9].includes(level.cols)||
    !Array.isArray(level.waves)||!Array.isArray(level.terrain)||!Array.isArray(towers)||
    !Array.isArray(deck)||deck.length>6||!Array.isArray(units)||!Array.isArray(projectiles)) throw Error('Invalid battle');
  const battle=new Battle(level,deck,options);
  for(const field of stateFields) if(snapshot[field]!==undefined) battle[field]=structuredClone(snapshot[field]);
  battle.random=random(snapshot.seed>>>0);
  battle.grid=towers.map(row=>row.map(tower=>{
    if(!tower) return null;
    if(!Object.hasOwn(defenders,tower.id)||!battle.cell(tower.row,tower.col)) throw Error('Invalid defender');
    return {...tower,spec:defenders[tower.id]};
  }));
  if(level.trial==='outpost') battle.outpost=battle.grid[Math.floor(level.rows/2)][2];
  battle.enemies=units.map(unit=>{
    if(!Object.hasOwn(enemies,unit.id)||!battle.cell(unit.row,0)) throw Error('Invalid enemy');
    return {...unit,spec:enemies[unit.id]};
  });
  const targets=new Map(battle.enemies.map(unit=>[unit.uid,unit]));
  battle.projectiles=projectiles.map(({targetId,...projectile})=>({
    ...projectile,target:targets.get(targetId)??{uid:targetId,hp:0}
  }));
  battle.events.length=0;
  return battle;
}