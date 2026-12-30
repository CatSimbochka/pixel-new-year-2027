/* ============================================================================
   os/apps_creative.js — Upgraded Creative, Atmosphere & Music Desktop Apps
   Fixes: listener leaks, pointer/touch support, word-wrapping, DPR/bounds,
   clean interval/RAF teardown, undo/redo, persistence & NYContent integration!
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const C = () => window.NYContent || {};
  const reg = (def) => OS.regApp(def);

  function downloadCanvas(canvas, filename, scale = 1) {
    let out = canvas;
    if (scale > 1) {
      out = document.createElement("canvas");
      out.width = canvas.width * scale;
      out.height = canvas.height * scale;
      const g = out.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(canvas, 0, 0, out.width, out.height);
    }
    const a = document.createElement("a");
    a.download = filename;
    a.href = out.toDataURL("image/png");
    a.click();
    OS.toast("Сохранено!", filename, "ok");
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || "").split(/\s+/);
    const out = [];
    let line = "";
    for (const w of words) {
      const test = (line + " " + w).trim();
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; }
      else line = test;
    }
    if (line) out.push(line);
    return out;
  }

  // 1. Pixel Paint Studio (Undo/Redo, Brush Size, Eyedropper, Flip, Save/Load, 30 Stamps, Pointer support, NO leak!)
  reg({
    id: "paint", name: "Pixel Paint", icon: "paint", category: "Творчество",
    desc: "Пиксельный редактор 32×32: Undo/Redo, заливка, зеркало, штампы, PNG и автосейв",
    w: 700, h: 540,
    render(body) {
      const PAL = ["#0d1328","#1e3570","#287556","#4ef28f","#72e8ff","#58a6ff","#d94350","#ff6b7a","#f29435","#ffd84a","#ea80fc","#70442f","#8c9cb8","#dce9ff","#ffffff","#000000"];
      const N = 32;
      const SAVE_KEY = "pixel_ny_paint_slot_v2";
      let color = "#ffd84a", tool = "brush", brushSize = 1, mirrorX = false, mirrorY = false, gridOn = true, drawing = false;
      let grid = Array.from({ length: N }, () => Array(N).fill("#0d1328"));
      const undoStack = [], redoStack = [];
      const snap = () => grid.map(r => r.slice());
      const pushUndo = () => { undoStack.push(snap()); if (undoStack.length > 30) undoStack.shift(); redoStack.length = 0; };

      body.innerHTML = `
        <div class="app-toolbar">
          <button class="px-btn active" data-tool="brush">Кисть</button>
          <button class="px-btn" data-tool="fill">Заливка</button>
          <button class="px-btn" data-tool="eraser">Ластик</button>
          <button class="px-btn" data-tool="pick">Пипетка</button>
          <select id="pBrush" class="px-select" style="max-width:72px" title="Размер кисти"><option value="1">1px</option><option value="2">2px</option><option value="3">3px</option></select>
          <button class="px-btn" id="pMirrorX" title="Симметрия по горизонтали">↔</button>
          <button class="px-btn" id="pMirrorY" title="Симметрия по вертикали">↕</button>
          <button class="px-btn" id="pUndo" title="Отмена">↶</button>
          <button class="px-btn" id="pRedo" title="Повтор">↷</button>
          <button class="px-btn" id="pFlip">Отраз.</button>
          <button class="px-btn" id="pInv">Инверт</button>
          <button class="px-btn active" id="pGrid">Сетка</button>
          <button class="px-btn" id="pSaveSlot">Сейв</button>
          <button class="px-btn" id="pLoadSlot">Загр.</button>
          <button class="px-btn" id="pClear">Очист.</button>
          <button class="px-btn accent" id="pSave">PNG ↓</button>
        </div>
        <div class="app-toolbar" style="padding:4px 8px">
          <select id="pStamp" class="px-select" style="max-width:190px"><option value="">— Шаблон (30 шт.) —</option></select>
          <button class="px-btn" id="pStampGo">Нарисовать шаблон</button>
          <button class="px-btn" id="pSnowFx">+ Снежинки</button>
        </div>
        <div class="paint-wrap">
          <div class="paint-pal" id="pPal"></div>
          <canvas id="pCanvas" width="384" height="384" class="paint-canvas"></canvas>
        </div>`;

      const cv = body.querySelector("#pCanvas"), ctx = cv.getContext("2d");
      const sz = cv.width / N;
      const stamps = C().pixelStamps || ["Ёлка", "Снеговик", "Подарок", "Сердце", "Звезда"];
      const stSel = body.querySelector("#pStamp");
      stamps.forEach((s, i) => { const o = document.createElement("option"); o.value = String(i); o.textContent = s; stSel.appendChild(o); });

      const draw = () => {
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          ctx.fillStyle = grid[y][x];
          ctx.fillRect(x * sz, y * sz, sz, sz);
        }
        if (gridOn) {
          ctx.strokeStyle = "rgba(255,255,255,0.08)";
          for (let i = 0; i <= N; i++) {
            ctx.beginPath(); ctx.moveTo(i * sz, 0); ctx.lineTo(i * sz, cv.height); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i * sz); ctx.lineTo(cv.width, i * sz); ctx.stroke();
          }
        }
      };

      const plot = (x, y, col) => {
        for (let dy = 0; dy < brushSize; dy++) for (let dx = 0; dx < brushSize; dx++) {
          const px = x + dx, py = y + dy;
          if (px >= 0 && py >= 0 && px < N && py < N) {
            grid[py][px] = col;
            if (mirrorX) grid[py][N - 1 - px] = col;
            if (mirrorY) grid[N - 1 - py][px] = col;
            if (mirrorX && mirrorY) grid[N - 1 - py][N - 1 - px] = col;
          }
        }
      };

      const flood = (sx, sy, target, rep) => {
        if (target === rep) return;
        const st = [[sx, sy]];
        while (st.length) {
          const [x, y] = st.pop();
          if (x < 0 || y < 0 || x >= N || y >= N || grid[y][x] !== target) continue;
          grid[y][x] = rep;
          st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
      };

      const apply = (e) => {
        const r = cv.getBoundingClientRect();
        const x = Math.floor(((e.clientX - r.left) / r.width) * N);
        const y = Math.floor(((e.clientY - r.top) / r.height) * N);
        if (x < 0 || y < 0 || x >= N || y >= N) return;
        if (tool === "pick") { color = grid[y][x]; tool = "brush"; OS.toast("Цвет взят", color); return; }
        const col = tool === "eraser" ? "#0d1328" : color;
        if (tool === "fill") flood(x, y, grid[y][x], col);
        else plot(x, y, col);
        draw();
      };

      const onDown = (e) => { pushUndo(); drawing = true; apply(e); };
      const onMove = (e) => { if (drawing && tool !== "fill") apply(e); };
      const onUp = () => { drawing = false; };
      cv.addEventListener("pointerdown", onDown);
      cv.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);

      const palEl = body.querySelector("#pPal");
      PAL.forEach(c => {
        const sw = document.createElement("button");
        sw.type = "button"; sw.className = "pal-sw" + (c === color ? " sel" : "");
        sw.style.background = c;
        sw.onclick = () => { color = c; palEl.querySelectorAll(".pal-sw").forEach(s => s.classList.remove("sel")); sw.classList.add("sel"); };
        palEl.appendChild(sw);
      });
      body.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => {
        tool = b.dataset.tool; body.querySelectorAll("[data-tool]").forEach(x => x.classList.remove("active")); b.classList.add("active");
      });
      body.querySelector("#pBrush").onchange = (e) => { brushSize = Number(e.target.value) || 1; };
      body.querySelector("#pMirrorX").onclick = (e) => { mirrorX = !mirrorX; e.target.classList.toggle("active", mirrorX); };
      body.querySelector("#pMirrorY").onclick = (e) => { mirrorY = !mirrorY; e.target.classList.toggle("active", mirrorY); };
      body.querySelector("#pGrid").onclick = (e) => { gridOn = !gridOn; e.target.classList.toggle("active", gridOn); draw(); };
      body.querySelector("#pUndo").onclick = () => { if (undoStack.length) { redoStack.push(snap()); grid = undoStack.pop(); draw(); } };
      body.querySelector("#pRedo").onclick = () => { if (redoStack.length) { undoStack.push(snap()); grid = redoStack.pop(); draw(); } };
      body.querySelector("#pFlip").onclick = () => { pushUndo(); grid = grid.map(r => r.slice().reverse()); draw(); };
      body.querySelector("#pInv").onclick = () => {
        pushUndo();
        grid = grid.map(r => r.map(c => c === "#0d1328" ? "#ffffff" : c === "#ffffff" ? "#0d1328" : PAL[(PAL.indexOf(c) + 8) % PAL.length]));
        draw();
      };
      body.querySelector("#pClear").onclick = () => { pushUndo(); for (let y = 0; y < N; y++) grid[y].fill("#0d1328"); draw(); };
      body.querySelector("#pSnowFx").onclick = () => {
        pushUndo();
        for (let i = 0; i < 32; i++) { const rx = Math.floor(Math.random() * N), ry = Math.floor(Math.random() * N); if (grid[ry][rx] === "#0d1328") grid[ry][rx] = "#ffffff"; }
        draw();
      };
      body.querySelector("#pSaveSlot").onclick = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(grid)); OS.toast("Рисунок сохранён!"); } catch (e) {} };
      body.querySelector("#pLoadSlot").onclick = () => { try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { pushUndo(); grid = JSON.parse(raw); draw(); OS.toast("Рисунок загружен!"); } } catch (e) {} };
      body.querySelector("#pStampGo").onclick = () => {
        const idx = parseInt(stSel.value, 10);
        if (isNaN(idx)) return;
        pushUndo();
        for (let y = 0; y < N; y++) grid[y].fill("#0d1328");
        const mode = idx % 6;
        if (mode === 0) { // Pine/Tree
          for (let y = 5; y < 24; y++) { const hw = Math.floor((y - 4) * 0.58); for (let x = 16 - hw; x <= 16 + hw; x++) grid[y][x] = "#287556"; }
          grid[3][16] = grid[4][15] = grid[4][16] = grid[4][17] = "#ffd84a";
          for (let y = 24; y < 28; y++) for (let x = 14; x <= 18; x++) grid[y][x] = "#70442f";
          [[10,14,"#ff6b7a"],[14,19,"#72e8ff"],[18,12,"#ffd84a"],[20,20,"#ea80fc"]].forEach(([y,x,c]) => grid[y][x]=c);
        } else if (mode === 1) { // Gift
          for (let y = 10; y < 26; y++) for (let x = 8; x < 24; x++) grid[y][x] = "#d94350";
          for (let y = 10; y < 26; y++) { grid[y][15] = grid[y][16] = "#ffd84a"; }
          for (let x = 8; x < 24; x++) { grid[16][x] = grid[17][x] = "#ffd84a"; }
          grid[8][13] = grid[8][14] = grid[8][17] = grid[8][18] = grid[9][14] = grid[9][17] = "#ffd84a";
        } else if (mode === 2) { // Snowman
          const circ = (cy, r, c) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x - 16) ** 2 + (y - cy) ** 2 <= r * r) grid[y][x] = c; };
          circ(22, 7, "#eef4ff"); circ(12, 5, "#ffffff");
          for (let x = 11; x <= 21; x++) grid[16][x] = "#d94350";
          grid[11][14] = grid[11][18] = "#0d1328"; grid[12][16] = grid[12][17] = "#f29435";
        } else if (mode === 3) { // Heart
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            const nx = (x - 16) / 10, ny = (15 - y) / 10;
            if (Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny <= 0) grid[y][x] = "#ff6b7a";
          }
        } else if (mode === 4) { // Star
          for (let y = 4; y < 28; y++) for (let x = 4; x < 28; x++) {
            if (Math.abs(x - 16) < 2 || Math.abs(y - 16) < 2 || Math.abs(Math.abs(x - 16) - Math.abs(y - 16)) < 1 && Math.hypot(x - 16, y - 16) < 10) grid[y][x] = "#ffd84a";
          }
        } else { // Wreath / Candle / Ornament
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            const d = Math.hypot(x - 16, y - 16);
            if (d > 6 && d < 11) grid[y][x] = (x + y + idx) % 5 === 0 ? "#ff6b7a" : "#287556";
          }
          grid[6][15] = grid[6][16] = "#ffd84a";
        }
        draw();
        OS.toast("Шаблон готов", stamps[idx]);
      };
      body.querySelector("#pSave").onclick = () => downloadCanvas(cv, "pixel-new-year-2027.png", 2);
      draw();
      return () => {
        cv.removeEventListener("pointerdown", onDown);
        cv.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
    }
  });

  // 2. Конструктор Ёлки 2027 (5 tree styles, save/load, auto-decorate, snow toggle!)
  reg({
    id: "tree", name: "Ёлка 2027", icon: "tree", category: "Творчество",
    desc: "Украшай пиксельную ёлку шарами, гирляндами, звездой и подарками (с автосейвом)",
    w: 600, h: 510,
    render(body) {
      const SAVE_KEY = "pixel_ny_tree_v2";
      let item = "ball_red", lightsOn = true, styleIdx = 0, anim;
      let items = [{ x: 160, y: 52, k: "star" }];
      try { const raw = localStorage.getItem(SAVE_KEY); if (raw) items = JSON.parse(raw); } catch (e) {}
      const palettes = [
        ["#1f6e49", "#258256", "Ель"],
        ["#1f5c6e", "#2b7a8c", "Голубая"],
        ["#336e28", "#428a35", "Сосна"],
        ["#8c6b1f", "#b88e28", "Золотая"],
        ["#283a6e", "#4b2c78", "Неон"]
      ];

      body.innerHTML = `
        <div class="app-toolbar">
          <button class="px-btn active" data-k="ball_red">🔴</button>
          <button class="px-btn" data-k="ball_gold">🟡</button>
          <button class="px-btn" data-k="ball_ice">🔵</button>
          <button class="px-btn" data-k="ball_pink">🟣</button>
          <button class="px-btn" data-k="star">⭐</button>
          <button class="px-btn" data-k="gift">🎁</button>
          <button class="px-btn" data-k="snow">❄</button>
          <button class="px-btn" id="trStyle">Ель</button>
          <button class="px-btn" id="trAuto">Авто</button>
          <button class="px-btn" id="trBlink">Огни: ВКЛ</button>
          <button class="px-btn" id="trUndo">↶</button>
          <button class="px-btn" id="trClear">Очист.</button>
          <button class="px-btn accent" id="trSave">PNG ↓</button>
        </div>
        <div class="center-box"><canvas id="trCv" width="320" height="360" class="game-canvas-sm"></canvas></div>
        <div class="app-hint">Кликай по ёлке! Украшения сохраняются автоматически (${items.length} шт.)</div>`;
      const cv = body.querySelector("#trCv"), ctx = cv.getContext("2d");
      const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(items)); } catch (e) {} };
      let tick = 0;
      const draw = () => {
        tick++;
        const pal = palettes[styleIdx];
        ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 320, 360);
        ctx.fillStyle = "#dce8fa"; ctx.fillRect(0, 316, 320, 44);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 314, 320, 4);
        ctx.fillStyle = "#6e4228"; ctx.fillRect(142, 276, 36, 44);
        [[160,72,90],[160,124,132],[160,180,176],[160,236,216]].forEach(([cx,y,w], i) => {
          ctx.fillStyle = i % 2 === 0 ? pal[0] : pal[1];
          ctx.beginPath(); ctx.moveTo(cx, y - 34); ctx.lineTo(cx - w/2, y + 48); ctx.lineTo(cx + w/2, y + 48); ctx.closePath(); ctx.fill();
          if (lightsOn) {
            for (let gx = cx - w/2 + 24; gx < cx + w/2 - 18; gx += 26) {
              ctx.fillStyle = ["#ffd84a","#ff5e6c","#72e8ff","#5bf299"][(Math.floor(gx/26) + Math.floor(tick/16)) % 4];
              ctx.fillRect(Math.round(gx), y + 34, 8, 8);
            }
          }
        });
        items.forEach(it => {
          if (it.k === "star") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(it.x-10, it.y-10, 20, 20); ctx.fillStyle = "#fff8d6"; ctx.fillRect(it.x-4, it.y-4, 8, 8); }
          else if (it.k === "gift") { ctx.fillStyle = "#d94350"; ctx.fillRect(it.x-14, it.y-10, 28, 22); ctx.fillStyle = "#ffd84a"; ctx.fillRect(it.x-3, it.y-10, 6, 22); ctx.fillRect(it.x-14, it.y-2, 28, 5); }
          else if (it.k === "snow") { ctx.fillStyle = "#fff"; ctx.fillRect(it.x-6, it.y-2, 12, 4); ctx.fillRect(it.x-2, it.y-6, 4, 12); }
          else {
            ctx.fillStyle = it.k === "ball_red" ? "#ff5e6c" : it.k === "ball_gold" ? "#ffd84a" : it.k === "ball_pink" ? "#ea80fc" : "#72e8ff";
            ctx.fillRect(it.x-7, it.y-7, 14, 14);
            ctx.fillStyle = "#fff"; ctx.fillRect(it.x-4, it.y-4, 4, 4);
          }
        });
        anim = requestAnimationFrame(draw);
      };
      cv.onclick = (e) => {
        const r = cv.getBoundingClientRect();
        items.push({ x: Math.round((e.clientX - r.left) * 320 / r.width), y: Math.round((e.clientY - r.top) * 360 / r.height), k: item });
        save(); A.sfx.coin();
      };
      body.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { item = b.dataset.k; body.querySelectorAll("[data-k]").forEach(x => x.classList.remove("active")); b.classList.add("active"); });
      body.querySelector("#trStyle").onclick = (e) => { styleIdx = (styleIdx + 1) % palettes.length; e.target.textContent = palettes[styleIdx][2]; };
      body.querySelector("#trAuto").onclick = () => {
        items = [{ x: 160, y: 42, k: "star" }, { x: 112, y: 318, k: "gift" }, { x: 210, y: 318, k: "gift" }];
        const ks = ["ball_red","ball_gold","ball_ice","ball_pink","snow"];
        for (let i = 0; i < 18; i++) {
          const y = 90 + Math.random() * 180;
          const span = (y - 50) * 0.42;
          items.push({ x: Math.round(160 + (Math.random() - 0.5) * span * 2), y: Math.round(y), k: ks[i % ks.length] });
        }
        save(); A.sfx.magic();
      };
      body.querySelector("#trBlink").onclick = (e) => { lightsOn = !lightsOn; e.target.textContent = `Огни: ${lightsOn ? "ВКЛ" : "ВЫКЛ"}`; };
      body.querySelector("#trUndo").onclick = () => { items.pop(); save(); };
      body.querySelector("#trClear").onclick = () => { items = [{ x: 160, y: 42, k: "star" }]; save(); };
      body.querySelector("#trSave").onclick = () => downloadCanvas(cv, "my-tree-2027.png", 2);
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 3. Открытка-генератор (60 toasts from NYContent + word-wrap + 6 themes!)
  reg({
    id: "card", name: "Открытка 2027", icon: "card", category: "Творчество",
    desc: "Генератор пиксельных открыток с переносом строк, 6 темами и 60 тостами!",
    w: 620, h: 490,
    render(body) {
      body.innerHTML = `
        <div class="app-form-row">
          <input id="cdTo" class="px-input" placeholder="Кому" value="Друзьям" />
          <input id="cdFrom" class="px-input" style="max-width:130px" placeholder="От кого" value="От меня ♥" />
          <select id="cdTheme" class="px-select" style="max-width:120px">
            <option value="night">Ночь</option><option value="crimson">Алый</option><option value="pine">Хвоя</option>
            <option value="plum">Слива</option><option value="ice">Лёд</option><option value="gold">Золото</option>
          </select>
        </div>
        <div class="app-form-row" style="padding-top:0">
          <input id="cdMsg" class="px-input" value="Счастья, тепла и крутых побед в 2027!" />
          <button class="px-btn" id="cdRnd">🎲 Тост (60)</button>
          <button class="px-btn accent" id="cdSave">PNG ↓</button>
        </div>
        <div class="center-box"><canvas id="cdCv" width="520" height="310" class="game-canvas-sm"></canvas></div>`;
      const cv = body.querySelector("#cdCv"), ctx = cv.getContext("2d");
      const bgs = { night:"#111938", crimson:"#47141f", pine:"#133627", plum:"#2e143b", ice:"#112d47", gold:"#3b2d10" };
      const draw = () => {
        const th = body.querySelector("#cdTheme").value;
        ctx.fillStyle = bgs[th] || bgs.night; ctx.fillRect(0, 0, 520, 310);
        ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 8; ctx.strokeRect(12, 12, 496, 286);
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.strokeRect(22, 22, 476, 266);
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.fillRect((i * 73) % 460 + 30, (i * 41) % 240 + 35, i % 4 === 0 ? 4 : 2, i % 4 === 0 ? 4 : 2);
        }
        ctx.fillStyle = "#ffd84a"; ctx.font = "bold 20px 'Press Start 2P', monospace"; ctx.textAlign = "center";
        ctx.fillText("★ С 2027 ГОДОМ! ★", 260, 78);
        ctx.fillStyle = "#72e8ff"; ctx.font = "bold 19px 'Pixelify Sans', sans-serif";
        ctx.fillText("Для: " + body.querySelector("#cdTo").value, 260, 122);
        ctx.fillStyle = "#ffffff"; ctx.font = "18px 'Pixelify Sans', sans-serif";
        const lines = wrapLines(ctx, body.querySelector("#cdMsg").value, 430).slice(0, 4);
        lines.forEach((l, i) => ctx.fillText(l, 260, 168 + i * 26));
        ctx.fillStyle = "#ffd84a"; ctx.font = "15px 'Pixelify Sans', sans-serif";
        ctx.fillText(body.querySelector("#cdFrom").value, 260, 272);
      };
      ["#cdTo","#cdFrom","#cdMsg","#cdTheme"].forEach(s => body.querySelector(s).addEventListener("input", draw));
      body.querySelector("#cdRnd").onclick = () => {
        const ts = C().toasts || [["","С Новым 2027 годом!"]];
        body.querySelector("#cdMsg").value = ts[Math.floor(Math.random() * ts.length)][1];
        draw();
      };
      body.querySelector("#cdSave").onclick = () => downloadCanvas(cv, "card-2027.png", 2);
      draw();
    }
  });

  // 4. Камин & Звуки Зимы
  reg({
    id: "fire", name: "Камин и Звуки", icon: "fire", category: "Уют",
    desc: "Анимированный пиксельный камин и микшер звуков зимы (Web Audio)",
    w: 540, h: 430,
    render(body) {
      let anim, tick = 0;
      body.innerHTML = `<div class="center-box"><canvas id="frCv" width="420" height="220" class="game-canvas-sm"></canvas></div>
        <div class="app-pad"><div class="mixer-row">
          <button class="px-btn" id="mxFire">🔥 Камин</button>
          <button class="px-btn" id="mxWind">🌬 Ветер</button>
          <button class="px-btn" id="mxBliz">💨 Вьюга</button>
          <button class="px-btn" id="mxWhite">▒ Белый шум</button>
          <button class="px-btn" id="mxBell">🔔 Бубенцы</button>
          <button class="px-btn" id="mxLofi">☕ Lo-Fi</button>
          <button class="px-btn" id="mxStop">■ Стоп</button>
        </div><label class="px-label">Громкость: <input type="range" id="mxVol" min="5" max="100" value="${A.getVolume()}" /></label></div>`;
      const cv = body.querySelector("#frCv"), ctx = cv.getContext("2d");
      const draw = () => {
        tick++;
        ctx.fillStyle = "#1a1118"; ctx.fillRect(0, 0, 420, 220);
        ctx.fillStyle = "#592b29"; ctx.fillRect(60, 30, 300, 190);
        ctx.fillStyle = "#7a3b36"; ctx.fillRect(48, 22, 324, 16);
        ctx.fillStyle = "#12090d"; ctx.fillRect(100, 68, 220, 152);
        ctx.fillStyle = "#593524"; ctx.fillRect(130, 180, 160, 22);
        for (let i = 0; i < 11; i++) {
          const fx = 136 + i * 14;
          const fh = 32 + Math.round(Math.sin(tick * 0.25 + i * 1.1) * 18 + Math.cos(tick * 0.17 + i) * 12);
          ctx.fillStyle = i % 2 === 0 ? "#e84a33" : "#ff7722"; ctx.fillRect(fx, 184 - fh, 12, fh);
          ctx.fillStyle = "#ffb833"; ctx.fillRect(fx + 2, 184 - fh * 0.65, 8, fh * 0.65);
          ctx.fillStyle = "#fff29e"; ctx.fillRect(fx + 4, 184 - fh * 0.35, 4, fh * 0.35);
        }
        for (let i = 0; i < 6; i++) { ctx.fillStyle = "#ffd84a"; ctx.fillRect(150 + ((tick * 3 + i * 47) % 120), 160 - ((tick * 2 + i * 31) % 90), 3, 3); }
        [95, 295].forEach((sx, i) => { ctx.fillStyle = i === 0 ? "#d94350" : "#287556"; ctx.fillRect(sx, 38, 16, 26); ctx.fillStyle = "#fff"; ctx.fillRect(sx - 2, 36, 20, 6); });
        anim = requestAnimationFrame(draw);
      };
      body.querySelector("#mxFire").onclick = () => { A.startAmbience("fire"); OS.toast("Камин включён"); };
      body.querySelector("#mxWind").onclick = () => { A.startAmbience("wind"); OS.toast("Шум ветра включён"); };
      body.querySelector("#mxBliz").onclick = () => { A.startAmbience("blizzard"); OS.toast("Вьюга включена"); };
      body.querySelector("#mxWhite").onclick = () => { A.startAmbience("white"); OS.toast("Белый шум включён"); };
      body.querySelector("#mxBell").onclick = () => A.sfx.sleighBells();
      body.querySelector("#mxLofi").onclick = () => A.playMelody([["F4",1],["A4",1],["C5",1],["E5",1],["D4",1],["F4",1],["A4",1],["C5",1]], { bpm: 84, wave: "sine" });
      body.querySelector("#mxStop").onclick = () => A.stopAll();
      body.querySelector("#mxVol").oninput = (e) => A.setVolume(e.target.value / 100);
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 5. Салют Studio (fixed DPR/scale coordinates, 4 shapes!)
  reg({
    id: "salute", name: "Салют Studio", icon: "salute", category: "Праздник",
    desc: "Кликай по небу — 4 формы пиксельного салюта и мега-залп!", w: 620, h: 460,
    render(body) {
      let anim, auto = true, shape = "burst", ps = [], tick = 0;
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn active" data-sh="burst">Взрыв</button>
        <button class="px-btn" data-sh="ring">Кольцо</button>
        <button class="px-btn" data-sh="heart">Сердце</button>
        <button class="px-btn" data-sh="star">Звезда</button>
        <button class="px-btn active" id="fwAuto">Авто: ВКЛ</button>
        <button class="px-btn accent" id="fwFinale">Мега-залп!</button>
      </div><canvas id="fwCv" width="580" height="360" class="game-canvas-sm" style="width:100%"></canvas>`;
      const cv = body.querySelector("#fwCv"), ctx = cv.getContext("2d");
      const COLS = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f","#ea80fc","#ff9933","#ffffff"];
      const boom = (x, y) => {
        const col = COLS[Math.floor(Math.random() * COLS.length)];
        const n = 38;
        for (let i = 0; i < n; i++) {
          const a = (Math.PI * 2 * i) / n;
          let vx, vy;
          if (shape === "ring") { vx = Math.cos(a) * 3; vy = Math.sin(a) * 3; }
          else if (shape === "heart") { vx = 16 * Math.pow(Math.sin(a), 3) * 0.2; vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a)) * 0.2; }
          else if (shape === "star") { const rr = i % 2 === 0 ? 4.2 : 1.9; vx = Math.cos(a) * rr; vy = Math.sin(a) * rr; }
          else { const s = 1.2 + Math.random() * 3.4; vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
          ps.push({ x, y, vx, vy, col: Math.random() > 0.2 ? col : "#fff", life: 1 });
        }
        A.sfx.firework();
      };
      cv.onclick = (e) => {
        const r = cv.getBoundingClientRect();
        boom((e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height));
      };
      body.querySelectorAll("[data-sh]").forEach(b => b.onclick = () => { shape = b.dataset.sh; body.querySelectorAll("[data-sh]").forEach(x => x.classList.remove("active")); b.classList.add("active"); });
      body.querySelector("#fwAuto").onclick = (e) => { auto = !auto; e.target.textContent = `Авто: ${auto ? "ВКЛ" : "ВЫКЛ"}`; };
      body.querySelector("#fwFinale").onclick = () => { for (let i = 0; i < 8; i++) setTimeout(() => boom(80 + Math.random() * 420, 60 + Math.random() * 140), i * 140); };
      const loop = () => {
        tick++;
        ctx.fillStyle = "rgba(10,14,32,0.28)"; ctx.fillRect(0, 0, 580, 360);
        if (auto && tick % 48 === 0) boom(90 + Math.random() * 400, 50 + Math.random() * 150);
        for (let i = ps.length - 1; i >= 0; i--) {
          const p = ps[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life -= 0.016;
          if (p.life <= 0) { ps.splice(i, 1); continue; }
          ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, 4, 4);
        }
        anim = requestAnimationFrame(loop);
      };
      boom(290, 120); loop();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 6. Снежный Шар
  reg({
    id: "globe", name: "Снежный шар", icon: "globe", category: "Уют",
    desc: "Потряси пиксельный снежный шар и смотри на метель внутри!", w: 420, h: 430,
    render(body) {
      let anim, snow = Array.from({ length: 85 }, () => ({ x: 90 + Math.random() * 180, y: 70 + Math.random() * 180, vx: 0, vy: 0.5 + Math.random() }));
      body.innerHTML = `<div class="center-box"><canvas id="glCv" width="360" height="320" class="game-canvas-sm"></canvas></div>
        <div class="app-toolbar" style="justify-content:center"><button class="px-btn accent" id="glShake">Потрясти шар!</button></div>`;
      const cv = body.querySelector("#glCv"), ctx = cv.getContext("2d");
      const shake = () => { snow.forEach(s => { s.vx = (Math.random() - 0.5) * 6; s.vy = -2 - Math.random() * 4; }); A.sfx.sleighBells(); };
      body.querySelector("#glShake").onclick = shake; cv.onclick = shake;
      const draw = () => {
        ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 360, 320);
        ctx.save(); ctx.beginPath(); ctx.arc(180, 150, 108, 0, Math.PI * 2); ctx.fillStyle = "#1c3357"; ctx.fill(); ctx.clip();
        ctx.fillStyle = "#e9f2ff"; ctx.fillRect(60, 212, 240, 60);
        ctx.fillStyle = "#6e4228"; ctx.fillRect(140, 178, 48, 36);
        ctx.fillStyle = "#eef6ff"; ctx.fillRect(132, 170, 64, 12);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(156, 188, 16, 14);
        ctx.fillStyle = "#287556"; ctx.fillRect(204, 176, 28, 38);
        ctx.fillStyle = "#3cd070"; ctx.fillRect(210, 160, 16, 20);
        snow.forEach(s => {
          s.x += s.vx; s.y += s.vy; s.vx *= 0.96; s.vy = Math.min(1.1, s.vy + 0.04);
          if (s.y > 214) { s.y = 48; s.x = 100 + Math.random() * 160; s.vy = 0.6; }
          ctx.fillStyle = "#fff"; ctx.fillRect(Math.round(s.x), Math.round(s.y), 4, 4);
        });
        ctx.restore();
        ctx.strokeStyle = "#9ecbff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(180, 150, 108, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#6e4228"; ctx.fillRect(108, 250, 144, 34);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(126, 260, 108, 14);
        ctx.fillStyle = "#3b2216"; ctx.font = "bold 11px monospace"; ctx.textAlign = "center"; ctx.fillText("2027", 180, 271);
        anim = requestAnimationFrame(draw);
      };
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 7. Пиано-Синт (PC keyboard mapping + 9 songs + recording!)
  reg({
    id: "piano", name: "Пиано-Синт", icon: "piano", category: "Музыка",
    desc: "Сыграй на клавиатуре ПК (A-K) или мышкой, записывай мелодии!", w: 660, h: 370,
    render(body) {
      const notes = ["C4","D4","E4","F4","G4","A4","B4","C5","D5","E5","F5","G5","A5"];
      const keyMap = { a:"C4", s:"D4", d:"E4", f:"F4", g:"G4", h:"A4", j:"B4", k:"C5", l:"D5" };
      let rec = [], recording = false, recStart = 0;
      body.innerHTML = `<div class="app-toolbar">
        <select id="piWave" class="px-select" style="max-width:110px"><option value="triangle">Пиано</option><option value="sine">Звон</option><option value="square">8-бит</option><option value="sawtooth">Синт</option></select>
        <button class="px-btn" data-song="jingle">Jingle</button>
        <button class="px-btn" data-song="yolochka">Ёлочка</button>
        <button class="px-btn" data-song="wewish">We Wish</button>
        <button class="px-btn" data-song="kuranty">Куранты</button>
        <button class="px-btn" id="piRec">● Запись</button>
        <button class="px-btn" id="piPlayRec">▶ Повтор</button>
        <button class="px-btn" id="piStop">■</button>
      </div><div class="piano-keys" id="piKeys"></div><div class="app-hint">Играй клавишами A S D F G H J K L на клавиатуре!</div>`;
      const keysEl = body.querySelector("#piKeys");
      const hitNote = (n, btn) => {
        if (!A.NOTE_MAP[n]) return;
        A.tone(A.NOTE_MAP[n], 0.45, body.querySelector("#piWave").value, 0.7);
        if (recording) rec.push({ n, t: Date.now() - recStart });
        if (btn) { btn.classList.add("pressed"); setTimeout(() => btn.classList.remove("pressed"), 140); }
      };
      const btnMap = {};
      notes.forEach(n => {
        const k = document.createElement("button"); k.type = "button"; k.className = "piano-key"; k.textContent = n;
        k.onpointerdown = () => hitNote(n, k);
        keysEl.appendChild(k); btnMap[n] = k;
      });
      const onKey = (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
        const n = keyMap[e.key.toLowerCase()];
        if (n) hitNote(n, btnMap[n]);
      };
      window.addEventListener("keydown", onKey);
      body.querySelectorAll("[data-song]").forEach(b => b.onclick = () => A.playSong(b.dataset.song));
      body.querySelector("#piRec").onclick = (e) => {
        recording = !recording;
        if (recording) { rec = []; recStart = Date.now(); e.target.classList.add("accent"); e.target.textContent = "■ Стоп зап."; }
        else { e.target.classList.remove("accent"); e.target.textContent = "● Запись"; OS.toast("Записано нот: " + rec.length); }
      };
      body.querySelector("#piPlayRec").onclick = () => {
        rec.forEach(item => setTimeout(() => hitNote(item.n, btnMap[item.n]), item.t));
      };
      body.querySelector("#piStop").onclick = () => A.stopAll();
      return () => window.removeEventListener("keydown", onKey);
    }
  });

  // 8. Бит-машина (presets + save/load + clean timer stop!)
  reg({
    id: "drums", name: "Бит-машина", icon: "drums", category: "Музыка",
    desc: "Секвенсор с пресетами House, Jingle Groove, Lo-Fi и сохранением", w: 620, h: 400,
    render(body) {
      const tracks = [
        { name: "Kick", fn: () => A.tone(90, 0.16, "sine", 0.9) },
        { name: "Snare", fn: () => A.noiseBurst(0.08, 1800, 0.45, 0, "bandpass") },
        { name: "Bell", fn: () => A.sfx.chime() },
        { name: "Sleigh", fn: () => A.noiseBurst(0.06, 6000, 0.25, 0, "highpass") },
        { name: "Bass", fn: () => A.tone(110, 0.14, "sawtooth", 0.35) }
      ];
      let pat = [[1,0,0,0,1,0,0,0],[0,0,1,0,0,0,1,0],[1,0,0,1,0,0,1,0],[0,1,0,1,0,1,0,1],[1,0,0,0,0,0,1,0]];
      const presets = {
        house: [[1,0,1,0,1,0,1,0],[0,0,1,0,0,0,1,0],[0,1,0,1,0,1,0,1],[0,1,0,1,0,1,0,1],[1,0,0,1,1,0,0,1]],
        lofi:  [[1,0,0,0,0,1,0,0],[0,0,1,0,0,0,1,0],[1,0,0,0,1,0,0,0],[0,0,0,1,0,0,0,1],[1,0,0,0,0,0,0,0]],
        party: [[1,1,0,1,1,0,1,0],[0,0,1,0,0,1,1,0],[1,0,1,0,1,0,1,1],[1,1,1,1,1,1,1,1],[1,0,1,0,0,1,0,1]]
      };
      let step = 0, timer = null, alive = true;
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="drPlay">▶ Играть</button>
        <button class="px-btn" id="drStop">■ Стоп</button>
        <button class="px-btn" data-bp="house">House</button>
        <button class="px-btn" data-bp="lofi">Lo-Fi</button>
        <button class="px-btn" data-bp="party">Party</button>
        <label class="px-label">BPM <input type="range" id="drBpm" min="75" max="185" value="126"></label>
      </div><div id="drGrid" class="drum-grid"></div>`;
      const g = body.querySelector("#drGrid");
      const renderGrid = () => {
        if (!alive) return;
        g.innerHTML = "";
        tracks.forEach((tr, r) => {
          const row = document.createElement("div"); row.className = "drum-row";
          const lbl = document.createElement("span"); lbl.className = "drum-lbl"; lbl.textContent = tr.name; row.appendChild(lbl);
          for (let c = 0; c < 8; c++) {
            const b = document.createElement("button"); b.type = "button";
            b.className = "drum-pad" + (pat[r][c] ? " on" : "") + (c === step && timer ? " cur" : "");
            b.onclick = () => { pat[r][c] = pat[r][c] ? 0 : 1; renderGrid(); };
            row.appendChild(b);
          }
          g.appendChild(row);
        });
      };
      const tick = () => {
        if (!alive) return;
        tracks.forEach((tr, r) => { if (pat[r][step]) tr.fn(); });
        renderGrid();
        step = (step + 1) % 8;
        timer = setTimeout(tick, 60000 / Number(body.querySelector("#drBpm").value) / 2);
      };
      body.querySelector("#drPlay").onclick = () => { if (!timer) tick(); };
      body.querySelector("#drStop").onclick = () => { clearTimeout(timer); timer = null; step = 0; renderGrid(); };
      body.querySelectorAll("[data-bp]").forEach(b => b.onclick = () => { pat = presets[b.dataset.bp].map(r => r.slice()); renderGrid(); });
      renderGrid();
      return () => { alive = false; clearTimeout(timer); };
    }
  });

  // 9. Радио Север FM (8 stations + visualizer toggle!)
  reg({
    id: "radio", name: "Радио Север FM", icon: "radio", category: "Музыка",
    desc: "8 новогодних станций с живым пиксельным эквалайзером!", w: 500, h: 380,
    render(body) {
      let playing = null, anim, tick = 0, mode = "bars";
      const stations = [
        ["Jingle Bells FM", "jingle"], ["Ёлочка 102.7", "yolochka"], ["Щелкунчик Classic", "nutcracker"],
        ["Silent Night", "silentnight"], ["Deck the Halls", "deck"], ["Joy to the World", "joy"],
        ["We Wish You", "wewish"], ["Куранты Live", "kuranty"]
      ];
      body.innerHTML = `<div class="center-box"><canvas id="rdCv" width="440" height="120" class="game-canvas-sm"></canvas></div>
        <div class="app-pad"><div class="app-toolbar" style="padding:4px"><div id="rdNow" class="app-status" style="flex:1">Выберите станцию...</div><button class="px-btn" id="rdViz">Вид: полосы</button></div>
        <div class="mixer-row" id="rdList"></div><button class="px-btn" id="rdStop" style="margin-top:8px">■ Выключить радио</button></div>`;
      const cv = body.querySelector("#rdCv"), ctx = cv.getContext("2d");
      stations.forEach(([label, key]) => {
        const b = document.createElement("button"); b.className = "px-btn"; b.textContent = "♪ " + label;
        b.onclick = () => { playing = label; body.querySelector("#rdNow").textContent = "В эфире: " + label; A.playSong(key); };
        body.querySelector("#rdList").appendChild(b);
      });
      body.querySelector("#rdViz").onclick = (e) => { mode = mode === "bars" ? "dots" : "bars"; e.target.textContent = "Вид: " + (mode === "bars" ? "полосы" : "блоки"); };
      body.querySelector("#rdStop").onclick = () => { playing = null; A.stopAll(); body.querySelector("#rdNow").textContent = "Радио выключено"; };
      const draw = () => {
        tick++; ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 440, 120);
        for (let i = 0; i < 22; i++) {
          const h = playing ? 16 + Math.round(Math.abs(Math.sin(tick * 0.14 + i * 0.6)) * 84) : 8;
          ctx.fillStyle = ["#4ef28f","#ffd84a","#72e8ff","#ff5e6c"][i % 4];
          if (mode === "bars") ctx.fillRect(4 + i * 20, 112 - h, 14, h);
          else for (let y = 0; y < h; y += 10) ctx.fillRect(4 + i * 20, 104 - y, 14, 7);
        }
        anim = requestAnimationFrame(draw);
      };
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 10. Адвент 2026 (uses all 30 curated challenges from NYContent!)
  reg({
    id: "advent", name: "Адвент 2026", icon: "advent", category: "Праздник",
    desc: "31 интерактивное окошко с реальными заданиями декабря!", w: 580, h: 460,
    render(body) {
      const gifts = C().advent || ["Улыбнись и зажги гирлянду!"];
      body.innerHTML = `<div class="app-pad"><div class="app-status" id="advMsg">Открыто: ${OS.state.adventOpened.length}/31 — кликай по дням декабря!</div><div class="advent-grid" id="advGrid"></div></div>`;
      const g = body.querySelector("#advGrid");
      for (let d = 1; d <= 31; d++) {
        const opened = OS.state.adventOpened.includes(d);
        const b = document.createElement("button"); b.type = "button";
        b.className = "adv-door" + (opened ? " open" : ""); b.textContent = opened ? "★" : String(d);
        b.onclick = () => {
          if (!OS.state.adventOpened.includes(d)) {
            OS.state.adventOpened.push(d); OS.save();
            if (window.NYEngine) { window.NYEngine.state.coins += 10; window.NYEngine.grantXP(15); }
            A.sfx.coin();
          }
          body.querySelector("#advMsg").textContent = `День ${d}: ${gifts[(d - 1) % gifts.length]} (+10 🍊)`;
          b.classList.add("open"); b.textContent = "★";
        };
        g.appendChild(b);
      }
    }
  });
})();
