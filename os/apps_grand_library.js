/* ============================================================================
   os/apps_grand_library.js — App #74: Библиотека 10K (10,000 Explicit Entries)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const G = () => window.NYGrand10K;

  function copyTxt(t, title) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).catch(() => {});
    OS.toast(title || "Скопировано!", String(t).slice(0, 80), "ok");
    A.sfx.tick();
  }

  OS.regApp({
    id: "grandlib",
    name: "Библиотека 10K",
    icon: "grandlib",
    category: "Система",
    desc: "10 000 записей (тосты, палитры, звучащие аккорды, промпты, квесты) с поиском!",
    w: 720,
    h: 520,
    render(body) {
      const tabs = [
        ["toasts", "Тосты (2000)"],
        ["palettes", "Палитры (2000)"],
        ["chords", "Аккорды (2000)"],
        ["prompts", "Промпты (2000)"],
        ["quests", "Квесты (2000)"]
      ];
      let cur = "toasts", page = 1;
      const PER = 50;

      body.innerHTML = `<div class="app-toolbar">
        ${tabs.map(([k, l], i) => `<button type="button" class="px-btn ${i === 0 ? "active" : ""}" data-tab="${k}">${l}</button>`).join("")}
      </div>
      <div class="app-toolbar" style="padding:6px 8px">
        <input id="glQ" class="px-input" placeholder="Поиск среди 2 000 записей..." />
        <button type="button" class="px-btn accent" id="glRnd">🎲 Случайный</button>
        <span id="glInfo" class="game-stat"></span>
      </div>
      <div id="glGrid" class="feat-grid"></div>
      <div class="app-toolbar" style="justify-content:center;border-top:2px solid var(--shadow-px);border-bottom:none">
        <button type="button" class="px-btn" id="glPrev">← Назад</button>
        <span id="glPg" class="game-stat" style="flex:0">1/40</span>
        <button type="button" class="px-btn" id="glNext">Вперёд →</button>
      </div>`;

      const qEl = body.querySelector("#glQ"), grid = body.querySelector("#glGrid");
      const runItem = (it) => {
        if (cur === "chords") { it.freqs.forEach(f => A.tone(f, 0.7, it.wave, 0.26)); OS.toast("♪ " + it.name, it.wave, "ok"); }
        else if (cur === "palettes") copyTxt(it.colors.join(", "), it.name);
        else if (cur === "quests") { OS.state.todos.push({ text: it.title + " (" + it.reward + ")", done: false }); OS.save(); A.sfx.coin(); OS.toast("В Дела!", it.title, "ok"); }
        else if (cur === "prompts") copyTxt(it.prompt, it.title);
        else { copyTxt(it.text, "Тост #" + it.id); A.sfx.clink(); }
      };

      const draw = () => {
        const list = G()[cur] || [];
        const q = qEl.value.trim().toLowerCase();
        const filtered = q ? list.filter(it => JSON.stringify(it).toLowerCase().includes(q)) : list;
        const pages = Math.max(1, Math.ceil(filtered.length / PER));
        page = Math.max(1, Math.min(pages, page));
        body.querySelector("#glInfo").textContent = `${filtered.length} шт.`;
        body.querySelector("#glPg").textContent = `${page}/${pages}`;
        grid.innerHTML = "";
        filtered.slice((page - 1) * PER, page * PER).forEach(it => {
          const c = document.createElement("button"); c.type = "button"; c.className = "feat-card";
          if (cur === "palettes") {
            c.innerHTML = `<div class="feat-name">${OS.esc(it.name)}</div><div style="display:flex;width:100%;height:24px;border:2px solid #070a17">${it.colors.map(h => `<span style="flex:1;background:${h}"></span>`).join("")}</div><div class="feat-desc" style="font-size:10px">${it.colors.join(" ")}</div>`;
          } else if (cur === "chords") {
            c.innerHTML = `<div class="feat-cat">${OS.esc(it.wave)}</div><div class="feat-name">♪ ${OS.esc(it.name)}</div><div class="feat-desc">Клик — сыграть</div>`;
          } else if (cur === "prompts") {
            c.innerHTML = `<div class="feat-cat">${OS.esc(it.cat)}</div><div class="feat-name">${OS.esc(it.title)}</div><div class="feat-desc">${OS.esc(it.prompt)}</div>`;
          } else if (cur === "quests") {
            c.innerHTML = `<div class="feat-cat">${OS.esc(it.cat)} • ${OS.esc(it.reward)}</div><div class="feat-name">${OS.esc(it.title)}</div><div class="feat-desc">Клик → в Дела</div>`;
          } else {
            c.innerHTML = `<div class="feat-cat">${OS.esc(it.cat)} #${it.id}</div><div class="feat-desc" style="color:var(--txt)">${OS.esc(it.text)}</div>`;
          }
          c.onclick = () => runItem(it);
          grid.appendChild(c);
        });
      };

      body.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
        cur = b.dataset.tab; page = 1; qEl.value = "";
        body.querySelectorAll("[data-tab]").forEach(x => x.classList.remove("active")); b.classList.add("active");
        draw();
      });
      qEl.oninput = () => { page = 1; draw(); };
      body.querySelector("#glPrev").onclick = () => { page--; draw(); };
      body.querySelector("#glNext").onclick = () => { page++; draw(); };
      body.querySelector("#glRnd").onclick = () => { const list = G()[cur]; runItem(list[Math.floor(Math.random() * list.length)]); };
      draw();
    }
  });
})();
