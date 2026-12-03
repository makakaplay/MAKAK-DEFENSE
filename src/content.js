import { operations } from './operations.js';

export const VERSION = '0.9.0-beta.2';
export function random(seed) {
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  next.state = () => seed;
  return next;
}

const towers = [
  ['farmer','Фермер','Farmer',50,110,5,0,{income:35,period:7},'Собирает бананы рядом с собой.','Grows a bunch of bananas nearby.'],
  ['thrower','Метатель','Coconut Slinger',90,125,4,1,{damage:31,period:1.55,range:10,type:'heavy'},'Метает тяжёлые кокосы. Лёд раскалывается от попадания.','Lobs heavy coconuts that shatter frozen targets.'],
  ['archer','Лучник','Reed Archer',110,95,5,2,{damage:23,period:1.05,range:11,type:'pierce',air:true},'Дальнобойные стрелы пробивают броню и поражают летающих врагов.','Long-range arrows pierce armor and hit flying targets.'],
  ['gorilla','Горилла','Shieldback',75,530,7,3,{block:true,thorns:8},'Держит линию и наносит ответный урон щитом.','Holds the line and reflects a little damage with its shield.'],
  ['frost','Ледяная орхидея','Frost Orchid',120,105,6,4,{damage:11,period:2.4,range:6,type:'ice',slow:3,freezeEvery:3},'Замедляет цели и замораживает каждой третьей атакой.','Slows targets and freezes on every third attack.'],
  ['flower','Огнецвет','Ember Bloom',145,95,7,5,{damage:23,period:2.2,range:4,type:'fire',burn:4,splash:.8,ignite:true},'Поджигает цель и кокосы, пролетающие через её клетку.','Ignites enemies and heavy coconuts that pass through it.'],
  ['turret','Стреловая турель','Bolt Turret',160,160,6,6,{damage:16,period:.62,range:8,type:'physical',air:true,metal:true},'Ведёт плотный огонь по наземным и воздушным целям.','Sustains rapid fire against air and ground targets.'],
  ['mushroom','Ядовитый гриб','Sporecap',105,95,6,7,{damage:8,period:2.6,range:4,type:'poison',poison:6,splash:1},'Заражает группы врагов. Подожгите яд для взрыва.','Poisons clusters. Ignite poisoned targets for an explosion.'],
  ['ninja','Макака-ниндзя','Canopy Ninja',105,120,5,2,{damage:38,period:2,range:2.6,type:'pierce',reveal:true,stun:.45},'Помечает скрытых целей и прерывает их атаку.','Reveals hidden targets and interrupts attacks.'],
  ['sniper','Макака-снайпер','Lookout Sniper',200,90,8,2,{damage:92,period:4,range:14,type:'pierce',air:true,far:true},'Выбирает дальнюю цель, включая целителей за передовой.','Targets the rear, including healers behind the front line.'],
  ['spear','Макака-копейщик','Reed Lancer',100,235,5,1,{damage:29,period:1.15,range:1.4,type:'pierce',line:2},'Пронзает две цели в ближнем бою.','Pierces two close enemies at once.'],
  ['boxer','Макака-боксёр','Vine Boxer',85,265,5,3,{damage:19,period:.9,range:.85,type:'heavy',push:.28},'Оттесняет передовую серией ударов.','Pushes the front line back with rapid strikes.'],
  ['samurai','Макака-самурай','Bamboo Samurai',170,310,9,2,{damage:49,period:1.8,range:1.25,type:'pierce',splash:.6,execute:.17},'Добивает раненых рядовых и задевает соседей.','Executes weak regular enemies and cleaves nearby targets.'],
  ['boomerang','Макака-бумеранг','Returner',140,115,6,1,{damage:26,period:2.3,range:8,type:'physical',line:3,air:true},'Бумеранг поражает до трёх врагов на одной дорожке.','The boomerang can hit three enemies in the same lane.'],
  ['gunner','Макака-пулемётчик','Seed Gunner',175,125,8,1,{damage:12,period:.4,range:6,type:'physical',mark:2},'Частый огонь отмечает цель для союзников.','Rapid fire marks the target for allied attacks.'],
  ['pyro','Макака-пиротехник','Firecracker',150,105,8,5,{damage:46,period:4.3,range:7,type:'fire',splash:1.35,cross:true,stun:.8},'Хлопушки оглушают группы на соседних дорожках.','Firecrackers stun groups across neighboring lanes.'],
  ['chiller','Макака-морозильщик','Ice Sprayer',135,155,6,4,{damage:15,period:1.4,range:2.2,type:'ice',slow:3,splash:1,freezeEvery:5},'Распыляет холод перед собой, удерживая группу.','Sprays frost into the close group and keeps it pinned.'],
  ['shaman','Макака-шаман','Rain Shaman',130,115,7,7,{heal:22,period:2.8,aura:1.6,hex:true},'Лечит ближайших и ослабляет атакующих.','Heals nearby allies and weakens attackers.'],
  ['drummer','Макака-барабанщик','War Drummer',125,150,6,0,{haste:.72,aura:1.2},'Ускоряет атаки соседних защитников.','Speeds up nearby allied attacks.'],
  ['alchemist','Макака-алхимик','Moss Alchemist',155,100,8,7,{damage:21,period:2.8,range:6,type:'poison',poison:7,corrode:.14,splash:.6},'Пузырьки яда разъедают броню.','Poison vials eat through armor.'],
  ['engineer','Макака-инженер','Field Engineer',115,120,6,6,{heal:45,period:2.6,aura:2,repair:true},'Ремонтирует механизмы в двух клетках от себя.','Repairs nearby mechanical defenders.'],
  ['mechanic','Макака-механик','Gearwright',140,140,6,6,{haste:.58,aura:1.6,repair:true,metalBoost:true},'Сильно ускоряет ближайшие механизмы.','Greatly accelerates nearby mechanical defenders.'],
  ['medic','Макака-медик','Canopy Medic',120,110,6,0,{heal:38,period:2.1,aura:1.6,clean:true},'Лечит ближайших раненых и снимает подавление.','Heals nearby wounded allies and clears suppression.'],
  ['mage','Макака-маг','Glyph Mage',180,110,8,4,{damage:42,period:2.6,range:7,type:'arcane',air:true,cross:true,mark:4},'Атакует через соседние дорожки и помечает цель.','Attacks across adjacent lanes and marks targets.'],
  ['cactus','Кактус','Needle Cactus',95,205,5,4,{damage:16,period:1.25,range:5,type:'pierce',thorns:22},'Стреляет иглами и ранит врага при укусе.','Fires needles and hurts enemies that bite it.'],
  ['vine','Хищная лиана','Snapvine',130,245,8,7,{damage:76,period:4,range:1.7,type:'heavy',root:true,stun:1.7},'Хватает даже подземных целей и удерживает их на месте.','Grabs even burrowers and holds them in place.'],
  ['bamboo','Бамбуковая стена','Bamboo Wall',65,410,5,3,{block:true,regen:5},'Недорогая стена медленно отрастает после урона.','An inexpensive wall that slowly regrows.'],
  ['fern','Электропапоротник','Spark Fern',140,100,7,4,{damage:30,period:2.65,range:4,type:'electric',chain:3,air:true,aquatic:true},'Молния прыгает между врагами и усиливается на воде.','Lightning jumps between foes and spreads farther through water.'],
  ['banana','Банановая пальма','Banana Palm',95,190,7,0,{income:65,period:10,aquatic:true},'Даёт большие грозди и растёт на затопленных клетках.','Yields large bunches and can grow on flooded tiles.'],
  ['nut','Гигантский орех','Iron Nut',105,820,11,3,{block:true,armor:.28},'Толстая скорлупа поглощает часть любого удара.','A tough shell absorbs a portion of every hit.'],
  ['aloe','Лечебное алоэ','Aloe Grove',100,130,6,4,{heal:24,period:2.5,aura:1.7,organic:true,aquatic:true},'Лечит органических защитников и растёт в воде.','Heals organic allies and grows in water.'],
  ['bramble','Колючий куст','Bramble Patch',75,145,5,7,{damage:15,period:.9,range:.7,type:'pierce',trap:true,root:true},'Царапает проходящих врагов. Обычные укусы его игнорируют.','Scratches passing enemies and is ignored by regular bites.'],
  ['lantern','Гриб-фонарь','Glowshroom',80,105,5,7,{light:3,aura:3,revealAura:true,aquatic:true},'Отмечает невидимых и снимает ограничение дальности в тумане.','Reveals invisible foes and counters fog range penalties.'],
  ['melon','Взрывной арбуз','Burst Melon',125,90,12,5,{damage:155,period:.3,range:1.1,type:'heavy',splash:1.7,cross:true,trap:true,once:true},'Одноразовый мощный взрыв поражает соседние дорожки.','A powerful one-use blast hits adjacent lanes.'],
  ['coconut','Кокосовая пальма','Coconut Palm',170,225,8,0,{damage:52,period:3.1,range:9,type:'heavy',splash:1.1},'Роняет тяжёлые кокосы на группы.','Drops heavy coconuts on groups of foes.'],
  ['lotus','Магический лотос','Moon Lotus',160,135,7,4,{shield:48,period:4,aura:1.8,aquatic:true},'Возобновляет щиты соседей, включая затопленные клетки.','Renews nearby shields and can sit on flooded tiles.'],
  ['root','Подземный корень','Root Snare',90,180,5,7,{damage:30,period:2,range:1.3,type:'physical',root:true,trap:true,slow:4,stun:1},'Перехватывает подземных врагов.','Intercepts burrowing enemies.'],
  ['sand','Песчаный цветок','Dune Bloom',110,160,6,5,{damage:19,period:1.9,range:6,type:'physical',push:.5,weatherproof:true},'Отталкивает врагов и сохраняет дальность в бурю.','Pushes back foes and keeps its range in sandstorms.'],
  ['crystal','Кристальное дерево','Crystal Tree',150,430,8,4,{block:true,armor:.15,thorns:44,shield:18,aura:1.1,period:4},'Отражает урон и наделяет ближайших союзников щитом.','Reflects damage and shields adjacent allies.'],
  ['icebush','Ледяной куст','Ice Thicket',90,210,7,4,{block:true,chillHit:true,thorns:12},'Замедляет врагов, которые его атакуют.','Slows enemies that strike it.'],
  ['ancient','Древнее дерево','Elderwood',215,660,10,3,{damage:47,period:2.8,range:2,type:'heavy',splash:1,cross:true,regen:8},'Удар корней сотрясает соседние дорожки.','Root slams shake adjacent lanes.'],
  ['mine','Кокосовая мина','Coconut Mine',50,80,7,6,{damage:165,period:.15,range:.6,type:'heavy',splash:1,trap:true,once:true,metal:true,arm:3},'Взводится за 3 секунды и взрывается под группой.','Arms in 3 seconds, then explodes under a group.'],
  ['peel','Банановая кожура','Banana Peel',35,50,5,0,{damage:3,period:.1,range:.45,type:'physical',trap:true,once:true,stun:4,push:1.45},'Разворачивает и надолго оглушает первую цель.','Sends its first victim sliding and stuns them.'],
  ['fireturret','Огненная турель','Flame Turret',185,170,7,5,{damage:22,period:.7,range:2.4,type:'fire',burn:3,splash:.75,ignite:true,metal:true},'Поддерживает непрерывное пламя на передовой.','Maintains a wall of flame at close range.'],
  ['iceturret','Ледяная турель','Ice Turret',170,155,7,6,{damage:34,period:2.5,range:8,type:'ice',air:true,freezeEvery:2,metal:true},'Замораживает каждую вторую цель на любой высоте.','Freezes on every second shot against air or ground.'],
  ['coil','Электроустановка','Storm Coil',185,145,8,6,{damage:34,period:2.2,range:6,type:'electric',chain:4,air:true,metal:true},'Растягивает цепь разрядов на четыре цели.','Chains lightning through four targets.'],
  ['shield','Генератор щита','Shield Relay',150,195,8,6,{shield:70,period:5,aura:1.6,metal:true},'Периодически окружает ближайших союзников прочными щитами.','Periodically surrounds nearby defenders with strong shields.'],
  ['catapult','Катапульта','Canopy Catapult',185,170,8,6,{damage:77,period:3.65,range:11,type:'heavy',splash:1.55,cross:true,far:true,metal:true},'Добирается до задних рядов и обстреливает группы.','Reaches the back and lobs into enemy clusters.'],
  ['barrier','Механический барьер','Steel Barrier',120,760,9,3,{block:true,armor:.34,metal:true},'Поглощает урон и особенно хорошо держит удар после ремонта.','Absorbs damage and pairs well with repair units.'],
  ['slowfield','Установка замедления','Drag Field',155,145,8,4,{damage:6,period:1.35,range:3,type:'ice',splash:1.5,cross:true,slow:4,metal:true},'Замедляет врагов сразу на нескольких дорожках.','Slows enemies across multiple lanes.'],
  ['blades','Вращающиеся лезвия','Blade Rotor',125,195,6,6,{damage:21,period:.55,range:.95,type:'pierce',trap:true,splash:.6,metal:true},'Многократно режет бронированные группы при проходе.','Repeatedly slices armored groups as they pass.'],
  ['spring','Прыгающая ловушка','Spring Trap',95,100,6,6,{damage:32,period:3.6,range:.76,type:'heavy',trap:true,push:1.5,stun:1,metal:true},'Отбрасывает врага каждый раз после взведения.','Throws an enemy backward whenever it is ready.'],
  ['repairdrone','Ремонтный дрон','Repair Drone',165,105,8,6,{heal:52,period:2,aura:3,repair:true,metal:true},'Чинит механизмы на трёх соседних клетках.','Repairs mechanisms within three tiles.'],
  ['drone','Боевой дрон','Patrol Drone',180,120,8,6,{damage:31,period:1.2,range:8,type:'physical',air:true,cross:true,airFirst:true,metal:true},'Перехватывает летунов на соседних дорожках.','Prioritizes flying enemies across nearby lanes.'],
  ['magnet','Магнитная установка','Magnetic Jack',135,175,8,6,{damage:10,period:2.2,range:5,type:'electric',magnet:true,metal:true},'Снимает броню механизмов и коротко оглушает их.','Strips mechanical armor and briefly stuns machines.'],
  ['generator','Генератор ресурсов','Banana Dynamo',120,160,8,6,{income:50,period:8,automatic:true,metal:true},'Бананы поступают сразу в запас.','Adds bananas directly to your reserves.'],
  ['energy','Энергетическая пушка','Ion Cannon',220,180,10,6,{damage:105,period:4.2,range:12,type:'electric',air:true,overload:true,metal:true},'Перегружает электрических врагов и срывает щиты.','Overloads electric enemies and tears down shields.'],
  ['gravity','Гравитационная ловушка','Gravity Well',170,160,8,4,{damage:18,period:3,range:4,type:'arcane',splash:1.4,cross:true,pull:true,slow:4,air:true,metal:true},'Стягивает врагов в плотную группу для взрыва.','Pulls enemies into a tight group for area attacks.'],
  ['laser','Лазерная установка','Sunbeam Relay',205,150,8,6,{damage:46,period:2.2,range:12,type:'pierce',line:5,air:true,metal:true},'Луч проходит сквозь пять целей.','A focused beam can pass through five targets.'],
  ['relic','Древний защитный механизм','Last Relic',260,500,12,3,{damage:60,period:3.4,range:8,type:'arcane',cross:true,shield:35,aura:1.2,air:true,metal:true},'Одновременно атакует и защищает ближайших союзников.','Attacks while also shielding nearby allies.'],
];
const earlyUnlocks={lantern:21,fern:41,banana:42,aloe:43,sand:61,magnet:139,shield:46,root:27,energy:161};
export const defenders = Object.fromEntries(towers.map(([id,ru,en,cost,hp,cooldown,art,action,ruText,enText],index)=>[
  id,{id,name:[ru,en],text:[ruText,enText],cost,hp,cooldown,art,unlock:earlyUnlocks[id]??(index<6?1:4+Math.floor((index-6)*193/54)), ...action}
]));

