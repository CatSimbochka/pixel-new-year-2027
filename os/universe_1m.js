/* ============================================================================
   os/universe_1m.js — App #101: Вселенная 1M (1 000 000 элементов!)
   1,000,000 deterministically addressable, unique O(1) lazy items
   across 10 interactive laboratories (10 x 100,000 = 1,000,000):
     0: Пиксель-аватары 100K (12x12 canvas + PNG download)
     1: Палитры 100K         (6 HEX swatches + CSS vars copy)
     2: Аккорды 100K         (live Web Audio synthesis)
     3: Промпты ИИ 100K      (copyable vibe-coding prompts)
     4: Тосты 2027 100K      (unique festive toasts)
     5: Рецепты 100K         (winter drinks & dishes)
     6: Никнеймы 100K        (gamer/social handles)
     7: Квесты 100K          (RPG quests & XP rewards)
     8: Факты 100K           (winter/space/IT sparks)
     9: Микро-сказки 100K    (cozy short stories)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const PER_CAT = 100000;
  const TOTAL = 1000000;
  const FAV_KEY = "ny_universe1m_favs";

  const CATS = [
    "Аватары 100K", "Палитры 100K", "Аккорды 100K", "Промпты 100K", "Тосты 100K",
    "Рецепты 100K", "Никнеймы 100K", "Квесты 100K", "Факты 100K", "Сказки 100K"
  ];

  // 10^5 = 100,000 unique combinations per category!
  const ADJ = ["Снежный", "Ледяной", "Золотой", "Неоновый", "Звёздный", "Тёплый", "Хвойный", "Янтарный", "Лунный", "Космический"];
  const MID = ["быстрый", "уютный", "яркий", "смелый", "тихий", "редкий", "умный", "весёлый", "магический", "чистый"];
  const OBJ = ["кристалл", "проект", "огонёк", "маршрут", "трек", "сайт", "спрайт", "подарок", "ритм", "вечер"];
  const ACT = ["усилит", "украсит", "запустит", "осветит", "ускорит", "оживит", "обновит", "соберёт", "настроит", "раскроет"];
  const END = ["для 2027", "в 1 клик", "на весь год", "без спешки", "с душой", "для друзей", "в ретро-стиле", "с музыкой", "под салют", "на удачу"];

  const N1 = ["Frost", "Snow", "Ice", "Pixel", "Star", "Mint", "Gold", "Neo", "Luna", "Echo"];
  const N2 = ["Fox", "Cat", "Owl", "Bear", "Wolf", "Deer", "Elf", "Bot", "Duck", "Hawk"];
  const N3 = ["Pro", "Dev", "Art", "Sky", "Run", "Zap", "Mix", "Ray", "Dot", "Lux"];
  const N4 = ["X", "Z", "Q", "V", "K", "M", "S", "R", "N", "T"];

  const ING1 = ["мандарин", "корица", "имбирь", "клюква", "ваниль", "облепиха", "мята", "кардамон", "какао", "груша"];
  const ING2 = ["мёд", "апельсин", "сливки", "шоколад", "ель", "каркаде", "ваниль", "кедр", "смородина", "анис"];
  const DISH = ["глинтвейн", "раф", "тост", "чизкейк", "смузи", "пирог", "десерт", "пунш", "компот", "мусс"];
  const COOK = ["за 5 мин", "за 10 мин", "на скорую руку", "в кружке", "без духовки", "для компании", "тёплый", "со льдом", "с пенкой", "по-домашнему"];

  const ROOTS = [196, 220, 233.08, 246.94, 261.63, 277.18, 293.66, 329.63, 349.23, 392];
  const R_LBL = ["G3", "A3", "Bb3", "B3", "C4", "Db4", "D4", "E4", "F4", "G4"];
  const SHAPES = [[0,4,7],[0,3,7],[0,4,7,11],[0,3,7,10],[0,5,7],[0,4,7,14],[0,3,7,14],[0,7,12],[0,4,8],[0,3,6]];
  const S_LBL = ["Maj","Min","Maj7","Min7","Sus4","Add9","mAdd9","Pow","Aug","Dim"];
  const WAVES = ["triangle", "sine", "square", "sawtooth"];

  const TOPIC = ["космос", "зима", "кристалл", "аврора", "код", "музыка", "пиксель", "часы", "кометы", "океан"];
  const PLACE = ["в Лапландии", "на орбите", "в деревне", "в лесу", "на сервере", "на маяке", "у камина", "в библиотеке", "на озере", "в горах"];

  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const f = (n) => {
      const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  function d5(loc) {
    return [
      Math.floor(loc / 10000) % 10,
      Math.floor(loc / 1000) % 10,
      Math.floor(loc / 100) % 10,
      Math.floor(loc / 10) % 10,
      loc % 10
    ];
  }

  function getItem(gid) {
    const id = Math.max(0, Math.min(TOTAL - 1, Math.floor(gid)));
    const catIdx = Math.floor(id / PER_CAT);
    const loc = id % PER_CAT;
    const [a, b, c, d, e] = d5(loc);
    const num = id + 1;

    switch (catIdx) {
      case 0:
        return { id: num, catIdx, title: `Аватар #${loc + 1}`, sub: `${ADJ[a]} ${N2[b]} (${MID[c]})`, seed: ((id + 1) * 2654435761) >>> 0, hue: (loc * 17 + a * 37) % 360, text: `PixelAvatar_${num}` };
      case 1: {
        const h = (loc * 11 + a * 29 + e * 7) % 360;
        const cols = [
          hsl(h, 38, 10),
          hsl(h, 48, 22),
          hsl(h + 20 + b * 11, 70, 48),
          hsl(h + 95 + c * 15, 76, 62),
          hsl(h + 185 + d * 13, 72, 74),
          hsl(h + e * 9, 32, 93)
        ];
        return { id: num, catIdx, title: `Палитра #${loc + 1}`, colors: cols, text: cols.map((col, i) => `--p${i + 1}: ${col};`).join(" ") };
      }
      case 2: {
        const root = ROOTS[a], shape = SHAPES[b], wave = WAVES[(c + e) % 4];
        const oct = d > 6 ? 1 : d < 2 ? -1 : 0;
        const freqs = shape.map(s => +(root * Math.pow(2, s / 12 + oct)).toFixed(2));
        return { id: num, catIdx, title: `${R_LBL[a]} ${S_LBL[b]} #${loc + 1}`, wave, freqs, sub: `${wave} • oct ${oct >= 0 ? "+" + oct : oct} • ${e * 10 + 90} BPM`, text: `${R_LBL[a]} ${S_LBL[b]} [${freqs.join(", ")} Hz]` };
      }
      case 3:
        return { id: num, catIdx, title: `Промпт #${loc + 1}`, text: `Сделай ${MID[b]} ${OBJ[c]} (${ADJ[a].toLowerCase()}) — он ${ACT[d]} работу ${END[e]}. Адаптация под телефон обязательна.` };
      case 4:
        return { id: num, catIdx, title: `Тост #${loc + 1}`, text: `Пусть в 2027 году ${ADJ[a].toLowerCase()} ${OBJ[c]} ${ACT[d]} твой ${MID[b]} ритм ${END[e]}!` };
      case 5:
        return { id: num, catIdx, title: `${ADJ[a]} ${DISH[b]} #${loc + 1}`, text: `Состав: ${ING1[c]} + ${ING2[d]} (${COOK[e]}). Подача: тёплая или охлаждённая.` };
      case 6: {
        const nick = `${N1[a]}${N2[b]}_${N3[c]}${N4[d]}${e}`;
        return { id: num, catIdx, title: nick, sub: `Ник #${loc + 1}`, text: nick };
      }
      case 7:
        return { id: num, catIdx, title: `Квест #${loc + 1}`, text: `Локация: ${PLACE[e]}. Цель: найди ${ADJ[a].toLowerCase()} ${OBJ[c]} (${MID[b]}), который ${ACT[d]} портал 2027! +${(d + e + 1) * 20} XP.` };
      case 8:
        return { id: num, catIdx, title: `Факт #${loc + 1} (${TOPIC[a]})`, text: `Заметка #${num}: ${TOPIC[a]} ${PLACE[b]} — ${MID[c]} ${OBJ[d]} часто ${ACT[e]} внимание исследователей.` };
      default:
        return { id: num, catIdx, title: `Сказка #${loc + 1}`, text: `${PLACE[a]} вспыхнул ${ADJ[b].toLowerCase()} ${OBJ[c]}. Он был ${MID[d]} и тут же ${ACT[e]} весь 2027 год!` };
    }
  }

  function makeAvatarCanvas(seed, hue, pxSize = 12, cssSize = 48) {
    const cv = document.createElement("canvas");
    cv.width = pxSize; cv.height = pxSize;
    cv.style.width = cssSize + "px"; cv.style.height = cssSize + "px";
    cv.className = "px-icon-canvas";
    const g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.fillStyle = hsl(hue, 44, 12); g.fillRect(0, 0, pxSize, pxSize);
    const c1 = hsl(hue, 78, 62), c2 = hsl(hue + 55, 84, 72), c3 = hsl(hue + 170, 75, 65);
    let s = seed || 1;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const half = Math.ceil(pxSize / 2);
    for (let y = 1; y < pxSize - 1; y++) {
      for (let x = 1; x < half; x++) {
        const r = rnd();
        if (r > 0.45) {
          g.fillStyle = r > 0.85 ? c3 : r > 0.65 ? c2 : c1;
          g.fillRect(x, y, 1, 1);
          g.fillRect(pxSize - 1 - x, y, 1, 1);
        }
      }
    }
    return cv;
  }

  function loadFavs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveFavs(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list.slice(-300))); } catch (e) {}
  }

  function copyTxt(t, title) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).catch(() => {});
    }
    if (OS) OS.toast(title || "Скопировано!", String(t).slice(0, 80), "ok");
    if (A && A.sfx && A.sfx.tick) A.sfx.tick();
  }

  window.NYUniverse1M = { TOTAL, PER_CAT, CATS, getItem, hsl };

  OS.regApp({
    id: "universe1m",
    name: "Вселенная 1M",
    icon: "universe1m",
    category: "Система",
    desc: "1 000 000 уникальных элементов (10 × 100 000) с мгновенным O(1) поиском!",
    w: 760,
    h: 540,
    render(body) {
      let catIdx = 0, page = 0, showFavs = false;
      const pageSize = 12;
      let favs = loadFavs();

      body.innerHTML = `<div class="app-toolbar">
        <select id="uCat" class="px-select">${CATS.map((c, i) => `<option value="${i}">${c}</option>`).join("")}</select>
        <input id="uJump" class="px-input" type="number" min="1" max="${TOTAL}" placeholder="ID 1..1 000 000" style="max-width:150px" />
        <button id="uGo" class="px-btn">Перейти</button>
        <button id="uRnd" class="px-btn">Случайные 12</button>
        <button id="uFavBtn" class="px-btn">★ Избр. (${favs.length})</button>
      </div>
      <div id="uGrid" class="feat-grid"></div>
      <div class="app-toolbar" style="justify-content:space-between;border-top:2px solid var(--shadow-px);border-bottom:none">
        <button id="uPrev" class="px-btn">◀ Назад</button>
        <span id="uMeta" class="game-stat" style="text-align:center">1–12 из 1 000 000</span>
        <button id="uNext" class="px-btn">Дальше ▶</button>
      </div>`;

      const catSel = body.querySelector("#uCat");
      const grid = body.querySelector("#uGrid");
      const meta = body.querySelector("#uMeta");
      const favBtn = body.querySelector("#uFavBtn");

      const draw = () => {
        grid.innerHTML = "";
        const ids = [];
        if (showFavs) {
          favs.slice(-60).reverse().forEach(id => ids.push(id));
          meta.textContent = `Избранное: ${favs.length} из 1 000 000`;
        } else {
          const base = catIdx * PER_CAT;
          const start = page * pageSize;
          for (let i = 0; i < pageSize && start + i < PER_CAT; i++) ids.push(base + start + i);
          meta.textContent = `${CATS[catIdx]} • #${(ids[0] + 1).toLocaleString("ru")}–#${(ids[ids.length - 1] + 1).toLocaleString("ru")} / 1 000 000`;
        }

        if (!ids.length) {
          grid.innerHTML = `<div class="app-hint">Пока нет избранных элементов. Нажми ☆ на любой карточке!</div>`;
          return;
        }

        ids.forEach(gid => {
          const it = getItem(gid);
          const isFav = favs.includes(gid);
          const card = document.createElement("div");
          card.className = "feat-card" + (isFav ? " used" : "");
          card.style.cursor = "default";

          const top = document.createElement("div");
          top.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:4px";
          top.innerHTML = `<span class="feat-cat">#${it.id.toLocaleString("ru")}</span>`;
          const star = document.createElement("button");
          star.type = "button"; star.className = "px-btn-sm"; star.textContent = isFav ? "★" : "☆";
          star.onclick = () => {
            if (favs.includes(gid)) favs = favs.filter(x => x !== gid);
            else favs.push(gid);
            saveFavs(favs);
            favBtn.textContent = `★ Избр. (${favs.length})`;
            draw();
          };
          top.appendChild(star);
          card.appendChild(top);

          const ttl = document.createElement("div");
          ttl.className = "feat-name";
          ttl.textContent = it.title;
          card.appendChild(ttl);

          if (it.catIdx === 0) {
            const box = document.createElement("div");
            box.style.cssText = "display:flex;align-items:center;gap:8px;margin:4px 0";
            const cv = makeAvatarCanvas(it.seed, it.hue, 12, 48);
            box.appendChild(cv);
            const dl = document.createElement("button");
            dl.type = "button"; dl.className = "px-btn-sm"; dl.textContent = "PNG";
            dl.onclick = () => {
              const big = makeAvatarCanvas(it.seed, it.hue, 12, 12);
              const out = document.createElement("canvas"); out.width = 192; out.height = 192;
              const ox = out.getContext("2d"); ox.imageSmoothingEnabled = false;
              ox.drawImage(big, 0, 0, 192, 192);
              const a = document.createElement("a"); a.download = `avatar-${it.id}.png`; a.href = out.toDataURL(); a.click();
            };
            box.appendChild(dl);
            card.appendChild(box);
          } else if (it.catIdx === 1) {
            const sw = document.createElement("div");
            sw.style.cssText = "display:flex;height:22px;border:1px solid #070a17;margin:4px 0";
            it.colors.forEach(c => {
              const s = document.createElement("div");
              s.style.cssText = `flex:1;background:${c}`;
              sw.appendChild(s);
            });
            card.appendChild(sw);
          } else if (it.catIdx === 2) {
            const play = document.createElement("button");
            play.type = "button"; play.className = "px-btn accent"; play.textContent = "▶ Играть";
            play.onclick = () => it.freqs.forEach(fr => A.tone(fr, 0.7, it.wave, 0.25));
            card.appendChild(play);
          }

          const desc = document.createElement("div");
          desc.className = "feat-desc";
          desc.textContent = it.text || it.sub || "";
          card.appendChild(desc);

          const cp = document.createElement("button");
          cp.type = "button"; cp.className = "px-btn-sm"; cp.textContent = "Копировать"; cp.style.marginTop = "4px";
          cp.onclick = () => copyTxt(it.text || it.title, `Скопирован #${it.id}`);
          card.appendChild(cp);

          grid.appendChild(card);
        });
      };

      catSel.onchange = () => { showFavs = false; catIdx = Number(catSel.value); page = 0; draw(); };
      body.querySelector("#uPrev").onclick = () => { showFavs = false; page = Math.max(0, page - 1); draw(); };
      body.querySelector("#uNext").onclick = () => { showFavs = false; page = Math.min(Math.floor((PER_CAT - 1) / pageSize), page + 1); draw(); };
      body.querySelector("#uRnd").onclick = () => {
        showFavs = false;
        page = Math.floor(Math.random() * Math.floor(PER_CAT / pageSize));
        draw();
      };
      body.querySelector("#uGo").onclick = () => {
        const val = Number(body.querySelector("#uJump").value);
        if (!val || val < 1 || val > TOTAL) { OS.toast("Неверный ID", "Введи число от 1 до 1 000 000", "err"); return; }
        showFavs = false;
        const gid = Math.floor(val) - 1;
        catIdx = Math.floor(gid / PER_CAT);
        catSel.value = String(catIdx);
        page = Math.floor((gid % PER_CAT) / pageSize);
        draw();
      };
      favBtn.onclick = () => { showFavs = !showFavs; draw(); };

      draw();
    }
  });
})();
