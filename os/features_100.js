/* ============================================================================
   os/features_100.js — EXACTLY 100 Distinct Working New OS Features (10 x 10)
   Every single feature runs real action when clicked in "100 Функций" or Ctrl+K!
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const PA = window.NYPixelArt;
  const A = window.NYAudio;
  const f = (id, category, name, desc, run) => OS.regFeature({ id, category, name, desc, run });

  // 1. Обои и сцены (10)
  f("f01", "Обои и сцены", "Сцена: Деревня", "Уютная зимняя деревня с домиками и озером", () => { OS.state.scene = "village"; OS.save(); OS.applyPreferences(); });
  f("f02", "Обои и сцены", "Сцена: Сияние", "Яркое северное сияние над горами", () => { OS.state.scene = "aurora"; OS.save(); OS.applyPreferences(); });
  f("f03", "Обои и сцены", "Сцена: Вечерний закат", "Тёплый янтарный закат у камина", () => { OS.state.scene = "hearth"; OS.save(); OS.applyPreferences(); });
  f("f04", "Обои и сцены", "Сцена: Космос", "Фиолетовое космическое небо Санты", () => { OS.state.scene = "cosmos"; OS.save(); OS.applyPreferences(); });
  f("f05", "Обои и сцены", "Сцена: Ледяной замок", "Сказочная крепость на горизонте", () => { OS.state.scene = "icecastle"; OS.save(); OS.applyPreferences(); });
  f("f06", "Обои и сцены", "Сцена: Ярмарка", "Розово-золотые огни зимней ярмарки", () => { OS.state.scene = "fair"; OS.save(); OS.applyPreferences(); });
  f("f07", "Обои и сцены", "Сцена: Лапландия", "Суровый голубой лес и метель", () => { OS.state.scene = "lapland"; OS.save(); OS.applyPreferences(); });
  f("f08", "Обои и сцены", "Сцена: Салют", "Бесконечный пиксельный салют над деревней", () => { OS.state.scene = "fireworks"; OS.save(); OS.applyPreferences(); });
  f("f09", "Обои и сцены", "Случайные обои", "Переключить на случайную сцену", () => { OS.state.scene = PA.SCENES[Math.floor(Math.random()*PA.SCENES.length)].id; OS.save(); OS.applyPreferences(); });
  f("f10", "Обои и сцены", "Пауза анимации фона", "Остановить или возобновить движение на обоях", () => { PA.setPaused(!PA.isPaused()); });

  // 2. Темы и палитры (10)
  f("f11", "Темы и палитры", "Тема: Twilight", "Фирменная сумеречно-золотая тема", () => { OS.state.theme = "twilight"; OS.save(); OS.applyPreferences(); });
  f("f12", "Темы и палитры", "Тема: Berry", "Ягодный бархат и тёплая карамель", () => { OS.state.theme = "berry"; OS.save(); OS.applyPreferences(); });
  f("f13", "Темы и палитры", "Тема: Pine", "Хвойная изумрудная палитра", () => { OS.state.theme = "pine"; OS.save(); OS.applyPreferences(); });
  f("f14", "Темы и палитры", "Тема: Ice", "Хрустально-голубой морозный стиль", () => { OS.state.theme = "ice"; OS.save(); OS.applyPreferences(); });
  f("f15", "Темы и палитры", "Гирлянда: Классика", "Разноцветные пиксельные лампочки", () => { OS.state.showGarland = true; OS.buildGarland("classic"); OS.save(); OS.applyPreferences(); });
  f("f16", "Темы и палитры", "Гирлянда: Тёплая", "Золотистое уютное сияние", () => { OS.state.showGarland = true; OS.buildGarland("warm"); OS.save(); OS.applyPreferences(); });
  f("f17", "Темы и палитры", "Гирлянда: Лёд", "Голубые морозные огни", () => { OS.state.showGarland = true; OS.buildGarland("ice"); OS.save(); OS.applyPreferences(); });
  f("f18", "Темы и палитры", "Гирлянда: Неон", "Яркая кибер-гирлянда", () => { OS.state.showGarland = true; OS.buildGarland("neon"); OS.save(); OS.applyPreferences(); });
  f("f19", "Темы и палитры", "Скрыть/показать гирлянду", "Переключить верхнюю гирлянду", () => { OS.state.showGarland = !OS.state.showGarland; OS.save(); OS.applyPreferences(); });
  f("f20", "Темы и палитры", "CRT сканлайны", "Включить/выключить лёгкую ретро-сетку", () => { OS.state.showCRT = !OS.state.showCRT; OS.save(); OS.applyPreferences(); });

  // 3. Окна и рабочий стол (10)
  f("f21", "Окна и стол", "Разложить окна плиткой", "Аккуратно расставить все открытые окна", () => OS.tileWindows());
  f("f22", "Окна и стол", "Окна каскадом", "Выстроить окна красивой лесенкой", () => OS.cascadeWindows());
  f("f23", "Окна и стол", "Свернуть все окна", "Показать чистый зимний пейзаж", () => OS.minimizeAll());
  f("f24", "Окна и стол", "Закрыть все окна", "Освободить рабочий стол полностью", () => OS.closeAll());
  f("f25", "Окна и стол", "Мелкие иконки (32px)", "Компактная сетка — видно всё сразу", () => { OS.state.iconSize = "sm"; OS.save(); OS.applyPreferences(); });
  f("f26", "Окна и стол", "Средние иконки (40px)", "Сбалансированный размер значков", () => { OS.state.iconSize = "md"; OS.save(); OS.applyPreferences(); });
  f("f27", "Окна и стол", "Крупные иконки (48px)", "Большие пиксельные иконки", () => { OS.state.iconSize = "lg"; OS.save(); OS.applyPreferences(); });
  f("f28", "Окна и стол", "Сортировка по имени", "Упорядочить все 50 иконок по алфавиту", () => { OS.state.iconSort = "name"; OS.save(); OS.renderDesktopIcons(); });
  f("f29", "Окна и стол", "Сортировка по категории", "Сгруппировать приложения по темам", () => { OS.state.iconSort = "cat"; OS.save(); OS.renderDesktopIcons(); });
  f("f30", "Окна и стол", "Панель задач вверх/вниз", "Перенести панель задач к верхнему или нижнему краю", () => { OS.state.taskbarPos = OS.state.taskbarPos === "top" ? "bottom" : "top"; OS.save(); OS.applyPreferences(); });

  // 4. Атмосфера и частицы (10)
  f("f31", "Атмосфера", "Вкл/выкл снег на фоне", "Управлять параллакс-снегом на рабочем столе", () => { OS.state.showSnow = !OS.state.showSnow; OS.save(); OS.applyPreferences(); });
  f("f32", "Атмосфера", "Густой снегопад", "Удвоить количество снежинок на фоне", () => { PA.setShowSnow(true); PA.setSnowDensity(1.8); });
  f("f33", "Атмосфера", "Лёгкие снежинки", "Спокойный редкий снег", () => { PA.setShowSnow(true); PA.setSnowDensity(0.45); });
  f("f34", "Атмосфера", "Вкл/выкл сияние", "Показать или скрыть северное сияние", () => { OS.state.showAurora = !OS.state.showAurora; OS.save(); OS.applyPreferences(); });
  f("f35", "Атмосфера", "Вкл/выкл сани Санты", "Упряжка Деда Мороза в ночном небе", () => { OS.state.showSleigh = !OS.state.showSleigh; OS.save(); OS.applyPreferences(); });
  f("f36", "Атмосфера", "Полупрозрачность окон 85%", "Сделать окна слегка стеклянными", () => { OS.state.windowOpacity = 85; OS.save(); OS.applyPreferences(); });
  f("f37", "Атмосфера", "Плотные окна 100%", "Максимальная читаемость текста", () => { OS.state.windowOpacity = 100; OS.save(); OS.applyPreferences(); });
  f("f38", "Атмосфера", "Уменьшить анимации", "Режим спокойного экрана / экономии батареи", () => { OS.state.reduceMotion = !OS.state.reduceMotion; OS.save(); OS.applyPreferences(); });
  f("f39", "Атмосфера", "Полный экран браузера", "Развернуть ОС на весь монитор", () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch?.(() => {}); else document.exitFullscreen?.()?.catch?.(() => {}); });
  f("f40", "Атмосфера", "Открыть салют-шоу", "Запустить окно Салют Studio", () => OS.openApp("salute"));

  // 5. Звук и синтезатор (10)
  f("f41", "Звук", "Вкл/выкл звук", "Быстрый mute всей ОС", () => A.toggleMute());
  f("f42", "Звук", "Мелодия: Jingle Bells", "Запустить синтезатор Jingle Bells", () => A.playSong("jingle"));
  f("f43", "Звук", "Мелодия: Ёлочка", "Сыграть «В лесу родилась ёлочка»", () => A.playSong("yolochka"));
  f("f44", "Звук", "Мелодия: We Wish You", "Рождественская классика 8-бит", () => A.playSong("wewish"));
  f("f45", "Звук", "Бой курантов!", "Торжественный звон полуночи", () => A.playSong("kuranty"));
  f("f46", "Звук", "Щелкунчик", "Мелодия вальса Чайковского", () => A.playSong("nutcracker"));
  f("f47", "Звук", "Треск камина", "Уютный фоновый звук огня", () => A.startAmbience("fire"));
  f("f48", "Звук", "Зимний ветер", "Атмосфера заснеженного леса", () => A.startAmbience("wind"));
  f("f49", "Звук", "Тишина (стоп аудио)", "Остановить все мелодии и шумы", () => A.stopAll());
  f("f50", "Звук", "Звон бубенцов", "Эффект пролетающих саней", () => A.sfx.sleighBells());

  // 6. Виджеты и навигация (10)
  f("f51", "Виджеты", "Скрыть/показать виджеты", "Переключить панель справа", () => { OS.state.showWidgets = !OS.state.showWidgets; OS.save(); OS.applyPreferences(); });
  f("f52", "Виджеты", "Новый жёлтый стикер", "Добавить заметку на обои", () => OS.spawnSticky("С Новым 2027 годом! ✨", "#f7dc72"));
  f("f53", "Виджеты", "Новый мятный стикер", "Добавить зелёную заметку", () => OS.spawnSticky("План на каникулы: отдыхать!", "#9bf0c2"));
  f("f54", "Виджеты", "Новый розовый стикер", "Добавить тёплую заметку", () => OS.spawnSticky("Не забыть подарки близким ♥", "#ffadc6"));
  f("f55", "Виджеты", "Очистить все стикеры", "Удалить все стикеры со стола", () => { OS.state.stickyNotes = []; OS.save(); OS.renderStickyNotes(); });
  f("f56", "Виджеты", "Spotlight поиск (Ctrl+K)", "Мгновенный поиск по 50+100+1000", () => OS.openSpotlight());
  f("f57", "Виджеты", "Открыть Часы", "Показать таймер и обратный отсчёт", () => OS.openApp("clock"));
  f("f58", "Виджеты", "Открыть Погоду", "Сводка из Лапландии", () => OS.openApp("weather"));
  f("f59", "Виджеты", "Открыть Карту Мира", "Время полуночи в разных городах", () => OS.openApp("world"));
  f("f60", "Виджеты", "Открыть Wrapped 2026", "Показать твои итоги года", () => OS.openApp("wrapped"));

  // 7. Быстрый запуск и экспорт (10)
  f("f61", "Инструменты", "Запустить Pixel Paint", "Нарисовать свою картинку 32×32", () => OS.openApp("paint"));
  f("f62", "Инструменты", "Открыть Ёлку 2027", "Нарядить пиксельную ёлочку", () => OS.openApp("tree"));
  f("f63", "Инструменты", "Создать открытку", "Сделать поздравительную открытку", () => OS.openApp("card"));
  f("f64", "Инструменты", "Открыть Блокнот", "Записать идеи и заметки", () => OS.openApp("notepad"));
  f("f65", "Инструменты", "Открыть Проводник", "Посмотреть новогодние файлы", () => OS.openApp("explorer"));
  f("f66", "Инструменты", "Открыть Калькулятор", "Быстрые расчёты", () => OS.openApp("calc"));
  f("f67", "Инструменты", "Калькулятор Оливье", "Рассчитать продукты на гостей", () => OS.openApp("olivier"));
  f("f68", "Инструменты", "Тайный Санта", "Распределить подарки в компании", () => OS.openApp("secretsanta"));
  f("f69", "Инструменты", "Бюджет подарков", "Посчитать траты на праздник", () => OS.openApp("budget"));
  f("f70", "Инструменты", "Экспорт сохранения JSON", "Скачать бэкап прогресса и заметок", () => {
    const data = JSON.stringify({ os: OS.state, cmd: window.NYEngine ? window.NYEngine.state : {} }, null, 2);
    const a = document.createElement("a"); a.download = "pixel-ny-2027-backup.json";
    a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.click();
  });

  // 8. Экономика, XP и награды (10)
  f("f71", "Награды", "Бонус +50 мандаринов", "Подарок от эльфов!", () => { if (window.NYEngine) { window.NYEngine.state.coins += 50; window.NYEngine.saveState(); } A.sfx.coin(); });
  f("f72", "Награды", "Бонус +50 XP", "Небольшой заряд опыта!", () => { if (window.NYEngine) window.NYEngine.grantXP(50); });
  f("f73", "Награды", "Открыть Магазин Эльфа", "Потратить мандарины на бонусы", () => OS.openApp("shop"));
  f("f74", "Награды", "Открыть Адвент 2026", "Открыть дверцу декабря", () => OS.openApp("advent"));
  f("f75", "Награды", "Открыть Бинго 2026", "Отметить свои победы года", () => OS.openApp("bingo"));
  f("f76", "Награды", "Открыть Кликер 🍊", "Понажимать на сочный мандарин", () => OS.openApp("clicker"));
  f("f77", "Награды", "Открыть Слоты 2027", "Испытать удачу на барабанах", () => OS.openApp("slots"));
  f("f78", "Награды", "Открыть Колесо Фортуны", "Крутануть рулетку призов", () => OS.openApp("wheel"));
  f("f79", "Награды", "Показать прогресс в cmd", "Вывести статистику 1000 команд", () => { OS.openApp("cmd"); setTimeout(() => window.NYEngine && window.NYEngine.execute("stats"), 60); });
  f("f80", "Награды", "Сбросить настройки ОС", "Вернуть всё к дефолтному виду", () => OS.resetOS());

  // 9. Игровой зал (10)
  f("f81", "Игры", "Запустить Змейку", "Классическая аркада в окне", () => OS.openApp("snake"));
  f("f82", "Игры", "Запустить Мандаринопад", "Ловить фрукты и подарки", () => OS.openApp("catch"));
  f("f83", "Игры", "Запустить Flappy Santa", "Полёт между дымоходами", () => OS.openApp("flappy"));
  f("f84", "Игры", "Запустить Snow Pong", "Пинг-понг против эльфа", () => OS.openApp("pong"));
  f("f85", "Игры", "Запустить Арканоид", "Разбить ледяные кирпичи", () => OS.openApp("breakout"));
  f("f86", "Игры", "Запустить Тир Снежков", "Попасть по Гринчам", () => OS.openApp("shooter"));
  f("f87", "Игры", "Запустить Сапёр 8×8", "Классическая головоломка", () => OS.openApp("mines"));
  f("f88", "Игры", "Запустить Мемори", "Найти все пары карточек", () => OS.openApp("memory"));
  f("f89", "Игры", "Запустить 2048", "Собрать подарок 2048", () => OS.openApp("g2048"));
  f("f90", "Игры", "Запустить Симон: Гирлянда", "Игра на память с огоньками", () => OS.openApp("simon"));

  // 10. Праздник, магия и пасхалки (10)
  f("f91", "Праздник", "Праздничное трио!", "Сразу открыть Ёлку, Салют и Радио", () => { OS.openApp("tree"); OS.openApp("salute"); OS.openApp("radio"); });
  f("f92", "Праздник", "Уютный режим", "Камин + тёплая гирлянда + вечерние обои", () => { OS.state.scene = "hearth"; OS.buildGarland("warm"); OS.save(); OS.applyPreferences(); OS.openApp("fire"); });
  f("f93", "Праздник", "Открыть cmd.exe (1000)", "Перейти к консоли с 1000 командами", () => OS.openApp("cmd"));
  f("f94", "Праздник", "Выполнить grandfinale!", "Мега-салют в консоли cmd", () => { OS.openApp("cmd"); setTimeout(() => window.NYEngine && window.NYEngine.execute("grandfinale"), 80); });
  f("f95", "Праздник", "Открыть Чат с Сантой", "Написать Деду Морозу", () => OS.openApp("chat"));
  f("f96", "Праздник", "Случайный тост", "Тёплый тост в уведомлении!", () => { const ts = ["За здоровье и удачу в 2027!","Пусть мечты исполняются без задержек!","За смелые идеи и тёплых людей рядом!"]; OS.toast("🥂 Тост 2027", ts[Math.floor(Math.random()*ts.length)]); A.sfx.clink(); });
  f("f97", "Праздник", "Случайное приложение", "Открыть случайное из 50 приложений!", () => { const id = OS.appOrder[Math.floor(Math.random()*OS.appOrder.length)]; OS.openApp(id); });
  f("f98", "Праздник", "Случайная команда cmd", "Выполнить сюрприз в терминале!", () => { OS.openApp("cmd"); setTimeout(() => window.NYEngine && window.NYEngine.execute("surprise"), 80); });
  f("f99", "Праздник", "Хлопушка радости!", "Звук пробки + поздравление!", () => { A.sfx.cork(); OS.toast("🎉 С НОВЫМ 2027 ГОДОМ!", "Пусть год будет сказочным!"); });
  f("f100", "Праздник", "О платформе Pixel OS", "Информация о 50 прил. + 100 функц. + 1000 cmd", () => OS.toast("Pixel Village OS 2027", "50 приложений • 100 функций • 1000 команд cmd!"));
})();