const threats = [
 ['boar','Дикий кабан','Wild Boar',95,.35,18,8,{}],
 ['hyena','Гиена','Striped Hyena',78,.59,15,9,{sprint:true}],
 ['rhino','Носорог','Moss Rhino',265,.27,36,10,{armor:.54,smash:true}],
 ['snake','Змея','Reed Snake',92,.46,24,9,{venom:true}],
 ['bat','Летучая мышь','Cave Bat',85,.42,14,11,{air:true,weak:'pierce'}],
 ['chameleon','Хамелеон','Veil Chameleon',142,.38,26,12,{hidden:true,weak:'fire'}],
 ['mole','Крот','Tunnel Mole',125,.49,20,10,{burrow:true,weak:'heavy'}],
 ['nightboar','Сумеречный кабан','Dusk Boar',174,.43,30,8,{resist:'poison',berserk:true}],
 ['croc','Крокодил','River Croc',210,.37,35,12,{aquatic:true,weak:'electric'}],
 ['toad','Болотная жаба','Bog Toad',155,.42,27,12,{leap:true,weak:'ice'}],
 ['leech','Болотная пиявка','Silt Leech',135,.47,23,12,{leech:true,weak:'fire'}],
 ['wasp','Болотная оса','Bog Wasp',110,.53,22,11,{air:true,venom:true,weak:'ice'}],
 ['scorpion','Скорпион','Dune Scorpion',235,.35,33,13,{venom:true,armor:.3,weak:'heavy'}],
 ['beetle','Пустынный жук','Sand Beetle',210,.41,31,10,{armor:.58,roll:true,weak:'pierce'}],
 ['vulture','Стервятник','Dune Vulture',155,.38,28,11,{air:true,ranged:2.8,weak:'electric'}],
 ['jackal','Песчаный шакал','Sand Jackal',190,.62,34,9,{rally:true}],
 ['golem','Каменный голем','Rune Golem',360,.25,47,14,{armor:.5,resist:'fire',weak:'ice'}],
 ['shaman','Вражеский шаман','Bog Hexer',215,.33,28,14,{healer:true,ranged:2.4,weak:'pierce'}],
 ['wraith','Храмовый призрак','Temple Wraith',220,.35,32,14,{teleport:true,weak:'arcane'}],
 ['scarab','Священный скарабей','Temple Scarab',345,.35,39,13,{shield:65,weak:'electric'}],
 ['yeti','Ледяной йети','Hail Yeti',405,.31,45,14,{resist:'ice',chill:true,weak:'fire'}],
 ['wolf','Снежный волк','Snow Wolf',235,.63,39,9,{rally:true,sprint:true,weak:'fire'}],
 ['owl','Снежная сова','Ice Owl',195,.45,35,11,{air:true,chill:true,weak:'fire'}],
 ['walrus','Ледовый морж','Tusk Walrus',430,.32,48,10,{armor:.42,smash:true,weak:'electric'}],
 ['ember','Огненный элементаль','Ember Elemental',305,.42,47,14,{resist:'fire',deathburst:true,weak:'ice'}],
 ['magmacroc','Лавовый крокодил','Magma Croc',380,.35,52,12,{resist:'fire',chill:false,venom:true,weak:'ice'}],
 ['cinderbat','Пепельная мышь','Cinder Bat',245,.52,40,11,{air:true,deathburst:true,weak:'electric'}],
 ['obsidian','Обсидиановый голем','Obsidian Golem',550,.23,65,14,{armor:.6,smash:true,weak:'pierce'}],
 ['scrapper','Робот-мародёр','Scrap Raider',365,.43,52,8,{metal:true,armor:.3,weak:'electric'}],
 ['breaker','Робот-разрушитель','Wall Breaker',490,.31,64,14,{metal:true,smash:true,weak:'electric'}],
 ['scout','Робот-разведчик','Scout Bot',280,.72,43,9,{metal:true,mark:true,weak:'electric'}],
 ['recycler','Робот-утилизатор','Recycler',410,.36,52,10,{metal:true,leech:true,weak:'electric'}],
 ['armored','Бронированный робот','Bulwark Bot',560,.30,65,10,{metal:true,armor:.62,shield:90,weak:'electric'}],
 ['drone','Летающий дрон','Sky Drone',320,.47,46,11,{metal:true,air:true,ranged:2.4,weak:'electric'}],
 ['technician','Робот-ремонтник','Repair Bot',370,.35,49,6,{metal:true,healer:true,ranged:1.8,weak:'electric'}],
 ['surge','Искровой автомат','Surge Bot',465,.54,62,6,{metal:true,resist:'electric',deathburst:true,weak:'heavy'}],
 ['guardian','Древний страж','Ancient Guardian',600,.32,66,14,{armor:.44,rally:true,weak:'arcane'}],
 ['mirror','Зеркальный дух','Mirror Wraith',405,.49,58,14,{teleport:true,shield:75,weak:'electric'}],
 ['shade','Королевская тень','Royal Shade',380,.56,55,11,{hidden:true,burrow:true,weak:'arcane'}],
 ['hydra','Осколочная гидра','Shard Hydra',650,.35,70,12,{spawnOnDeath:'shade',weak:'fire'}],
];

