/* ============================================================================
   os/apps_creative.js — 10 Flagship Creative, Atmosphere & Music Desktop Apps
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const reg = (def) => OS.regApp(def);

  function downloadCanvas(canvas, filename) {
    const a = document.createElement("a");
    a.download = filename;
    a.href = canvas.toDataURL("image/png");
    a.click();
    OS.toast("Сохранено!", filename, "ok");
  }

  // 1. Pixel Paint Studio
  reg({
    id: "paint", name: "Pixel Paint", icon: "paint", category: "Творчество",
    desc: "Пиксельный редактор 32×32 с заливкой, симметрией и сохранением в PNG",
    w: 620, h: 500,
    render(body) {
      const PAL = ["#0d1328","#1e3570","#287556","#4ef28f","#72e8ff","#58a6ff","#d94350","#ff6b7a","#f29435","#ffd84a","#ea80fc","#70442f","#8c9cb8","#dce9ff","#ffffff","#000000"];
      const N = 32;
      let color = "#ffd84a", tool = "brush", mirror = false, gridOn = true, drawing = false;
      const grid = Array.from({ length: N }, () => Array(N).fill("#0d1328"));

      body.innerHTML = `
        <div class="app-toolbar">
          <button class="px-btn active" data-tool="brush">Кисть</button>
          <button class="px-btn" data-tool="fill">Заливка</button>
          <button class="px-btn" data-tool="eraser">Ластик</button>
          <button class="px-btn" id="pMirror">Зеркало</button>
          <button class="px-btn active" id="pGrid">Сетка</button>
          <button class="px-btn" id="pTree">Шаблон: Ёлка</button>
          <button class="px-btn" id="pClear">Очистить</button>
          <button class="px-btn accent" id="pSave">PNG ↓</button>
        </div>
        <div class="paint-wrap">
          <div class="paint-pal" id="pPal"></div>
          <canvas id="pCanvas" width="384" height="384" class="paint-canvas"></canvas>
        </div>`;
      const cv = body.querySelector("#pCanvas"), ctx = cv.getContext("2d");
      const sz = cv.width / N;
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
      const flood = (sx, sy, target, rep) => {
        if (target === rep) return;
        const st = [[sx, sy]];
        while (st.length) {
          const [x, y] = st.pop();
          if (x < 0 || y < 0 || x >= N || y >= N || grid[y][x] !== target) continue;
          grid[y][x] = rep;
          st.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
        }
      };
      const apply = (e) => {
        const r = cv.getBoundingClientRect();
        const x = Math.floor(((e.clientX - r.left) / r.width) * N);
        const y = Math.floor(((e.clientY - r.top) / r.height) * N);
        if (x < 0 || y < 0 || x >= N || y >= N) return;
        const col = tool === "eraser" ? "#0d1328" : color;
        if (tool === "fill") flood(x, y, grid[y][x], col);
        else { grid[y][x] = col; if (mirror) grid[y][N - 1 - x] = col; }
        draw();
      };
      cv.addEventListener("mousedown", (e) => { drawing = true; apply(e); });
      cv.addEventListener("mousemove", (e) => { if (drawing && tool !== "fill") apply(e); });
      window.addEventListener("mouseup", () => drawing = false);

      const palEl = body.querySelector("#pPal");
      PAL.forEach(c => {
        const sw = document.createElement("button");
        sw.type = "button"; sw.className = "pal-sw" + (c === color ? " sel" : "");
        sw.style.background = c;
        sw.onclick = () => { color = c; palEl.querySelectorAll(".pal-sw").forEach(s => s.classList.remove("sel")); sw.classList.add("sel"); };
        palEl.appendChild(sw);
      });
      body.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => {
        tool = b.dataset.tool;
        body.querySelectorAll("[data-tool]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
      });
      body.querySelector("#pMirror").onclick = (e) => { mirror = !mirror; e.target.classList.toggle("active", mirror); };
      body.querySelector("#pGrid").onclick = (e) => { gridOn = !gridOn; e.target.classList.toggle("active", gridOn); draw(); };
      body.querySelector("#pClear").onclick = () => { for (let y = 0; y < N; y++) grid[y].fill("#0d1328"); draw(); };
      body.querySelector("#pTree").onclick = () => {
        for (let y = 0; y < N; y++) grid[y].fill("#0d1328");
        for (let y = 5; y < 24; y++) {
          const hw = Math.floor((y - 4) * 0.6);
          for (let x = 16 - hw; x <= 16 + hw; x++) grid[y][x] = "#287556";
        }
        grid[3][16] = grid[4][15] = grid[4][16] = grid[4][17] = "#ffd84a";
        for (let y = 24; y < 28; y++) for (let x = 14; x <= 18; x++) grid[y][x] = "#70442f";
        [[10,14,"#ff6b7a"],[14,19,"#72e8ff"],[18,12,"#ffd84a"],[20,20,"#ea80fc"],[16,15,"#ff6b7a"]].forEach(([y,x,c]) => grid[y][x]=c);
        draw();
      };
      body.querySelector("#pSave").onclick = () => downloadCanvas(cv, "pixel-new-year.png");
      draw();
    }
  });

  // 2. Конструктор Ёлки 2027
  reg({
    id: "tree", name: "Ёлка 2027", icon: "tree", category: "Творчество",
    desc: "Украшай пиксельную ёлку шарами, гирляндами, звездой и подарками",
    w: 560, h: 490,
    render(body) {
      let item = "ball_red", items = [{ x: 160, y: 52, k: "star" }], lightsOn = true, anim;
      body.innerHTML = `
        <div class="app-toolbar">
          <button class="px-btn active" data-k="ball_red">🔴 Шар</button>
          <button class="px-btn" data-k="ball_gold">🟡 Золото</button>
          <button class="px-btn" data-k="ball_ice">🔵 Лёд</button>
          <button class="px-btn" data-k="star">⭐ Звезда</button>
          <button class="px-btn" data-k="gift">🎁 Подарок</button>
          <button class="px-btn" id="trBlink">Огни: ВКЛ</button>
          <button class="px-btn" id="trUndo">Отмена</button>
          <button class="px-btn accent" id="trSave">PNG ↓</button>
        </div>
        <div class="center-box"><canvas id="trCv" width="320" height="360" class="game-canvas-sm"></canvas></div>
        <div class="app-hint">Кликай по ёлке, чтобы повесить игрушки!</div>`;
      const cv = body.querySelector("#trCv"), ctx = cv.getContext("2d");
      let tick = 0;
      const draw = () => {
        tick++;
        ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 320, 360);
        // Snowy ground
        ctx.fillStyle = "#dce8fa"; ctx.fillRect(0, 316, 320, 44);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 314, 320, 4);
        // Trunk
        ctx.fillStyle = "#6e4228"; ctx.fillRect(142, 276, 36, 44);
        // Layered pixel pine
        [[160,72,90],[160,124,132],[160,180,176],[160,236,216]].forEach(([cx,y,w], i) => {
          ctx.fillStyle = i % 2 === 0 ? "#1f6e49" : "#258256";
          ctx.beginPath(); ctx.moveTo(cx, y - 34); ctx.lineTo(cx - w/2, y + 48); ctx.lineTo(cx + w/2, y + 48); ctx.closePath(); ctx.fill();
          if (lightsOn) {
            for (let gx = cx - w/2 + 24; gx < cx + w/2 - 18; gx += 26) {
              const col = ["#ffd84a","#ff5e6c","#72e8ff","#5bf299"][(Math.floor(gx/26) + Math.floor(tick/16)) % 4];
              ctx.fillStyle = col; ctx.fillRect(Math.round(gx), y + 34, 8, 8);
            }
          }
        });
        items.forEach(it => {
          if (it.k === "star") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(it.x-10, it.y-10, 20, 20); ctx.fillStyle = "#fff8d6"; ctx.fillRect(it.x-4, it.y-4, 8, 8); }
          else if (it.k === "gift") { ctx.fillStyle = "#d94350"; ctx.fillRect(it.x-14, it.y-10, 28, 22); ctx.fillStyle = "#ffd84a"; ctx.fillRect(it.x-3, it.y-10, 6, 22); ctx.fillRect(it.x-14, it.y-2, 28, 5); }
          else {
            ctx.fillStyle = it.k === "ball_red" ? "#ff5e6c" : it.k === "ball_gold" ? "#ffd84a" : "#72e8ff";
            ctx.fillRect(it.x-7, it.y-7, 14, 14);
            ctx.fillStyle = "#fff"; ctx.fillRect(it.x-4, it.y-4, 4, 4);
          }
        });
        anim = requestAnimationFrame(draw);
      };
      cv.onclick = (e) => {
        const r = cv.getBoundingClientRect();
        items.push({ x: Math.round((e.clientX - r.left) * 320 / r.width), y: Math.round((e.clientY - r.top) * 360 / r.height), k: item });
        A.sfx.coin();
      };
      body.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
        item = b.dataset.k; body.querySelectorAll("[data-k]").forEach(x => x.classList.remove("active")); b.classList.add("active");
      });
      body.querySelector("#trBlink").onclick = (e) => { lightsOn = !lightsOn; e.target.textContent = `Огни: ${lightsOn ? "ВКЛ" : "ВЫКЛ"}`; };
      body.querySelector("#trUndo").onclick = () => { items.pop(); };
      body.querySelector("#trSave").onclick = () => downloadCanvas(cv, "my-tree-2027.png");
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 3. Открытка-генератор
  reg({
    id: "card", name: "Открытка 2027", icon: "card", category: "Творчество",
    desc: "Сделай персональную пиксельную открытку и скачай картинкой PNG",
    w: 580, h: 460,
    render(body) {
      body.innerHTML = `
        <div class="app-form-row">
          <input id="cdTo" class="px-input" placeholder="Кому (например: Ане)" value="Друзьям" />
          <input id="cdMsg" class="px-input" placeholder="Пожелание" value="Счастья, тепла и крутых побед в 2027!" />
          <select id="cdTheme" class="px-select">
            <option value="night">Ночь</option><option value="crimson">Алый</option><option value="pine">Хвоя</option>
          </select>
          <button class="px-btn accent" id="cdSave">PNG ↓</button>
        </div>
        <div class="center-box"><canvas id="cdCv" width="500" height="300" class="game-canvas-sm"></canvas></div>`;
      const cv = body.querySelector("#cdCv"), ctx = cv.getContext("2d");
      const draw = () => {
        const th = body.querySelector("#cdTheme").value;
        const bg = th === "crimson" ? "#47141f" : th === "pine" ? "#133627" : "#111938";
        ctx.fillStyle = bg; ctx.fillRect(0, 0, 500, 300);
        ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 8; ctx.strokeRect(12, 12, 476, 276);
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.strokeRect(22, 22, 456, 256);
        for (let i = 0; i < 36; i++) {
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillRect((i * 73) % 440 + 30, (i * 41) % 230 + 35, i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2);
        }
        ctx.fillStyle = "#ffd84a"; ctx.font = "bold 24px 'Press Start 2P', monospace"; ctx.textAlign = "center";
        ctx.fillText("★ С 2027 ГОДОМ! ★", 250, 96);
        ctx.fillStyle = "#72e8ff"; ctx.font = "bold 20px 'Pixelify Sans', sans-serif";
        ctx.fillText("Для: " + body.querySelector("#cdTo").value, 250, 146);
        ctx.fillStyle = "#ffffff"; ctx.font = "18px 'Pixelify Sans', sans-serif";
        const msg = body.querySelector("#cdMsg").value;
        ctx.fillText(msg.slice(0, 38), 250, 198);
        if (msg.length > 38) ctx.fillText(msg.slice(38, 76), 250, 226);
        ctx.fillStyle = "#ffd84a"; ctx.font = "14px monospace";
        ctx.fillText("❄ Pixel Village OS 2027 ❄", 250, 260);
      };
      ["#cdTo","#cdMsg","#cdTheme"].forEach(s => body.querySelector(s).addEventListener("input", draw));
      body.querySelector("#cdSave").onclick = () => downloadCanvas(cv, "card-2027.png");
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
      body.innerHTML = `
        <div class="center-box"><canvas id="frCv" width="420" height="220" class="game-canvas-sm"></canvas></div>
        <div class="app-pad">
          <div class="mixer-row">
            <button class="px-btn" id="mxFire">🔥 Камин</button>
            <button class="px-btn" id="mxWind">🌬 Ветер</button>
            <button class="px-btn" id="mxBliz">💨 Вьюга</button>
            <button class="px-btn" id="mxBell">🔔 Бубенцы</button>
            <button class="px-btn" id="mxLofi">☕ Lo-Fi</button>
            <button class="px-btn" id="mxStop">■ Стоп</button>
          </div>
          <label class="px-label">Громкость: <input type="range" id="mxVol" min="5" max="100" value="${A.getVolume()}" /></label>
        </div>`;
      const cv = body.querySelector("#frCv"), ctx = cv.getContext("2d");
      const draw = () => {
        tick++;
        ctx.fillStyle = "#1a1118"; ctx.fillRect(0, 0, 420, 220);
        // Brick mantle
        ctx.fillStyle = "#592b29"; ctx.fillRect(60, 30, 300, 190);
        ctx.fillStyle = "#7a3b36"; ctx.fillRect(48, 22, 324, 16);
        ctx.fillStyle = "#12090d"; ctx.fillRect(100, 68, 220, 152);
        // Logs
        ctx.fillStyle = "#593524"; ctx.fillRect(130, 180, 160, 22);
        ctx.fillStyle = "#3b2216"; ctx.fillRect(145, 192, 130, 14);
        // Animated pixel flames
        for (let i = 0; i < 11; i++) {
          const fx = 136 + i * 14;
          const fh = 32 + Math.round(Math.sin(tick * 0.25 + i * 1.1) * 18 + Math.cos(tick * 0.17 + i) * 12);
          ctx.fillStyle = i % 2 === 0 ? "#e84a33" : "#ff7722";
          ctx.fillRect(fx, 184 - fh, 12, fh);
          ctx.fillStyle = "#ffb833";
          ctx.fillRect(fx + 2, 184 - fh * 0.65, 8, fh * 0.65);
          ctx.fillStyle = "#fff29e";
          ctx.fillRect(fx + 4, 184 - fh * 0.35, 4, fh * 0.35);
        }
        // Sparks
        for (let i = 0; i < 6; i++) {
          const sx = 150 + ((tick * 3 + i * 47) % 120);
          const sy = 160 - ((tick * 2 + i * 31) % 90);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(sx, sy, 3, 3);
        }
        // Stockings on mantle
        [95, 295].forEach((sx, i) => {
          ctx.fillStyle = i === 0 ? "#d94350" : "#287556";
          ctx.fillRect(sx, 38, 16, 26); ctx.fillStyle = "#fff"; ctx.fillRect(sx - 2, 36, 20, 6);
        });
        anim = requestAnimationFrame(draw);
      };
      body.querySelector("#mxFire").onclick = () => { A.startAmbience("fire"); OS.toast("Камин включён"); };
      body.querySelector("#mxWind").onclick = () => { A.startAmbience("wind"); OS.toast("Шум ветра включён"); };
      body.querySelector("#mxBliz").onclick = () => { A.startAmbience("blizzard"); OS.toast("Вьюга включена"); };
      body.querySelector("#mxBell").onclick = () => A.sfx.sleighBells();
      body.querySelector("#mxLofi").onclick = () => A.playMelody([["F4",1],["A4",1],["C5",1],["E5",1],["D4",1],["F4",1],["A4",1],["C5",1]], { bpm: 84, wave: "sine" });
      body.querySelector("#mxStop").onclick = () => A.stopAll();
      body.querySelector("#mxVol").oninput = (e) => A.setVolume(e.target.value / 100);
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 5. Пиксельный Салют Sandbox
  reg({
    id: "salute", name: "Салют Studio", icon: "salute", category: "Праздник",
    desc: "Кликай по небу, чтобы запускать пиксельные салюты любых форм!",
    w: 620, h: 460,
    render(body) {
      let anim, auto = true, shape = "burst", ps = [], tick = 0;
      body.innerHTML = `
        <div class="app-toolbar">
          <button class="px-btn active" data-sh="burst">Взрыв</button>
          <button class="px-btn" data-sh="ring">Кольцо</button>
          <button class="px-btn" data-sh="heart">Сердце</button>
          <button class="px-btn active" id="fwAuto">Авто: ВКЛ</button>
          <button class="px-btn accent" id="fwFinale">Мега-залп!</button>
        </div>
        <canvas id="fwCv" width="580" height="360" class="game-canvas-sm"></canvas>`;
      const cv = body.querySelector("#fwCv"), ctx = cv.getContext("2d");
      const COLS = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f","#ea80fc","#ff9933","#ffffff"];
      const boom = (x, y) => {
        const col = COLS[Math.floor(Math.random() * COLS.length)];
        const n = 34;
        for (let i = 0; i < n; i++) {
          const a = (Math.PI * 2 * i) / n;
          let vx, vy;
          if (shape === "ring") { vx = Math.cos(a) * 3; vy = Math.sin(a) * 3; }
          else if (shape === "heart") { vx = 16 * Math.pow(Math.sin(a), 3) * 0.2; vy = -(13 * Math.cos(a) - 5 * Math.cos(2*a)) * 0.2; }
          else { const s = 1.2 + Math.random() * 3.4; vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
          ps.push({ x, y, vx, vy, col: Math.random() > 0.2 ? col : "#fff", life: 1 });
        }
        A.sfx.firework();
      };
      cv.onclick = (e) => {
        const r = cv.getBoundingClientRect();
        boom((e.clientX - r.left) * 580 / r.width, (e.clientY - r.top) * 360 / r.height);
      };
      body.querySelectorAll("[data-sh]").forEach(b => b.onclick = () => { shape = b.dataset.sh; body.querySelectorAll("[data-sh]").forEach(x => x.classList.remove("active")); b.classList.add("active"); });
      body.querySelector("#fwAuto").onclick = (e) => { auto = !auto; e.target.textContent = `Авто: ${auto ? "ВКЛ" : "ВЫКЛ"}`; };
      body.querySelector("#fwFinale").onclick = () => { for (let i = 0; i < 6; i++) setTimeout(() => boom(80 + Math.random() * 420, 60 + Math.random() * 140), i * 160); };
      const loop = () => {
        tick++;
        ctx.fillStyle = "rgba(10,14,32,0.28)"; ctx.fillRect(0, 0, 580, 360);
        if (auto && tick % 48 === 0) boom(90 + Math.random() * 400, 50 + Math.random() * 150);
        for (let i = ps.length - 1; i >= 0; i--) {
          const p = ps[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life -= 0.016;
          if (p.life <= 0) { ps.splice(i, 1); continue; }
          ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x/2)*2, Math.round(p.y/2)*2, 4, 4);
        }
        anim = requestAnimationFrame(loop);
      };
      boom(290, 120);
      loop();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 6. Снежный Шар
  reg({
    id: "globe", name: "Снежный шар", icon: "globe", category: "Уют",
    desc: "Потряси пиксельный снежный шар и смотри на метель внутри!",
    w: 420, h: 430,
    render(body) {
      let anim, snow = Array.from({ length: 70 }, () => ({ x: 90 + Math.random() * 180, y: 70 + Math.random() * 180, vx: 0, vy: 0.5 + Math.random() }));
      body.innerHTML = `<div class="center-box"><canvas id="glCv" width="360" height="320" class="game-canvas-sm"></canvas></div>
        <div class="app-toolbar" style="justify-content:center"><button class="px-btn accent" id="glShake">Потрясти шар!</button></div>`;
      const cv = body.querySelector("#glCv"), ctx = cv.getContext("2d");
      const shake = () => {
        snow.forEach(s => { s.vx = (Math.random() - 0.5) * 6; s.vy = -2 - Math.random() * 4; });
        A.sfx.sleighBells();
      };
      body.querySelector("#glShake").onclick = shake;
      cv.onclick = shake;
      const draw = () => {
        ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 360, 320);
        ctx.save();
        ctx.beginPath(); ctx.arc(180, 150, 108, 0, Math.PI * 2); ctx.fillStyle = "#1c3357"; ctx.fill(); ctx.clip();
        ctx.fillStyle = "#e9f2ff"; ctx.fillRect(60, 212, 240, 60);
        // Cabin & pine inside globe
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
        // Stand
        ctx.fillStyle = "#6e4228"; ctx.fillRect(108, 250, 144, 34);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(126, 260, 108, 14);
        ctx.fillStyle = "#3b2216"; ctx.font = "bold 11px monospace"; ctx.textAlign = "center"; ctx.fillText("2027", 180, 271);
        anim = requestAnimationFrame(draw);
      };
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 7. Пиано & Синтезатор
  reg({
    id: "piano", name: "Пиано-Синт", icon: "piano", category: "Музыка",
    desc: "Сыграй новогодние мелодии на клавишах или включи авто-хиты",
    w: 620, h: 350,
    render(body) {
      const notes = ["C4","D4","E4","F4","G4","A4","B4","C5","D5","E5","F5","G5","A5"];
      body.innerHTML = `
        <div class="app-toolbar">
          <select id="piWave" class="px-select"><option value="triangle">Пиано</option><option value="sine">Колокольчик</option><option value="square">8-бит</option><option value="sawtooth">Синт</option></select>
          <button class="px-btn" data-song="jingle">Jingle Bells</button>
          <button class="px-btn" data-song="yolochka">Ёлочка</button>
          <button class="px-btn" data-song="wewish">We Wish You</button>
          <button class="px-btn" data-song="kuranty">Куранты</button>
          <button class="px-btn" id="piStop">Стоп</button>
        </div>
        <div class="piano-keys" id="piKeys"></div>`;
      const keys = body.querySelector("#piKeys");
      notes.forEach(n => {
        const k = document.createElement("button");
        k.type = "button"; k.className = "piano-key"; k.textContent = n;
        k.onmousedown = () => {
          A.tone(A.NOTE_MAP[n], 0.45, body.querySelector("#piWave").value, 0.7);
          k.classList.add("pressed"); setTimeout(() => k.classList.remove("pressed"), 140);
        };
        keys.appendChild(k);
      });
      body.querySelectorAll("[data-song]").forEach(b => b.onclick = () => A.playSong(b.dataset.song));
      body.querySelector("#piStop").onclick = () => A.stopAll();
    }
  });

  // 8. Бит-машина
  reg({
    id: "drums", name: "Бит-машина", icon: "drums", category: "Музыка",
    desc: "Собери свой праздничный ритм на 8-шаговом секвенсоре",
    w: 580, h: 360,
    render(body) {
      const tracks = [
        { name: "Kick", fn: () => A.tone(90, 0.16, "sine", 0.9) },
        { name: "Snare", fn: () => A.noiseBurst(0.08, 1800, 0.45, 0, "bandpass") },
        { name: "Bell", fn: () => A.sfx.chime() },
        { name: "Sleigh", fn: () => A.noiseBurst(0.06, 6000, 0.25, 0, "highpass") }
      ];
      const pat = [[1,0,0,0,1,0,0,0],[0,0,1,0,0,0,1,0],[1,0,0,1,0,0,1,0],[0,1,0,1,0,1,0,1]];
      let step = 0, timer = null;
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="drPlay">▶ Играть</button><button class="px-btn" id="drStop">■ Стоп</button>
        <label class="px-label">BPM <input type="range" id="drBpm" min="80" max="180" value="126"></label></div><div id="drGrid" class="drum-grid"></div>`;
      const g = body.querySelector("#drGrid");
      const renderGrid = () => {
        g.innerHTML = "";
        tracks.forEach((tr, r) => {
          const row = document.createElement("div"); row.className = "drum-row";
          const lbl = document.createElement("span"); lbl.className = "drum-lbl"; lbl.textContent = tr.name; row.appendChild(lbl);
          for (let c = 0; c < 8; c++) {
            const b = document.createElement("button");
            b.type = "button"; b.className = "drum-pad" + (pat[r][c] ? " on" : "") + (c === step && timer ? " cur" : "");
            b.onclick = () => { pat[r][c] = pat[r][c] ? 0 : 1; renderGrid(); };
            row.appendChild(b);
          }
          g.appendChild(row);
        });
      };
      const tick = () => {
        tracks.forEach((tr, r) => { if (pat[r][step]) tr.fn(); });
        renderGrid();
        step = (step + 1) % 8;
        timer = setTimeout(tick, 60000 / Number(body.querySelector("#drBpm").value) / 2);
      };
      body.querySelector("#drPlay").onclick = () => { if (!timer) tick(); };
      body.querySelector("#drStop").onclick = () => { clearTimeout(timer); timer = null; renderGrid(); };
      renderGrid();
      return () => clearTimeout(timer);
    }
  });

  // 9. Радио «Север FM»
  reg({
    id: "radio", name: "Радио Север FM", icon: "radio", category: "Музыка",
    desc: "Зимнее радио с эквалайзером и подборкой праздничных мелодий",
    w: 480, h: 360,
    render(body) {
      let playing = null, anim, tick = 0;
      const stations = [
        ["Jingle Bells FM", "jingle"], ["Ёлочка 102.7", "yolochka"], ["Щелкунчик Classic", "nutcracker"],
        ["Silent Night", "silentnight"], ["Куранты Live", "kuranty"]
      ];
      body.innerHTML = `<div class="center-box"><canvas id="rdCv" width="420" height="120" class="game-canvas-sm"></canvas></div>
        <div class="app-pad"><div id="rdNow" class="app-status">Выберите станцию...</div><div class="mixer-row" id="rdList"></div>
        <button class="px-btn" id="rdStop" style="margin-top:8px">■ Выключить радио</button></div>`;
      const cv = body.querySelector("#rdCv"), ctx = cv.getContext("2d");
      const list = body.querySelector("#rdList");
      stations.forEach(([label, key]) => {
        const b = document.createElement("button"); b.className = "px-btn"; b.textContent = "♪ " + label;
        b.onclick = () => { playing = label; body.querySelector("#rdNow").textContent = "В эфире: " + label; A.playSong(key); };
        list.appendChild(b);
      });
      body.querySelector("#rdStop").onclick = () => { playing = null; A.stopAll(); body.querySelector("#rdNow").textContent = "Радио выключено"; };
      const draw = () => {
        tick++;
        ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 420, 120);
        for (let i = 0; i < 20; i++) {
          const h = playing ? 16 + Math.round(Math.abs(Math.sin(tick * 0.14 + i * 0.6)) * 78) : 8;
          ctx.fillStyle = ["#4ef28f","#ffd84a","#72e8ff","#ff5e6c"][i % 4];
          ctx.fillRect(10 + i * 20, 110 - h, 14, h);
        }
        anim = requestAnimationFrame(draw);
      };
      draw();
      return () => cancelAnimationFrame(anim);
    }
  });

  // 10. Адвент-календарь 2026
  reg({
    id: "advent", name: "Адвент 2026", icon: "advent", category: "Праздник",
    desc: "31 интерактивное окошко декабря с подарками, фактами и XP!",
    w: 580, h: 460,
    render(body) {
      const gifts = ["+20 🍊", "Тёплый комплимент!", "Рецепт какао", "Звезда на ёлку", "Пора выспаться!", "Мини-салют!", "Обнимашки"];
      body.innerHTML = `<div class="app-pad"><div class="app-status" id="advMsg">Открывай окошки декабря!</div><div class="advent-grid" id="advGrid"></div></div>`;
      const g = body.querySelector("#advGrid");
      for (let d = 1; d <= 31; d++) {
        const opened = OS.state.adventOpened.includes(d);
        const b = document.createElement("button");
        b.type = "button"; b.className = "adv-door" + (opened ? " open" : "");
        b.textContent = opened ? "★" : String(d);
        b.onclick = () => {
          if (!OS.state.adventOpened.includes(d)) {
            OS.state.adventOpened.push(d); OS.save();
            if (window.NYEngine) { window.NYEngine.state.coins += 10; window.NYEngine.grantXP(15); }
            A.sfx.coin();
          }
          body.querySelector("#advMsg").textContent = `День ${d}: ${gifts[d % gifts.length]} (+10 🍊)`;
          b.classList.add("open"); b.textContent = "★";
        };
        g.appendChild(b);
      }
    }
  });
})();
