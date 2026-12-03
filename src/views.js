export function createViews(ctx) {
  const { t,n,s,artFrame,buildingFrame,worldPath,VERSION,worlds,defenders,enemies,enemyIds,bossIds,commanders,modes,buildings,weatherRules,trials,traits,weaknesses,combos,effects,achievements,nextCampaign,defenderUnlocked,research,previewMastery,rankEffect,villageBenefits,bossTactics }=ctx;
  const btn=(action,label,kind='',extra='')=>`<button class="button ${kind}" data-action="${action}" ${extra}>${label}</button>`;
  const portrait=(frame,cls='')=>{
    if(frame.columns===1) return `<img class="${cls}" src="${frame.path}" alt="" draggable="false">`;
    const px=100*(frame.index%frame.columns)/(frame.columns-1);
    const py=100*Math.floor(frame.index/frame.columns)/(frame.columns-1);
    return `<span class="portrait ${cls}" aria-hidden="true" style="--sprite:url('${frame.path}');--sprite-x:${px}%;--sprite-y:${py}%"></span>`;
  };
  const img=(unit,cls='')=>portrait(artFrame(unit),cls);
  const header=(screen)=>{
    const entries=[['map',t('Кампания','Campaign')],['modes',t('Режимы','Modes')],['codex',t('Энциклопедия','Codex')],['settlement',t('Поселение','Village')]];
    return `<header class="site-head"><div class="wrap head-inner"><button class="brand" data-action="home" aria-label="MAKAK PLAY · ${t('Главная','Home')}"><img src="./assets/icon-192.png" alt=""><span>MAKAK <b>PLAY</b></span></button><nav class="site-nav" aria-label="${t('Навигация','Navigation')}">${entries.map(([id,label])=>`<button data-action="${id}" ${id===screen?'aria-current="page"':''}>${label}</button>`).join('')}</nav><div class="head-tools"><button class="tool currency" data-action="profile" aria-label="${t('Профиль','Profile')}" title="${t('Профиль','Profile')}">◈ ${s().wallet.stars}</button><button class="tool" data-action="language" aria-label="${t('Switch language to English','Переключить язык на русский')}">${t('EN','RU')}</button><button class="tool square" data-action="settings" aria-label="${t('Настройки','Settings')}" title="${t('Настройки','Settings')}">⚙</button></div></div></header>`;
  };
  const footer=()=>`<footer class="site-foot"><div class="wrap"><span>MAKAK PLAY · ${VERSION}</span><button class="link-button" data-action="about">${t('Об игре','About')}</button></div></footer>`;
  const screen=(title,desc,body,back='home')=>`<main class="wrap screen"><button class="back-link" data-action="${back}">‹ ${t('Назад','Back')}</button><h1 class="screen-title">${title}</h1>${desc?`<p class="screen-sub">${desc}</p>`:''}${body}</main>`;
  const chips=entries=>`<div class="chips">${entries.map(value=>`<span class="chip">${value}</span>`).join('')}</div>`;
  const label=(title,id,values,current)=>`<label class="field">${title}<select data-option="${id}">${values.map(([value,name])=>`<option value="${value}" ${String(value)===String(current)?'selected':''}>${name}</option>`).join('')}</select></label>`;
  const currencyNames=()=>({coins:t('Монеты','Coins'),stars:t('Звёзды','Stars'),crystals:t('Кристаллы','Crystals'),parts:t('Детали','Parts'),seeds:t('Семена','Seeds')});
  const stats=(entries)=>`<div class="stats">${entries.map(([key,value])=>`<div class="stat">${key}<strong>${value}</strong></div>`).join('')}</div>`;

  function home(canResume) {
    const next=nextCampaign(s());
    const region=worlds[(next-1)/20|0];
    const cards=[
      ['map',t('Карта кампании','Campaign Map'),t('10 миров · 200 операций','10 worlds · 200 operations'),worldPath(0)],
      ['modes',t('Режимы игры','Game Modes'),t('Испытания, выживание и песочница','Challenges, survival, and sandbox'),worldPath(3)],
      ['codex',t('Энциклопедия','Field Guide'),t('Защитники, враги и тактика','Defenders, enemies, and tactics'),worldPath(4)]
    ];
    return `<main>
      <section class="hero"><div class="wrap hero-content">
        <p class="eyebrow">${t('ОРИГИНАЛЬНАЯ ИГРА MAKAK PLAY','A MAKAK PLAY ORIGINAL')}</p>
        <h1 class="game-title"><span>MAKAK</span><span>DEFENSE</span></h1>
        <p class="hero-copy">${t('Собери отряд макак. Удержи рубеж и верни джунглям свободу.','Rally your macaques. Hold the line and take back the jungle.')}</p>
        <div class="actions">${btn('continue','▶ &nbsp;'+(next===1?t('Начать кампанию','Start campaign'):t('Продолжить кампанию','Continue campaign')),'primary')}${btn('map',t('Карта миров','World map'))}${canResume?btn('resume-saved',t('Вернуться в бой','Resume battle')):''}</div>
      </div></section>
      <section class="wrap home-strip"><div class="section-head"><h2>${t('Полевой штаб','Field Headquarters')}</h2><p>${t('Текущая операция','Current operation')} ${String(next).padStart(2,'0')} · ${n(region.name)}</p></div><div class="home-cards">${cards.map(([id,title,sub,art])=>`<button class="home-card" data-action="${id}" style="--art:url('${art}')"><span><strong>${title}</strong><small>${sub}</small></span><span class="card-arrow" aria-hidden="true">→</span></button>`).join('')}</div></section>
    </main>`;
  }

  function map(selected) {
    const world=worlds[selected];
    const tabs=worlds.map((w,index)=>`<button class="world-tab ${index===selected?'active':''}" style="--tone:${w.color}" data-action="world" data-id="${index}" aria-pressed="${index===selected}"><span>${index+1}</span><b>${n(w.name)}</b><small>${index*20+1}–${index*20+20}</small></button>`).join('');
    const levels=Array.from({length:20},(_,i)=>{
      const level=selected*20+i+1, current=nextCampaign(s())===level;
      const stars=s().stars[level]??0;
      const status=stars?'★'.repeat(stars):level>s().unlocked?'—':i===19?t('Босс','Boss'):i%5===4?t('Испытание','Trial'):'·';
      return `<button class="level ${current?'current':''} ${i===19?'boss':''}" data-action="level" data-id="${level}" ${level>s().unlocked?'disabled':''} aria-label="${t('Операция','Operation')} ${level}${stars?', '+stars+' '+t('звёзд','stars'):''}"><span>${String(level).padStart(2,'0')}</span><small>${status}</small></button>`;
    }).join('');
    return screen(t('Карта миров','World Map'),t('Выберите операцию и подготовьте отряд к следующей волне.','Choose an operation and prepare the squad for the next wave.'),
      `<div class="map-grid"><nav class="world-list" aria-label="${t('Миры','Worlds')}">${tabs}</nav><section class="world-body"><div class="world-banner" style="--art:url('${worldPath(selected)}')"><p class="eyebrow">${t('Мир','World')} ${selected+1} · ${n(world.name)}</p><h2>${n(world.chapter)}</h2><p>${n(world.story)}</p></div><div class="levels">${levels}</div></section></div>`);
  }

  function pick(unit,kind,pressed=false,index=null,disabled=false,cost=unit.cost) {
    return `<button class="pick" data-action="${kind}" data-id="${unit.id}" aria-pressed="${pressed}" ${disabled?'disabled':''} title="${unit.text?n(unit.text):n(unit.name)}">
      ${index===null?'':`<span class="slot">${index+1}</span>`}${img(unit)}<span>${n(unit.name)}</span><span class="cost">${cost}</span>${kind==='card'?'<span class="card-timer"></span>':''}</button>`;
  }

  function briefing(level,picks,commander,sandbox,bossRun) {
    const region=worlds[level.world], reverse=level.mode==='reverse', draft=level.mode==='random', free=level.mode==='sandbox';
    const trial=trials.find(x=>x[0]===level.trial);
    const threats=reverse?[]:[...new Set(level.waves.flatMap(wave=>wave.units.map(unit=>unit.enemy)))].sort((a,b)=>Number(!!enemies[b].boss)-Number(!!enemies[a].boss));
    const units=Object.values(defenders).filter(d=>(free||defenderUnlocked(s(),d.id))&&!(level.trial==='nature'&&d.metal));
    const weather=weatherRules[level.weather];
    const bmode=modes.find(m=>m.id===level.mode);
    const title=level.boss?n(enemies[level.boss].name):`${t('Операция','Operation')} ${String(level.number).padStart(2,'0')}`;
    const blurb=reverse?t('Выберите захватчика и отправьте его по любой дорожке. Для победы нужны три прорыва обороны за 145 секунд.','Select a raider and send it down a lane. Break through three times within 145 seconds to win.'):n(level.operation?.story??region.story);
    const cover=`<div class="brief-banner" style="--art:url('${worldPath(level.world)}')"><p class="eyebrow">${n(bmode.name)} · ${n(region.name)}</p><h2>${title}</h2><p>${blurb}</p>${chips([weather[t(0,1)],level.rows+' × '+level.cols,reverse?t('145 секунд','145 seconds'):level.mode==='survival'?t('Бесконечные волны','Endless waves'):level.waveCount+' '+t('волн','waves'),level.bananas+' '+t('бананов на старте','starting bananas')])}</div>`;
    let side=`<section class="panel"><h2>${t('Разведданные','Intel')}</h2><p>${weather[t(2,3)]}</p>${trial?`<p class="note"><b>${trial[t(1,2)]}</b><br>${level.actionLimit?t('Лимит размещений','Placement limit')+' · '+level.actionLimit:trial[t(3,4)]}</p>`:''}`;
    if(level.operation?.garrison) side+=`<p class="note">${t('На поле уже есть гарнизон','A garrison is already deployed')} · ${[...new Set(level.operation.garrison.map(([id])=>n(defenders[id].name)))].join(', ')}</p>`;
    if(level.boss) side+=`<p class="note">${n(bossTactics[enemies[level.boss].power])}</p>`;
    if(threats.length) side+=`<div class="enemy-grid">${threats.map(id=>`<div class="enemy-chip" title="${enemyDetails(enemies[id])}">${img(enemies[id])}<span>${n(enemies[id].name)}</span></div>`).join('')}</div>`;
    if(!reverse) side+=label(t('Командир','Commander'),'commander',commanders.filter(c=>c.unlock<=s().unlocked||free).map(c=>[c.id,n(c.name)]),commander)+`<p>${n(commanders.find(c=>c.id===commander).text)}</p>`;
    if(free) {
      side+=label(t('Арена','Arena'),'sandbox-world',worlds.map(w=>[w.id,n(w.name)]),level.world)+
        label(t('Погода','Weather'),'sandbox-weather',[['auto',t('По арене','Arena default')],...Object.entries(weatherRules).map(([id,value])=>[id,value[t(0,1)]])],sandbox.weather??'auto')+
        `<label class="field">${t('Стартовые бананы','Starting bananas')}<input data-option="sandbox-bananas" type="number" min="100" max="3000" step="50" value="${level.bananas}"></label>
        <label class="field">${t('Волны','Waves')}<input data-option="sandbox-waves" type="number" min="1" max="10" value="${level.waveCount}"></label>`+
        label(t('Противники','Enemies'),'sandbox-enemy',[['auto',t('Набор мира','World roster')],...enemyIds.map(id=>[id,n(enemies[id].name)])],sandbox.enemyPool?.[0]??'auto');
    }
    if(level.mode==='boss') side+=label(t('Арена босса','Boss arena'),'boss-world',worlds.filter((_,index)=>s().stars[(index+1)*20]).map((w)=>[w.id,n(enemies[w.boss].name)]),level.world)+
      `<label class="field check"><input data-option="boss-run" type="checkbox" ${bossRun?'checked':''}>${t('Серия открытых боссов','Chain unlocked bosses')}</label>`;
    if(level.mode==='challenge') side+=label(t('Правила испытания','Trial rules'),'trial',trials.map(item=>[item[0],item[t(1,2)]]),level.trial);
    side+='</section>';
    const deck=reverse?`<section class="panel"><h2>${t('Ваши захватчики','Your raiders')}</h2><div class="enemy-grid">${['boar','hyena','rhino','bat','mole','croc'].map(id=>`<div class="enemy-chip">${img(enemies[id])}<span>${n(enemies[id].name)}</span></div>`).join('')}</div><p>${t('Гиены быстро пересекают поле, а мыши пролетают над стенами.','Hyenas cross the field quickly and bats fly over walls.')}</p></section>`:
      `<section class="panel"><div class="section-head"><h2>${t('Состав отряда','Squad loadout')}</h2><p>${picks.length} / 6</p></div><p>${draft?t('Колода составлена из доступных защитников.','Your deck was drafted from the unlocked roster.'):t('Выберите до шести защитников. Нажмите на выбранную карту, чтобы снять её.','Choose up to six defenders. Press a selected card to remove it.')}</p><div class="pick-grid">${(draft?picks.map(id=>defenders[id]):units).map(u=>pick(u,'pick',picks.includes(u.id),picks.includes(u.id)?picks.indexOf(u.id):null,draft)).join('')}</div>${draft?btn('reroll',t('Перемешать колоду','Reroll deck')):''}</section>`;
    return screen(t('Брифинг','Briefing'),'',cover+`<div class="pane">${deck}${side}</div><div class="actions" style="margin-top:14px">${btn('start','▶ &nbsp;'+t('Начать сражение','Start battle'),'primary',!reverse&&!picks.length?'disabled':'')}</div>`,level.mode==='campaign'?'map':'modes');
  }

  function modeScreen() {
    return screen(t('Игровые режимы','Game Modes'),t('Дополнительные задания постепенно открываются в кампании.','Additional missions unlock as you advance through the campaign.'),
      `<div class="list-grid">${modes.map(mode=>{
        const locked=mode.id==='boss'?!bossIds.some((_,index)=>s().stars[(index+1)*20]):mode.unlock>s().unlocked;
        const text=locked?(mode.id==='boss'?t('Победите босса в кампании','Defeat a campaign boss'):t('Операция','Operation')+' '+mode.unlock):t('Выбрать','Select')+' →';
        return `<article class="panel mode-card"><h2>${n(mode.name)}</h2><p>${n(mode.text)}</p>${btn('mode',text,locked?'':'primary',`data-id="${mode.id}" ${locked?'disabled':''}`)}</article>`;
      }).join('')}</div>`);
  }

  function settlement() {
    const names=currencyNames();
    const panel=`<div class="village-board">${
      buildings.map(([id,ru,en,desc,english,coin,base])=>{
        const rank=s().buildings[id]??0,cost=base*(rank+1);
        const benefit=villageBenefits[id], unlock=defenders[research[id]];
        const bonus=benefit[0]+t(benefit[1],benefit[2]).replace(/^([^%])/, ' $1');
        return `<article class="village-building rank-${rank}">
          ${portrait(buildingFrame(id),'building-art')}
          <div class="village-building-copy"><h2>${t(ru,en)}</h2>
            <p>${t(desc,english)} · +${bonus}</p>
            <div class="village-rank" aria-label="${t('Уровень здания','Building level')} ${rank} / 3">${Array.from({length:3},(_,i)=>`<span class="${i<rank?'filled':''}"></span>`).join('')}</div>
            <p class="research">${rank>=3?t('Исследование завершено','Research complete'):t('Ранг 3 открывает','Rank 3 unlocks')} · ${n(unlock.name)}</p>
            ${btn('build',rank===3?t('Максимальный ранг','Maximum rank'):`${t('Улучшить','Upgrade')} · ${cost} ${names[coin]}`,'',`data-id="${id}" ${rank===3||s().wallet[coin]<cost?'disabled':''}`)}
          </div></article>`;
      }).join('')
    }</div>`;
    return screen(t('Поселение','Village'),t('Развивайте здания за ресурсы, добытые в боях. Исследования на третьем ранге открывают защитников досрочно.','Improve buildings with resources earned in battle. Rank-three research can unlock defenders early.'),
      stats(Object.entries(s().wallet).map(([id,value])=>[names[id],value]))+
      `<div class="actions village-actions">${btn('upgrades',t('Улучшения защитников','Defender upgrades'),'primary')}</div>`+panel);
  }

  function upgrades() {
    return screen(t('Улучшения защитников','Defender Upgrades'),t('Выберите ветку развития при первом улучшении. Следующие уровни усиливают её.','Choose a branch on the first upgrade. Later levels strengthen that branch.'),
      `<p class="note">${t('Монеты','Coins')} · ${s().wallet.coins}</p><div class="list-grid">${Object.values(defenders).filter(u=>defenderUnlocked(s(),u.id)).map(u=>{
        const upgrade=s().upgrades[u.id],rank=upgrade?.level??0,cost=35*(rank+1);
        const paths=upgrade?[upgrade.path]:['power','guard'];
        return `<article class="panel record-card">${img(u,'entry-art')}<h2>${n(u.name)}</h2><p>${n(u.text)}</p><p>${t('Уровень','Level')} ${rank} / 3</p><div class="mastery-preview">${paths.map(path=>`<p><b>${path==='power'?t('Мощь','Power'):t('Стойкость','Guard')} III</b> · ${n(previewMastery(u,path))}</p>`).join('')}</div><div class="actions">${paths.map(path=>btn('upgrade',rank>=3?t('Максимум','Max rank'):`${path==='power'?t('Мощь','Power'):t('Стойкость','Guard')} ${n(rankEffect(u,path))} · ${cost}`,'',`data-id="${u.id}" data-path="${path}" ${rank>=3||cost>s().wallet.coins?'disabled':''}`)).join('')}</div></article>`;
      }).join('')}</div>`,'settlement');
  }

  function enemyDetails(enemy) {
    return traits.filter(([trait])=>enemy[trait]).map(([,ru,en])=>t(ru,en)).join(' · ') || t('Наземный противник','Ground enemy');
  }

  function enemyAdvice(unit) {
    if(unit.boss) return n(bossTactics[unit.power]);
    if(unit.hidden||unit.burrow) return t('Осветите дорожку грибом-фонарём. Подземных также перехватывают корни.','Light the lane with a Glowshroom. Roots can also catch burrowers.');
    if(unit.air) return t('Поставьте лучников или турели с воздушным наведением. Стены он пролетит.','Bring archers or air-targeting turrets. Walls cannot stop its flight.');
    if(unit.metal) return t('Магнит снимает броню роботов. Проверьте устойчивость цели к току.','Magnets strip machine armor. Check the target’s resistance to lightning.');
    if(unit.healer) return t('Дальнобойный снайпер или катапульта поражают целителей в тылу.','Long-range snipers or catapults can reach healers in the back.');
    if(unit.armor) return t('Пробивающие или электрические атаки обходят физическую броню.','Piercing or electric attacks bypass physical armor.');
    if(unit.sprint||unit.leap) return t('Замедлите его до того, как он дойдёт до линии стрелков.','Slow it before it reaches your line of shooters.');
    if(unit.ranged) return t('Держите хрупких бойцов подальше от передовой и атакуйте с тыла.','Keep fragile defenders away from the front and fire from the rear.');
    if(unit.deathburst) return t('Добейте его издалека, чтобы не потерять защитников при взрыве.','Finish it from range to keep your defenders out of the blast.');
    return t('Поставьте бойца на этой дорожке и прикройте его от наступления.','Deploy an attacker in this lane and protect it from the advance.');
  }

  function codex(section) {
    const groups=[
      ['defenders',t('Защитники','Defenders')],['enemies',t('Противники','Enemies')],['bosses',t('Боссы','Bosses')],['commanders',t('Командиры','Commanders')],['worlds',t('Миры','Worlds')],['combos',t('Комбинации','Combos')],['effects',t('Эффекты','Effects')]
    ];
    let entries;
    if(section==='defenders') entries=Object.values(defenders).map(unit=>{
      const locked=!defenderUnlocked(s(),unit.id);
      return `<article class="panel">${locked?'':img(unit,'entry-art')}<h2>${locked?'◇ ':''}${n(unit.name)}</h2><p>${locked?t('Открывается на операции','Unlocks at operation')+' '+unit.unlock:n(unit.text)}</p>${locked?'':chips([unit.hp+' '+t('здоровья','health'),unit.cost+' '+t('бананов','bananas'),unit.cooldown+' '+t('с перезарядки','s cooldown'),...(unit.damage?[unit.damage+' '+t('урона','damage')]:[])])}</article>`;
    });
    else if(section==='enemies'||section==='bosses') entries=(section==='enemies'?enemyIds:bossIds).map(id=>{
      const unit=enemies[id];
      const defeatedBefore=unit.boss&&s().stars[(bossIds.indexOf(id)+1)*20];
      if(!s().stats.seen[id]&&!defeatedBefore) return `<article class="panel intel-locked"><span aria-hidden="true">◇</span><h2>${t('Запись скрыта','Entry sealed')}</h2><p>${t('Завершите бой с этим противником, чтобы открыть запись.','Finish a battle against this opponent to reveal its entry.')}</p></article>`;
      return `<article class="panel">${img(unit,'entry-art')}<h2>${n(unit.name)}</h2><p>${enemyDetails(unit)}</p><p class="enemy-advice">${enemyAdvice(unit)}</p>${chips([unit.hp+' '+t('здоровья','health'),unit.damage+' '+t('урона','damage'),...(unit.weak?[t('Слабость','Weakness')+' · '+n(weaknesses[unit.weak])]:[])])}</article>`;
    });
    else if(section==='commanders') entries=commanders.filter(c=>c.unlock<=s().unlocked).map(c=>`<article class="panel">${img(c,'entry-art')}<h2>${n(c.name)}</h2><p>${n(c.text)}</p>${chips([`${c.cooldown} ${t('с перезарядки','s cooldown')}`,t('Операция','Operation')+' '+c.unlock])}</article>`);
    else if(section==='worlds') entries=worlds.map(w=>`<article class="panel"><img class="entry-art" src="${worldPath(w.id)}" style="object-fit:cover;border-radius:6px" alt=""><h2>${n(w.name)}</h2><p>${n(w.story)}</p></article>`);
    else entries=(section==='combos'?combos:effects).map(([ru,en,desc,english])=>`<article class="panel"><h2>${t(ru,en)}</h2><p>${t(desc,english)}</p></article>`);
    return screen(t('Энциклопедия','Field Guide'),t('Характеристики защитников, слабости противников и взаимодействия эффектов.','Defender stats, enemy weaknesses, and combat interactions.'),
      `<div class="catalog-nav">${groups.map(([id,name])=>btn('codex-tab',name,'',`data-id="${id}" aria-pressed="${id===section}"`)).join('')}</div><div class="list-grid">${entries.join('')}</div>`);
  }

  function profile(onlyAchievements=false) {
    const data=s().stats,names=currencyNames();
    const badges=achievements(s());
    const favorite=Object.entries(data.used).sort((a,b)=>b[1]-a[1])[0];
    const minute=Math.floor(data.seconds/60);
    const items=[
      [t('Операции пройдены','Operations cleared'),Object.keys(s().stars).length+' / 200'],
      [t('Сражения','Battles'),data.battles],[t('Победы','Wins'),data.wins],[t('Поражения','Losses'),data.losses],
      [t('Доля побед','Win rate'),(data.battles?Math.round(data.wins/data.battles*100):0)+'%'],
      [t('Поверженные враги','Enemies defeated'),data.kills],[t('Поверженные боссы','Bosses defeated'),data.bosses],
      [t('Лучшее выживание','Best survival'),data.survival],[t('Время в боях','Battle time'),minute+' '+t('мин','min')],
      [t('Любимый защитник','Favorite defender'),favorite?n(defenders[favorite[0]].name):'—'],
      [t('Испытания · рекорд','Challenges · record'),s().records.challenge??0],[t('Хардкор · рекорд','Hardcore · record'),s().records.hardcore??0],
    ];
    return screen(onlyAchievements?t('Достижения','Achievements'):t('Профиль игрока','Player Profile'),'',onlyAchievements?
      `<p class="note">${badges.filter(a=>a.done).length} / ${badges.length} ${t('открыто','earned')}</p><div class="list-grid">${badges.map(b=>`<article class="panel achievement ${b.done?'done':''}"><strong>${b.done?'✓ ':''}${n(b.name)}</strong><progress value="${Math.min(b.target,b.progress)}" max="${b.target}"></progress><p>${Math.min(b.target,b.progress)} / ${b.target}</p></article>`).join('')}</div>`:
      stats(items)+`<h2>${t('Добыто ресурсов','Resources earned')}</h2>`+stats(Object.entries(names).map(([id,name])=>[name,data.earned[id]??0]))+
      `<div class="actions">${btn('achievements',t('Достижения','Achievements')+' · '+badges.filter(a=>a.done).length+'/'+badges.length,'primary')}</div>`,onlyAchievements?'profile':'home');
  }

  function settings(installable) {
    const config=s().settings;
    const range=(id,name)=>`<label class="field">${name}<input type="range" min="0" max="100" value="${config[id]}" data-setting="${id}"></label>`;
    const check=(id,name)=>`<label class="field check"><input type="checkbox" ${config[id]?'checked':''} data-setting="${id}">${name}</label>`;
    return screen(t('Настройки','Settings'),'',`<div class="pane"><section class="panel"><h2>${t('Звук и управление','Audio and controls')}</h2>${range('master',t('Общая громкость','Master volume'))}${range('music',t('Музыка','Music'))}${range('sfx',t('Эффекты','Sound effects'))}${check('vibration',t('Вибрация','Vibration'))}${check('hints',t('Подсказки','Hints'))}</section><section class="panel"><h2>${t('Игра и сохранения','Game and saves')}</h2>${label(t('Язык','Language'),'language',[['ru','Русский'],['en','English']],config.language)}${label(t('Графика','Graphics'),'quality',[['high',t('Высокое качество','High quality')],['low',t('Низкое качество','Low quality')]],config.quality)}<div class="actions">${btn('export',t('Экспорт','Export'))}${btn('import',t('Импорт','Import'))}${btn('reset',t('Сбросить','Reset'),'danger')}${installable?btn('install',t('Установить игру','Install game'),'primary'):''}</div><input hidden type="file" id="save-file" accept=".json,application/json"><p style="margin-top:10px">${t('Прогресс сохраняется автоматически на этом устройстве.','Progress autosaves on this device.')}</p></section></div>`);
  }

  function about() {
    return screen(t('Об игре','About'),'',`<section class="panel"><h2>MAKAK DEFENSE</h2><p>${t('Оригинальная стратегия MAKAK PLAY. Предварительная версия','An original strategy game by MAKAK PLAY. Preview build')} ${VERSION}.</p><p style="margin-top:9px">${t('После первой загрузки и кэширования игра доступна офлайн. На iPhone и iPad используйте «Поделиться» → «На экран Домой».','After the initial download and caching, the game works offline. On iPhone and iPad, use Share → Add to Home Screen.')}</p></section>`);
  }

  function battlePage(battle,selected,speed) {
    const region=worlds[battle.level.world],battleMode=modes.find(m=>m.id===battle.level.mode);
    const keys=battle.reverse?battle.reverseUnits():battle.deck;
    const tip=battle.reverse?t('Выберите захватчика, затем коснитесь дорожки на поле.','Choose a raider, then select a lane on the field.'):t('Выберите защитника и клетку. Собирайте светящиеся бананы на поле.','Select a defender and a tile. Tap glowing bananas on the field.');
    return `<main class="battle-page">
      <header class="battle-head"><div class="battle-brand"><img src="./assets/icon-192.png" alt=""><div><strong>${n(region.name)}</strong><small>${n(battleMode.name)} · ${battle.level.number}</small></div></div><div class="battle-controls">${btn('speed',speed+'×','','id="battle-speed" aria-label="'+t('Скорость боя','Battle speed')+'"')}${btn('pause','Ⅱ '+t('Пауза','Pause'))}</div></header>
      <div class="battle-hud">
        <div class="hud-panel"><span class="hud-icon" aria-hidden="true">◒</span><div><small>${t('Бананы','Bananas')}</small><strong class="currency" id="bananas">${battle.bananas}</strong></div></div>
        <div class="hud-panel wave"><small>${battle.reverse?t('Время','Time'):t('Волна','Wave')}</small><strong id="wave-progress">0</strong><progress id="wave-meter" max="1" value="0" aria-label="${t('Прогресс','Progress')}"></progress></div>
        <div class="hud-panel"><div><small>${battle.reverse?t('Цель: прорывы','Breaches needed'):t('Целостность ворот','Gate integrity')}</small><strong id="integrity">${battle.integrity}/${battle.maxIntegrity}</strong></div><span class="hud-icon" aria-hidden="true">${battle.reverse?'↢':'◇'}</span></div>
      </div>
      <section class="field-shell ${battle.level.rows===4?'short':''}"><canvas id="battlefield" tabindex="0" role="application" aria-label="${t('Игровое поле. Стрелки перемещают курсор, Enter размещает защитника.','Battlefield. Use arrow keys to move and Enter to place a defender.')}"></canvas><div class="battle-announcement" id="battle-announcement" aria-live="polite"></div></section>
      <div class="bossbar" id="bossbar" hidden><strong id="boss-name"></strong><progress id="boss-hp" max="1" value="1" aria-label="${t('Здоровье босса','Boss health')}"></progress><span id="boss-phase"></span></div>
      <div class="battle-dock"><div class="deck">${keys.map((id,i)=>pick(battle.reverse?enemies[id]:defenders[id],'card',selected===id,i,false,battle.reverse?battle.summonCost(id):defenders[id].cost)).join('')}</div>
      <div class="battle-utility">${battle.reverse?'':btn('ability',n(battle.commander.name),'primary','id="ability" title="'+n(battle.commander.text)+'"')+btn('salvage',t('Разобрать','Salvage'),'','aria-pressed="false" id="salvage"')}</div></div>
            <div class="battle-tip-bar"><p class="battle-tip" id="battle-tip">${s().settings.hints?tip:''}</p><button hidden class="tutorial-skip" type="button" data-action="skip-lesson">${t('Пропустить','Skip')}</button></div>
    </main>`;
  }

  function dialog(kind,data={}) {
    let title='',desc='',buttons='',details='';
    if(kind==='pause') {
      title=t('Пауза','Paused');
      desc=t('Оборона ждёт вашей команды.','The defense is waiting for your command.');
      buttons=btn('resume',t('Продолжить бой','Resume battle'),'primary')+btn('restart',t('Заново','Restart'))+btn('leave',t('В штаб','Headquarters'));
    } else if(kind==='result') {
      title=data.won?t('Победа!','Victory!'):t('Поражение','Defeat');
      desc=data.won?t('Рубеж удержан. Отряд возвращается в штаб.','The line held. Your squad returns to headquarters.'):t('Подготовьте новый отряд и попробуйте ещё раз.','Rebuild your squad and try again.');
      if(data.chapter) desc=n(data.chapter);
      if(data.reverse&&data.won) desc=t('Ваши захватчики прорвали оборону.','Your raiders broke through the defense.');
      const names=currencyNames();
      details=chips([[t('Враги','Enemies'),data.kills],...(data.survival?[[t('Волны','Waves'),data.wave]]:[]),...Object.entries(data.earned).filter(([,v])=>v).map(([id,value])=>[names[id],'+'+value])].map(([key,value])=>key+' '+value));
      buttons=(data.next?btn('result-next',t('Дальше','Next')+' →','primary'):'')+btn('restart',t('Переиграть','Replay'),data.next?'':'primary')+btn('leave',t('В штаб','Headquarters'));
    } else {
      title=t('Сбросить прогресс?','Reset progress?');desc=t('Сохранение на этом устройстве будет удалено.','This removes the save on this device.');
      buttons=btn('cancel-dialog',t('Отмена','Cancel'),'primary')+btn('confirm-reset',t('Сбросить','Reset'),'danger');
    }
    return `<div class="dialog-cover"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <p class="eyebrow">MAKAK DEFENSE</p><h2 id="dialog-title">${title}</h2><p>${desc}</p>${details}<div class="actions">${buttons}</div>
    </section></div>`;
  }
  return {header,footer,home,map,briefing,modeScreen,settlement,upgrades,codex,profile,settings,about,dialog,battlePage};
}
