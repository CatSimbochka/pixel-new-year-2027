/* ============================================================================
   os/features_300.js — Wave 3: +100 MORE Working OS Features (Total: 300!)
   Every single action runs inside Pixel Village OS 2027 with zero stubs!
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const PA = window.NYPixelArt;
  const A = window.NYAudio;
  const f = (id, category, name, desc, run) => OS.regFeature({ id, category, name, desc, run });
  const copy = (txt) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(() => {});
    }
  };
  const pick = (arr) => arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;
  const runCmd = (cmd) => {
    OS.openApp("cmd");
    setTimeout(() => window.NYEngine && window.NYEngine.execute(cmd), 80);
  };

  // 1. Оставшиеся приложения (22) + тематические рабочие наборы (8) = 30
  const moreApps = [
    ["f201","Быстрые окна","Снежный шар","Потрясти пиксельный шар со снегом","globe"],
    ["f202","Быстрые окна","Пианино 8-бит","Сыграть на мини-синтезаторе","piano"],
    ["f203","Быстрые окна","Радио FM 2027","Уютные зимние мелодии","radio"],
    ["f204","Быстрые окна","Крестики-нолики","Партия против эльфа","xo"],
    ["f205","Быстрые окна","Квиз 2027","Новогодняя викторина","quiz"],
    ["f206","Быстрые окна","Блэкджек 21","Праздничная карточная игра","blackjack"],
    ["f207","Быстрые окна","Менеджер стикеров","Все заметки рабочего стола","sticky"],
    ["f208","Быстрые окна","Список желаний","Мечты и цели на 2027","wishlist"],
    ["f209","Быстрые окна","Капсула времени","Письмо себе в следующий год","capsule"],
    ["f210","Быстрые окна","Таро 2027","Праздничный расклад карт","tarot"],
    ["f211","Быстрые окна","Оракул 2027","Шар предсказаний","oracle"],
    ["f212","Быстрые окна","Рецепты зимы","Салаты, десерты и напитки","recipes"],
    ["f213","Быстрые окна","Кинозал 2027","Подборка зимних фильмов","cinema"],
    ["f214","Быстрые окна","Промпты (500)","Каталог 500 промптов для ИИ","prompts500"],
    ["f215","Быстрые окна","Советы Dev (500)","500 практичных советов","tips500"],
    ["f216","Быстрые окна","Тосты (500)","500 поздравлений и тостов","toasts500"],
    ["f217","Быстрые окна","Никнеймы (500)","500 идей зимних ников","nicks500"],
    ["f218","Быстрые окна","Аккорды (500)","500 живых аккордов Web Audio","chords500"],
    ["f219","Быстрые окна","Подарки (500)","500 идей что подарить","gifts500"],
    ["f220","Быстрые окна","Квесты (500)","500 сюжетных заданий","quests500"],
    ["f221","Быстрые окна","Планы дня (500)","500 идей на каникулы","plans500"],
    ["f222","Быстрые окна","Вики зимы (500)","500 карточек фактов и традиций","wiki500"]
  ];
  moreApps.forEach(([id, cat, n, d, app]) => f(id, cat, n, d, () => OS.openApp(app)));

  f("f223","Наборы окон","Игровой стол","Сапёр + 2048 + Крестики-нолики",()=>{ OS.openApp("mines"); OS.openApp("g2048"); OS.openApp("xo"); });
  f("f224","Наборы окон","Новогодний ужин","Оливье + Рецепты + Закуски",()=>{ OS.openApp("olivier"); OS.openApp("recipes"); OS.openApp("foodlab"); });
  f("f225","Наборы окон","Гадание в полночь","Таро + Оракул + Загадки",()=>{ OS.openApp("tarot"); OS.openApp("oracle"); OS.openApp("riddles"); });
  f("f226","Наборы окон","Мечты и итоги","Wrapped + Желания + Капсула",()=>{ OS.openApp("wrapped"); OS.openApp("wishlist"); OS.openApp("capsule"); });
  f("f227","Наборы окон","База 5000","Промпты + Подарки + Вики 500",()=>{ OS.openApp("prompts500"); OS.openApp("gifts500"); OS.openApp("wiki500"); });
  f("f228","Наборы окон","Системный пульт","Диспетчер + Уведомления + Настройки",()=>{ OS.openApp("taskmgr"); OS.openApp("notifcenter"); OS.openApp("settings"); });
  f("f229","Наборы окон","Киновечер 2027","Кинозал + Камин + Снежный шар",()=>{ OS.openApp("cinema"); OS.openApp("fire"); OS.openApp("globe"); });
  f("f230","Наборы окон","Музыкальный зал","Пианино + Аккорды 500 + Радио",()=>{ OS.openApp("piano"); OS.openApp("chords500"); OS.openApp("radio"); });

  // 2. CMD: Погода, ASCII-арт, кино и кухня (20)
  const cmdWave3 = [
    ["f231","CMD: Погода и арт","Морозный узор","Запустить frost в консоли","frost"],
    ["f232","CMD: Погода и арт","Молния в небе","Запустить lightning в консоли","lightning"],
    ["f233","CMD: Погода и арт","Зимний гром","Запустить thunder в консоли","thunder"],
    ["f234","CMD: Погода и арт","Ночной туман","Запустить fog в консоли","fog"],
    ["f235","CMD: Погода и арт","Снежная буря","Запустить snowstorm в консоли","snowstorm"],
    ["f236","CMD: Погода и арт","ASCII Снеговик","Нарисовать снеговика","snowman"],
    ["f237","CMD: Погода и арт","ASCII Дед Мороз","Нарисовать Деда Мороза","dedmoroz"],
    ["f238","CMD: Погода и арт","ASCII Снегурочка","Нарисовать Снегурочку","snegurochka"],
    ["f239","CMD: Погода и арт","ASCII Олень","Нарисовать северного оленя","reindeer"],
    ["f240","CMD: Погода и арт","ASCII Сани","Нарисовать сани с подарками","sleighart"],
    ["f241","CMD: Погода и арт","ASCII Подарок","Нарисовать коробку с бантом","gift"],
    ["f242","CMD: Погода и арт","ASCII Венок","Нарисовать рождественский венок","wreath"],
    ["f243","CMD: Погода и арт","ASCII Свеча","Нарисовать зимнюю свечу","candle"],
    ["f244","CMD: Погода и арт","Один дома","Карточка фильма homealone","homealone"],
    ["f245","CMD: Погода и арт","Ирония судьбы","Карточка фильма irony","irony"],
    ["f246","CMD: Погода и арт","Рецепт Оливье","Показать olivier в CMD","olivier"],
    ["f247","CMD: Погода и арт","Селёдка под шубой","Показать shuba в CMD","shuba"],
    ["f248","CMD: Погода и арт","Салат Мимоза","Показать mimosa в CMD","mimosa"],
    ["f249","CMD: Погода и арт","Вайб-кодинг!","Запустить vibecode в консоли","vibecode"],
    ["f250","CMD: Погода и арт","Отцентровать div","Классика мемов centerdiv","centerdiv"]
  ];
  cmdWave3.forEach(([id, cat, n, d, cmd]) => f(id, cat, n, d, () => runCmd(cmd)));

  // 3. Звук, SFX и громкость (15)
  f("f251","Звук и ритм","SFX: Магия","Искрящийся перезвон magic",()=>A.sfx.magic());
  f("f252","Звук и ритм","SFX: Гонг","Торжественный удар гонга",()=>A.sfx.gong());
  f("f253","Звук и ритм","SFX: Колокольчик","Хрустальный звон chime",()=>A.sfx.chime());
  f("f254","Звук и ритм","SFX: Бабах!","Низкий хлопок boom",()=>A.sfx.boom());
  f("f255","Звук и ритм","SFX: Лазер","Ретро-выстрел laser",()=>A.sfx.laser());
  f("f256","Звук и ритм","SFX: Грустный тромбон","Классический trombone",()=>A.sfx.trombone());
  f("f257","Звук и ритм","SFX: Сердцебиение","Двойной стук heartbeat",()=>A.sfx.heartbeat());
  f("f258","Звук и ритм","SFX: Level Up!","Звук нового уровня",()=>A.sfx.levelup());
  f("f259","Звук и ритм","SFX: Game Over","Ретро-мелодия финала",()=>A.sfx.gameover());
  f("f260","Звук и ритм","SFX: Успех / OK","Мягкий сигнал подтверждения",()=>A.sfx.ok());
  f("f261","Звук и ритм","SFX: Ошибка","Звуковой сигнал error",()=>A.sfx.error());
  f("f262","Звук и ритм","Атмосфера: Метель","Фоновый шум blizzard",()=>A.startAmbience("blizzard"));
  f("f263","Звук и ритм","Громкость: 25%","Тихий фоновый режим",()=>{ A.setMuted(false); A.setVolume(0.25); OS.toast("Громкость", "Установлено 25%"); });
  f("f264","Звук и ритм","Громкость: 50%","Сбалансированный звук",()=>{ A.setMuted(false); A.setVolume(0.5); OS.toast("Громкость", "Установлено 50%"); });
  f("f265","Звук и ритм","Громкость: 100%","Полная праздничная громкость",()=>{ A.setMuted(false); A.setVolume(1); OS.toast("Громкость", "Установлено 100%"); });

  // 4. Праздничный рандом из баз 500 и 5000 (15)
  f("f266","Рандом из баз","Случайный промпт (500)","Скопировать промпт в буфер",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.prompts500); if(x){ copy(x.text); OS.toast("Промпт скопирован!", x.text); } });
  f("f267","Рандом из баз","Случайный тост (500)","Тост из большой базы 500",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.toasts500); if(x){ OS.toast("🥂 "+x.cat, x.text); A.sfx.clink(); } });
  f("f268","Рандом из баз","Случайный ник (500)","Скопировать зимний никнейм",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.nicks500); if(x){ copy(x.name); OS.toast("Ник скопирован!", x.name+" — "+x.bio); } });
  f("f269","Рандом из баз","Случайная палитра (500)","Скопировать 5 HEX-цветов",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.palettes500); if(x){ const s=x.colors.join(", "); copy(s); OS.toast(x.name+" (скопирована)", s); } });
  f("f270","Рандом из баз","Живой аккорд (500)","Сыграть случайный аккорд Web Audio",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.chords500); if(x){ x.freqs.forEach(fr=>A.tone(fr,0.75,x.wave||"triangle",0.28)); OS.toast("♪ "+x.name, x.freqs.join(" / ")+" Гц"); } });
  f("f271","Рандом из баз","Идея подарка (500)","Подсказать, что подарить",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.gifts500); if(x) OS.toast("🎁 "+x.cat+" ("+x.budget+")", x.title); });
  f("f272","Рандом из баз","Случайный квест (500)","Мини-миссия на вечер",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.quests500); if(x) OS.toast("🗺 "+x.title, x.text); });
  f("f273","Рандом из баз","План на день (500)","Быстрая идея на каникулы",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.plans500); if(x) OS.toast("📅 "+x.cat, x.title); });
  f("f274","Рандом из баз","Карточка Вики (500)","Факт или традиция мира",()=>{ const x=pick(window.NYMega5000&&window.NYMega5000.wiki500); if(x) OS.toast("📚 "+x.title, x.text); });
  f("f275","Рандом из баз","Случайный артефакт","Экспонат из Музея 100",()=>{ const x=pick(window.NYNew500&&window.NYNew500.artifacts); if(x) OS.toast("💎 "+x.name+" ("+x.rarity+")", x.lore); });
  f("f276","Рандом из баз","Челлендж на 2027","Новая полезная привычка",()=>{ const x=pick(window.NYNew500&&window.NYNew500.challenges); if(x) OS.toast("🏆 "+x.cat, x.title); });
  f("f277","Рандом из баз","Идея вайбкодинга","Скопировать готовый промпт",()=>{ const x=pick(window.NYNew500&&window.NYNew500.ideas); if(x){ copy(x.prompt); OS.toast("💡 "+x.title, "Промпт скопирован в буфер!"); } });
  f("f278","Рандом из баз","Идея закуски (100)","Быстрое блюдо на стол",()=>{ const x=pick(window.NYWave2&&window.NYWave2.foodlab); if(x) OS.toast("🍴 "+x.cat+" • "+x.time, x.name); });
  f("f279","Рандом из баз","Случайный аватар","Образ из галереи 100 аватаров",()=>{ const x=pick(window.NYWave2&&window.NYWave2.avatars); if(x) OS.toast("🧑 "+x.nick, x.title+" ("+x.accent+")"); });
  f("f280","Рандом из баз","Мечта на 2027","Идея для карты желаний",()=>{ const x=pick(window.NYWave2&&window.NYWave2.dreams); if(x) OS.toast("🌠 "+x.cat, x.title); });

  // 5. Управление ОС и твики (10)
  f("f281","Система и твики","Панель задач: Сверху","Закрепить панель у верхнего края",()=>{ OS.state.taskbarPos="top"; OS.save(); OS.applyPreferences(); });
  f("f282","Система и твики","Панель задач: Снизу","Вернуть панель в классический низ",()=>{ OS.state.taskbarPos="bottom"; OS.save(); OS.applyPreferences(); });
  f("f283","Система и твики","Сбросить фильтр и сортировку","Показать все 100 иконок по умолчанию",()=>{ OS.state.iconFilter="all"; OS.state.iconSort="default"; OS.save(); OS.renderDesktopIcons(); OS.toast("Рабочий стол", "Показаны все 100 приложений"); });
  f("f284","Система и твики","Очистить журнал уведомлений","Стереть историю тостов ОС",()=>{ if(window.NYPower){ window.NYPower.clearNotifs(); OS.toast("Журнал очищен", "История уведомлений сброшена"); } });
  f("f285","Система и твики","Показать текущий FPS","Живой замер частоты кадров",()=>{ const fps=window.NYPower?window.NYPower.getFps():60; OS.toast("Монитор FPS", "Сейчас примерно "+fps+" FPS"); });
  f("f286","Система и твики","Время до 2027 года","Точный обратный отсчёт в тосте",()=>{ const t=window.NYEngine?window.NYEngine.timeTo2027():"--:--:--"; OS.toast("До 2027 года", t); });
  f("f287","Система и твики","Случайный стикер","Создать цветную заметку-пожелание",()=>{
    const cols=["#f7dc72","#ffadc6","#9bd9ff","#9bf0c2","#ffd0a6"];
    const tx=["✨ Пора пить какао!","🎄 Всё получится в 2027!","🍊 Съешь мандаринку!","🚀 Сделай паузу на 5 мин","♥ Обними близких!"];
    OS.spawnSticky(pick(tx), pick(cols));
  });
  f("f288","Система и твики","Открыть справку CMD","Запустить help в терминале",()=>runCmd("help"));
  f("f289","Система и твики","Скопировать сводку ОС","Скопировать статистику в буфер",()=>{
    const summary=`Pixel Village OS 2027: ${OS.appOrder.length} прил., ${OS.featureOrder.length} функц., 1000 CMD-команд, открыто ${OS.state.openedApps.length}, использовано ${OS.state.usedFeatures.length}.`;
    copy(summary); OS.toast("Сводка скопирована!", summary);
  });
  f("f290","Система и твики","Снегопад: Экстрим 3×","Тройная плотность снега на обоях",()=>{ if(PA){ PA.setShowSnow(true); PA.setSnowDensity(3.0); } OS.toast("Погода", "Включён сильный снегопад 3×!"); });

  // 6. Режимы настроения, бонусы и финал 300! (10)
  f("f291","Сценарии и 300!","Новогодний детектив","Загадки + Оракул + Таро",()=>{ OS.openApp("riddles"); OS.openApp("oracle"); OS.openApp("tarot"); });
  f("f292","Сценарии и 300!","Ночной кодер","Космос + Ice + Моно + Песочница",()=>{ OS.state.scene="cosmos"; OS.state.theme="ice"; OS.state.fontMode="mono"; OS.save(); OS.applyPreferences(); OS.openApp("codepad"); OS.openApp("cmd"); });
  f("f293","Сценарии и 300!","Ретро-вечер 8-бит","CRT + Пиксельный шрифт + Berry + Тетрис",()=>{ OS.state.showCRT=true; OS.state.fontMode="pixel"; OS.state.theme="berry"; OS.save(); OS.applyPreferences(); OS.openApp("tetris"); });
  f("f294","Сценарии и 300!","Читальный зал","Обычный шрифт + 100% окна + Сказки",()=>{ OS.state.fontMode="clean"; OS.state.windowOpacity=100; OS.save(); OS.applyPreferences(); OS.openApp("stories"); OS.openApp("encyclopedia"); });
  f("f295","Сценарии и 300!","Утро 1 января","Камин + тишина + рецепты",()=>{ OS.state.scene="hearth"; OS.state.showSnow=false; OS.save(); OS.applyPreferences(); A.startAmbience("fire"); OS.openApp("recipes"); });
  f("f296","Сценарии и 300!","Режим Дзен","Чистый стол + дыхание + ветер",()=>{ OS.minimizeAll(); OS.state.showAurora=false; OS.state.showSnow=false; OS.save(); OS.applyPreferences(); A.startAmbience("wind"); OS.openApp("breathe"); });
  f("f297","Сценарии и 300!","Бонус +250 мандаринов","Большой подарок от эльфов!",()=>{ if(window.NYEngine){ window.NYEngine.state.coins+=250; window.NYEngine.saveState(); } A.sfx.coin(); OS.toast("🍊 +250 мандаринов", "Эльфы пополнили баланс!"); });
  f("f298","Сценарии и 300!","Бонус +250 XP","Мощный буст уровня!",()=>{ if(window.NYEngine) window.NYEngine.grantXP(250); OS.toast("⭐ +250 XP", "Опыт начислен!"); });
  f("f299","Сценарии и 300!","Салют из конфетти","CMD confetti + бубенцы",()=>{ runCmd("confetti"); A.sfx.sleighBells(); });
  f("f300","Сценарии и 300!","Гранд-финал: 300 функций!","Салют + неон + Щелкунчик + аплодисменты!",()=>{
    OS.state.scene="fireworks"; OS.state.showGarland=true; OS.buildGarland("neon"); OS.save(); OS.applyPreferences();
    OS.openApp("salute"); A.playSong("nutcracker"); A.sfx.applause();
    OS.toast("🎉 300 ФУНКЦИЙ ОС!", "100 приложений • 300 функций • 1000 команд!");
  });
})();
