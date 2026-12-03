export const operations = Object.freeze({
  1:{story:['Фермеры спасают последний урожай. Защитите тропу до наступления сумерек.','The farmers are saving the last harvest. Hold their trail until dusk.']},
  2:{story:['Разведчики принесли первый щит. Удержите врагов перед линией стрелков.','The scouts brought in the first shield. Keep enemies in front of the archers.']},
  3:{story:['В старой оранжерее проснулись ледяные орхидеи. Испытайте их с тяжёлыми кокосами.','The old greenhouse has awakened. Pair its frost orchids with heavy coconuts.']},
  35:{limit:22,reserve:55,gap:3,garrison:[['archer',1,1],['lantern',2,3],['archer',3,1]],story:['Дозор гасит маяки, чтобы выманить невидимок. Возьмите лучников и оставьте места для фонаря.','The watch darkens the beacons to draw out hidden foes. Pack archers and leave space for a lantern.']},
  75:{limit:24,reserve:60,gap:3,garrison:[['sand',1,3],['frost',2,3],['sand',3,3]],story:['Песчаный караул оставил цветы и орхидею. Выберите бойцов ближнего боя и прикройте фланги.','The dune watch left its blooms and an orchid. Bring close fighters and cover the flanks.']},
  115:{limit:24,reserve:85,gap:3,garrison:[['archer',1,1],['flower',2,3],['archer',3,1]],story:['Путь через сугробы узок. Расставьте стрелков против сов и приготовьте огонь для йети.','The snowbound route narrows. Bring archers for owls and fire for yetis.']},
  133:{gap:2,story:['Гроза перегружает кратер. Охладите магму, а пепельных мышей перехватите дальними атаками.','A storm overloads the crater. Cool the magma and intercept cinder bats from range.']},
  138:{gap:2,story:['Обсидиановая колонна идёт под прикрытием мышей. Пробивающие атаки вскроют камень.','An obsidian column advances under bat cover. Piercing attacks break the stone.']},
  155:{limit:23,reserve:90,gap:4,story:['Туман скрывает отряд разрушителей. Осветите дорожки, разбирайте завалы и бейте током по роботам.','Fog hides the breaker squad. Light the lanes, clear rubble, and shock the robots.']},
  184:{gap:5,reserve:85,story:['Королевский караул выходит волнами. Оставьте промежутки между бойцами и прикройте проходы светом.','The royal guard marches in waves. Leave gaps behind your fighters and light the crossings.']},
  194:{gap:3,story:['Зеркальные стражи сменят дорожки. Защитники с атаками по соседним рядам прикроют переходы.','Mirror guards will switch lanes. Cross-lane attackers can cover the crossings.']},
  195:{limit:27,reserve:110,gap:4,garrison:[['relic',1,1],['relic',3,1],['lantern',2,3]],story:['Ледяной ветер рассеивает оборону. Держите запас ходов на скрытных врагов и вторую волну.','Ice wind scatters the defense. Save deployments for hidden foes and the second wave.']},
});

export const bossTactics = {
 charge:['Укрепляйте дорожку вне досягаемости тарана. Тяжёлые удары раскрывают слабость Короля.','Keep your defenses out of charge range. Heavy hits exploit the King’s weakness.'],
 summon:['Берегите воздушный рубеж и сдерживайте стаю огнём по площади.','Cover the air and use area fire to contain the swarm.'],
 flood:['Возьмите водных защитников и разместите источники тока рядом с водой.','Bring aquatic defenders and place lightning near water.'],
 sand:['Соберите плотную оборону на ближней дистанции. Лёд замедлит подход босса.','Build a close-range line. Ice will slow the boss’s approach.'],
 portal:['Обороняйте несколько дорожек сразу. Фараон уязвим к магическим атакам.','Cover multiple lanes at once. The Pharaoh is weak to arcane attacks.'],
 frost:['Расставьте огненных бойцов на нескольких линиях: дыхание накрывает соседние дорожки.','Spread out fire defenders. The frost breath covers neighboring lanes.'],
 magma:['Оставляйте место для отхода и используйте ледяные карты против титана.','Leave room to fall back and bring ice against the Titan.'],
 barrage:['Откройте огонь из тыла. Передние клетки попадают под обстрел генерала.','Fire from the rear. Forward tiles are exposed to the General’s barrage.'],
 shield:['Электропушка снимает щит ядра, а цепные удары добирают его сопровождение.','The Ion Cannon strips the core’s shield and chain lightning catches its escort.'],
 rift:['Распределите бойцов по нескольким линиям. Магия ослабляет Пожирателя, свет выдаёт его теней.','Spread defenders across several lanes. Arcane attacks weaken the Eater and light exposes its shades.'],
};


export const chapterEnds = [
  ['Кабаний король отступил. Его корона указывает дорогу к ночным маякам.','The Boar King retreated. His crown points to the midnight beacons.'],
  ['Маяки снова горят. Их отражение ведёт отряд по воде к болотному архиву.','The beacons burn again. Their reflection leads the squad to the marsh archive.'],
  ['Под водой нашлась карта. Она отмечает торговый путь через золотые дюны.','A map surfaced beneath the water. It marks a trade route through the golden dunes.'],
  ['Песок осел. Под панцирем императора нашли печать, которая открывает храм.','The sand settled. Beneath the Emperor’s armor was a seal that opens the temple.'],
  ['Фараон потерял власть над порталами. Один из них вывел разведчиков высоко в горы.','The Pharaoh lost control of the portals. One carried the scouts into the mountains.'],
  ['Таящий снег обнажил старые трубы. Они ведут к источнику жара в долине.','Melting snow exposed old pipes. They lead to a source of heat in the valley.'],
  ['Магма отступила. За застывшим потоком видны огни города, которого нет на карте.','The magma receded. Lights from an uncharted city shine beyond the cooled flow.'],
  ['Архив генерала выдал координаты Киберполиса. Последний сигнал всё ещё идёт из его центра.','The General’s archive revealed Cyberpolis. Its last signal still comes from the center.'],
  ['Когда ядро отключилось, над городом раскрылся разлом. Источник сигнала лежит по ту сторону.','When the core shut down, a rift opened above the city. The signal comes from the other side.'],
  ['Разлом сомкнулся. Макаки высадили первый новый сад у старых ворот.','The rift closed. The macaques planted their first new garden at the old gates.'],
];