const bosses = [
 ['king','Король кабанов','Boar King',1550,'charge','heavy',15,'boar'],
 ['nightlord','Повелитель ночи','Night Sovereign',1790,'summon','fire',11,'bat'],
 ['leviathan','Болотный левиафан','Bog Leviathan',1920,'flood','electric',12,'croc'],
 ['emperor','Император скорпионов','Scorpion Emperor',2100,'sand','ice',13,'scorpion'],
 ['pharaoh','Проклятый фараон','Cursed Pharaoh',2300,'portal','arcane',14,'wraith'],
 ['frostking','Король йети','Frost King',2530,'frost','fire',14,'yeti'],
 ['titan','Магмовый титан','Magma Titan',2730,'magma','ice',14,'ember'],
 ['general','Генерал руин','Ruin General',2970,'barrage','electric',10,'scrapper'],
 ['core','Центральный ИИ','Central AI',3250,'shield','electric',11,'drone'],
 ['devourer','Пожиратель миров','World Eater',3600,'rift','arcane',15,'shade'],
];
export const enemies = Object.fromEntries([
  ...threats,
  ...bosses.map(([id,ru,en,hp,power,weak,art,minion])=>[id,ru,en,hp,.15,47,art,{boss:true,power,weak,minion,armor:.18}])
].map(([id,ru,en,hp,speed,damage,art,traits])=>[id,{id,name:[ru,en],hp,speed,damage,art,...traits}]));
export const enemyIds = threats.map(([id])=>id);
export const bossIds = bosses.map(([id])=>id);

