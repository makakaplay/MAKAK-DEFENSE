export class GameAudio {
  constructor(settings) {
    this.settings=settings;
    this.context=null;
    this.note=0;
    this.next=0;
    this.lastFx={};
  }

  unlock() {
    try {
      const Context=globalThis.AudioContext??globalThis.webkitAudioContext;
      if(!Context) return;
      this.context??=new Context();
      if(this.context.state==='suspended') void this.context.resume().catch(()=>{});
    } catch {}
  }

  tone(freq,seconds,volume,type='sine',offset=0,end=freq) {
    if(!this.context||this.context.state!=='running'||volume<=0) return;
    const time=this.context.currentTime+offset;
    const oscillator=this.context.createOscillator(),gain=this.context.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(freq,time);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(19,end),time+seconds);
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(volume,time+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,time+seconds);
    oscillator.connect(gain);gain.connect(this.context.destination);
    oscillator.start(time);oscillator.stop(time+seconds+.015);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  }

  effect(type,kind) {
    if(!this.context) return;
    const now=this.context.currentTime;
    const tones={
      click:[410,560,.07,'sine'],place:[245,360,.14,'triangle'],collect:[580,960,.16,'triangle'],
      shoot:[175,88,.08,'sine'],hit:[105,64,.1,'triangle'],bite:[130,52,.12,'sine'],
      explode:[135,37,.32,'triangle'],guard:[270,58,.34,'triangle'],boss:[164,49,.55,'triangle'],
      wave:[311,466,.32,'triangle'],final:[220,523,.58,'triangle'],defeat:[170,85,.18,'sine'],ability:[440,880,.4,'sine'],loss:[370,155,.53,'triangle'],
      win:[523,783,.55,'triangle'],achievement:[659,985,.48,'sine'],unlock:[440,660,.38,'sine'],
    };
    if(!tones[type]||(this.lastFx[type]??-1)+.09>now) return;
    this.lastFx[type]=now;
    const elements={ice:[640,780,.08,'sine'],fire:[143,52,.12,'triangle'],electric:[410,55,.09,'sawtooth'],
      poison:[125,170,.11,'sine'],arcane:[295,650,.16,'triangle'],pierce:[350,170,.07,'sine'],heavy:[110,44,.1,'triangle']};
    const [base,end,length,wave]=(type==='shoot'||type==='hit')&&elements[kind]?elements[kind]:tones[type];
    const volume=this.settings.master*this.settings.sfx/10000*(type==='shoot'||type==='hit'?.042:.12);
    this.tone(base,length,volume,wave,0,end);
    if(type==='final') for(const [index,note] of [233,311,466].entries()) this.tone(note,.31,volume*.8,'triangle',index*.12);
    if(type==='win') for(const [index,note] of [392,494,587,784].entries()) this.tone(note,.4,volume*.8,'triangle',index*.12);
  }

  music(world=0,boss=false) {
    if(!this.context||this.context.state!=='running'||document.hidden) return;
    const now=this.context.currentTime;
    if(this.next>now) return;
    const themes=[
      [0,7,9,12,7,4,0,4], [0,3,7,10,7,2,3,7], [0,5,7,12,5,9,7,2], [0,1,7,8,7,1,3,5],
      [0,5,8,12,5,3,8,5], [0,2,7,9,12,7,2,4], [0,3,6,9,5,8,6,3], [0,5,7,10,7,5,2,3],
      [0,12,7,3,10,5,7,3], [0,3,7,12,10,8,5,7],
    ];
    const bosses=[
      [0,0,6,3,7,3,6,3],[0,8,7,1,6,3,10,7],[0,2,5,8,0,5,3,2],[0,1,4,7,11,7,4,1],
      [0,7,12,8,3,8,7,3],[0,2,6,9,7,2,9,6],[0,0,3,6,11,10,6,3],[0,7,0,1,7,6,3,0],
      [0,12,3,15,7,4,11,2],[0,1,5,6,10,11,6,1],
    ];
    const sequence=boss?bosses[world]??bosses[0]:themes[world]??themes[0];
    const root=110*2**((world%5-2)/12);
    const volume=this.settings.master*this.settings.music/10000;
    this.next=now+(boss?.225:.34+world%3*.045);
    const index=this.note++%8;
    const timbre=world===8?'square':[1,4,5].includes(world)?'sine':'triangle';
    this.tone(root*2**(sequence[index]/12)*(boss?1:2),.47,volume*(world===8?.022:.055),timbre);
    if([2,3,6,7].includes(world)&&index%2) this.tone(76+world*6,.085,volume*.034,'triangle',.04,38);
    if(boss&&index%4===0) this.tone(root*.74,.19,volume*.085,'triangle',.07,root*.31);
    if(index%2===0) this.tone(root,.26,volume*.065,'sine',.04,root*.57);
    if(index===7) this.tone(root*4,.31,volume*.035,'sine',.13,root*3.8);
  }
}

