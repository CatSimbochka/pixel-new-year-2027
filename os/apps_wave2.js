/* ============================================================================
   os/apps_wave2.js — 5 More Brand-New Desktop Apps Housing 500 NEW Items!
   58. foodlab — Закуски и Напитки (100)
   59. riddles — Загадки (100)
   60. boost   — Комплименты и Заряд (100)
   61. avatars — Пиксель-Аватары (100)
   62. dreams  — Карта Желаний 2027 (100)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const W = () => window.NYWave2;
  const reg = (def) => OS.regApp(def);

  const loadSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || "[]")); } catch { return new Set(); } };
  const saveSet = (k, s) => { try { localStorage.setItem(k, JSON.stringify(Array.from(s))); } catch {} };

  function drawAvatar(av, size = 56) {
    const cv = document.createElement("canvas");
    cv.width = 16; cv.height = 16;
    cv.style.width = size + "px"; cv.style.height = size + "px";
    cv.className = "px-icon-canvas";
    const g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
    const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    p(0, 0, 16, 16, av.bg);
    p(1, 1, 14, 14, "rgba(255,255,255,0.06)");
    // Ears / Hat variations
    if (av.kind % 3 === 0) { p(3, 1, 3, 4, av.fg); p(10, 1, 3, 4, av.fg); }
    else if (av.kind % 3 === 1) { p(4, 1, 8, 3, "#d94350"); p(12, 1, 2, 2, "#fff"); }
    else { p(6, 0, 4, 3, av.accent); }
    // Head
    p(3, 4, 10, 9, av.fg);
    p(4, 5, 8, 7, av.fg);
    // Eyes
    p(5, 7, 2, 2, "#0d1328"); p(9, 7, 2, 2, "#0d1328");
    p(5, 7, 1, 1, "#fff"); p(9, 7, 1, 1, "#fff");
    // Nose / smile / scarf
    p(7, 9, 2, 1, av.accent);
    p(4, 12, 8, 2, av.accent);
    return cv;
  }

  // 58. Закуски и Напитки (100)
  reg({
    id: "foodlab", name: "Закуски (100)", icon: "foodlab", category: "Праздник",
    desc: "100 быстрых идей закусок, соусов, десертов, моктейлей и завтраков!", w: 620, h: 490,
    render(body) {
      const fav = loadSet("nyw2_food");
      const list = W().foodlab;
      const cats = ["all", ...new Set(list.map(x => x.cat))];
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="flRnd">🎲 Что приготовить?</button>
        <select id="flCat" class="px-select" style="max-width:140px">${cats.map(c => `<option value="${c}">${c === "all" ? "Все (100)" : c}</option>`).join("")}</select>
        <span id="flCnt" class="game-stat">Избранное: ${fav.size}</span>
      </div><div class="feat-grid" id="flGrid"></div>`;
      const draw = () => {
        const cat = body.querySelector("#flCat").value;
        const g = body.querySelector("#flGrid"); g.innerHTML = "";
        body.querySelector("#flCnt").textContent = `В планах: ${fav.size}/100`;
        list.filter(x => cat === "all" || x.cat === cat).forEach(x => {
          const b = document.createElement("button"); b.type = "button";
          b.className = "feat-card" + (fav.has(x.id) ? " used" : "");
          b.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)} • ${OS.esc(x.time)}</div><div class="feat-name">${OS.esc(x.name)}</div>`;
          b.onclick = () => { if (fav.has(x.id)) fav.delete(x.id); else { fav.add(x.id); A.sfx.tick(); } saveSet("nyw2_food", fav); draw(); };
          g.appendChild(b);
        });
      };
      body.querySelector("#flRnd").onclick = () => { const x = list[Math.floor(Math.random() * list.length)]; OS.toast(x.name, `${x.cat} • ${x.time}`, "ok"); };
      body.querySelector("#flCat").onchange = draw; draw();
    }
  });

  // 59. Загадки (100)
  reg({
    id: "riddles", name: "Загадки (100)", icon: "riddles", category: "Игры",
    desc: "100 зимних загадок и головоломок с кнопкой ответа!", w: 620, h: 490,
    render(body) {
      const solved = loadSet("nyw2_rid");
      const list = W().riddles;
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="rdRnd">🎲 Случайная</button><span id="rdCnt" class="game-stat">Разгадано: ${solved.size}/100</span></div>
        <div class="app-pad" style="gap:6px;overflow-y:auto" id="rdBox"></div>`;
      const draw = () => {
        body.querySelector("#rdCnt").textContent = `Разгадано: ${solved.size}/100`;
        const box = body.querySelector("#rdBox"); box.innerHTML = "";
        list.forEach((r, idx) => {
          const el = document.createElement("div"); el.className = "card-info";
          el.style.borderColor = solved.has(r.id) ? "var(--accent-mint)" : "var(--line-soft)";
          el.innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px"><span><b>#${idx + 1}</b> ${OS.esc(r.q)}</span><button type="button" class="px-btn-sm">${solved.has(r.id) ? OS.esc(r.a) : "Ответ"}</button></div>`;
          el.querySelector("button").onclick = () => { solved.add(r.id); saveSet("nyw2_rid", solved); A.sfx.coin(); draw(); };
          box.appendChild(el);
        });
      };
      body.querySelector("#rdRnd").onclick = () => { const r = list[Math.floor(Math.random() * list.length)]; OS.toast("Загадка", `${r.q} → (${r.a})`, "ok"); };
      draw();
    }
  });

  // 60. Комплименты и Заряд (100)
  reg({
    id: "boost", name: "Заряд Добра (100)", icon: "boost", category: "Уют",
    desc: "100 тёплых комплиментов, поддержки и мотивации на 2027 год!", w: 620, h: 490,
    render(body) {
      const list = W().boost;
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="btRnd">✨ Случайный заряд</button><span class="game-stat">Кликни, чтобы скопировать</span></div>
        <div class="feat-grid" id="btGrid"></div>`;
      const copy = (t) => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).catch(() => {}); OS.toast("Скопировано!", t, "ok"); A.sfx.magic(); };
      list.forEach(x => {
        const card = document.createElement("button"); card.type = "button"; card.className = "feat-card";
        card.innerHTML = `<div class="feat-cat">${OS.esc(x.cat)}</div><div class="feat-desc" style="color:var(--txt)">${OS.esc(x.text)}</div>`;
        card.onclick = () => copy(x.text);
        body.querySelector("#btGrid").appendChild(card);
      });
      body.querySelector("#btRnd").onclick = () => copy(list[Math.floor(Math.random() * list.length)].text);
    }
  });

  // 61. Пиксель-Аватары и Никнеймы (100)
  reg({
    id: "avatars", name: "Аватары (100)", icon: "avatars", category: "Творчество",
    desc: "100 пиксельных аватаров + новогодние ники! Клик — скачать PNG!", w: 680, h: 520,
    render(body) {
      const list = W().avatars;
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="avRnd">🎲 Случайный аватар</button><span class="game-stat">Клик = скачать PNG + копировать ник</span></div>
        <div class="feat-grid" id="avGrid"></div>`;
      const dl = (av) => {
        const big = drawAvatar(av, 128);
        const out = document.createElement("canvas"); out.width = 256; out.height = 256;
        const g = out.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(big, 0, 0, 256, 256);
        const a = document.createElement("a"); a.download = av.nick + ".png"; a.href = out.toDataURL("image/png"); a.click();
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(av.nick).catch(() => {});
        OS.toast("Готово!", `Ник: ${av.nick}`, "ok"); A.sfx.coin();
      };
      list.forEach(av => {
        const card = document.createElement("button"); card.type = "button"; card.className = "feat-card";
        card.style.alignItems = "center"; card.style.textAlign = "center";
        card.appendChild(drawAvatar(av, 52));
        const d = document.createElement("div");
        d.innerHTML = `<div class="feat-name">${OS.esc(av.nick)}</div><div class="feat-desc">${OS.esc(av.title)}</div>`;
        card.appendChild(d);
        card.onclick = () => dl(av);
        body.querySelector("#avGrid").appendChild(card);
      });
      body.querySelector("#avRnd").onclick = () => dl(list[Math.floor(Math.random() * list.length)]);
    }
  });

  // 62. Карта Желаний 2027 (100)
  reg({
    id: "dreams", name: "Карта Желаний (100)", icon: "dreams", category: "Праздник",
    desc: "100 больших и маленьких целей на 2027 год с трекером выполнения!", w: 620, h: 500,
    render(body) {
      const done = loadSet("nyw2_drm");
      const list = W().dreams;
      const cats = ["all", ...new Set(list.map(x => x.cat))];
      body.innerHTML = `<div class="app-toolbar"><select id="dmCat" class="px-select" style="max-width:150px">${cats.map(c => `<option value="${c}">${c === "all" ? "Все мечты (100)" : c}</option>`).join("")}</select><span id="dmCnt" class="game-stat">Сбылось: ${done.size}/100</span></div>
        <div style="padding:6px 12px 0"><div class="px-bar"><div id="dmBar" class="px-bar-fill" style="width:${done.size}%"></div></div></div>
        <div class="app-pad" style="gap:6px;overflow-y:auto" id="dmList"></div>`;
      const draw = () => {
        const cat = body.querySelector("#dmCat").value;
        body.querySelector("#dmCnt").textContent = `Сбылось: ${done.size}/100 (${done.size}%)`;
        body.querySelector("#dmBar").style.width = done.size + "%";
        const box = body.querySelector("#dmList"); box.innerHTML = "";
        list.filter(x => cat === "all" || x.cat === cat).forEach(x => {
          const ok = done.has(x.id);
          const row = document.createElement("div"); row.className = "todo-row" + (ok ? " done" : "");
          row.innerHTML = `<label style="cursor:pointer"><input type="checkbox" ${ok ? "checked" : ""}/> <span class="fg-e">[${OS.esc(x.cat)}]</span> ${OS.esc(x.title)}</label>`;
          row.querySelector("input").onchange = () => {
            if (done.has(x.id)) done.delete(x.id); else { done.add(x.id); A.sfx.coin(); }
            saveSet("nyw2_drm", done); draw();
          };
          box.appendChild(row);
        });
      };
      body.querySelector("#dmCat").onchange = draw; draw();
    }
  });
})();
