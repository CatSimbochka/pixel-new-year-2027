/* ============================================================================
   os/omni_100k.js — App #73: Омни-Центр 100 000!
   100,000 deterministically addressable, instant O(1) lazy-rendered items
   across 10 interactive labs (10 x 10,000 = 100,000):
     0: Пиксель-спрайты (10K)   — live 16x16 canvas + PNG download
     1: Палитры цветов (10K)    — live 5-swatch HEX + copy
     2: Аккорды и риффы (10K)   — playable Web Audio synthesis
     3: Промпты для ИИ (10K)    — copyable vibe-coding prompts
     4: Тосты 2027 (10K)        — unique New Year toasts
     5: Никнеймы и теги (10K)   — gamer/social nicknames
     6: Квесты и лут (10K)      — RPG holiday quests & rewards
     7: Микро-планы (10K)       — add straight to Todo list
     8: Идеи подарков (10K)     — add straight to Wishlist
     9: Карты-советы (10K)      — coding/design/life sparks
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const PER_CAT = 10000;
  const TOTAL = 100000;

  const CATS = [
    "Пиксель-спрайты","Палитры цветов","Аккорды и риффы","Промпты для ИИ","Тосты 2027",
    "Никнеймы","Квесты и лут","Микро-планы","Идеи подарков","Карты-советы"
  ];

  // Shared 10x10x10x10 combinatorial banks => 10,000 unique items per category!
  const W_ADJ = ["Снежный","Ледяной","Золотой","Неоновый","Звёздный","Тёплый","Хвойный","Янтарный","Лунный","Космический"];
  const W_MID = ["быстрый","уютный","яркий","смелый","тихий","редкий","умный","весёлый","магический","чистый"];
  const W_OBJ = ["кристалл","проект","огонёк","маршрут","трек","сайт","спрайт","подарок","ритм","вечер"];
  const W_END = ["для 2027","в 1 клик","на весь год","без спешки","с душой","для друзей","в ретро-стиле","с музыкой","под салют","на удачу"];

  const N_A = ["Frost","Snow","Ice","Pixel","Star","Mint","Gold","Neo","Luna","Echo"];
  const N_B = ["Fox","Cat","Owl","Bear","Wolf","Deer","Elf","Bot","Duck","Hawk"];
  const N_C = ["Pro","Dev","Art","Sky","Run","Zap","Mix","Ray","Dot","Lux"];

  const ROOTS = [220,233.08,246.94,261.63,277.18,293.66,311.13,329.63,349.23,392.0];
  const R_LBL = ["A3","Bb3","B3","C4","Db4","D4","Eb4","E4","F4","G4"];
  const CHORD_SHAPES = [[0,4,7],[0,3,7],[0,4,7,11],[0,3,7,10],[0,5,7],[0,4,7,14],[0,3,7,14],[0,7,12],[0,4,8],[0,3,6]];
  const CHORD_NAME = ["Maj","Min","Maj7","Min7","Sus4","Add9","mAdd9","Pow","Aug","Dim"];
  const WAVES = ["triangle","sine","square","sawtooth"];

  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const f = (n) => {
      const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  function d4(localIdx) {
    const a = Math.floor(localIdx / 1000) % 10;
    const b = Math.floor(localIdx / 100) % 10;
    const c = Math.floor(localIdx / 10) % 10;
    const d = localIdx % 10;
    return [a, b, c, d];
  }

  // O(1) deterministic item synthesizer for any global ID 0..99999
  function getItem(gid) {
    const id = Math.max(0, Math.min(TOTAL - 1, gid | 0));
    const catIdx = Math.floor(id / PER_CAT);
    const loc = id % PER_CAT;
    const [a, b, c, d] = d4(loc);
    const num = id + 1;

    switch (catIdx) {
      case 0: return { id: num, catIdx, title: `Спрайт #${loc + 1}`, sub: `${W_ADJ[a]} ${W_OBJ[c]}`, seed: id * 2654435761 >>> 0, hue: (loc * 13) % 360 };
      case 1: {
        const h = (loc * 7 + a * 31) % 360;
        const cols = [hsl(h, 42, 12), hsl(h, 52, 26), hsl(h + 25 + b * 12, 72, 52), hsl(h + 110 + c * 14, 78, 66), hsl(h + d * 10, 34, 92)];
        return { id: num, catIdx, title: `Палитра #${loc + 1}`, colors: cols, text: cols.join(", ") };
      }
      case 2: {
        const root = ROOTS[a], shape = CHORD_SHAPES[b], wave = WAVES[c % 4];
        const freqs = shape.map(s => +(root * Math.pow(2, s / 12 + (d > 6 ? 1 : 0))).toFixed(2));
        return { id: num, catIdx, title: `${R_LBL[a]} ${CHORD_NAME[b]} #${loc + 1}`, wave, freqs, sub: `Волна: ${wave} • Сдвиг: ${d}` };
      }
      case 3: return { id: num, catIdx, title: `Промпт #${loc + 1}`, text: `Сделай ${W_MID[b]} ${W_OBJ[c]} (${W_ADJ[a].toLowerCase()}) ${W_END[d]}. Интерфейс на русском.` };
      case 4: return { id: num, catIdx, title: `Тост #${loc + 1}`, text: `Пусть в 2027 каждый ${W_ADJ[a].toLowerCase()} ${W_OBJ[c]} приносит ${W_MID[b]} настрой ${W_END[d]}!` };
      case 5: return { id: num, catIdx, title: `${N_A[a]}${N_B[b]}_${N_C[c]}${d}`, text: `${N_A[a]}${N_B[b]}_${N_C[c]}${d}`, sub: `Ник #${loc + 1}` };
      case 6: return { id: num, catIdx, title: `Квест #${loc + 1}`, text: `Найди ${W_ADJ[a].toLowerCase()} ${W_OBJ[c]} и улучши его (${W_MID[b]}) ${W_END[d]}! Награда: +${(d + 1) * 15} XP.` };
      case 7: return { id: num, catIdx, title: `План #${loc + 1}: ${W_OBJ[c]}`, text: `${W_ADJ[a]} шаг: ${W_MID[b]} ${W_OBJ[c]} ${W_END[d]}.` };
      case 8: return { id: num, catIdx, title: `${W_ADJ[a]} ${W_OBJ[c]}`, budget: `${500 + (d + 1) * 500} ₽`, text: `${W_ADJ[a]} ${W_OBJ[c]} (${W_MID[b]}) ${W_END[d]}` };
      default: return { id: num, catIdx, title: `Совет #${loc + 1}`, text: `Идея: соедини «${W_ADJ[a]} ${W_OBJ[c]}» + «${W_MID[b]} подход» ${W_END[d]}.` };
    }
  }

  function makeSpriteCanvas(seed, hue, size = 44) {
    const cv = document.createElement("canvas");
    cv.width = 8; cv.height = 8;
    cv.style.width = size + "px"; cv.style.height = size + "px";
    cv.className = "px-icon-canvas";
    const g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
    g.fillStyle = hsl(hue, 45, 14); g.fillRect(0, 0, 8, 8);
    const c1 = hsl(hue, 75, 62), c2 = hsl(hue + 60, 82, 72);
    let s = seed || 1;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let y = 1; y < 7; y++) {
      for (let x = 1; x < 4; x++) {
        if (rnd() > 0.42) {
          g.fillStyle = rnd() > 0.5 ? c1 : c2;
          g.fillRect(x, y, 1, 1);
          g.fillRect(7 - x, y, 1, 1); // symmetrical pixel creature/emblem!
        }
      }
    }
    return cv;
  }

  function copyTxt(t, title) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).catch(() => {});
    OS.toast(title || "Скопировано!", String(t).slice(0, 80), "ok");
    A.sfx.tick();
  }

  OS.regApp({
    id: "omni100k",
    name: "Омни 100K",
    icon: "omni100k",
    category: "Система",
    desc: "100 000 интерактивных элементов (спрайты, палитры, аккорды, промпты, тосты, ники, квесты, планы, подарки, советы) — мгновенно!",
    w: 740,
    h: 530,
    render(body) {
      let catIdx = 0, page = 0;
      const PER_PAGE = 48;
      body.innerHTML = `
        <div class="app-toolbar">
          <select id="omCat" class="px-select" style="max-width:190px">${CATS.map((n, i) => `<option value="${i}">${n} (10 000)</option>`).join("")}</select>
          <input id="omJump" class="px-input" style="max-width:120px" placeholder="ID 1..10000" type="number" min="1" max="10000" />
          <button type="button" class="px-btn" id="omGo">Перейти</button>
          <button type="button" class="px-btn accent" id="omRnd">🎲 Случайный из 100K</button>
          <span id="omInfo" class="game-stat"></span>
        </div>
        <div id="omGrid" class="feat-grid"></div>
        <div class="app-toolbar" style="justify-content:center;border-top:2px solid var(--shadow-px);border-bottom:none">
          <button type="button" class="px-btn" id="omPrev">← Назад</button>
          <span id="omPg" class="game-stat" style="flex:0">1 / 209</span>
          <button type="button" class="px-btn" id="omNext">Вперёд →</button>
        </div>
      `;
      const grid = body.querySelector("#omGrid");
      const totalPages = Math.ceil(PER_CAT / PER_PAGE);

      const activate = (it) => {
        if (it.catIdx === 0) {
          const cv = makeSpriteCanvas(it.seed, it.hue, 128);
          const out = document.createElement("canvas"); out.width = 128; out.height = 128;
          const g = out.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, 128, 128);
          const a = document.createElement("a"); a.download = `sprite-${it.id}.png`; a.href = out.toDataURL("image/png"); a.click();
          OS.toast("Спрайт скачан!", `sprite-${it.id}.png`, "ok"); A.sfx.coin();
        } else if (it.catIdx === 2) {
          it.freqs.forEach(f => A.tone(f, 0.7, it.wave, 0.28));
          OS.toast("♪ " + it.title, it.sub, "ok");
        } else if (it.catIdx === 7) {
          OS.state.todos.push({ text: it.text, done: false }); OS.save(); A.sfx.coin();
          OS.toast("Добавлено в Дела!", it.title, "ok");
        } else if (it.catIdx === 8) {
          OS.state.wishlist.push({ title: it.title, price: it.budget, done: false }); OS.save(); A.sfx.coin();
          OS.toast("Добавлено в Вишлист!", it.title, "ok");
        } else {
          copyTxt(it.text || it.title, it.title);
        }
      };

      const draw = () => {
        page = Math.max(0, Math.min(totalPages - 1, page));
        const start = catIdx * PER_CAT + page * PER_PAGE;
        const end = Math.min((catIdx + 1) * PER_CAT, start + PER_PAGE);
        body.querySelector("#omInfo").textContent = `#${start + 1}..#${end} из 100 000`;
        body.querySelector("#omPg").textContent = `${page + 1} / ${totalPages}`;
        grid.innerHTML = "";
        for (let gid = start; gid < end; gid++) {
          const it = getItem(gid);
          const card = document.createElement("button"); card.type = "button"; card.className = "feat-card";
          if (it.catIdx === 0) {
            card.style.alignItems = "center"; card.style.textAlign = "center";
            card.appendChild(makeSpriteCanvas(it.seed, it.hue, 44));
            const d = document.createElement("div");
            d.innerHTML = `<div class="feat-name">${OS.esc(it.title)}</div><div class="feat-desc">${OS.esc(it.sub)}</div>`;
            card.appendChild(d);
          } else if (it.catIdx === 1) {
            card.innerHTML = `<div class="feat-name">${OS.esc(it.title)}</div><div style="display:flex;width:100%;height:24px;border:2px solid #070a17">${it.colors.map(h => `<span style="flex:1;background:${h}"></span>`).join("")}</div><div class="feat-desc" style="font-size:10px">${it.colors.join(" ")}</div>`;
          } else {
            card.innerHTML = `<div class="feat-cat">#${it.id} • ${OS.esc(CATS[it.catIdx])}</div><div class="feat-name">${OS.esc(it.title)}</div><div class="feat-desc">${OS.esc(it.text || it.sub || "")}</div>`;
          }
          card.onclick = () => activate(it);
          grid.appendChild(card);
        }
      };

      body.querySelector("#omCat").onchange = (e) => { catIdx = Number(e.target.value); page = 0; draw(); };
      body.querySelector("#omPrev").onclick = () => { page--; draw(); };
      body.querySelector("#omNext").onclick = () => { page++; draw(); };
      body.querySelector("#omGo").onclick = () => {
        const n = Math.max(1, Math.min(PER_CAT, parseInt(body.querySelector("#omJump").value, 10) || 1));
        page = Math.floor((n - 1) / PER_PAGE); draw();
      };
      body.querySelector("#omRnd").onclick = () => {
        const gid = Math.floor(Math.random() * TOTAL);
        catIdx = Math.floor(gid / PER_CAT);
        body.querySelector("#omCat").value = String(catIdx);
        page = Math.floor((gid % PER_CAT) / PER_PAGE);
        draw();
        activate(getItem(gid));
      };
      draw();
    }
  });
})();
