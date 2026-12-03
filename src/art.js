const portraits = {
  ninja:16,sniper:17,spear:18,boxer:19,samurai:20,drummer:21,shaman:22,medic:23,engineer:24,mage:25,
  cactus:26,vine:27,bamboo:28,banana:29,nut:30,magnet:31,shield:32,drone:33,repairdrone:33,catapult:34,laser:35,
  snake:36,chameleon:37,mole:38,vulture:39,scout:40,armored:40,technician:40,deadwood:28,breaker:40
};
export const artIndex=(unit)=>(unit.speed!=null&&['shaman','drone'].includes(unit.id)?unit.art:portraits[unit.id])??unit.art??0;
export const artPath=(unit)=>'./assets/unit-'+artIndex(unit)+'.webp';
export const worldPath=(world)=>world?'./assets/world-'+world+'.webp':'./assets/arena.webp';
export const colors={physical:'#f3c272',heavy:'#f0b06e',pierce:'#e8e899',ice:'#a9eaff',fire:'#ff9d59',poison:'#bded71',electric:'#8affec',arcane:'#d3a6ff'};