const regions = [
 ['Тропические джунгли','Tropical Jungle','Сигнал у Сердца леса','Signal at the Heartwood','Первые отряды собираются у ворот. Кто-то разбудил стражей чащи.','The first crews rally at the gates. Something woke the forest guardians.','PALM', '#a8dd79',0,['day','rain']],
 ['Ночные джунгли','Midnight Canopy','Погасшие маяки','Doused Beacons','Разожгите свет у старых троп. Невидимые враги теряют укрытие рядом с фонарём.','Light the old trails. Invisible foes lose cover near a lantern.','MOON','#aa9dff',42,['night','fog']],
 ['Великое болото','Great Marsh','След под водой','Trail Underwater','На затопленных клетках укореняются водные защитники. Ток распространяется по воде.','Aquatic defenders grow in flooded tiles. Lightning travels through water.','TIDE','#78e2bd',15,['rain','storm']],
 ['Золотая пустыня','Golden Dunes','Песок помнит','Sand Remembers','Буря ограничивает дальность. Ближний бой и песчаный цветок сохраняют преимущество.','Sandstorms reduce range. Close fighters and Dune Bloom keep their advantage.','DUNE','#f0b879',-38,['sand','heat']],
 ['Древний храм','Ancient Temple','Дверь без ключа','The Keyless Door','Враги умеют прыгать между дорожками. Держите запас бананов для переброски.','Enemies can cross lanes. Keep spare bananas to move your defense.','RUIN','#f1cd83',-14,['night','fog']],
 ['Ледяные горы','Frozen Peaks','Снег над облаками','Snow Above the Clouds','Мороз замедляет темп атак. Огонь особенно эффективен против ледяных существ.','Frost slows attacks. Fire works especially well against ice creatures.','PEAK','#84dffc',73,['snow','wind']],
 ['Вулканическая долина','Ember Valley','Искры под камнем','Sparks Beneath the Stone','Жар усиливает горение. Остужайте магмовых врагов ледяными атаками.','Heat boosts burning. Cool magma enemies with ice attacks.','LAVA','#ff9971',-58,['heat','storm']],
 ['Заброшенный город','Fallen City','Город снова гудит','The City Hums Again','Обломки занимают часть клеток. Их можно разобрать инструментом удаления.','Rubble occupies some tiles. Clear it with the removal tool.','CITY','#d9be98',30,['fog','rain']],
 ['Киберполис','Cyberpolis','Последний протокол','The Last Protocol','Используйте ток и магниты против металлической брони.','Use lightning and magnets against metallic armor.','GRID','#60f5e1',105,['storm','night']],
 ['Затерянное королевство','Lost Kingdom','Корни под троном','Roots Beneath the Throne','Враги из всех миров защищают разлом. Подготовьте смешанную колоду.','Creatures from many worlds defend the rift. Bring a mixed deck.','RIFT','#e3a9ed',118,['wind','night']],
];
export const worlds = regions.map(([ru,en,titleRu,titleEn,storyRu,storyEn,mark,color,hue,weather],id)=>({
 id,name:[ru,en],chapter:[titleRu,titleEn],story:[storyRu,storyEn],color,hue,weather,mark,
 pool:enemyIds.slice(id*4,id*4+4),boss:bossIds[id]
}));
export const weatherRules = {
 day:['Ясно','Clear','Обычные правила.','Normal conditions.'],
 night:['Ночь','Night','Меньше пассивного дохода.','Passive income drops.'],
 rain:['Дождь','Rain','Горение затухает быстрее.','Burns expire faster.'],
 storm:['Гроза','Storm','Повышен электрический урон.','Electrical attacks deal more damage.'],
 fog:['Туман','Fog','Дальность снижена без света.','Range drops without light.'],
 snow:['Снегопад','Snow','Темп атак уменьшен.','Attack speed drops.'],
 sand:['Песчаная буря','Sandstorm','Дальние атаки теряют часть дальности.','Long-range attacks lose some reach.'],
 heat:['Жара','Heat','Горение наносит дополнительный урон.','Burns deal extra damage.'],
 wind:['Ледяной ветер','Ice Wind','Открытые клетки атакуют медленнее.','Defenders on exposed tiles attack more slowly.'],
};
export const commanders = [
 ['supply','Капитан Копа','Captain Koa','Пополнение +110 бананов','Supplies +110 bananas',36,1],
 ['haste','Барабанщик Джа','Drummer Ja','Ускорение атак на 10 секунд','Accelerates attacks for 10 seconds',46,8],
 ['mend','Знахарка Луна','Healer Luna','Восстанавливает здоровье отряда','Restores squad health',44,16],
 ['aegis','Страж Бам','Bram the Guard','Укрывает весь отряд щитами','Shields the whole squad',46,25],
 ['blizzard','Иней','Frost','Замораживает наступающую волну','Freezes the advancing wave',48,40],
 ['overclock','Мико Шестерня','Miko Gear','Чинит и ускоряет механизмы','Repairs and accelerates mechanisms',45,55],
 ['restore','Архивариус Тик','Archivist Tik','Восстанавливает последнего павшего союзника','Restores the last fallen ally',55,70],
 ['quell','Громовая Сая','Thunder Saya','Оглушает и ранит всех врагов','Stuns and damages all enemies',52,100],
].map(([id,ru,en,desc,descEn,cooldown,unlock],art)=>({id,name:[ru,en],text:[desc,descEn],cooldown,unlock,art}));

