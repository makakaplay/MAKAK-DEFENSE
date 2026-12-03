import { defenders } from './content.js';

const lesson=(id,target,ru,en)=>({id,target,text:[ru,en]});

export function fieldLesson(battle,selected) {
  if(battle.level.mode!=='campaign'||battle.level.number>3||battle.status!=='running') return null;
  const {placed,facts,deck}=battle;
  const producer=deck.find(id=>defenders[id].income);
  const ranged=deck.find(id=>defenders[id].range>=4&&defenders[id].damage);
  if(battle.level.number===1){
    if(producer&&!Object.keys(placed).some(id=>defenders[id].income)){
      return selected===producer
        ?lesson('place-support',null,'Выберите клетку слева. Там фермеру проще укрыться за бойцами.','Choose a tile on the left. Fighters can protect the farmer there.')
        :lesson('select-support',producer,'Выберите фермера. Он выращивает бананы для новых карт.','Select the farmer. It grows bananas for new cards.');
    }
    if(producer&&!facts.collected) return lesson('collect',null,'Соберите светящуюся гроздь, как только она появится рядом с фермером.','Tap the glowing bunch when it appears beside the farmer.');
    if(ranged&&!Object.keys(placed).some(id=>defenders[id].range>=4&&defenders[id].damage)){
      return lesson('place-attacker',ranged,'Поставьте бойца на дорожку, по которой наступает кабан.','Deploy a fighter in the lane with an approaching boar.');
    }
    if(ranged&&Object.keys(battle.cooldowns).some(id=>defenders[id].damage&&battle.cooldowns[id]>battle.time+1)){
      return lesson('cooldown',ranged,'Число на карте показывает, когда её снова можно разыграть.','The number on a card shows when it can be played again.');
    }
    if(!facts.abilities) return lesson('ability','commander','Капитан Копа доставит ещё 110 бананов. Нажмите кнопку командира.','Captain Koa can deliver 110 bananas. Press the commander button.');
  } else if(battle.level.number===2){
    const wall=deck.find(id=>defenders[id].block);
    if(wall&&!placed[wall]) return lesson('block',wall,'Поставьте стену правее стрелка, чтобы остановить врага под обстрелом.','Place a wall ahead of a shooter to hold enemies under fire.');
    if(!facts.abilities) return lesson('reserve','commander','Когда понадобится подкрепление, вызовите бананы у командира.','Call the commander for bananas when you need reinforcements.');
  } else if(battle.level.number===3){
    if(deck.includes('frost')&&deck.includes('thrower')&&!facts.shatters) return lesson('shatter',!placed.frost?'frost':'thrower','Поставьте орхидею и метателя на одну дорожку. Тяжёлый кокос расколет замороженного врага.','Put an Orchid and a Slinger in the same lane. Heavy coconuts shatter frozen foes.');
  }
  return null;
}
