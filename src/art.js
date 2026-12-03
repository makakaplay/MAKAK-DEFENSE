const defendersInUse={
  farmer:0,thrower:1,archer:2,gorilla:3,frost:4,flower:5,turret:6,mushroom:7,
  ninja:16,sniper:17,spear:18,boxer:19,samurai:20,drummer:21,shaman:22,medic:23,engineer:24,mage:25,
  cactus:26,vine:27,bamboo:28,banana:29,nut:30,magnet:31,shield:32,drone:33,catapult:34,laser:35,
};
const opponentsInUse={
  boar:8,hyena:9,rhino:10,bat:11,croc:12,scorpion:13,golem:14,king:15,
  snake:36,chameleon:37,mole:38,vulture:39,scout:40,
};
const allies=[
  'boomerang','gunner','pyro','chiller','alchemist','mechanic','fern','aloe','bramble','lantern',
  'melon','coconut','lotus','root','sand','crystal','icebush','ancient','mine','peel',
  'fireturret','iceturret','coil','barrier','slowfield',
];
const frontierAllies=['blades','spring','repairdrone','generator','energy','gravity','relic'];
const frontierOpponents=[
  'nightboar','toad','leech','wasp','beetle','jackal','shaman','wraith','scarab','yeti',
  'wolf','owl','walrus','ember','magmacroc','cinderbat','obsidian','scrapper',
];
const champions=[
  'breaker','recycler','armored','drone','technician','surge','guardian','mirror','shade','hydra',
  'nightlord','leviathan','emperor','pharaoh','frostking','titan','general','core','devourer',
];

function frames(ids,sheet,from=0) {
  return Object.fromEntries(ids.map((id,index)=>[id,{path:'./assets/'+sheet+'.webp',index:index+from,columns:5}]));
}

const allyFrames={...frames(allies,'reinforcements'),...frames(frontierAllies,'frontier')};
const enemyFrames={...frames(frontierOpponents,'frontier',7),...frames(champions,'champions')};
const buildingFrames=frames(['hq','farm','workshop','temple','library','hangar'],'champions',19);
const buildingVariants={lab:'workshop',training:'hq',storage:'library'};
const known=new WeakMap();

export function artFrame(unit) {
  let asset=known.get(unit);
  if(asset) return asset;
  const opponent=Object.hasOwn(unit,'speed');
  const assigned=(opponent?enemyFrames:allyFrames)[unit.id];
  const existing=(opponent?opponentsInUse:defendersInUse)[unit.id]??unit.art??0;
  asset=assigned??{path:'./assets/unit-'+existing+'.webp',index:0,columns:1};
  known.set(unit,asset);
  return asset;
}

export function buildingFrame(id) { return buildingFrames[buildingVariants[id]??id]; }
export const worldPath=world=>'./assets/'+(world?'world-'+world:'arena')+'.webp';
export const colors={physical:'#f3c272',heavy:'#f0b06e',pierce:'#e8e899',ice:'#a9eaff',fire:'#ff9d59',poison:'#bded71',electric:'#8affec',arcane:'#d3a6ff'};

