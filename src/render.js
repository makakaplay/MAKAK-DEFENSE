import { artIndex, colors, worldPath } from './art.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
const TAU=Math.PI*2;
const recentImages=new Map();
function image(index,path) {
  let asset=recentImages.get(index);
  if(!asset){
    asset=new Image();
    asset.src=path;
    recentImages.set(index,asset);
  }
  return asset;
}

function ellipse(ctx,x,y,radiusX,radiusY,fill) {
  ctx.fillStyle=fill;
  ctx.beginPath();
  ctx.ellipse(x,y,radiusX,radiusY,0,0,TAU);
  ctx.fill();
}

function banana(ctx,x,y,r) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.27);
  ctx.lineWidth=Math.max(1,r*.14);
  ctx.strokeStyle='#5e3811';
  ctx.fillStyle='#ffde71';
  ctx.beginPath();
  ctx.moveTo(-r*.8,r*.35);
  ctx.bezierCurveTo(-r*.15,r*.5,r*.46,-r*.22,r*.65,-r*.85);
  ctx.lineTo(r*.87,-r*.69);
  ctx.bezierCurveTo(r*.85,r*.26,-r*.04,r*.99,-r*.77,r*.64);
  ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.strokeStyle='#b57328';
  ctx.moveTo(-r*.51,r*.57);ctx.quadraticCurveTo(r*.3,r*.48,r*.62,-r*.36);ctx.stroke();
  ctx.restore();
}

