import { defenders } from './content.js';

export const research = Object.freeze({
  hq:'shaman',farm:'banana',workshop:'turret',lab:'alchemist',training:'samurai',
  temple:'lotus',storage:'generator',library:'lantern',hangar:'coil',
});

export const villageBenefits = Object.freeze({
  hq:[20,'бананов на старте за ранг','starting bananas per rank'],
  farm:[6,'бананов в фоновой грозди за ранг','bananas per passive bunch per rank'],
  workshop:[5,'% здоровья механизмов за ранг','% mechanical health per rank'],
  lab:[11,'% урона состояний за ранг','% status damage per rank'],
  training:[5,'% здоровья органических бойцов за ранг','% organic defender health per rank'],
  temple:[7,'% сокращения перезарядки командира за ранг','% shorter commander cooldown per rank'],
  storage:[5,'п. п. возврата бананов за ранг','points of salvage refund per rank'],
  library:[5,'монет к награде за ранг','coins added to rewards per rank'],
  hangar:[6.5,'% сокращения перезарядки механических карт за ранг','% shorter mechanical card cooldown per rank'],
});

export function defenderUnlocked(profile,id) {
  const spec=Object.hasOwn(defenders,id)?defenders[id]:null;
  if(!spec) return false;
  return spec.unlock<=profile.unlocked||Object.entries(research).some(([building,unit])=>
    id===unit&&(profile.buildings?.[building]??0)>=3);
}

const masteries={
  harvest:['Урожайные грозди приносят на 12 бананов больше.','Each harvest bunch contains 12 extra bananas.'],
  medic:['Поддержка лечит на 25% больше, а щиты держат на 25% больше урона.','Healing and shields are 25% stronger.'],
  tempo:['Действия выполняются на 15% быстрее.','Actions take 15% less time.'],
  reflect:['Защитник возвращает атакующему врагу 16 дополнительного урона.','The defender reflects 16 extra damage to attackers.'],
  fortify:['Защитник начинает бой со щитом и медленно восстанавливает здоровье.','The defender starts shielded and gradually recovers health.'],
};

export function masteryFor(spec,path) {
  if(path==='guard') return 'fortify';
  if(spec.income) return 'harvest';
  if(spec.heal||spec.shield) return 'medic';
  if(spec.block&&!spec.damage) return 'reflect';
  return 'tempo';
}

export function previewMastery(spec,path) {
  return masteries[masteryFor(spec,path)];
}


export function rankEffect(spec,path) {
  if(path==='guard') return ['+13% здоровья','+13% health'];
  if(spec.income) return ['+8% урожая','+8% harvest'];
  if(spec.damage) return ['+12,5% урона','+12.5% damage'];
  if(spec.heal||spec.shield) return ['+8% силы поддержки','+8% support strength'];
  return ['+5,5% здоровья','+5.5% health'];
}