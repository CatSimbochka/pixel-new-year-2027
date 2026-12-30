/* ============================================================================
   os/apps_new5.js — 5 Brand-New Desktop Apps Housing 500 Brand-New Items!
   1. museum       — Музей Артефактов (100 collectible pixel sprites!)
   2. stories      — Истории и Сказки (100 interactive New Year stories!)
   3. encyclopedia — Энциклопедия Зимы (100 real winter facts!)
   4. challenges   — Челленджи 2027 (100 checkable yearly quests!)
   5. ideaslab     — Лаборатория Идей (100 copyable AI vibe-coding prompts!)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const D = () => window.NYNew500;
  const reg = (def) => OS.regApp(def);

  function loadSet(key) {
    try { return new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch { return new Set(); }
  }
  function saveSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch {}
  }

  function renderArtifactSprite(art, size = 48) {
    const cv = document.createElement("canvas");
    cv.width = 16; cv.height = 16;
    cv.style.width = size + "px"; cv.style.height = size + "px";
    cv.className = "px-icon-canvas";
    const g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;
    const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    p(1, 1, 14, 14, "#0d1328");
    p(2, 2, 12, 12, "#192347");
    const col = art.color;
    switch (art.motif) {
      case 0: p(7, 2, 2, 12, col); p(5, 4, 6, 8, col); p(6, 5, 2, 4, "#fff"); break;
      case 1: p(3, 3, 10, 10, "#dce9ff"); p(5, 5, 6, 6, col); p(7, 4, 2, 4, "#ff5e6c"); break;
      case 2: p(3, 7, 10, 2, col); p(3, 5, 4, 6, col); p(10, 9, 2, 3, col); p(12, 9, 1, 2, col); break;
      case 3: p(4, 3, 8, 8, col); p(6, 5, 4, 4, "#fff8d6"); p(7, 1, 2, 2, "#ffd84a"); break;
      case 4: p(5, 4, 6, 8, col); p(6, 5, 4, 6, "#fff3b0"); p(4, 3, 8, 2, "#3a4f82"); p(4, 12, 8, 2, "#3a4f82"); break;
      case 5: p(4, 3, 8, 8, col); p(5, 4, 2, 2, "#fff"); p(4, 11, 8, 3, "#6e4228"); break;
      case 6: p(4, 3, 8, 5, col); p(6, 8, 4, 3, col); p(5, 11, 6, 2, "#ffd84a"); break;
      case 7: p(4, 11, 3, 2, "#fff"); p(6, 8, 4, 4, col); p(8, 4, 4, 5, col); p(10, 3, 2, 2, "#fff"); break;
      case 8: p(5, 4, 6, 7, col); p(4, 10, 8, 2, col); p(7, 12, 2, 2, "#fff"); break;
      default: p(4, 4, 8, 8, "#c87b3d"); p(5, 5, 2, 2, "#fff"); p(9, 7, 2, 2, col); p(6, 9, 4, 1, "#fff"); break;
    }
    return cv;
  }

  // 1. Музей Артефактов (100 коллекционных пиксельных предметов)
  reg({
    id: "museum", name: "Музей (100)", icon: "museum", category: "Праздник",
    desc: "100 уникальных пиксель-артефактов! Собирай коллекцию и скачивай PNG!",
    w: 720, h: 520,
    render(body) {
      const owned = loadSet("ny500_art_v1");
      const items = D().artifacts;
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="msOpen">🎁 Открыть случайный</button>
        <select id="msRar" class="px-select" style="max-width:150px"><option value="all">Все редкости</option><option>Обычный</option><option>Редкий</option><option>Эпический</option><option>Легендарный</option></select>
        <span id="msCnt" class="game-stat">Собрано: ${owned.size}/100</span>
      </div><div id="msGrid" class="feat-grid"></div>`;
      const draw = () => {
        const rar = body.querySelector("#msRar").value;
        const grid = body.querySelector("#msGrid"); grid.innerHTML = "";
        body.querySelector("#msCnt").textContent = `Собрано: ${owned.size}/100`;
        items.filter(a => rar === "all" || a.rarity === rar).forEach(a => {
          const got = owned.has(a.id);
          const card = document.createElement("button");
          card.type = "button";
          card.className = "feat-card" + (got ? " used" : "");
          card.style.alignItems = "center"; card.style.textAlign = "center";
          card.appendChild(renderArtifactSprite(a, 44));
          const info = document.createElement("div");
          info.innerHTML = `<div class="feat-cat">${OS.esc(a.rarity)}</div><div class="feat-name">${got ? OS.esc(a.name) : "???"}</div><div class="feat-desc">${got ? OS.esc(a.lore) : "Кликни, чтобы открыть"}</div>`;
          card.appendChild(info);
          card.onclick = () => {
            if (!owned.has(a.id)) { owned.add(a.id); saveSet("ny500_art_v1", owned); A.sfx.coin(); OS.toast("Новый артефакт!", a.name, "ok"); }
            else OS.toast(a.name, a.lore);
            draw();
          };
          grid.appendChild(card);
        });
      };
      body.querySelector("#msOpen").onclick = () => {
        const left = items.filter(a => !owned.has(a.id));
        const pick = (left.length ? left : items)[Math.floor(Math.random() * (left.length || items.length))];
        owned.add(pick.id); saveSet("ny500_art_v1", owned); A.sfx.levelup();
        OS.toast(`✨ ${pick.rarity}: ${pick.name}`, pick.lore, "ok");
        draw();
      };
      body.querySelector("#msRar").onchange = draw;
      draw();
    }
  });

  // 2. Истории и Сказки (100 новых мини-историй)
  reg({
    id: "stories", name: "Сказки (100)", icon: "stories", category: "Уют",
    desc: "100 коротких новогодних историй и сказок с закладками!",
    w: 620, h: 490,
    render(body) {
      const read = loadSet("ny500_st_v1");
      const list = D().stories;
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="stRnd">🎲 Случайная</button>
        <select id="stGen" class="px-select" style="max-width:140px"><option value="all">Все жанры</option><option>Сказка</option><option>Фантастика</option><option>Юмор</option><option>Уют</option><option>Детектив</option></select>
        <span id="stCnt" class="game-stat">Прочитано: ${read.size}/100</span>
      </div><div class="app-pad" style="gap:8px;overflow-y:auto" id="stList"></div>`;
      const draw = () => {
        const g = body.querySelector("#stGen").value;
        const box = body.querySelector("#stList"); box.innerHTML = "";
        body.querySelector("#stCnt").textContent = `Прочитано: ${read.size}/100`;
        list.filter(s => g === "all" || s.genre === g).forEach(s => {
          const el = document.createElement("div");
          el.className = "card-info";
          el.style.borderColor = read.has(s.id) ? "var(--accent-mint)" : "var(--line-soft)";
          el.innerHTML = `<div style="display:flex;justify-content:space-between"><b>${OS.esc(s.title)}</b><button type="button" class="px-btn-sm">${read.has(s.id) ? "✓" : "Отметить"}</button></div><div style="margin-top:4px">${OS.esc(s.text)}</div>`;
          el.querySelector("button").onclick = () => { read.add(s.id); saveSet("ny500_st_v1", read); A.sfx.tick(); draw(); };
          box.appendChild(el);
        });
      };
      body.querySelector("#stRnd").onclick = () => {
        const s = list[Math.floor(Math.random() * list.length)];
        read.add(s.id); saveSet("ny500_st_v1", read);
        OS.toast(s.title, s.text, "ok"); draw();
      };
      body.querySelector("#stGen").onchange = draw;
      draw();
    }
  });

  // 3. Энциклопедия Зимы (100 реальных фактов)
  reg({
    id: "encyclopedia", name: "Факты Зимы (100)", icon: "encyclopedia", category: "Уют",
    desc: "100 удивительных фактов о снеге, космосе, животных, истории и спорте!",
    w: 620, h: 490,
    render(body) {
      const seen = loadSet("ny500_fa_v1");
      const list = D().facts;
      const cats = ["all", ...new Set(list.map(x => x.cat))];
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="faRnd">💡 Случайный</button>
        <select id="faCat" class="px-select" style="max-width:140px">${cats.map(c => `<option value="${c}">${c === "all" ? "Все темы" : c}</option>`).join("")}</select>
        <input id="faQ" class="px-input" placeholder="Поиск факта..." />
        <span id="faCnt" class="game-stat">${seen.size}/100</span>
      </div><div class="app-pad" style="gap:6px;overflow-y:auto" id="faList"></div>`;
      const draw = () => {
        const cat = body.querySelector("#faCat").value;
        const q = body.querySelector("#faQ").value.trim().toLowerCase();
        const box = body.querySelector("#faList"); box.innerHTML = "";
        body.querySelector("#faCnt").textContent = `Изучено: ${seen.size}/100`;
        list.filter(f => (cat === "all" || f.cat === cat) && (!q || f.text.toLowerCase().includes(q))).forEach((f, idx) => {
          const el = document.createElement("div"); el.className = "card-info";
          el.style.cursor = "pointer";
          el.style.borderColor = seen.has(f.id) ? "var(--accent-mint)" : "var(--line-soft)";
          el.innerHTML = `<span class="fg-e">[${OS.esc(f.cat)}]</span> ${OS.esc(f.text)}`;
          el.onclick = () => { seen.add(f.id); saveSet("ny500_fa_v1", seen); A.sfx.tick(); draw(); };
          box.appendChild(el);
        });
      };
      body.querySelector("#faRnd").onclick = () => {
        const f = list[Math.floor(Math.random() * list.length)];
        seen.add(f.id); saveSet("ny500_fa_v1", seen);
        OS.toast("Факт: " + f.cat, f.text, "ok"); draw();
      };
      body.querySelector("#faCat").onchange = draw;
      body.querySelector("#faQ").oninput = draw;
      draw();
    }
  });

  // 4. Челленджи 2027 (100 квестов с прогрессом и XP)
  reg({
    id: "challenges", name: "Челленджи (100)", icon: "challenges", category: "Праздник",
    desc: "100 челленджей на весь 2027 год с прогрессом и наградой XP!",
    w: 620, h: 500,
    render(body) {
      const done = loadSet("ny500_ch_v1");
      const list = D().challenges;
      const cats = ["all", ...new Set(list.map(x => x.cat))];
      body.innerHTML = `<div class="app-toolbar">
        <select id="chCat" class="px-select" style="max-width:140px">${cats.map(c => `<option value="${c}">${c === "all" ? "Все (100)" : c}</option>`).join("")}</select>
        <span id="chCnt" class="game-stat">Выполнено: ${done.size}/100</span>
      </div>
      <div style="padding:6px 12px 0"><div class="px-bar"><div id="chBar" class="px-bar-fill" style="width:${done.size}%"></div></div></div>
      <div class="app-pad" style="gap:6px;overflow-y:auto" id="chList"></div>`;
      const draw = () => {
        const cat = body.querySelector("#chCat").value;
        body.querySelector("#chCnt").textContent = `Выполнено: ${done.size}/100 (${done.size}%)`;
        body.querySelector("#chBar").style.width = done.size + "%";
        const box = body.querySelector("#chList"); box.innerHTML = "";
        list.filter(c => cat === "all" || c.cat === cat).forEach(c => {
          const ok = done.has(c.id);
          const row = document.createElement("div"); row.className = "todo-row" + (ok ? " done" : "");
          row.innerHTML = `<label style="cursor:pointer"><input type="checkbox" ${ok ? "checked" : ""}/> <span class="fg-e">[${OS.esc(c.cat)}]</span> ${OS.esc(c.title)}</label>`;
          row.querySelector("input").onchange = () => {
            if (done.has(c.id)) done.delete(c.id);
            else { done.add(c.id); A.sfx.coin(); if (window.NYEngine) window.NYEngine.grantXP(15); }
            saveSet("ny500_ch_v1", done); draw();
          };
          box.appendChild(row);
        });
      };
      body.querySelector("#chCat").onchange = draw;
      draw();
    }
  });

  // 5. Лаборатория Идей и Промптов (100 готовых AI-промптов с копированием)
  reg({
    id: "ideaslab", name: "Идеи & Промпты", icon: "ideaslab", category: "Система",
    desc: "100 готовых идей пет-проектов и промптов для вайбкодинга!",
    w: 660, h: 500,
    render(body) {
      const list = D().ideas;
      const cats = ["all", ...new Set(list.map(x => x.cat))];
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="idRnd">🎲 Случайная</button>
        <select id="idCat" class="px-select" style="max-width:140px">${cats.map(c => `<option value="${c}">${c === "all" ? "Все (100)" : c}</option>`).join("")}</select>
        <input id="idQ" class="px-input" placeholder="Поиск идеи..." />
      </div><div class="feat-grid" id="idGrid"></div>`;
      const copy = (txt, title) => {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
        OS.toast("Промпт скопирован!", title, "ok"); A.sfx.tick();
      };
      const draw = () => {
        const cat = body.querySelector("#idCat").value;
        const q = body.querySelector("#idQ").value.trim().toLowerCase();
        const g = body.querySelector("#idGrid"); g.innerHTML = "";
        list.filter(x => (cat === "all" || x.cat === cat) && (!q || x.title.toLowerCase().includes(q) || x.prompt.toLowerCase().includes(q))).forEach(x => {
          const card = document.createElement("button"); card.type = "button"; card.className = "feat-card";
          card.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">${OS.esc(x.prompt)}</div>`;
          card.onclick = () => copy(x.prompt, x.title);
          g.appendChild(card);
        });
      };
      body.querySelector("#idRnd").onclick = () => {
        const x = list[Math.floor(Math.random() * list.length)];
        copy(x.prompt, x.title);
      };
      body.querySelector("#idCat").onchange = draw;
      body.querySelector("#idQ").oninput = draw;
      draw();
    }
  });
})();