export class ArenaRenderer {
  constructor(canvas,level,quality) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.level=level;
    this.quality=quality;
    this.background=image('world-'+level.world,worldPath(level.world));
    this.particles=[];
    this.effects=[];
    this.fallen=[];
    this.size={w:1,h:1,x:0,y:0,cw:1,ch:1};
    this.scale=1;
    this.observer=new ResizeObserver(()=>this.resize());
    this.observer.observe(canvas);
    this.resize();
  }

  resize() {
    const {width:w,height:h}=this.canvas.getBoundingClientRect();
    if(w<1||h<1) return;
    this.scale=Math.min(window.devicePixelRatio||1,this.quality==='low'?1:1.75,1680/w);
    this.canvas.width=Math.round(w*this.scale);
    this.canvas.height=Math.round(h*this.scale);
    const tall=h>w*.9;
    const inset=tall?.07:.105;
    this.size={w,h,x:w*inset,y:h*.115,cw:w*(.94-inset)/this.level.cols,ch:h*.8/this.level.rows};
  }

  destroy() { this.observer.disconnect(); }

  position(row,x) {
    const {x:ox,y,cw,ch}=this.size;
    return {x:ox+(x+.5)*cw,y:y+(row+.51)*ch};
  }

  hit(x,y,battle) {
    const {x:ox,y:oy,cw,ch}=this.size;
    for(let i=battle.drops.length-1;i>=0;i--){
      const drop=battle.drops[i];
      const p=this.position(drop.row,drop.x);
      const dx=x-(p.x+cw*.23),dy=y-(p.y-ch*.19);
      if(dx*dx+dy*dy<Math.max(14,Math.min(cw,ch)*.29)**2) return {drop:drop.id};
    }
    const row=Math.floor((y-oy)/ch),col=Math.floor((x-ox)/cw);
    if(battle.cell(row,col)) return {row,col};
    return null;
  }

  sprite(unit,x,y,size,clock,enemy=false) {
    const {ctx}=this;
    const id=artIndex(unit.spec);
    const bitmap=image(id,'./assets/unit-'+id+'.webp');
    const air=enemy&&unit.spec.air;
    const vertical=Math.sin(clock*(enemy?8:3.3)+(unit.uid??unit.col*3))*(enemy?2.1:1);
    const lift=air?size*.15+Math.sin(clock*4)*4:0;
    const lean=unit.pose>0?(enemy?-1:1)*unit.pose*size*.29:0;
    ellipse(ctx,x,y+size*.22,size*.31,size*.085,'#03091691');
    ctx.save();
    if(enemy && ((unit.spec.hidden&&unit.x>=3&&!unit.effects.reveal)||(unit.spec.burrow&&unit.x>2.6))) ctx.globalAlpha=.37;
    const frozen=enemy&&unit.effects.freeze>0;
    if(frozen) ellipse(ctx,x,y,size*.44,size*.36,'#7ae0ff5b');
    if(unit.shield>0) ellipse(ctx,x,y,size*.47,size*.43,'#64ddfc40');
    if(enemy&&unit.effects.burn>0) ellipse(ctx,x,y+size*.18,size*.39,size*.19,'#ff934752');
    if(enemy&&unit.effects.poison>0) ellipse(ctx,x,y+size*.18,size*.38,size*.16,'#a8fe6050');
    if(bitmap.complete&&bitmap.naturalWidth) {
      ctx.translate(x+lean,y+vertical-lift);
      if(unit.flash>0&&this.quality!=='low') ctx.filter=enemy?'brightness(1.68)':'brightness(1.35) saturate(1.3)';
      ctx.drawImage(bitmap,-size/2,-size*.61,size,size);
    } else {
      ctx.fillStyle=enemy?'#d48e62':'#a9d084';
      ctx.beginPath();ctx.moveTo(x-size*.32,y+size*.2);ctx.lineTo(x-size*.21,y-size*.29);
      ctx.lineTo(x+size*.18,y-size*.31);ctx.lineTo(x+size*.32,y+size*.15);ctx.fill();
    }
    ctx.restore();
    if(unit.hp<unit.maxHp*.995&&!unit.spec.boss) {
      const w=size*.47, by=y-size*.54-lift;
      ctx.fillStyle='#10120fda';ctx.fillRect(x-w/2-1,by-1,w+2,5);
      ctx.fillStyle=enemy?'#ed936e':'#c6e884';ctx.fillRect(x-w/2,by,w*clamp(unit.hp/unit.maxHp,0,1),3);
    }
    if(frozen||enemy&&unit.effects.stun>0) {
      ctx.fillStyle=frozen?'#b9efff':'#fff79d';
      for(let i=0;i<3;i++) ellipse(ctx,x+Math.sin(clock*4+i*2)*size*.22,y-size*.43+Math.cos(i*2+clock*4)*size*.054-lift,2,2,ctx.fillStyle);
    }
  }

  feed(events) {
    const reduced=this.quality==='low';
    for(const ev of events) {
      if(ev.row===undefined) continue;
      const style=ev.type==='collect'?'#ffde72':ev.type==='place'?'#d5ef88':colors[ev.kind]??'#f1ba70';
      if(ev.type==='fall') this.fallen.push({unit:ev.tower,row:ev.row,x:ev.x,age:0});
      if(ev.type==='defeat') this.fallen.push({unit:ev.enemy,row:ev.row,x:ev.x,age:0,enemy:true});
      if(['shoot','hit','bite','place','collect','defeat','fall','guard','explode','combo','salvage','breach'].includes(ev.type)){
        const count=reduced?2:ev.type==='explode'?22:ev.type==='guard'?14:ev.type==='shoot'?3:7;
        for(let i=0;i<count&&this.particles.length<150;i++){
          const a=Math.random()*TAU;
          this.particles.push({row:ev.row,x:ev.x,dx:0,dy:0,vx:Math.cos(a)*(10+Math.random()*65),vy:Math.sin(a)*50-18,age:0,life:.21+Math.random()*.32,color:style,r:1+Math.random()*3});
        }
      }
      if(['collect','salvage','guard','explode','combo','boss'].includes(ev.type)) this.effects.push({...ev,age:0});
      if(ev.type==='shoot'&&['electric','arcane'].includes(ev.kind)) this.effects.push({...ev,age:0});
    }
    if(this.effects.length>45) this.effects.splice(0,this.effects.length-45);
    if(this.fallen.length>20) this.fallen.splice(0,this.fallen.length-20);
  }

  board(battle,cursor,time) {
    const {ctx,size:{w,h,x,y,cw,ch}}=this;
    if(this.background.complete&&this.background.naturalWidth) ctx.drawImage(this.background,0,0,w,h);
    else {ctx.fillStyle='#243826';ctx.fillRect(0,0,w,h);}
    ctx.fillStyle='#08190836';ctx.fillRect(0,0,w,h);
    const tileColors={water:'#2a80a269',lava:'#a13d1f87',power:'#39c5af47',rubble:'#473b32a5'};
    for(let row=0;row<battle.level.rows;row++){
      const cy=y+row*ch;
      const px=x-cw*.48,py=cy+ch*.51;
      if(!battle.reverse){
        ellipse(ctx,px,py,Math.min(cw*.25,16),Math.min(ch*.18,12),battle.guards[row]?'#eada723a':'#100f11aa');
        ctx.fillStyle=battle.guards[row]?'#d5e882':'#7b6957';
        ctx.font='bold '+Math.max(10,Math.min(cw*.28,16))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(battle.guards[row]?'◆':'·',px,py);
      }
      for(let col=0;col<battle.level.cols;col++){
        const cx=x+col*cw;
        const terrain=battle.terrain[row][col];
        const focused=cursor?.row===row&&cursor?.col===col;
        const valid=focused&&cursor.valid;
        ctx.fillStyle=focused?(valid?'#c6ed7e4c':'#f1ae6350'):tileColors[terrain]??((row+col)%2?'#a1cf6a16':'#04160d15');
        ctx.beginPath();ctx.roundRect(cx+1,cy+1,cw-2,ch-2,Math.min(7,cw*.12));ctx.fill();
        ctx.strokeStyle=focused?(valid?'#e5fca9':'#ffc480'):'#c5dd8e30';
        ctx.lineWidth=focused?1.7:1;ctx.stroke();
        if(terrain!=='ground') {
          const label={water:'≈',lava:'≋',power:'ϟ',rubble:'▱'}[terrain];
          ctx.fillStyle='#fcf1d29e';ctx.font='bold '+Math.min(18,cw*.34)+'px sans-serif';ctx.textAlign='center';
          ctx.fillText(label,cx+cw*.17,cy+ch*.83);
        }
      }
    }
    const weather=battle.level.weather;
    const mist={night:'#17174635',fog:'#d4e5e321',storm:'#18295335',snow:'#d0edff20',sand:'#dc964532',heat:'#ca573712',wind:'#8cc8ef14'};
    if(mist[weather]) {ctx.fillStyle=mist[weather];ctx.fillRect(0,0,w,h);}
    if(this.quality==='high'&&['rain','storm','sand','snow','wind'].includes(weather)) {
      ctx.strokeStyle=weather==='sand'?'#f7bf5e70':weather==='snow'?'#ffffff8c':'#b7e7f366';
      ctx.lineWidth=1;ctx.beginPath();
      for(let i=0;i<34;i++){
        const xx=(i*193+time*(weather==='sand'?134:28))%w,yy=(i*117+time*(weather==='snow'?15:78))%h;
        ctx.moveTo(xx,yy);ctx.lineTo(xx+(weather==='sand'?15:3),yy+(weather==='snow'?2:9));
      }
      ctx.stroke();
    }
  }

  draw(battle,cursor,delta,clock) {
    const {ctx,size,scale}=this;
    const {w,h,cw,ch}=size;
    if(w<2||h<2) return;
    ctx.setTransform(scale,0,0,scale,0,0);
    this.board(battle,cursor,clock);
    const base=Math.min(cw*1.12,ch*.97,w*.12);
    for(const effect of this.fallen) {
      effect.age+=delta;
      if(effect.age>.3) continue;
      const p=this.position(effect.row,effect.x);
      ctx.save();
      ctx.globalAlpha=clamp(1-effect.age*3.3,0,1);
      this.sprite(effect.unit,p.x,p.y+effect.age*24,base,clock,effect.enemy);
      ctx.restore();
    }
    this.fallen=this.fallen.filter(entry=>entry.age<=.3);
    for(let row=0;row<battle.level.rows;row++){
      for(const tower of battle.grid[row]) if(tower){
        const p=this.position(row,tower.col);
        this.sprite(tower,p.x,p.y,base,clock);
      }
      for(const enemy of battle.enemies) if(enemy.row===row) {
        const p=this.position(row,enemy.x);
        if(enemy.telegraph>0) {
          ctx.strokeStyle='#ffba729d';ctx.lineWidth=2;ctx.beginPath();
          ctx.ellipse(p.x,p.y,base*(.55+Math.sin(clock*13)*.11),base*.27,0,0,TAU);ctx.stroke();
        }
        this.sprite(enemy,p.x,p.y,base*(enemy.spec.boss?1.6:1),clock,true);
      }
    }
    for(const shot of battle.projectiles) {
      const p=this.position(shot.row,shot.x);
      const arc=shot.attack.type==='heavy'?Math.sin(Math.min(Math.PI,shot.time*6))*ch*.19:0;
      const fill=shot.flaming?'#ff9866':colors[shot.attack.type]??'#ffe68a';
      if(shot.flaming) ellipse(ctx,p.x-2,p.y-arc-ch*.15,9,6,'#ff88575e');
      ellipse(ctx,p.x,p.y-arc-ch*.15,clamp(cw*.065,3,7),clamp(cw*.042,2,5),fill);
    }
    for(const drop of battle.drops) {
      const p=this.position(drop.row,drop.x);
      p.x+=cw*.23;p.y-=ch*.19;
      const a=drop.expires-battle.time<3?.56+Math.sin(clock*12)*.27:1;
      ctx.save();ctx.globalAlpha=a;
      const r=clamp(cw*.155,6,14);
      ellipse(ctx,p.x,p.y,r+2,r+2,'#674219de');
      ellipse(ctx,p.x,p.y,r,r,'#dc9f40');
      banana(ctx,p.x,p.y,r*.78);
      ctx.restore();
    }
    for(const p of this.particles) {
      p.age+=delta;p.dx+=p.vx*delta;p.dy+=p.vy*delta;p.vy+=delta*77;
      if(p.age>p.life) continue;
      const center=this.position(p.row,p.x);
      ctx.globalAlpha=1-p.age/p.life;
      ellipse(ctx,center.x+p.dx,center.y+p.dy,p.r,p.r,p.color);
    }
    ctx.globalAlpha=1;
    this.particles=this.particles.filter(p=>p.age<=p.life);
    for(const effect of this.effects) {
      effect.age+=delta;
      const age=effect.age;
      const p=this.position(effect.row,effect.x);
      if(age>.85) continue;
      ctx.save();ctx.globalAlpha=clamp(1-age/ .85,0,1);
      if(effect.amount) {
        ctx.font='bold '+clamp(cw*.25,11,22)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#fff0a7';ctx.strokeStyle='#272116';ctx.lineWidth=3;
        const message=(effect.amount>0?'+':'')+effect.amount;
        ctx.strokeText(message,p.x,p.y-age*45);ctx.fillText(message,p.x,p.y-age*45);
      } else if(effect.targetX!==undefined&&age<.23){
        const target=this.position(effect.targetRow,effect.targetX);
        ctx.strokeStyle=colors[effect.kind]??'#b4f8e9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y-ch*.12);
        for(let i=1;i<=5;i++)ctx.lineTo(p.x+(target.x-p.x)*i/5,p.y+(target.y-p.y)*i/5+Math.sin(i*12+effect.age*15)*8-ch*.12);
        ctx.stroke();
      } else if(effect.type==='guard') {
        ctx.fillStyle='#f9ed9676';ctx.fillRect(size.x,p.y-ch*.35,cw*(.8+age*7),ch*.7);
      } else {
        ctx.lineWidth=2;ctx.strokeStyle=effect.combo==='shatter'?'#afeaff':'#facc86';
        ctx.beginPath();ctx.arc(p.x,p.y,5+age*(effect.type==='explode'?85:45),0,TAU);ctx.stroke();
      }
      ctx.restore();
    }
    this.effects=this.effects.filter(e=>e.age<=.85);
  }
}

