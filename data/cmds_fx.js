/* ============================================================================
   data/cmds_fx.js — 120 Visual FX, Weather, Fireworks, Lights & Screen Tricks
   ============================================================================ */
(function () {
  const E = window.NYEngine;
  const FX = window.NYFX;
  const A = window.NYAudio;
  const C = "Эффекты и Погода";
  const r = (name, desc, fn) => E.reg(name, C, desc, fn);

  // Stop / status (4)
  r("stopfx", "Остановить все визуальные эффекты", () => { FX.stopAll(); A.stopLoops(); E.print("Все визуальные эффекты остановлены.", "fg-8"); });
  r("fxstatus", "Показать активные визуальные эффекты", () => {
    const s = FX.getStatus();
    E.print(s.length ? `Активные эффекты: ${s.join(", ")}` : "Эффекты сейчас не запущены.", "fg-b");
  });
  r("fxlist", "Подсказка главных визуальных эффектов", () => {
    const list = ["snow", "blizzard", "rainbowsnow", "aurora", "salute", "confetti", "garland", "sparkler", "sleigh", "matrix", "mandarinrain", "shake", "invert", "disco", "frost", "lanterns"];
    E.printHtml(list.map(c => E.printCmdLink(c, c, "fg-b")).join("  "));
  });

  // Snow & Weather (24)
  r("snow", "Включить спокойный снегопад", () => { FX.toggleSnow("gentle"); E.print("❄ Пошёл тихий новогодний снег...", "fg-b"); });
  r("heavysnow", "Включить сильный снегопад", () => { FX.toggleSnow("heavy"); E.print("🌨 Густой снег засыпает консоль!", "fg-f"); });
  r("blizzard", "Настоящая вьюга с ветром и звуком", () => { FX.toggleSnow("blizzard"); A.startAmbience("blizzard"); FX.setFrost(true); E.print("💨 Внимание! Буран в терминале!", "fg-b bold"); });
  r("snowstorm", "Метель на максимальной скорости", () => { FX.toggleSnow("blizzard"); FX.addScreenClass("fx-shake", 600); E.print("🌪 Метель ворвалась в cmd!", "fg-b"); });
  r("rainbowsnow", "Радужный неоновый снегопад", () => { FX.toggleSnow("rainbow"); E.print("🌈 Пошёл радужный снег!", "rainbow-text"); });
  r("goldsnow", "Золотой праздничный снегопад", () => { FX.toggleSnow("gold"); E.print("✨ Золотой снег богатства в 2027!", "fg-e"); });
  r("yellowsnow", "Жёлтый снег (не пробуй!)", () => { FX.toggleSnow("yellow"); E.print("⚠ Предупреждение: жёлтый снег не есть!", "fg-e"); });
  r("flurries", "Лёгкие снежные вихри", () => { FX.toggleSnow("gentle"); E.print("Закружились редкие снежинки.", "fg-7"); });
  r("stopsnow", "Остановить снегопад", () => { FX.stopSnow(); E.print("Снегопад остановлен."); });
  r("sleet", "Мокрый снег со звуком ветра", () => { FX.toggleSnow("heavy"); A.startAmbience("wind"); E.print("Снаружи мокрый снег, а в консоли тепло."); });
  r("hail", "Ледяной град", () => { FX.toggleSnow("blizzard"); FX.addScreenClass("fx-shake", 400); A.sfx.boom(); E.print("🧊 Град стучит по заголовку cmd!"); });
  r("frost", "Покрыть края консоли инеем", () => { FX.setFrost(true); E.print("❄ Углы окна затянуло морозным узором.", "fg-b"); });
  r("defrost", "Растопить иней на экране", () => { FX.setFrost(false); E.print("Окно оттаяло!", "fg-e"); });
  r("freeze", "Заморозить экран в синих тонах", () => { FX.setFrost(true); E.applyColors("1", "b"); FX.toggleSnow("gentle"); E.print("🥶 Экран заморожен! Введи thaw чтобы оттаять.", "fg-b"); });
  r("thaw", "Оттаять консоль обратно", () => { FX.setFrost(false); FX.stopSnow(); E.applyColors("0", "7"); E.print("Оттепель! Всё снова в норме.", "fg-a"); });
  r("melt", "Снег медленно тает", () => { FX.stopSnow(); FX.setFrost(false); E.print("Снежинки растаяли.", "fg-b"); });
  r("wind", "Шум зимнего ветра", () => { A.startAmbience("wind"); FX.toggleSnow("heavy"); E.print("🌬 Слышен зимний ветер..."); });
  r("breeze", "Лёгкий зимний бриз", () => { FX.toggleSnow("gentle"); E.print("Свежий морозный ветерок."); });
  r("storm", "Снежная гроза с молнией", () => { FX.toggleSnow("blizzard"); FX.addScreenClass("fx-glitch", 400); A.sfx.boom(); E.print("⚡ Вспышка молнии сквозь метель!", "fg-e"); });
  r("lightning", "Удар молнии на экране", () => { FX.addScreenClass("fx-invert", 140); A.sfx.boom(); E.print("⚡ БАБАХ!", "fg-e bold"); });
  r("thunder", "Раскат зимнего грома", () => { FX.addScreenClass("fx-quake", 500); A.sfx.boom(); E.print("Гром прокатился над горизонтом."); });
  r("fog", "Лёгкая зимняя дымка", () => { FX.addScreenClass("fx-blur", 4000); E.print("Опустился мягкий туман на 4 секунды..."); });
  r("mist", "Утренний морозный туман", () => { FX.setFrost(true); FX.toggleSnow("gentle"); E.print("Тихий туман 1 января."); });

  // Fireworks & Sparkles (20)
  r("salute", "Запустить новогодний салют!", () => { FX.startFireworks(false); E.print("🎆 Салют запущен! Кликай в любое место для новых залпов!", "fg-e bold"); });
  r("fireworks", "Бесконечный салют над консолью", () => { FX.startFireworks(false); E.print("🎇 Фейерверк идёт! (stopfx — остановить)", "fg-e"); });
  r("rocket", "Выпустить одну большую ракету", () => { FX.launchFirework(); E.print("🚀 Бабах!", "fg-c"); });
  r("burst", "Тройной залп фейерверков", () => { FX.launchFirework(); setTimeout(() => FX.launchFirework(), 180); setTimeout(() => FX.launchFirework(), 360); E.print("💥 Тройной залп!", "fg-e"); });
  r("salvo", "Залп из 6 салютов сразу", () => { for (let i = 0; i < 6; i++) setTimeout(() => FX.launchFirework(), i * 160); E.print("🔥 Серия из 6 залпов!", "fg-c bold"); });
  r("megaburst", "Залп из 12 ракет!", () => { for (let i = 0; i < 12; i++) setTimeout(() => FX.launchFirework(), i * 110); E.print("🌟 МЕГА-САЛЮТ 2027!", "rainbow-text bold"); });
  r("fountainfx", "Фонтан конфетти и искр", () => { FX.spawnConfetti(100); FX.launchFirework(); E.print("✨ Фонтан искр!", "fg-e"); });
  r("sparkler", "Бенгальский огонь за курсором!", () => { FX.setSparkler(true); A.sfx.magic(); E.print("✨ Води мышкой — за курсором летит бенгальский огонь!", "fg-e"); });
  r("bengal", "Зажечь бенгальский огонь", () => { FX.setSparkler(true); FX.setEmbers(true); E.print("🔥 Бенгальский огонь горит!", "fg-e"); });
  r("cracker", "Хлопушка с конфетти", () => { FX.spawnConfetti(80); A.sfx.cork(); FX.addScreenClass("fx-shake", 250); E.print("🎉 ХЛОП! Всё в конфетти!", "fg-d"); });
  r("popper", "Выстрелить праздничной хлопушкой", () => { FX.spawnConfetti(95); A.sfx.firework(); E.print("🎊 Пшшш-хлоп!", "fg-a"); });
  r("confetti", "Дождь из цветного конфетти", () => { FX.spawnConfetti(130); E.print("🎊 Конфетти летит!", "rainbow-text"); });
  r("streamers", "Праздничный серпантин", () => { FX.spawnConfetti(150); FX.spawnEmojiRain("🎀", 22); E.print("🎀 Весь терминал в серпантине!"); });
  r("glitter", "Блёстки за курсором", () => { FX.setTrail("rainbow"); E.print("✨ Курсор теперь оставляет радужный след!"); });
  r("sparkles", "Сияющие звёздочки", () => { FX.setStars(true); FX.setTrail("star"); E.print("✦ Вспыхнули звёздочки!"); });
  r("shimmer", "Золотой блеск", () => { FX.toggleSnow("gold"); FX.setTrail("sparkler"); E.print("✨ Золотое сияние!"); });
  r("supernova", "Взрыв праздничной сверхновой", () => { FX.addScreenClass("fx-invert", 200); FX.addScreenClass("fx-quake", 500); for (let i = 0; i < 8; i++) setTimeout(() => FX.launchFirework(), i * 90); E.print("💫 СВЕРХНОВАЯ 2027!", "fg-e bold"); });
  r("goldsalute", "Золотой салют", () => { for (let i = 0; i < 5; i++) setTimeout(() => FX.launchFirework(undefined, undefined, "#ffd84a"), i * 180); E.print("✨ Золотой залп!", "fg-e"); });
  r("redsalute", "Красный кремлёвский салют", () => { for (let i = 0; i < 5; i++) setTimeout(() => FX.launchFirework(undefined, undefined, "#ff4b5c"), i * 180); E.print("🎆 Алый салют!", "fg-c"); });
  r("clickfire", "Режим клика: каждый клик — салют", () => { FX.setClickFireworks(true); E.print("Кликай в любом месте экрана, чтобы взрывать салюты!", "fg-a"); });

  // Sky, Lights, Garland & Atmosphere (20)
  r("aurora", "Северное сияние над терминалом", () => { FX.setAurora(true); FX.setStars(true); E.print("🌌 Вспыхнуло северное сияние!", "fg-b"); });
  r("borealis", "Полярное сияние (арктический вайб)", () => { FX.setAurora(true); FX.toggleSnow("gentle"); E.print("🌌 Aurora Borealis активна.", "fg-a"); });
  r("northernlights", "Северное небо и звёзды", () => { FX.setAurora(true); FX.setStars(true); FX.setMeteors(true); E.print("✨ Звёзды + сияние + метеоры!", "fg-b"); });
  r("starfall", "Звездопад желаний (загадай!)", () => { FX.setStars(true); FX.setMeteors(true); E.print("🌠 Падает звезда! Быстрее загадывай желание!", "fg-e"); });
  r("meteor", "Метеоритный дождь 2027", () => { FX.setMeteors(true); E.print("☄ Метеорный поток над консолью.", "fg-e"); });
  r("stars", "Звёздное зимнее небо", () => { FX.setStars(true); E.print("✨ Зажглись звёзды.", "fg-e"); });
  r("lanterns", "Запустить небесные фонарики", () => { FX.setLanterns(true); FX.setStars(true); E.print("🏮 Тёплые фонарики поднимаются в небо...", "fg-e"); });
  r("embers", "Искры уютного камина", () => { FX.setEmbers(true); A.startAmbience("fire"); E.print("🔥 Камин горит, искры летят вверх...", "fg-c"); });
  r("fireplace", "Включить атмосферу камина", () => { FX.setEmbers(true); FX.showGarland("warm"); A.startAmbience("fire"); E.print("🪵 Треск дров, тепло и уют.", "fg-e"); });
  r("bubbles", "Пузырьки шампанского снизу вверх", () => { FX.setBubbles(true); A.sfx.cork(); E.print("🥂 Игристое разлито по бокалам!", "fg-e"); });
  r("garland", "Включить цветную гирлянду", () => { FX.showGarland("classic"); E.print("💡 Гирлянда зажглась! (ungarland — выключить)", "fg-e"); });
  r("ungarland", "Выключить гирлянду", () => { FX.hideGarland(); E.print("Гирлянда выключена."); });
  r("warmgarland", "Тёплая золотая гирлянда", () => { FX.showGarland("warm"); E.print("✨ Тёплые лампочки включены!", "fg-e"); });
  r("icegarland", "Ледяная голубая гирлянда", () => { FX.showGarland("ice"); E.print("❄ Ледяная гирлянда включена!", "fg-b"); });
  r("neongarland", "Неоновая кибер-гирлянда", () => { FX.showGarland("neon"); E.print("💜 Неоновая гирлянда!", "fg-d"); });
  r("rgbgarland", "Быстрая RGB-гирлянда геймера", () => { FX.showGarland("fast"); E.print("⚡ FPS вырос на +20%!", "fg-a"); });
  r("chasegarland", "Режим «бегущие огни»", () => { FX.showGarland("chase"); E.print("Бегущие огни запущены!", "fg-e"); });
  r("equalizer", "Цветовой эквалайзер внизу экрана", () => { FX.setEqualizer(true); E.print("🎵 Диско-эквалайзер включён!", "fg-b"); });
  r("disco", "Полная дискотека в cmd!", () => { FX.setEqualizer(true); FX.showGarland("fast"); FX.addScreenClass("fx-disco-flash", 0); FX.spawnConfetti(60); E.print("🪩 ДИСКО 2027! (stopfx — выключить)", "rainbow-text bold"); });
  r("strobe", "Световое шоу стробоскоп (4 сек)", () => { FX.addScreenClass("fx-disco-flash", 4000); E.print("💡 Вспышки на 4 секунды!", "fg-e"); });

  // Emoji Rains (20)
  const rains = [
    ["mandarinrain", "🍊", "Дождь из мандаринов!"],
    ["giftrain", "🎁", "Падают подарки!"],
    ["coinrain", "🪙", "Денежный дождь на 2027!"],
    ["heartrain", "❤️", "Дождь любви и тепла!"],
    ["starrain", "⭐", "Звёздный дождь!"],
    ["cookierain", "🍪", "Дождь из печенек!"],
    ["bellrain", "🔔", "Падают колокольчики!"],
    ["candyrain", "🍬", "Сладкий конфетный ливень!"],
    ["treerain", "🎄", "Ливень из ёлочек!"],
    ["snowmenrain", "☃️", "Десант снеговиков!"],
    ["champagnerain", "🥂", "Звон бокалов с неба!"],
    ["cakerain", "🎂", "Тортики падают с небес!"],
    ["pizzarain", "🍕", "Пицца-дождь на 1 января!"],
    ["catrain", "🐱", "Дождь из новогодних котиков!"],
    ["dograin", "🐶", "Дождь из хороших мальчиков!"],
    ["moneyrain", "💸", "Купюры падают на 2027 год!"],
    ["diamondrain", "💎", "Бриллиантовый снегопад!"],
    ["sparklerain", "✨", "Магический поток искр!"],
    ["partyemoji", "🥳", "Режим максимального праздника!"]
  ];
  rains.forEach(([n, em, txt]) => r(n, txt, () => { FX.spawnEmojiRain(em, 44); A.sfx.magic(); E.print(`${em} ${txt}`, "fg-e"); }));

  // Matrix, Sleigh, UFO & Cursor Trails (12)
  r("matrix", "Зелёный код-дождь Матрицы", () => { FX.setMatrix(true, false); E.applyColors("0", "a"); E.print("Добро пожаловать в Матрицу 2027...", "fg-a"); });
  r("snowmatrix", "Ледяная снежная Матрица", () => { FX.setMatrix(true, true); E.applyColors("0", "b"); E.print("Снежная Матрица активирована.", "fg-b"); });
  r("stopmatrix", "Выйти из Матрицы", () => { FX.setMatrix(false); E.applyColors("0", "7"); E.print("Выход из Матрицы завершён."); });
  r("sleigh", "Дед Мороз пролетает на оленях!", () => { FX.startSleigh(); E.print("🦌🦌🛷🎅 Хо-хо-хо! Сани пролетают над терминалом!", "fg-e bold"); });
  r("santafly", "Повторный полёт упряжки Санты", () => { FX.startSleigh(); setTimeout(() => FX.startSleigh(), 2800); E.print("Двойной рейс с подарками!"); });
  r("ufo", "НЛО поздравляет Землю с 2027", () => { FX.startUfo(); A.sfx.laser(); E.print("🛸 Пришельцы передают: с Новым годом, земляне!", "fg-a"); });
  r("trail", "Звёздный след за курсором", () => { FX.setTrail("star"); E.print("Води мышкой — звёздочки следуют за ней!"); });
  r("snowtrail", "Снежный след за курсором", () => { FX.setTrail("snow"); E.print("Снежинки летят за курсором!"); });
  r("mandarintrail", "Мандариновый след за курсором", () => { FX.setTrail("mandarin"); E.print("За мышкой летят мандарины! 🍊"); });
  r("icetrail", "Ледяной след за курсором", () => { FX.setTrail("ice"); E.print("Морозный шлейф активирован."); });
  r("notrail", "Убрать след за курсором", () => { FX.setTrail(null); FX.setSparkler(false); E.print("След отключён."); });
  r("crt", "Включить/выключить ретро CRT сканлайны", () => { const on = !FX.active.has("crt"); FX.setCRT(on); E.print(`CRT эффект: ${on ? "ВКЛ" : "ВЫКЛ"}`, "fg-a"); });

  // Screen Tricks & Mood Presets (24)
  r("shake", "Встряхнуть окно cmd", () => { FX.addScreenClass("fx-shake", 900); A.sfx.boom(); E.print("💥 Тряхнуло!"); });
  r("quake", "Землетрясение от взрыва хлопушки", () => { FX.addScreenClass("fx-quake", 1600); A.sfx.boom(); E.print("🌋 Магнитуда 2027!"); });
  r("bounce", "Окно cmd подпрыгивает от радости", () => { FX.addScreenClass("fx-bounce", 1400); A.sfx.ok(); E.print("Прыг-скок!"); });
  r("glitch", "Киберпанк-глитч экрана", () => { FX.addScreenClass("fx-glitch", 1500); A.sfx.laser(); E.print("ГЛ1ТЧ_2027.EXE"); });
  r("spin", "Сделать сальто всем окном!", () => { FX.addScreenClass("fx-spin", 1400); E.print("Уиииии!"); });
  r("zoom", "Пульсирующий зум экрана", () => { FX.addScreenClass("fx-zoom", 1000); E.print("Приближение!"); });
  r("invert", "Инвертировать цвета экрана", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-invert"); E.print("Инверсия переключена!"); });
  r("upsidedown", "Перевернуть cmd вверх ногами", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-upsidedown"); E.print("¡oɹǝʎ ʍǝu ʎddɐɥ"); });
  r("mirror", "Отразить терминал зеркально", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-mirror"); E.print("Зеркальный мир!"); });
  r("tilt", "Наклонить окно на градус", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-tilt"); E.print("Чуть-чуть накренилось после тоста..."); });
  r("wave", "Волна покачивания экрана", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-wave"); E.print("Режим морской волны!"); });
  r("pulse", "Пульсация в ритм праздника", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-pulse"); E.print("Пульс 2027 активен!"); });
  r("hue", "Плавная переливчатая смена цветов", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-hue"); E.print("Психоделический режим!"); });
  r("retro", "Фильтр старого телевизора", () => { const w = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount"); if (w) w.classList.toggle("fx-retro"); FX.setCRT(true); E.print("Ретро 1997 mode ON."); });
  r("green", "Хакерская зелёная тема", () => { E.applyColors("0", "a"); E.print("Зелёный фосфор активирован.", "fg-a"); });
  r("amber", "Винтажный янтарный терминал", () => { E.applyColors("0", "e"); E.print("Янтарный монитор 1985.", "fg-e"); });
  r("blue", "Классический синий Norton Commander", () => { E.applyColors("1", "f"); E.print("Синий режим NC/DOS.", "fg-f"); });
  r("red", "Праздничная красно-золотая тема", () => { E.applyColors("4", "e"); E.print("Красно-золотая классика!", "fg-e"); });
  r("nightmode", "Спокойный ночной вайб", () => { E.applyColors("0", "b"); FX.setStars(true); FX.toggleSnow("gentle"); E.print("Ночной режим уюта.", "fg-b"); });
  r("chillmode", "Режим чилла: камин + звёзды + снег", () => { FX.setEmbers(true); FX.setStars(true); FX.toggleSnow("gentle"); FX.showGarland("warm"); E.print("🛋 Chill Mode 2027 включён.", "fg-e"); });
  r("partymode", "Режим вечеринки!", () => { FX.showGarland("fast"); FX.setEqualizer(true); FX.spawnConfetti(100); FX.startFireworks(false); E.print("🎉 PARTY MODE ON!", "rainbow-text bold"); });
  r("zenmode", "Минималистичный дзен-режим", () => { FX.stopAll(); E.applyColors("0", "7"); FX.toggleSnow("gentle"); E.print("Тишина и снег. Просто дыши."); });
  r("festivemode", "Максимально праздничная атмосфера", () => { FX.toggleSnow("heavy"); FX.showGarland("classic"); FX.setAurora(true); FX.startSleigh(); E.print("🎄 Праздничный режим включён!", "fg-a"); });
  r("resetui", "Сбросить цвета и все экранные эффекты", () => { FX.stopAll(); E.applyColors("0", "7"); E.setTheme("campbell"); E.print("Обычный вид cmd.exe восстановлен."); });
})();
