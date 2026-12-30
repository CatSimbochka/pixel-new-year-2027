/* ============================================================================
   data/cmds_core.js — 100 Core Windows CMD, VFS, Network & System Commands
   ============================================================================ */
(function () {
  const E = window.NYEngine;
  const FX = window.NYFX;
  const A = window.NYAudio;
  const V = window.NYVFS;
  const C = "Система и CMD";

  const r = (name, desc, fn, opts) => E.reg(name, C, desc, fn, opts);

  // 1-10: Help, catalog, discovery
  r("help", "Показать справку и популярные команды", () => {
    E.printBox("СПРАВКА — НОВОГОДНИЙ CMD 2027 (1000 КОМАНД)", [
      "Вводи команды как в обычном Windows cmd.exe. Поддерживается:",
      "• Tab — автодополнение | ↑/↓ — история | F7 — окно истории",
      "• Ctrl+F — поиск по 1000 командам | Ctrl+C — стоп | & — связка",
      "• Пример связки: color 0a & snow & garland & tree & salute"
    ], "fg-e");
    const hot = ["snow", "salute", "garland", "aurora", "sleigh", "tree", "snake", "catch", "flappy", "kuranty", "jingle", "toast", "wish", "olivier", "vibe", "bsod", "surprise", "grandfinale"];
    E.printHtml(`<span class="fg-7">Быстрый старт: </span>` + hot.map(c => E.printCmdLink(c, c, "fg-b")).join("  "));
    E.printHtml(`<span class="fg-8">Полный каталог: </span>${E.printCmdLink("list", "list", "fg-a")}  ${E.printCmdLink("categories", "categories", "fg-a")}  ${E.printCmdLink("findcmd", "findcmd <слово>", "fg-a")}  ${E.printCmdLink("stats", "stats", "fg-e")}`);
  });

  r("list", "Показать список команд (list [стр] или list all)", ({ args }) => {
    const all = E.cmdOrder;
    if (args[0] === "all") {
      E.print(`=== ВСЕ ${all.length} КОМАНД ===`, "fg-e bold");
      const chunk = 6;
      for (let i = 0; i < all.length; i += chunk) {
        const row = all.slice(i, i + chunk).map(c => E.printCmdLink(c, c.padEnd(15), E.state.discovered.includes(c) ? "fg-a" : "fg-b")).join(" ");
        E.printHtml(row, "nowrap");
      }
      return;
    }
    const perPage = 60;
    const pages = Math.ceil(all.length / perPage);
    const p = Math.max(1, Math.min(pages, parseInt(args[0], 10) || 1));
    const slice = all.slice((p - 1) * perPage, p * perPage);
    E.print(`=== КАТАЛОГ КОМАНД (стр. ${p}/${pages}, всего ${all.length}) ===`, "fg-e bold");
    for (let i = 0; i < slice.length; i += 4) {
      const row = slice.slice(i, i + 4).map(c => E.printCmdLink(c, c.padEnd(16), E.state.discovered.includes(c) ? "fg-a" : "fg-b")).join(" ");
      E.printHtml(row, "nowrap");
    }
    E.printHtml(`<span class="fg-8">Листать: list ${p < pages ? p + 1 : 1} | Все сразу: </span>${E.printCmdLink("list all", "list all", "fg-a")} | Поиск: Ctrl+F`);
  });

  r("categories", "Показать категории всех 1000 команд", () => {
    const map = {};
    for (const k of E.cmdOrder) {
      const c = E.commands.get(k);
      map[c.category] = (map[c.category] || 0) + 1;
    }
    E.print(`=== КАТЕГОРИИ КОМАНД (всего ${E.cmdOrder.length}) ===`, "fg-e bold");
    Object.entries(map).forEach(([cat, cnt]) => {
      E.printHtml(`  ${E.printCmdLink(`cat ${cat.split(" ")[0]}`, cat.padEnd(28), "fg-b")} <span class="fg-a">${cnt} команд</span>`);
    });
  });

  r("cat", "Показать команды выбранной категории", ({ raw }) => {
    const q = (raw || "").toLowerCase();
    if (!q) { E.execute("categories", { silent: true, noHistory: true }); return; }
    const hits = E.cmdOrder.filter(k => E.commands.get(k).category.toLowerCase().includes(q));
    if (!hits.length) { E.print(`Категория "${raw}" не найдена.`, "fg-c"); return; }
    E.print(`Найдено в категории "${raw}": ${hits.length}`, "fg-e bold");
    for (let i = 0; i < hits.length; i += 5) {
      E.printHtml(hits.slice(i, i + 5).map(c => E.printCmdLink(c, c.padEnd(15), "fg-b")).join(" "), "nowrap");
    }
  });

  r("findcmd", "Найти команду по названию или описанию", ({ raw }) => {
    const q = (raw || "").toLowerCase().trim();
    if (!q) { E.openFind(); return; }
    const hits = E.cmdOrder.filter(k => {
      const c = E.commands.get(k);
      return c.name.includes(q) || c.desc.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
    });
    E.print(`Поиск "${q}": найдено ${hits.length}`, "fg-e");
    hits.slice(0, 60).forEach(k => {
      const c = E.commands.get(k);
      E.printHtml(`  ${E.printCmdLink(c.name, c.name.padEnd(18), "fg-a")} <span class="fg-7">${E.escHtml(c.desc)}</span>`);
    });
    if (hits.length > 60) E.print(`...и ещё ${hits.length - 60}. Уточни запрос.`, "fg-8");
  });

  r("man", "Описание конкретной команды (man <cmd>)", ({ args }) => {
    const name = (args[0] || "").toLowerCase();
    const c = E.commands.get(name);
    if (!c) { E.print(`Укажите команду. Пример: man snow`, "fg-8"); return; }
    E.printBox(`СПРАВКА: ${c.name.toUpperCase()}`, [
      `Категория: ${c.category}`,
      `Описание:  ${c.desc}`,
      `Статус:    ${E.state.discovered.includes(c.name) ? "Изучена ✓" : "Новая ★"}`
    ], "fg-b");
  });

  r("stats", "Прогресс открытия всех 1000 команд", () => {
    const found = E.state.discovered.length;
    const total = E.cmdOrder.length;
    const pct = Math.round((found / total) * 100);
    const bar = "█".repeat(Math.round(pct / 4)) + "░".repeat(25 - Math.round(pct / 4));
    E.printBox("СТАТИСТИКА НОВОГОДНЕГО ТЕРМИНАЛА", [
      `Открыто команд: ${found} / ${total} (${pct}%)`,
      `Прогресс:       [${bar}]`,
      `Уровень:        ${E.getLevel()} — ${E.getRank()}`,
      `Опыт (XP):      ${E.state.xp}`,
      `Мандарины:      ${E.state.coins} 🍊`,
      `Всего запусков: ${E.state.totalRuns}`,
      `Достижения:     ${E.state.achievements.length}`
    ], "fg-e");
  });

  r("surprise", "Запустить случайную новогоднюю команду!", () => {
    const pick = E.pick(E.cmdOrder.filter(k => !["cls", "exit", "resetprogress", "surprise", "combo", "del", "format"].includes(k)));
    E.printHtml(`<span class="fg-d">🎲 Случайная команда: </span>${E.printCmdLink(pick, pick, "fg-e bold")}`);
    E.execute(pick, { silent: true, noHistory: true });
  });
  r("lucky", "Испытать удачу и запустить случайный эффект", () => {
    FX.spawnConfetti(50);
    A.sfx.magic();
    E.execute("surprise", { silent: true, noHistory: true });
  });

  // 11-25: Classic CMD shell commands
  r("cls", "Очистить экран терминала", () => E.clear());
  r("echo", "Вывести текст (или echo текст > файл)", ({ raw }) => {
    E.print(raw || "ECHO включён.", "fg-f");
  });
  r("color", "Сменить цвет консоли (например: color 0a, color 1f, color 4e)", ({ args }) => {
    const code = (args[0] || "").trim();
    if (!code) {
      E.print("Задаёт цвета по умолчанию для фона и текста. Пример: color 0a", "fg-7");
      E.print("0=Чёрный 1=Синий 2=Зелёный 3=Голубой 4=Красный 5=Пурпурный 6=Жёлтый 7=Белый");
      E.print("8=Серый  9=Св.син A=Св.зел  B=Св.гол  C=Св.крас D=Св.пурп   E=Св.жёлт F=Ярко-бел");
      return;
    }
    const bg = code.length === 2 ? code[0] : "0";
    const fg = code.length === 2 ? code[1] : code[0];
    if (!E.applyColors(bg, fg)) E.print("Недопустимый код цвета. Пример: color 0a или color 1f", "fg-c");
    else E.print(`Цветовая схема изменена: ${bg.toUpperCase()}${fg.toUpperCase()}`, `fg-${fg.toLowerCase()}`);
  });
  r("title", "Изменить заголовок окна cmd.exe", ({ raw }) => {
    E.setTitle(raw || "Администратор: C:\\Windows\\System32\\cmd.exe");
    E.print(`Заголовок окна обновлён.`, "fg-a");
  });
  r("prompt", "Изменить приглашение строки ($P $G $T $D)", ({ raw }) => {
    E.state.promptTemplate = raw || null;
    E.saveState();
    E.updatePrompt();
    E.print(raw ? `Новое приглашение: ${raw}` : "Приглашение сброшено к стандартному.", "fg-a");
  });
  r("ver", "Показать версию праздничной Windows", () => {
    E.print("Microsoft Windows [Version 10.0.2027.1 — Новогодняя сборка]");
  });
  r("date", "Показать текущую дату и статус до 2027 года", () => {
    const now = new Date();
    E.print(`Текущая дата: ${now.toLocaleDateString("ru-RU", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`);
    E.print(`До 2027 года: ${E.timeTo2027()}`, "fg-e");
  });
  r("time", "Показать текущее время", () => {
    E.print(`Текущее время: ${new Date().toTimeString().slice(0, 8)}.${String(new Date().getMilliseconds()).slice(0, 2)}`);
  });
  r("whoami", "Показать текущего пользователя", () => E.print("north-pole\\dedmoroz (Администратор Праздника)", "fg-a"));
  r("hostname", "Показать имя праздничного хоста", () => E.print(E.state.env.HOST, "fg-b"));
  r("pause", "Пауза до нажатия Enter", () => {
    E.print("Нажмите Enter для продолжения . . .", "fg-8");
    E.setInputHandler(() => { E.clearInputHandler(); E.print("Продолжаем праздник!", "fg-a"); });
  });
  r("exit", "Закрыть окно cmd (можно открыть с рабочего стола)", () => {
    A.sfx.cmdBell();
    E.print("С наступающим 2027 годом! Окно свёрнуто.", "fg-e");
    setTimeout(() => window.NYWindow && window.NYWindow.minimize(), 450);
  });
  r("set", "Показать или задать переменные среды", ({ raw }) => {
    if (!raw) {
      Object.entries(E.state.env).forEach(([k, v]) => E.print(`${k}=${v}`));
      return;
    }
    const idx = raw.indexOf("=");
    if (idx > 0) {
      const k = raw.slice(0, idx).trim().toUpperCase();
      const v = raw.slice(idx + 1).trim();
      E.state.env[k] = v;
      E.saveState();
      E.print(`${k}=${v}`, "fg-a");
    } else {
      const val = E.state.env[raw.toUpperCase()];
      E.print(val ? `${raw.toUpperCase()}=${val}` : `Переменная ${raw} не определена.`);
    }
  });
  r("path", "Показать переменную PATH", () => E.print(`PATH=${E.state.env.PATH}`));

  // 26-42: Virtual filesystem commands
  r("dir", "Показать файлы и папки в текущем каталоге", ({ args }) => {
    const items = V.list(args[0]);
    if (!items) { E.print("Файл не найден.", "fg-c"); return; }
    E.print(` Том в устройстве C имеет метку NEW_YEAR_2027`);
    E.print(` Серийный номер тома: 2027-HOHO`);
    E.print("");
    E.print(` Содержимое папки ${V.getCwd()}`);
    E.print("");
    let files = 0, dirs = 0, bytes = 0;
    const nowStr = "30.12.2026  23:59";
    for (const it of items) {
      if (it.type === "dir") {
        dirs++;
        E.print(`${nowStr}    <DIR>          ${it.name}`, "fg-b");
      } else {
        files++;
        bytes += it.size;
        E.print(`${nowStr}    ${String(it.size).padStart(14, " ")} ${it.name}`, "fg-7");
      }
    }
    E.print(`${String(files).padStart(16, " ")} файлов ${String(bytes).padStart(14, " ")} байт`);
    E.print(`${String(dirs).padStart(16, " ")} папок  202 700 000 000 байт свободно`);
  });
  r("cd", "Сменить текущий каталог (cd Documents, cd ..)", ({ raw }) => {
    if (!raw) { E.print(V.getCwd()); return; }
    const res = V.cd(raw);
    if (!res.ok) E.print(res.error, "fg-c");
    E.updatePrompt();
  });
  r("type", "Вывести содержимое файла (type readme.txt)", ({ raw }) => {
    if (!raw) { E.print("Укажите имя файла. Например: type readme.txt", "fg-8"); return; }
    const res = V.read(raw);
    if (!res.ok) { E.print(res.error, "fg-c"); return; }
    E.print(`--- ${res.name} ---`, "fg-8");
    res.content.split("\n").forEach(l => E.print(l, "fg-f"));
  });
  r("ls", "Список файлов (Linux-стиль для своих)", ({ args }) => E.execute(`dir ${args.join(" ")}`, { silent: true, noHistory: true }));
  r("pwd", "Показать текущий путь", () => E.print(V.getCwd()));
  r("mkdir", "Создать новую виртуальную папку", ({ raw }) => {
    if (!raw) { E.print("Укажите имя папки.", "fg-8"); return; }
    const res = V.mkdir(raw);
    E.print(res.ok ? `Папка ${raw} создана.` : res.error, res.ok ? "fg-a" : "fg-c");
  });
  r("rmdir", "Удалить виртуальную папку", ({ raw }) => {
    const res = V.remove(raw);
    E.print(res.ok ? `Удалено: ${res.name}` : res.error, res.ok ? "fg-a" : "fg-c");
  });
  r("del", "Удалить виртуальный файл", ({ raw }) => {
    const res = V.remove(raw);
    E.print(res.ok ? `Файл ${res.name} удалён.` : res.error, res.ok ? "fg-a" : "fg-c");
  });
  r("copy", "Сделать праздничную копию файла (copy a b)", ({ args }) => {
    if (args.length < 2) { E.print("Использование: copy источник назначение", "fg-8"); return; }
    const src = V.read(args[0]);
    if (!src.ok) { E.print(src.error, "fg-c"); return; }
    V.write(args[1], src.content);
    E.print("Скопировано файлов:         1.", "fg-a");
  });
  r("move", "Переместить файл (move a b)", ({ args }) => {
    if (args.length < 2) { E.print("Использование: move источник назначение", "fg-8"); return; }
    const src = V.read(args[0]);
    if (!src.ok) { E.print(src.error, "fg-c"); return; }
    V.write(args[1], src.content);
    V.remove(args[0]);
    E.print("Перемещено файлов:          1.", "fg-a");
  });
  r("ren", "Переименовать файл", ({ args }) => E.execute(`move ${args.join(" ")}`, { silent: true, noHistory: true }));
  r("find", "Поиск строки внутри файла", ({ args }) => {
    if (args.length < 2) { E.print("Использование: find слово файл", "fg-8"); return; }
    const f = V.read(args[1]);
    if (!f.ok) { E.print(f.error, "fg-c"); return; }
    const hits = f.content.split("\n").filter(l => l.toLowerCase().includes(args[0].toLowerCase()));
    E.print(`---------- ${f.name.toUpperCase()}`);
    hits.forEach(h => E.print(h, "fg-e"));
  });
  r("findstr", "Поиск слова по всем командам", ({ raw }) => E.execute(`findcmd ${raw}`, { silent: true, noHistory: true }));
  r("more", "Показать файл постранично", ({ raw }) => E.execute(`type ${raw}`, { silent: true, noHistory: true }));
  r("sort", "Отсортировать строки аргумента", ({ args }) => {
    const s = args.slice().sort((a, b) => a.localeCompare(b, "ru"));
    E.print(s.length ? s.join("\n") : "Введите слова: sort оливье ёлка снег мандарин");
  });
  r("vol", "Показать метку праздничного тома", () => {
    E.print(" Том в устройстве C имеет метку NEW_YEAR_2027");
    E.print(" Серийный номер тома: HOHO-2027");
  });
  r("label", "Задать метку диска (шутка)", ({ raw }) => E.print(`Метка тома обновлена: ${raw || "OLIVIER_2027"}`, "fg-a"));

  // 43-65: Network & diagnostics
  r("ping", "Пинг до резиденции Деда Мороза", ({ args }) => {
    const host = args[0] || "dedmoroz.north";
    E.print(`Обмен пакетами с ${host} [192.168.20.27] с 32 байтами данных:`);
    E.streamLines([
      `Ответ от 192.168.20.27: число байт=32 время=${8 + Math.floor(Math.random() * 14)}мс TTL=2027`,
      `Ответ от 192.168.20.27: число байт=32 время=${7 + Math.floor(Math.random() * 12)}мс TTL=2027`,
      `Ответ от 192.168.20.27: число байт=32 время=${9 + Math.floor(Math.random() * 15)}мс TTL=2027`,
      `Ответ от 192.168.20.27: число байт=32 время=${6 + Math.floor(Math.random() * 10)}мс TTL=2027`,
      `Статистика Ping: Отправлено = 4, Получено = 4, Потеряно = 0 (0% потерь) 🎅`
    ], 320, "fg-a");
  });
  r("tracert", "Трассировка маршрута до Северного полюса", ({ args }) => {
    const host = args[0] || "lapland.north";
    E.streamLines([
      `Трассировка маршрута к ${host} [10.20.26.27]`,
      `  1     2 ms     1 ms     1 ms  router.kitchen.olivier [192.168.1.1]`,
      `  2    14 ms    12 ms    13 ms  gw.mandarin-express.local`,
      `  3    28 ms    26 ms    29 ms  snowcloud-edge.veliky-ustyug.ru`,
      `  4    45 ms    41 ms    44 ms  reindeer-backbone-01.arctic.net`,
      `  5    62 ms    58 ms    60 ms  sleigh-hub.lapland.north [10.20.26.27]`,
      `Трассировка завершена. Сани готовы к вылету!`
    ], 280, "fg-b");
  });
  r("ipconfig", "Показать сетевую конфигурацию праздника", () => {
    E.printBox("НАСТРОЙКА ПРОТОКОЛА IP ДЛЯ WINDOWS 2027", [
      "Адаптер беспроводной локальной сети SnowWi-Fi:",
      "   DNS-суффикс подключения . . . : northpole.local",
      "   IPv4-адрес. . . . . . . . . . . : 192.168.20.27",
      "   Маска подсети . . . . . . . . . : 255.255.255.0",
      "   Основной шлюз . . . . . . . . . : 192.168.20.26",
      "   Туннель подарков. . . . . . . . : ПОДКЛЮЧЁН ✓"
    ], "fg-7");
  });
  r("netstat", "Показать активные праздничные порты", () => {
    E.print("  Имя    Локальный адрес        Внешний адрес          Состояние", "fg-e");
    E.print("  TCP    127.0.0.1:2027         santa.north:443        ESTABLISHED");
    E.print("  TCP    127.0.0.1:0000         kuranty.msk:1200       LISTENING");
    E.print("  UDP    0.0.0.0:3112           olivier.kitchen:5000   COOKING");
    E.print("  TCP    127.0.0.1:9999         mandarin.supply:888    DELIVERING");
  });
  r("nslookup", "DNS-запрос новогоднего домена", ({ args }) => {
    const d = args[0] || "2027.newyear";
    E.print(`Сервер:  dns.dedmoroz.north`);
    E.print(`Address:  192.168.0.27`);
    E.print(`Имя:     ${d}`, "fg-a");
    E.print(`Address:  2027:12:31::23:59:59`, "fg-b");
  });
  r("arp", "Таблица соседних эльфов в локальной сети", () => {
    E.print("  Адрес в Интернете      Физический адрес      Тип");
    E.print("  192.168.20.1           de-dm-or-oz-20-27     динамический");
    E.print("  192.168.20.2           sn-eg-ur-oc-hk-aa     статический");
    E.print("  192.168.20.9           ru-do-lp-h0-00-01     динамический");
  });
  r("route", "Таблица маршрутизации саней", () => {
    E.print("Маршрут к 2027.0.0.0 через шлюз 192.168.20.26 — Метрика 1 (Турбо-олени).");
  });
  r("tasklist", "Список запущенных праздничных процессов", () => {
    E.print("Имя образа                 PID  Сессия        Память", "fg-e");
    E.print("======================== =====  =========== =========");
    E.print("snowfall.exe              2027  Console      124 800 K");
    E.print("olivier_maker.exe         3112  Console       88 400 K");
    E.print("garland_service.exe       1200  Services      19 200 K");
    E.print("mood_booster.exe          7777  Console      512 000 K");
    E.print("lazy_jan1.exe             0101  Suspended          0 K");
    E.print("deadlines_2026.exe         666  Killing...     2 026 K", "fg-c");
  });
  r("taskkill", "Убить старые дедлайны 2026 года!", ({ args }) => {
    const t = args[0] || "deadlines_2026.exe";
    A.sfx.boom();
    FX.addScreenClass("fx-shake", 500);
    E.print(`УСПЕШНО: Процесс "${t}" (PID 666) успешно завершён. Свободен на 2027!`, "fg-a");
  });
  r("chkdsk", "Проверка диска настроения на ошибки", () => {
    E.progressBar("Проверка секторов радости", 1400, "fg-a", () => {
      E.print("Ошибок в 2027 году не обнаружено. Найдено 42 кг мандаринов.", "fg-e");
    });
  });
  r("sfc", "Восстановление системных файлов праздника", () => {
    E.progressBar("Выполняется проверка целостности ёлки", 1600, "fg-b", () => {
      E.print("Защита ресурсов Windows обнаружила повреждённые дедлайны и удалила их.", "fg-a");
    });
  });
  r("format", "Форматирование 2026 года (безопасное!)", () => {
    FX.addScreenClass("fx-glitch", 900);
    E.progressBar("Форматирование плохих воспоминаний 2026", 1800, "fg-c", () => {
      E.print("Готово! Оставлены только лучшие моменты и опыт. Свободно: 365 дней!", "fg-a");
    });
  });
  r("defrag", "Дефрагментация мыслей перед Новым годом", () => {
    E.progressBar("Упорядочивание планов на 2027", 1500, "fg-e", () => {
      E.print("Готово! В голове чистота и порядок (почти).", "fg-a");
    });
  });
  r("diskpart", "Разметка полок холодильника", () => {
    E.print("Раздел 1: Оливье (40%) | Раздел 2: Селёдка под шубой (25%) | Раздел 3: Шампанское (35%)", "fg-b");
  });
  r("attrib", "Показать атрибуты праздничного настроения", () => {
    E.print("A  S  H   C:\\Users\\DedMoroz\\mood_2027.sys [МАКСИМАЛЬНОЕ]");
  });
  r("systeminfo", "Подробная информация о новогодней системе", () => {
    E.printBox("СВЕДЕНИЯ О СИСТЕМЕ", [
      "ОС:           Windows 11 Holiday Edition 2027",
      "Процессор:    Intel Core i9-2027 SnowLake (12 оленей)",
      "ОЗУ:          64 ГБ Оливье DDR5",
      "Видеокарта:   RTX 5090 Fireworks Edition",
      "Аптайм:       365 дней 23 часа 59 минут",
      "Часовой пояс: (UTC+03:00) Лапландия / Москва",
      `До 2027:      ${E.timeTo2027()}`
    ], "fg-b");
  });
  r("gpupdate", "Обновление новогодних политик", () => {
    E.progressBar("Применение политики «Только хорошее в 2027»", 1100, "fg-a", () => {
      E.print("Обновление политики успешно завершено!", "fg-a");
    });
  });
  r("bcdedit", "Редактор загрузки 2027 года", () => {
    E.print("Загрузчик Windows: default = {2027-01-01-HAPPINESS}");
  });
  r("regedit", "Открыть ветку реестра праздника", () => {
    E.print("HKLM\\SOFTWARE\\DedMoroz\\2027\\LuckLevel = 0xFFFFFFFF (DWORD)", "fg-e");
    E.print("HKCU\\Control Panel\\Desktop\\Snowfall = 1", "fg-b");
  });
  r("doskey", "Показать список горячих клавиш cmd", () => {
    E.print("F3 — прошлая команда | F7 — меню истории | Tab — автодополнение | Ctrl+F — поиск | Ctrl+C — стоп | Ctrl+L — cls");
  });
  r("mode", "Показать режим консоли", () => {
    E.print(`Шрифт: ${E.state.fontSize}px | Палитра: ${E.state.theme} | Цвета: ${E.state.colorBg}${E.state.colorFg} | Звук: ${A.isMuted() ? "ВЫКЛ" : "ВКЛ"}`);
  });
  r("where", "Найти путь к праздничной команде", ({ args }) => {
    const c = args[0] || "snow";
    E.print(E.commands.has(c.toLowerCase()) ? `C:\\NewYear2027\\Commands\\${c.toLowerCase()}.cmd` : "ИНФОРМАЦИЯ: не удалось найти файлы.", "fg-b");
  });
  r("fc", "Сравнить 2026 и 2027 год", () => {
    E.print("Сравнение файлов 2026.log и 2027.log");
    E.print("***** 2026.log: стресс, дедлайны, баги", "fg-c");
    E.print("***** 2027.log: здоровье, успех, чистый код, путешествия!", "fg-a");
  });

  // 66-100: Settings, progression, timers, shop, system extras
  r("sound", "Включить звук или показать громкость", () => {
    A.setMuted(false); E.state.muted = false; E.saveState();
    A.sfx.ok();
    E.print(`Звук ВКЛЮЧЁН (громкость ${A.getVolume()}%).`, "fg-a");
  });
  r("mute", "Включить / выключить звук", () => {
    const m = A.toggleMute(); E.state.muted = m; E.saveState();
    E.print(m ? "Звук ВЫКЛЮЧЕН 🔇" : "Звук ВКЛЮЧЁН 🔊", m ? "fg-8" : "fg-a");
  });
  r("unmute", "Включить звук", () => {
    A.setMuted(false); E.state.muted = false; E.saveState();
    A.sfx.ok();
    E.print("Звук снова включён!", "fg-a");
  });
  r("volume", "Установить громкость 1-100 (volume 40)", ({ args }) => {
    const v = parseInt(args[0], 10);
    if (!isNaN(v)) { A.setVolume(v / 100); A.sfx.beep(); }
    E.print(`Громкость: ${A.getVolume()}%`, "fg-b");
  });
  r("theme", "Переключить тему cmd (campbell / legacy)", ({ args }) => {
    const t = args[0] === "legacy" || args[0] === "xp" || args[0] === "98" ? "legacy" : "campbell";
    E.setTheme(t);
    E.print(`Палитра изменена на: ${t === "legacy" ? "Классика Windows XP/98" : "Windows 10/11 CMD"}`, "fg-a");
  });
  r("fontsize", "Изменить размер шрифта консоли (11..26)", ({ args }) => {
    const s = parseInt(args[0], 10) || 15;
    E.setFontSize(s);
    E.print(`Размер шрифта: ${E.state.fontSize}px`, "fg-a");
  });
  r("fontbig", "Увеличить шрифт терминала", () => { E.setFontSize(E.state.fontSize + 2); E.print(`Шрифт: ${E.state.fontSize}px`); });
  r("fontsmall", "Уменьшить шрифт терминала", () => { E.setFontSize(E.state.fontSize - 2); E.print(`Шрифт: ${E.state.fontSize}px`); });
  r("fullscreen", "Полноэкранный режим браузера", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch?.(() => {});
    else document.exitFullscreen?.()?.catch?.(() => {});
    E.print("Переключение полноэкранного режима...", "fg-b");
  });
  r("maximize", "Развернуть окно cmd на весь экран", () => { window.NYWindow?.maximize(); E.print("Окно развёрнуто."); });
  r("restore", "Перевести окно cmd на рабочий стол", () => { window.NYWindow?.restore(); E.print("Окно переведено в оконный режим."); });
  r("minimize", "Свернуть cmd на панель задач", () => { window.NYWindow?.minimize(); });
  r("history", "Показать историю последних команд", () => {
    E.state.history.slice(-25).forEach((c, i) => E.print(`${String(i + 1).padStart(2, " ")}: ${c}`, "fg-7"));
  });
  r("countdown", "Живой обратный отсчёт до 2027 года", () => {
    const line = E.print("", "fg-e bold");
    let ticks = 0;
    const iv = setInterval(() => {
      line.textContent = `⏳ До Нового 2027 года осталось: ${E.timeTo2027()}`;
      if (++ticks > 60) clearInterval(iv);
    }, 1000);
    line.textContent = `⏳ До Нового 2027 года осталось: ${E.timeTo2027()}`;
    E.print("(Нажмите Ctrl+C для остановки)", "fg-8");
  });
  r("timer", "Запустить таймер в секундах (timer 10)", ({ args }) => {
    const sec = Math.max(1, Math.min(300, parseInt(args[0], 10) || 5));
    let left = sec;
    const line = E.print(`⏱ Таймер: ${left} сек.`, "fg-b");
    const iv = setInterval(() => {
      left--;
      if (left <= 0) {
        clearInterval(iv);
        line.textContent = `⏰ ДЗИНЬ! Таймер (${sec} с.) завершён!`;
        line.className = "line fg-a bold";
        A.sfx.chime();
        FX.spawnConfetti(35);
      } else {
        line.textContent = `⏱ Таймер: ${left} сек.`;
        if (left <= 3) A.sfx.tick();
      }
    }, 1000);
  });
  r("stopwatch", "Секундомер (останови Ctrl+C)", () => {
    const start = Date.now();
    const line = E.print("00:00.0", "fg-a");
    const iv = setInterval(() => {
      const ms = Date.now() - start;
      line.textContent = `⏱ ${(ms / 1000).toFixed(1)} сек.`;
    }, 100);
    E.print("Для остановки нажми Ctrl+C", "fg-8");
    setTimeout(() => clearInterval(iv), 120000);
  });
  r("clock", "Большие цифровые часы в терминале", () => {
    const t = new Date().toTimeString().slice(0, 8);
    E.printBox("ТЕКУЩЕЕ ВРЕМЯ", [`      ${t}      `, `До 2027: ${E.timeTo2027()}`], "fg-b");
  });
  r("calendar", "Календарь на декабрь 2026 и январь 2027", () => {
    E.print("   ДЕКАБРЬ 2026            ЯНВАРЬ 2027", "fg-e bold");
    E.print("Пн Вт Ср Чт Пт Сб Вс    Пн Вт Ср Чт Пт Сб Вс", "fg-8");
    E.print("    1  2  3  4  5  6                 1  2  3", "fg-7");
    E.print(" 7  8  9 10 11 12 13     4  5  6  7  8  9 10");
    E.print("14 15 16 17 18 19 20    11 12 13 14 15 16 17");
    E.print("21 22 23 24 25 26 27    18 19 20 21 22 23 24");
    E.print("28 29 30 [31]           25 26 27 28 29 30 31", "fg-a");
  });
  r("timezone", "Показать, где уже скоро Новый год", () => {
    const offsets = [
      ["Камчатка (UTC+12)", 12], ["Магадан (UTC+11)", 11], ["Владивосток (UTC+10)", 10],
      ["Иркутск (UTC+8)", 8], ["Екатеринбург (UTC+5)", 5], ["Москва (UTC+3)", 3],
      ["Берлин (UTC+1)", 1], ["Лондон (UTC+0)", 0], ["Нью-Йорк (UTC-5)", -5]
    ];
    const nowUtc = Date.now() + new Date().getTimezoneOffset() * 60000;
    offsets.forEach(([city, off]) => {
      const d = new Date(nowUtc + off * 3600000);
      E.print(`${city.padEnd(24)} ${d.toTimeString().slice(0, 5)}`, off >= 10 ? "fg-e" : "fg-7");
    });
  });
  r("achievements", "Список открытых достижений", () => {
    const list = E.state.achievements;
    E.print(`Открыто достижений: ${list.length}`, "fg-e bold");
    if (!list.length) E.print("Пока пусто — вводи разные команды!", "fg-8");
    else list.forEach(a => E.print(`  🏆 ${a}`, "fg-a"));
  });
  r("rank", "Твой ранг и опыт", () => E.print(`Ранг: ${E.getRank()} | Уровень ${E.getLevel()} | XP: ${E.state.xp}`, "fg-e bold"));
  r("xp", "Баланс опыта XP", () => E.print(`Твой опыт: ${E.state.xp} XP`, "fg-a"));
  r("wallet", "Кошелёк мандаринов", () => E.print(`В мешке: ${E.state.coins} 🍊`, "fg-e"));
  r("daily", "Забрать ежедневный бонус мандаринов", () => {
    const today = new Date().toDateString();
    if (E.state.lastDaily === today) { E.print("Ты уже забирал бонус сегодня! Возвращайся завтра.", "fg-8"); return; }
    E.state.lastDaily = today;
    E.state.coins += 50;
    E.grantXP(40, "Ежедневный новогодний бонус!");
    A.sfx.coin();
    E.print("🎁 Получено: +50 🍊 мандаринов!", "fg-a bold");
  });
  r("shop", "Новогодний магазин за мандарины", () => {
    E.printBox(`ЛАВКА ЭЛЬФА (баланс: ${E.state.coins} 🍊)`, [
      "buy star      — Золотая звезда на ёлку (30 🍊)",
      "buy garland   — Гирлянда на консоль (40 🍊)",
      "buy firework  — Коробка салютов (50 🍊)",
      "buy crown     — Корона Повелителя Команд (150 🍊)"
    ], "fg-e");
  });
  r("buy", "Купить предмет в лавке эльфа", ({ args }) => {
    const item = (args[0] || "").toLowerCase();
    const prices = { star: 30, garland: 40, firework: 50, crown: 150 };
    const p = prices[item];
    if (!p) { E.execute("shop", { silent: true, noHistory: true }); return; }
    if (E.state.coins < p) { E.print(`Недостаточно мандаринов! Нужно ${p} 🍊.`, "fg-c"); return; }
    E.state.coins -= p;
    E.state.ornaments.push(item);
    E.saveState();
    A.sfx.coin();
    if (item === "garland") FX.showGarland("warm");
    if (item === "firework") FX.launchFirework();
    E.print(`Куплено: ${item}! Осталось: ${E.state.coins} 🍊`, "fg-a");
  });
  r("inventory", "Твои купленные украшения и трофеи", () => {
    E.print(`Предметы: ${E.state.ornaments.length ? E.state.ornaments.join(", ") : "пока пусто"}`, "fg-b");
  });
  r("combo", "Запустить праздничное комбо эффектов!", () => {
    FX.toggleSnow("heavy");
    FX.showGarland("neon");
    FX.setAurora(true);
    FX.startFireworks(false);
    FX.startSleigh();
    A.playSong("jingle");
    E.print("🔥 КОМБО АКТИВИРОВАНО: снег + гирлянда + сияние + салют + сани + Jingle Bells!", "rainbow-text bold");
  });
  r("finale", "Большой новогодний финал!", () => {
    FX.startFireworks(true);
    FX.spawnConfetti(140);
    FX.showGarland("fast");
    FX.setEqualizer(true);
    A.playSong("fanfare");
    E.print("🎆 БОЛЬШОЙ ФИНАЛ 2027! Кликай куда угодно для залпов! (stopfx — стоп)", "fg-e bold");
  });
  r("grandfinale", "Мега-салют и конфетти на весь экран", () => {
    FX.startFireworks(true);
    FX.spawnConfetti(180);
    FX.spawnEmojiRain("🎉", 35);
    FX.startSleigh();
    FX.addScreenClass("fx-shake", 700);
    A.sfx.firework();
    A.sfx.applause();
    E.print("✨✨✨ С НОВЫМ 2027 ГОДОМ! ✨✨✨", "rainbow-text bold");
  });
  r("profile", "Карточка профиля в консоли", () => E.execute("stats", { silent: true, noHistory: true }));
  r("about", "О проекте Новогодний Терминал 2027", () => {
    E.printBox("О ПРОЕКТЕ", [
      "Новогодний cmd.exe — 1000 уникальных команд",
      "Собрано специально на вайбкодинге к 2027 году!",
      "Работает полностью локально без сервера и библиотек."
    ], "fg-b");
  });
  r("credits", "Титры создателей праздника", () => {
    E.streamLines([
      "=== ТИТРЫ ===",
      "Идея и вайб .......... Ты и Новый год 2027",
      "Код и 1000 команд .... cmd.exe Holiday Engine",
      "Главный спонсор ...... Мандарины и Оливье",
      "Саундтрек ............ Web Audio API Synth",
      "Спецэффекты .......... HTML5 Canvas Turbo",
      "Спасибо за запуск! ♥"
    ], 240, "fg-e");
  });
  r("changelog", "Список изменений сборки 2027.1", () => {
    E.print("v2027.1: Добавлено 1000 команд, 9 категорий, F7-меню, VFS, Web Audio, Canvas FX, мини-игры!");
  });
  r("resetprogress", "Сбросить сохранённый прогресс (XP/команды)", ({ args }) => {
    if (args[0] !== "yes") {
      E.print("Точно сбросить весь прогресс? Введи: resetprogress yes", "fg-c");
      return;
    }
    E.resetState();
    E.print("Прогресс сброшен. С чистого листа в 2027!", "fg-e");
  });
})();
