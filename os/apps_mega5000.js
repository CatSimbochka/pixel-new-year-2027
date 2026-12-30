/* ============================================================================
   os/apps_mega5000.js — 10 Fast Paginated Apps Housing 5,000 Unique Items!
   Apps 63..72 (each with instant search, pagination & 1-click actions!)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const M = () => window.NYMega5000;
  const reg = (def) => OS.regApp(def);

  function copyTxt(text, title = "Скопировано!") {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
    OS.toast(title, String(text).slice(0, 70), "ok");
    A.sfx.tick();
  }

  // Shared fast paginated list builder for 500-item apps (60 per page -> instant 60fps!)
  function mountPaged(body, items, getSearchText, renderCard, extraBtnText, onExtra) {
    const PER = 60;
    let page = 1;
    body.innerHTML = `<div class="app-toolbar">
      <input class="px-input mg-q" placeholder="Поиск среди ${items.length}..." />
      <button type="button" class="px-btn accent mg-rnd">${extraBtnText || "🎲 Случайный"}</button>
      <span class="game-stat mg-info"></span>
    </div>
    <div class="feat-grid mg-grid"></div>
    <div class="app-toolbar" style="justify-content:center;border-top:2px solid var(--shadow-px);border-bottom:none">
      <button type="button" class="px-btn mg-prev">← Назад</button>
      <span class="game-stat mg-pg" style="flex:0">1/1</span>
      <button type="button" class="px-btn mg-next">Вперёд →</button>
    </div>`;
    const qEl = body.querySelector(".mg-q"), gEl = body.querySelector(".mg-grid");
    const infoEl = body.querySelector(".mg-info"), pgEl = body.querySelector(".mg-pg");
    const draw = () => {
      const q = qEl.value.trim().toLowerCase();
      const filtered = q ? items.filter(it => getSearchText(it).toLowerCase().includes(q)) : items;
      const pages = Math.max(1, Math.ceil(filtered.length / PER));
      page = Math.max(1, Math.min(pages, page));
      const slice = filtered.slice((page - 1) * PER, page * PER);
      infoEl.textContent = `${filtered.length} шт.`;
      pgEl.textContent = `${page}/${pages}`;
      gEl.innerHTML = "";
      slice.forEach(it => gEl.appendChild(renderCard(it)));
    };
    qEl.oninput = () => { page = 1; draw(); };
    body.querySelector(".mg-prev").onclick = () => { page--; draw(); };
    body.querySelector(".mg-next").onclick = () => { page++; draw(); };
    body.querySelector(".mg-rnd").onclick = () => {
      const it = items[Math.floor(Math.random() * items.length)];
      if (onExtra) onExtra(it); else copyTxt(getSearchText(it));
    };
    draw();
  }

  reg({
    id: "prompts500", name: "Промпты ИИ (500)", icon: "prompts500", category: "Система",
    desc: "500 готовых AI-промптов для вайбкодинга и творчества!", w: 660, h: 500,
    render(body) {
      mountPaged(body, M().prompts500, x => `${x.title} ${x.text}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">${OS.esc(x.text)}</div>`;
        c.onclick = () => copyTxt(x.text, x.title);
        return c;
      }, "🎲 Промпт", x => copyTxt(x.text, x.title));
    }
  });

  reg({
    id: "tips500", name: "Советы Dev (500)", icon: "tips500", category: "Система",
    desc: "500 советов по CSS, JS, HTML, Git, UX и производительности!", w: 660, h: 500,
    render(body) {
      mountPaged(body, M().tips500, x => `${x.cat} ${x.title} ${x.text}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">${OS.esc(x.text)}</div>`;
        c.onclick = () => copyTxt(x.text, x.cat);
        return c;
      }, "🎲 Совет", x => copyTxt(x.text, x.cat));
    }
  });

  reg({
    id: "toasts500", name: "Тосты (500)", icon: "toasts500", category: "Праздник",
    desc: "500 уникальных новогодних тостов и пожеланий на 2027 год!", w: 660, h: 500,
    render(body) {
      mountPaged(body, M().toasts500, x => `${x.cat} ${x.text}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-desc" style="color:var(--txt)">${OS.esc(x.text)}</div>`;
        c.onclick = () => { copyTxt(x.text, "Тост скопирован!"); A.sfx.clink(); };
        return c;
      }, "🥂 Тост", x => { copyTxt(x.text, "Тост!"); A.sfx.clink(); });
    }
  });

  reg({
    id: "nicks500", name: "Ники (500)", icon: "nicks500", category: "Творчество",
    desc: "500 зимних и игровых никнеймов с копированием в 1 клик!", w: 640, h: 490,
    render(body) {
      mountPaged(body, M().nicks500, x => `${x.name} ${x.cat}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.name)}</div>`;
        c.onclick = () => copyTxt(x.name, "Ник скопирован!");
        return c;
      }, "🎲 Ник", x => copyTxt(x.name, "Ник!"));
    }
  });

  reg({
    id: "palettes500", name: "Палитры (500)", icon: "palettes500", category: "Творчество",
    desc: "500 гармоничных 5-цветных палитр для сайтов и пиксель-арта!", w: 680, h: 520,
    render(body) {
      mountPaged(body, M().palettes500, x => `${x.name} ${x.colors.join(" ")}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-name">${OS.esc(x.name)}</div>
          <div style="display:flex;width:100%;height:26px;border:2px solid #070a17">${x.colors.map(h => `<span style="flex:1;background:${h}"></span>`).join("")}</div>
          <div class="feat-desc" style="font-size:10px">${x.colors.join(" ")}</div>`;
        c.onclick = () => copyTxt(x.colors.join(", "), x.name);
        return c;
      }, "🎨 Палитра", x => copyTxt(x.colors.join(", "), x.name));
    }
  });

  reg({
    id: "chords500", name: "Аккорды (500)", icon: "chords500", category: "Музыка",
    desc: "500 звучащих аккордов и тембров — нажимай и слушай!", w: 660, h: 500,
    render(body) {
      const playChord = (x) => { x.freqs.forEach(f => A.tone(f, 0.75, x.wave, 0.28)); OS.toast("♪ " + x.name, `Волна: ${x.wave}`, "ok"); };
      mountPaged(body, M().chords500, x => `${x.name} ${x.wave}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.wave)}</div><div class="feat-name">♪ ${OS.esc(x.name)}</div><div class="feat-desc">Клик — сыграть</div>`;
        c.onclick = () => playChord(x);
        return c;
      }, "♪ Сыграть", playChord);
    }
  });

  reg({
    id: "gifts500", name: "Подарки (500)", icon: "gifts500", category: "Праздник",
    desc: "500 идей подарков по получателю и бюджету (клик → в Вишлист!)", w: 660, h: 500,
    render(body) {
      const addWish = (x) => {
        OS.state.wishlist.push({ title: x.title, price: x.budget, done: false });
        OS.save(); A.sfx.coin(); OS.toast("Добавлено в Вишлист!", x.title, "ok");
      };
      mountPaged(body, M().gifts500, x => `${x.cat} ${x.title} ${x.budget}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)} • ${OS.esc(x.budget)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">Клик → в Вишлист</div>`;
        c.onclick = () => addWish(x);
        return c;
      }, "🎁 Идея", addWish);
    }
  });

  reg({
    id: "quests500", name: "Квесты (500)", icon: "quests500", category: "Игры",
    desc: "500 сюжетов зимних квестов и мини-игр для вдохновения!", w: 660, h: 500,
    render(body) {
      mountPaged(body, M().quests500, x => `${x.cat} ${x.title} ${x.text}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">${OS.esc(x.text)}</div>`;
        c.onclick = () => copyTxt(x.text, x.title);
        return c;
      }, "🎲 Квест", x => copyTxt(x.text, x.title));
    }
  });

  reg({
    id: "plans500", name: "Микро-планы (500)", icon: "plans500", category: "Утилиты",
    desc: "500 маленьких зимних привычек и шагов (клик → в Дела!)", w: 660, h: 500,
    render(body) {
      const addTodo = (x) => { OS.state.todos.push({ text: x.title, done: false }); OS.save(); A.sfx.coin(); OS.toast("Добавлено в Дела!", x.title, "ok"); };
      mountPaged(body, M().plans500, x => `${x.cat} ${x.title}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">Клик → в Дела</div>`;
        c.onclick = () => addTodo(x);
        return c;
      }, "+ Случайное", addTodo);
    }
  });

  reg({
    id: "wiki500", name: "Вики-карты (500)", icon: "wiki500", category: "Уют",
    desc: "500 новогодних карточек-тем для вдохновения, постов и игр!", w: 660, h: 500,
    render(body) {
      mountPaged(body, M().wiki500, x => `${x.cat} ${x.title} ${x.text}`, (x) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
        c.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-name">${OS.esc(x.title)}</div><div class="feat-desc">${OS.esc(x.text)}</div>`;
        c.onclick = () => copyTxt(x.text, x.title);
        return c;
      }, "🎲 Карточка", x => copyTxt(x.text, x.title));
    }
  });
})();