export const modes = [
 ['campaign','Кампания','Campaign','200 операций в десяти мирах.','200 operations across ten worlds.',1],
 ['challenge','Испытания','Challenges','Особые правила меняют привычную оборону.','Special rules change the usual defense.',3],
 ['survival','Выживание','Survival','Бесконечные волны и личный рекорд.','Endless waves and a personal record.',5],
 ['random','Случайная колода','Draft','Шесть защитников из доступного арсенала.','Six defenders from the unlocked roster.',7],
 ['sandbox','Песочница','Sandbox','Настройте арену, экономику и волны.','Set the arena, economy, and waves.',8],
 ['hardcore','Хардкор','Hardcore','Меньше ресурсов и единственный прорыв.','Tighter resources and one allowed breach.',12],
 ['boss','Битвы боссов','Boss Battles','Открытые боссы и серия сражений.','Unlocked leaders and a chain of battles.',21],
 ['reverse','Обратная сторона','Other Side','Приведите отряд захватчиков к воротам.','Lead the attacking force to the gates.',10],
].map(([id,ru,en,desc,descEn,unlock])=>({id,name:[ru,en],text:[desc,descEn],unlock}));
export const trials = [
 ['scarcity','Скудный урожай','Lean Harvest','Снижены начальные запасы и доход.','Starting supplies and income are reduced.'],
 ['outpost','Полевой пост','Field Outpost','На поле уже стоит арбалет; удержите его.','A turret is already in place. Keep it alive.'],
 ['limited','Последний резерв','Last Reserves','Не больше 16 размещений за бой.','Place no more than 16 defenders.'],
 ['crossfire','Перекрёстный огонь','Crossfire','Четыре дорожки; атаки приходят парами.','Four lanes and coordinated attacks.'],
 ['nature','Дикий рубеж','Wild Front','Механизмы недоступны на этом уровне.','Mechanical defenders are unavailable.'],
 ['fortress','Узкое ущелье','Narrow Pass','Восемь столбцов, меньше места для обороны.','Eight columns with a smaller defense area.'],
];

