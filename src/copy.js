export const bossWarnings={
 charge:['Таран! Король атакует свою дорожку.','Charge! The King attacks his lane.'],
 summon:['Вызов стаи! Ждите подкрепление.','Summon! Reinforcements are coming.'],
 flood:['Прилив! Появятся затопленные клетки.','Tide! Tiles are about to flood.'],
 sand:['Песчаный шквал! Передовые отряды потеряют дальность.','Sand blast! Front defenders lose range.'],
 portal:['Телепорт! Босс сменит дорожку.','Teleport! The boss will switch lanes.'],
 frost:['Ледяное дыхание! Защитники рядом перестанут атаковать.','Frost breath! Nearby towers briefly stop firing.'],
 magma:['Магма! Передовые клетки будут поражены.','Magma! Forward tiles will be hit.'],
 barrage:['Обстрел! Защитники впереди под ударом.','Barrage! Forward defenders are exposed.'],
 shield:['Протокол защиты! Босс готовит щит.','Defense protocol! The boss is preparing a shield.'],
 rift:['Разлом! Отойдите от передовой.','Rift! Defenders near the boss are in danger.'],
};
export const weaknesses={
 pierce:['Пробивание','Piercing'],heavy:['Тяжёлые удары','Heavy hits'],ice:['Лёд','Ice'],fire:['Огонь','Fire'],
 electric:['Электричество','Electricity'],arcane:['Магия','Arcane'],poison:['Яд','Poison'],
};
export const traits=[
 ['armor','Бронированный','Armored'],['air','Летающий','Flying'],['burrow','Зарывается','Burrowing'],
 ['hidden','Скрытный','Hidden'],['ranged','Дальнобойный','Ranged'],['healer','Лечит союзников','Healer'],
 ['teleport','Меняет дорожку','Teleports'],['smash','Ломает стены','Wall breaker'],['venom','Подавляет атаки','Suppresses fire'],
 ['metal','Механический','Mechanical'],['aquatic','Быстро плывёт','Aquatic'],['sprint','Ускоряется','Sprints'],
 ['leap','Перепрыгивает защитника','Jumps over a defender'],['shield','Защищён щитом','Shielded'],
 ['leech','Восстанавливает здоровье от ударов','Heals on hit'],['deathburst','Взрывается при гибели','Explodes on defeat'],
 ['rally','Ускоряет союзников','Rallies allies'],['chill','Подавляет атаки холодом','Suppresses attacks with frost'],
 ['mark','Мешает прицеливанию','Disrupts aim'],['roll','Ускоряется на подходе','Rolls in fast'],
 ['berserk','Разгоняется при ранении','Enrages when hurt'],['spawnOnDeath','Оставляет подкрепление','Spawns reinforcements on defeat'],
];
export const failures={
 invalid:['Выберите доступную клетку.','Select a valid tile.'],occupied:['Клетка уже занята.','That tile is occupied.'],
 cooldown:['Карта перезаряжается.','This card is cooling down.'],price:['Не хватает бананов.','More bananas needed.'],
 rubble:['Разберите завал за 20 бананов.','Clear the rubble for 20 bananas.'],water:['Нужен водный защитник.','An aquatic defender is required.'],
 lava:['Здесь выживут только механизмы и огненные защитники.','Only mechanical and fire defenders can stand here.'],
 banned:['Механизмы запрещены правилами испытания.','Machines are banned by this trial.'],
 limit:['Лимит размещений исчерпан.','You reached the placement limit.'],
};
export const combos=[
 ['Раскол','Shatter','Тяжёлый удар раскалывает замороженную цель.','Heavy hits shatter frozen targets.'],
 ['Горящий кокос','Flaming coconut','Кокос пролетает через огнецвет или турель и поджигает цель.','A coconut passing through a flame defender ignites its target.'],
 ['Проводник','Conductor','Электроцепь цепляет больше врагов на воде.','An electrical chain hits more enemies on water.'],
 ['Взрыв спор','Spore burst','Огонь при попадании в отравленную цель вызывает взрыв спор.','Fire detonates spores on a poisoned target.'],
 ['Такт барабана','War rhythm','Барабанщик ускоряет атаки соседей.','The drummer speeds up the attacks of nearby allies.'],
 ['Полевой ремонт','Field repair','Инженер и ремонтный дрон лечат механические устройства.','Engineers and repair drones heal mechanical allies.'],
 ['Магнитный разрыв','Magnetic break','Магнит на время останавливает робота и снимает часть брони.','A magnet briefly stuns a machine and strips some armor.'],
 ['Смена караула','Shield relay','Щит поглощает урон, пока лечение восстанавливает здоровье.','Shields absorb damage while healing restores health.'],
];
export const effects=[
 ['Замедление','Slow','Враг идёт медленнее в течение нескольких секунд.','The enemy walks more slowly for a few seconds.'],
 ['Заморозка','Freeze','Враг на время перестаёт двигаться и атаковать.','The enemy briefly stops moving and attacking.'],
 ['Горение','Burn','Огонь наносит периодический урон. Дождь ускоряет затухание.','Fire deals damage over time. Rain shortens the burn.'],
 ['Отравление','Poison','Яд наносит периодический урон и реагирует на огонь.','Poison deals damage over time and reacts with fire.'],
 ['Оглушение','Stun','Останавливает действия врага. Боссы приходят в себя быстрее.','Stops enemy actions. Bosses recover faster.'],
 ['Метка','Mark','Отмеченная цель получает дополнительный урон.','A marked target takes extra damage.'],
 ['Толчок','Knockback','Сдвигает цель вправо, освобождая клетку.','Pushes the target back and frees a tile.'],
 ['Подавление','Suppression','Атаки защитника теряют часть дальности.','Defender attacks lose some reach.'],
];

