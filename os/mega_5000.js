/* ============================================================================
   os/mega_5000.js — Wave 3: EXACTLY 5,000 Unique Interactive Items (10 x 500)
   Compact deterministic generators -> instant load, zero duplicates, rich data!
   ============================================================================ */
(function () {
  // Helper: deterministic unique Cartesian product sliced to exact 500
  function combo500(a, b, c, builder) {
    const out = [];
    for (let i = 0; i < a.length && out.length < 500; i++) {
      for (let j = 0; j < b.length && out.length < 500; j++) {
        for (let k = 0; k < c.length && out.length < 500; k++) {
          out.push(builder(a[i], b[j], c[k], out.length));
        }
      }
    }
    return out;
  }

  // 1. 500 AI & Vibe-Coding Prompts
  const prompts500 = combo500(
    ["Собери","Улучши","Придумай","Оформи","Перепиши","Сделай быстрый","Создай красивый","Добавь звук в","Оптимизируй","Стилизуй под пиксель"],
    ["лендинг","чат-бот","мини-игру","генератор открыток","трекер привычек","калькулятор бюджета","музыкальный плеер","квиз","таймер фокусировки","дневник"],
    ["на одном HTML-файле","с сохранением в localStorage","в зимней палитре 2027","с поддержкой телефона","с тёмной темой и анимацией"],
    (a, b, c, idx) => ({ id: "pr" + (idx + 1), cat: b, title: `${a} ${b}`, text: `${a} ${b} ${c}. Сделай понятный русский интерфейс.` })
  );

  // 2. 500 Dev & Design Tips
  const tips500 = combo500(
    ["CSS","JS","HTML","Canvas","Audio","UX","Git","A11y","Perf","UI"],
    ["оптимизация","сетка","анимация","типографика","контраст","обработка ошибок","кэширование","модульность","тестирование","доступность"],
    ["для новичков","в пет-проекте","под мобильный","без библиотек","для прод-релиза"],
    (area, topic, ctx, idx) => ({
      id: "tp" + (idx + 1),
      cat: area,
      title: `${area}: ${topic} (${ctx})`,
      text: `Совет #${idx + 1} [${area}]: проверь ${topic} ${ctx} — это заметно ускоряет и упрощает проект.`
    })
  );

  // 3. 500 New Year 2027 Toasts
  const toasts500 = combo500(
    ["Пусть в 2027","Желаю, чтобы в новом году","Поднимаю бокал за то, чтобы","Пусть каждый день 2027","С наступающим! Пусть","В новом году желаю","За то, чтобы в 2027","От души желаю, чтобы","Пусть под бой курантов","Самое главное в 2027 — чтобы"],
    ["дома царили тепло и уют","работа приносила кайф и рост","здоровье было железным","друзья были рядом","мечты сбывались без задержек","хватало сил на отдых","удача шла впереди","проекты выстреливали","было много смеха","путешествия случались чаще"],
    ["и без лишней суеты!","и с отличным настроением!","на все 100%!","круглый год!","с первого дня января!"],
    (a, b, c, idx) => ({ id: "ts" + (idx + 1), cat: idx % 2 === 0 ? "Тёплый" : "Праздничный", text: `${a} ${b} ${c}` })
  );

  // 4. 500 Gaming & Social Nicknames
  const nicks500 = combo500(
    ["Frost","Snow","Ice","Pixel","Star","Mint","Gold","Neo","Winter","Lunar"],
    ["Fox","Wolf","Cat","Owl","Bear","Knight","Mage","Coder","Pilot","Spark"],
    ["27","2027","X","Pro","HD"],
    (a, b, c, idx) => ({ id: "nk" + (idx + 1), cat: a, name: `${a}${b}_${c}`, bio: `Новогодний ник #${idx + 1} (${a} vibe)` })
  );

  // 5. 500 Harmonious 5-Color Pixel Palettes
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s /= 100; l /= 100;
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const a = s * Math.min(l, 1 - l);
      const col = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(255 * col).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }
  const palettes500 = Array.from({ length: 500 }, (_, i) => {
    const h = (i * 19) % 360;
    const shift = [30, 120, 180, 60, 210][i % 5];
    return {
      id: "pl" + (i + 1),
      name: `Палитра #${i + 1}`,
      colors: [
        hslToHex(h, 45, 11),
        hslToHex(h, 52, 24),
        hslToHex(h + shift, 70, 52),
        hslToHex(h + shift * 2, 78, 66),
        hslToHex(h + 15, 35, 92)
      ]
    };
  });

  // 6. 500 Playable Web Audio Chord Progressions
  const ROOTS = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 220.0, 246.94];
  const R_NAMES = ["C4","D4","E4","F4","G4","A4","B4","C5","A3","B3"];
  const SHAPES = [
    ["Мажор", [0, 4, 7]], ["Минор", [0, 3, 7]], ["Maj7", [0, 4, 7, 11]], ["Min7", [0, 3, 7, 10]],
    ["Sus4", [0, 5, 7]], ["Add9", [0, 4, 7, 14]], ["Power", [0, 7, 12]], ["Октава", [0, 12]],
    ["Зимний", [0, 3, 7, 14]], ["Колокол", [0, 7, 12, 19]]
  ];
  const WAVES = ["triangle", "sine", "square", "sawtooth", "triangle"];
  const chords500 = combo500(
    R_NAMES,
    SHAPES,
    WAVES,
    (rn, sh, wave, idx) => {
      const rIdx = R_NAMES.indexOf(rn);
      const base = ROOTS[rIdx];
      const freqs = sh[1].map(semi => +(base * Math.pow(2, semi / 12)).toFixed(2));
      return { id: "chd" + (idx + 1), name: `${rn} ${sh[0]}`, wave, freqs };
    }
  );

  // 7. 500 Gift Combinations
  const gifts500 = combo500(
    ["Маме","Папе","Другу","Подруге","Коллеге","Брату","Сестре","Парню","Девушке","Себе"],
    ["тёплый плед","набор чая","кружка-арт","аромасвеча","книга","настольная игра","пауэрбанк","уютные носки","сладкий бокс","сертификат"],
    ["до 1000 ₽","до 2000 ₽","до 3500 ₽","до 5000 ₽","любой бюджет"],
    (who, what, bud, idx) => ({ id: "gf" + (idx + 1), cat: who, title: `${what} (${who})`, budget: bud })
  );

  // 8. 500 Mini-Quest & Game Story Cards
  const quests500 = combo500(
    ["Заснеженный лес","Ледяная башня","Крыши деревни","Озеро под сиянием","Фабрика эльфов","Полярный поезд","Тёплый чердак","Космическая станция","Старый маяк","Ярмарка огней"],
    ["спасти мешок","найти звезду","починить гирлянду","разгадать шифр","вернуть время","доставить письмо","победить стужу","зажечь камин","разбудить оленей","собрать пазл"],
    ["за 5 минут","в кооперативе","без подсказок","на максимальной удаче","в режиме стелс"],
    (loc, goal, mod, idx) => ({ id: "qs" + (idx + 1), cat: loc, title: `Квест #${idx + 1}`, text: `Локация: ${loc}. Задача: ${goal} ${mod}!` })
  );

  // 9. 500 Winter Micro-Plans & Habits
  const plans500 = combo500(
    ["Утро","День","Вечер","Выходной","Праздник","Понедельник","Пятница","Январь","Февраль","Декабрь"],
    ["прогулка 20 мин","стакан воды","растяжка","чтение 15 стр.","уборка стола","чашка чая","музыка без дел","запись идеи","доброе сообщение","дыхательная пауза"],
    ["для бодрости","для спокойствия","для фокуса","для уюта","для настроения"],
    (when, act, why, idx) => ({ id: "pn" + (idx + 1), cat: when, title: `${when}: ${act} ${why}` })
  );

  // 10. 500 Holiday Wiki Mini-Cards
  const wiki500 = combo500(
    ["Традиции","Символы","Кухня","Музыка","Декор","Природа","История","Игры","Уют","Спорт"],
    ["Снежинка","Гирлянда","Ёлка","Мандарин","Салют","Куранты","Камин","Санки","Пряник","Звезда"],
    ["из Европы","из Азии","с Севера","из кино","из сказок"],
    (cat, subj, origin, idx) => ({ id: "wk" + (idx + 1), cat, title: `${subj} — ${cat}`, text: `Карточка #${idx + 1}: тема «${subj}» (${origin}), раздел «${cat}».` })
  );

  window.NYMega5000 = {
    prompts500, tips500, toasts500, nicks500, palettes500,
    chords500, gifts500, quests500, plans500, wiki500,
    totalCount() {
      return prompts500.length + tips500.length + toasts500.length + nicks500.length + palettes500.length +
             chords500.length + gifts500.length + quests500.length + plans500.length + wiki500.length;
    }
  };
})();