export function makeWave(level, index) {
  const { number, world, mode, local, rows, trial, enemyPool } = level;
  const rng = random(number*719 + index*9151 + (mode==='survival'?197:0));
  const survival = mode==='survival';
  const worldPool = worlds[world].pool;
  const block = Math.min(4,1+Math.ceil(local/5));
  const pool = enemyPool?.length?enemyPool:worldPool.slice(0,world===0 ? Math.min(block,Math.max(1,local-1)):block);
  const total = level.waveCount;
  const intensity=Math.min(world,3)-(world>=8&&index===0?2:0);
  const count = Math.min(30, (world===0?2:4) + Math.floor(local/7) + intensity + index*(world===0||survival?2:1));
  const at = index===0 ? (mode==='boss'?7:12) : 14 + index*(world===0?27:29)+(level.operation?.gap??0)*index;
  const lead = (number + index*2)%rows;
  const units = [];
  if (level.boss && index === total-1) units.push({at:2,enemy:level.boss,row:Math.floor(rows/2)});
  for(let i=0;i<count;i++){
    const scout = i===0 && world===0 && local<5;
    const previous = !enemyPool && world>0 && i%5===3;
    const source = previous?worlds[world-1].pool:pool;
    const enemy = scout?'boar':source[Math.floor(rng()*source.length)];
    let row = Math.floor(rng()*rows);
    if(i===0 || i%4===0) row=lead;
    if(trial==='crossfire') row=(lead+i%2)%rows;
    if(world===0 && local===1) row=(lead+i%Math.min(rows,index+1))%rows;
    units.push({enemy,row,at:i*(survival?Math.max(.63,2.1-index*.045):world===0&&local<5?2.7:1.9)});
  }
  return {at,units};
}

