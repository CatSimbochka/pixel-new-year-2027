/* ============================================================================
   os/apps_studio_pro.js — 3 Pro Creative & Productivity Apps (#79..#81):
   79. Аниматор Спрайтов (animator) — 8-frame 16x16 editor + Onion Skin + Sheet PNG
   80. ASCII Студия (ascii_studio)  — live text-to-banner / box / frame builder
   81. Канбан 2027 (kanban)         — 3-column persistent board (ToDo/Doing/Done)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const reg = (def) => OS.regApp(def);

  // 79. Аниматор Спрайтов (8 кадров, onion skin, превью, экспорт sprite-sheet PNG!)
  reg({
    id: "animator", name: "Аниматор 16×16", icon: "animator", category: "Творчество",
    desc: "8-кадровый редактор пиксель-анимаций с Onion Skin и экспортом PNG!", w: 660, h: 520,
    render(body) {
      const N = 16, F = 8, PAL = ["#0d1328","#ffffff","#ffd84a","#ff5e6c","#4ef28f","#72e8ff","#ea80fc","#f29435","#70442f"];
      const frames = Array.from({ length: F }, () => Array.from({ length: N }, () => Array(N).fill("#0d1328")));
      let cur = 0, col = "#ffd84a", onion = true, playing = false, playIdx = 0, timer = null, down = false;

      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="anPlay">▶ Плей</button>
        <button class="px-btn active" id="anOn">Onion Skin</button>
        <button class="px-btn" id="anDup">Дубль кадра</button>
        <button class="px-btn" id="anClr">Очист.</button>
        <label class="px-label">FPS <input id="anFps" type="range" min="1" max="12" value="5" style="width:80px"/></label>
        <button class="px-btn accent" id="anExp">Спрайт-лист ↓</button>
      </div>
      <div class="app-toolbar" id="anFrames" style="padding:4px 8px"></div>
      <div class="paint-wrap">
        <div class="paint-pal" id="anPal"></div>
        <canvas id="anCv" width="288" height="288" class="paint-canvas"></canvas>
        <div style="text-align:center"><div class="app-hint">Превью</div><canvas id="anPrev" width="96" height="96" class="game-canvas-sm"></canvas></div>
      </div>`;

      const cv = body.querySelector("#anCv"), ctx = cv.getContext("2d");
      const pv = body.querySelector("#anPrev"), pctx = pv.getContext("2d");
      const sz = cv.width / N;

      const drawFrameBtns = () => {
        const box = body.querySelector("#anFrames"); box.innerHTML = "";
        for (let i = 0; i < F; i++) {
          const b = document.createElement("button"); b.className = "px-btn" + (i === cur ? " active" : ""); b.textContent = "К" + (i + 1);
          b.onclick = () => { cur = i; drawFrameBtns(); draw(); };
          box.appendChild(b);
        }
      };

      const draw = () => {
        ctx.fillStyle = "#0d1328"; ctx.fillRect(0, 0, cv.width, cv.height);
        if (onion && cur > 0) {
          ctx.globalAlpha = 0.28;
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            const c = frames[cur - 1][y][x]; if (c !== "#0d1328") { ctx.fillStyle = c; ctx.fillRect(x * sz, y * sz, sz, sz); }
          }
          ctx.globalAlpha = 1;
        }
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          ctx.fillStyle = frames[cur][y][x]; ctx.fillRect(x * sz, y * sz, sz, sz);
        }
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(i * sz, 0); ctx.lineTo(i * sz, cv.height); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * sz); ctx.lineTo(cv.width, i * sz); ctx.stroke(); }
        // Preview
        const pf = playing ? playIdx : cur;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { pctx.fillStyle = frames[pf][y][x]; pctx.fillRect(x * 6, y * 6, 6, 6); }
      };

      const paintAt = (e) => {
        const r = cv.getBoundingClientRect();
        const x = Math.floor(((e.clientX - r.left) / r.width) * N), y = Math.floor(((e.clientY - r.top) / r.height) * N);
        if (x >= 0 && y >= 0 && x < N && y < N) { frames[cur][y][x] = col; draw(); }
      };
      cv.onpointerdown = (e) => { down = true; paintAt(e); };
      cv.onpointermove = (e) => { if (down) paintAt(e); };
      const up = () => { down = false; };
      window.addEventListener("pointerup", up);

      PAL.forEach(c => {
        const sw = document.createElement("button"); sw.type = "button"; sw.className = "pal-sw" + (c === col ? " sel" : ""); sw.style.background = c;
        sw.onclick = () => { col = c; body.querySelectorAll(".pal-sw").forEach(s => s.classList.remove("sel")); sw.classList.add("sel"); };
        body.querySelector("#anPal").appendChild(sw);
      });
      body.querySelector("#anOn").onclick = (e) => { onion = !onion; e.target.classList.toggle("active", onion); draw(); };
      body.querySelector("#anDup").onclick = () => { if (cur < F - 1) { frames[cur + 1] = frames[cur].map(r => r.slice()); cur++; drawFrameBtns(); draw(); } };
      body.querySelector("#anClr").onclick = () => { frames[cur] = Array.from({ length: N }, () => Array(N).fill("#0d1328")); draw(); };
      body.querySelector("#anPlay").onclick = (e) => {
        playing = !playing; e.target.textContent = playing ? "■ Стоп" : "▶ Плей";
        clearInterval(timer);
        if (playing) timer = setInterval(() => { playIdx = (playIdx + 1) % F; draw(); }, Math.round(1000 / Number(body.querySelector("#anFps").value)));
      };
      body.querySelector("#anExp").onclick = () => {
        const sheet = document.createElement("canvas"); sheet.width = N * F * 4; sheet.height = N * 4;
        const g = sheet.getContext("2d"); g.imageSmoothingEnabled = false;
        for (let f = 0; f < F; f++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          g.fillStyle = frames[f][y][x]; g.fillRect((f * N + x) * 4, y * 4, 4, 4);
        }
        const a = document.createElement("a"); a.download = "sprite-sheet-2027.png"; a.href = sheet.toDataURL("image/png"); a.click();
        OS.toast("Экспортировано!", "sprite-sheet-2027.png", "ok");
      };
      drawFrameBtns(); draw();
      return () => { clearInterval(timer); window.removeEventListener("pointerup", up); };
    }
  });

  // 80. ASCII Студия
  reg({
    id: "ascii_studio", name: "ASCII Студия", icon: "ascii_studio", category: "Творчество",
    desc: "Делай красивые текстовые рамки, баннеры и подписи для Telegram!", w: 560, h: 420,
    render(body) {
      body.innerHTML = `<div class="app-form-row">
        <input id="asIn" class="px-input" value="С Новым 2027 годом!" />
        <select id="asSt" class="px-select" style="max-width:140px">
          <option value="double">╔═══╗ Двойная</option>
          <option value="stars">★ Звёзды</option>
          <option value="snow">❄ Снежинки</option>
          <option value="box">┌───┐ Простая</option>
          <option value="wave">≈≈≈ Волны</option>
        </select>
        <button class="px-btn accent" id="asCp">Копировать</button>
      </div><div class="app-pad"><pre id="asOut" class="card-info" style="font-family:var(--font-mono);white-space:pre;overflow:auto"></pre></div>`;
      const draw = () => {
        const t = body.querySelector("#asIn").value || "2027";
        const st = body.querySelector("#asSt").value;
        const w = t.length + 4;
        let out = "";
        if (st === "double") out = `╔${"═".repeat(w)}╗\n║  ${t}  ║\n╚${"═".repeat(w)}╝`;
        else if (st === "box") out = `┌${"─".repeat(w)}┐\n│  ${t}  │\n└${"─".repeat(w)}┘`;
        else if (st === "stars") out = `${"★ ".repeat(Math.ceil(w / 2))}\n★  ${t}  ★\n${"★ ".repeat(Math.ceil(w / 2))}`;
        else if (st === "snow") out = `${"❄ ".repeat(Math.ceil(w / 2))}\n❄  ${t}  ❄\n${"❄ ".repeat(Math.ceil(w / 2))}`;
        else out = `${"≈".repeat(w + 2)}\n  ${t}\n${"≈".repeat(w + 2)}`;
        body.querySelector("#asOut").textContent = out;
      };
      body.querySelector("#asIn").oninput = draw; body.querySelector("#asSt").onchange = draw;
      body.querySelector("#asCp").onclick = () => {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(body.querySelector("#asOut").textContent).catch(() => {});
        OS.toast("ASCII скопирован!"); A.sfx.tick();
      };
      draw();
    }
  });

  // 81. Канбан 2027
  reg({
    id: "kanban", name: "Канбан 2027", icon: "kanban", category: "Утилиты",
    desc: "Доска задач на 3 колонки: Сделать → В работе → Готово!", w: 690, h: 460,
    render(body) {
      const KEY = "ny_kanban_v1";
      let data = { todo: ["Нарядить ёлку","Купить подарки"], doing: ["Доделать проект"], done: ["Улыбнуться 2027!"] };
      try { const raw = localStorage.getItem(KEY); if (raw) data = JSON.parse(raw); } catch {}
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };

      const draw = () => {
        body.innerHTML = `<div class="app-form-row"><input id="kbIn" class="px-input" placeholder="Новая карточка..."/><button class="px-btn accent" id="kbAdd">+ В «Сделать»</button></div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:8px;flex:1;overflow:auto">
            ${[["todo","Сделать"],["doing","В работе"],["done","Готово"]].map(([k, lbl]) => `
              <div class="card-info" style="display:flex;flex-direction:column;gap:6px">
                <b class="fg-e">${lbl} (${data[k].length})</b>
                ${data[k].map((t, i) => `<div class="todo-row" style="flex-direction:column;align-items:stretch;gap:4px">
                  <span>${OS.esc(t)}</span>
                  <div style="display:flex;gap:4px">
                    ${k !== "todo" ? `<button class="px-btn-sm" data-mv="${k}:${i}:-1">←</button>` : ""}
                    ${k !== "done" ? `<button class="px-btn-sm" data-mv="${k}:${i}:1">→</button>` : ""}
                    <button class="px-btn-sm" data-del="${k}:${i}" style="margin-left:auto">×</button>
                  </div></div>`).join("")}
              </div>`).join("")}
          </div>`;
        const cols = ["todo", "doing", "done"];
        body.querySelector("#kbAdd").onclick = () => { const v = body.querySelector("#kbIn").value.trim(); if (v) { data.todo.push(v); save(); draw(); } };
        body.querySelectorAll("[data-mv]").forEach(b => b.onclick = () => {
          const [k, idx, dir] = b.dataset.mv.split(":"); const next = cols[cols.indexOf(k) + Number(dir)];
          const [item] = data[k].splice(Number(idx), 1); data[next].push(item); save(); A.sfx.tick(); draw();
        });
        body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
          const [k, idx] = b.dataset.del.split(":"); data[k].splice(Number(idx), 1); save(); draw();
        });
      };
      draw();
    }
  });
})();