export function makeLevel(number,mode='campaign',options={}) {
  number = Math.max(1,Math.min(200, Math.trunc(Number(number)) || 1));
  const world = Math.floor((number-1)/20);
  const local = (number-1)%20+1;
  const region = worlds[world];
  const final = (local===20 && ['campaign','hardcore'].includes(mode)) || mode==='boss';
  const operation=mode==='campaign'?operations[number]??null:null;
  const special = !final && mode!=='sandbox'&&mode!=='reverse' && (local%5===0 || mode==='challenge');
  const trial = options.trial ?? (special ? trials[(world*3+Math.floor(local/5)+2)%trials.length][0]:null);
  const rows = trial==='crossfire'?4:5;
  const cols = trial==='fortress'?8:9;
  const modeWaves = Number.isFinite(options.waves)?Math.trunc(options.waves):3;
  const waveCount = mode==='sandbox'?Math.max(1,Math.min(10,modeWaves)):mode==='boss'?3:world===0&&local<3?2:local<8?3:local<15?4:5;
  const weather = options.weather in weatherRules?options.weather:world===0&&local<5?'day':region.weather[(local+world)%region.weather.length];
  const rng=random(number*3913);
  const terrain=Array.from({length:rows},(_,row)=>Array.from({length:cols},(_,col)=>{
    if(col<2 || col>=cols-1) return 'ground';
    if(world===2 && (row+col+local)%4===0) return 'water';
    if(world===6 && (row*3+col+local)%9===0) return 'lava';
    if(world===7 && rng()<.17) return 'rubble';
    if(world===8 && (col+row*2+local)%7===0) return 'power';
    if(world===9 && (col+row+local)%8===0) return ['water','lava','power','rubble'][row%4];
    return 'ground';
  }));
  const sandboxBananas = Number.isFinite(options.bananas)?Math.round(options.bananas):600;
  const bananas = mode==='sandbox'?Math.min(3000,Math.max(100,sandboxBananas)):mode==='reverse'?300:mode==='hardcore'?215:trial==='scarcity'?220:world===0?300:345+world*40+Math.max(0,world-6)*55;
  const boss = final ? region.boss:null;
  const level = {number,world,local,rows,cols,weather,trial,mode,terrain,bananas:bananas+(operation?.reserve??0),boss,waveCount,operation,actionLimit:trial==='limited'?operation?.limit??16:null,
    integrity: mode==='hardcore'?1:3, income:trial==='scarcity'?14+world*6:weather==='night'?20+world*8:28+world*9+Math.max(0,world-6)*5,
    difficulty:Math.max(.8,Math.min(1.7,.92 + local*.009+(mode==='hardcore'?.4:0))),
    enemyPool: options.enemyPool?.filter(id=>enemyIds.includes(id))??null};
  level.waves=Array.from({length:waveCount},(_,i)=>makeWave(level,i));
  return level;
}

export const buildings = [
 ['hq','Штаб','Headquarters','Стартовый запас бананов','Starting banana reserves','coins',55],
 ['farm','Ферма','Farm','Пассивный доход','Passive income','seeds',8],
 ['workshop','Мастерская','Workshop','Прочность механизмов','Machine durability','parts',8],
 ['lab','Лаборатория','Laboratory','Урон от состояний','Status damage','crystals',3],
 ['training','Тренировочная','Training Ground','Здоровье органических защитников','Organic defender health','coins',65],
 ['temple','Храм','Temple','Перезарядка командира','Commander cooldown','crystals',3],
 ['storage','Склад','Storehouse','Возврат бананов за разбор','Salvage refunds','coins',55],
 ['library','Библиотека','Library','Дополнительные монеты за победу','Bonus coins from wins','coins',45],
 ['hangar','Инженерный центр','Engineering Hub','Скорость карт механизмов','Mechanical card cooldown','parts',10],
];

