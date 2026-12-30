/* ============================================================================
   os/apps_arcade_pro.js — 4 Brand-New Full Canvas Arcade Games (#75..#78):
   75. Тетрис 2027 (tetris)     — 10x20, all 7 pieces, rotation, hard drop, score
   76. Зимний Раннер (runner)   — Santa jump runner with trees, gifts, clouds
   77. Аэрохоккей (hockey)      — physics puck air-hockey vs AI elf
   78. Гонка Саней (sleighrace) — 3-lane sleigh dodging trees & collecting gifts
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const reg = (def) => OS.regApp(def);
  const getBest = (k) => { try { return Number(localStorage.getItem("ny_best_" + k) || 0); } catch { return 0; } };
  const setBest = (k, v) => { const b = getBest(k); if (v > b) { try { localStorage.setItem("ny_best_" + k, String(v)); } catch {} return v; } return b; };

  // 75. Тетрис 2027
  reg({
    id: "tetris", name: "Тетрис 2027", icon: "tetris", category: "Игры",
    desc: "Полноценный Тетрис 10×20: поворот (↑), сброс (Пробел), линии и рекорд!", w: 410, h: 520,
    render(body) {
      const COLS = 10, ROWS = 20, SZ = 22;
      const SHAPES = [
        [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
        [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]]
      ];
      const COLS_PAL = ["#72e8ff","#ffd84a","#ea80fc","#58a6ff","#f29435","#4ef28f","#ff5e6c"];
      let board, cur, cx, cy, cCol, score, lines, over, acc = 0, last = performance.now(), raf;
      const spawn = () => {
        const i = Math.floor(Math.random() * SHAPES.length);
        cur = SHAPES[i].map(r => r.slice()); cCol = COLS_PAL[i]; cx = Math.floor((COLS - cur[0].length) / 2); cy = 0;
        if (hit(cx, cy, cur)) { over = true; A.sfx.gameover(); setBest("tetris", score); }
      };
      const hit = (nx, ny, sh) => sh.some((r, y) => r.some((v, x) => v && (ny + y >= ROWS || nx + x < 0 || nx + x >= COLS || (ny + y >= 0 && board[ny + y][nx + x]))));
      const rotate = () => {
        const rot = cur[0].map((_, i) => cur.map(r => r[i]).reverse());
        if (!hit(cx, cy, rot)) cur = rot;
        else if (!hit(cx - 1, cy, rot)) { cx--; cur = rot; }
        else if (!hit(cx + 1, cy, rot)) { cx++; cur = rot; }
      };
      const lock = () => {
        cur.forEach((r, y) => r.forEach((v, x) => { if (v && cy + y >= 0) board[cy + y][cx + x] = cCol; }));
        let cleared = 0;
        for (let y = ROWS - 1; y >= 0; y--) {
          if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(COLS).fill(0)); cleared++; y++; }
        }
        if (cleared) { lines += cleared; score += cleared * cleared * 100; setBest("tetris", score); A.sfx.coin(); }
        spawn();
      };
      const reset = () => { board = Array.from({ length: ROWS }, () => Array(COLS).fill(0)); score = 0; lines = 0; over = false; spawn(); };

      body.innerHTML = `<div class="app-toolbar"><span id="ttSt" class="game-stat">0 | Рекорд: ${getBest("tetris")}</span><button class="px-btn" id="ttR">Заново</button></div>
        <div class="center-box"><canvas id="ttCv" width="${COLS * SZ}" height="${ROWS * SZ}" class="game-canvas-sm"></canvas></div>
        <div class="mixer-row" style="justify-content:center;padding:4px 8px 8px">
          <button type="button" class="px-btn" id="ttL">◀</button>
          <button type="button" class="px-btn" id="ttD">▼</button>
          <button type="button" class="px-btn" id="ttRt">▶</button>
          <button type="button" class="px-btn" id="ttRot">↻</button>
          <button type="button" class="px-btn accent" id="ttDrop">⤓</button>
        </div>`;
      const cv = body.querySelector("#ttCv"), ctx = cv.getContext("2d");

      const kd = (e) => {
        if (over || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
        if (["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"," "].includes(e.key)) e.preventDefault();
        if (e.key === "ArrowLeft" && !hit(cx - 1, cy, cur)) cx--;
        else if (e.key === "ArrowRight" && !hit(cx + 1, cy, cur)) cx++;
        else if (e.key === "ArrowDown") { if (!hit(cx, cy + 1, cur)) cy++; else lock(); }
        else if (e.key === "ArrowUp") rotate();
        else if (e.key === " ") { while (!hit(cx, cy + 1, cur)) cy++; lock(); }
      };
      window.addEventListener("keydown", kd);
      body.querySelector("#ttL").onclick = () => { if (!over && !hit(cx - 1, cy, cur)) cx--; };
      body.querySelector("#ttRt").onclick = () => { if (!over && !hit(cx + 1, cy, cur)) cx++; };
      body.querySelector("#ttD").onclick = () => { if (!over) { if (!hit(cx, cy + 1, cur)) cy++; else lock(); } };
      body.querySelector("#ttRot").onclick = () => { if (!over) rotate(); };
      body.querySelector("#ttDrop").onclick = () => { if (!over) { while (!hit(cx, cy + 1, cur)) cy++; lock(); } };
      body.querySelector("#ttR").onclick = reset;
      reset();

      const loop = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const speed = Math.max(0.14, 0.58 - Math.floor(lines / 5) * 0.06);
        if (!over) {
          acc += dt;
          if (acc >= speed) { acc = 0; if (!hit(cx, cy + 1, cur)) cy++; else lock(); }
        }
        ctx.fillStyle = "#0a0f22"; ctx.fillRect(0, 0, cv.width, cv.height);
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          if (board[y][x]) { ctx.fillStyle = board[y][x]; ctx.fillRect(x * SZ + 1, y * SZ + 1, SZ - 2, SZ - 2); }
          else { ctx.strokeStyle = "rgba(255,255,255,0.04)"; ctx.strokeRect(x * SZ, y * SZ, SZ, SZ); }
        }
        cur.forEach((r, y) => r.forEach((v, x) => { if (v) { ctx.fillStyle = cCol; ctx.fillRect((cx + x) * SZ + 1, (cy + y) * SZ + 1, SZ - 2, SZ - 2); } }));
        body.querySelector("#ttSt").textContent = over ? `ИТОГ: ${score} (Рекорд: ${getBest("tetris")})` : `${score} | Линий: ${lines} | Рек: ${getBest("tetris")}`;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); };
    }
  });

  // 76. Зимний Раннер
  reg({
    id: "runner", name: "Зимний Раннер", icon: "runner", category: "Игры",
    desc: "Прыгай через ёлки и сугробы (Пробел / ↑ / клик) и собирай звёзды!", w: 620, h: 360,
    render(body) {
      let py = 200, vy = 0, onG = true, obs = [], stars = [], score = 0, spd = 5, t = 0, dead = false, raf;
      body.innerHTML = `<div class="app-toolbar"><span id="rnSt" class="game-stat">0 | Рекорд: ${getBest("runner")}</span><button class="px-btn" id="rnR">Заново</button></div>
        <div class="center-box"><canvas id="rnCv" width="560" height="260" class="game-canvas-sm"></canvas></div>`;
      const cv = body.querySelector("#rnCv"), ctx = cv.getContext("2d");
      const reset = () => { py = 200; vy = 0; onG = true; obs = []; stars = []; score = 0; spd = 5; t = 0; dead = false; };
      const jump = () => { if (dead) reset(); else if (onG) { vy = -11.5; onG = false; A.sfx.tick(); } };
      const kd = (e) => { if (e.target.tagName !== "INPUT" && (e.key === " " || e.key === "ArrowUp")) { e.preventDefault(); jump(); } };
      window.addEventListener("keydown", kd); cv.onpointerdown = jump; body.querySelector("#rnR").onclick = reset;
      const loop = () => {
        ctx.fillStyle = "#0e1a36"; ctx.fillRect(0, 0, 560, 260);
        ctx.fillStyle = "#dce8fa"; ctx.fillRect(0, 224, 560, 36);
        if (!dead) {
          t++; score++; spd = 5 + Math.min(6, score / 450);
          vy += 0.58; py += vy; if (py >= 200) { py = 200; vy = 0; onG = true; }
          if (t % Math.max(46, Math.round(90 - spd * 4)) === 0) obs.push({ x: 580, h: 26 + Math.random() * 20 });
          if (t % 75 === 0) stars.push({ x: 580, y: 120 + Math.random() * 55 });
          obs.forEach((o, i) => {
            o.x -= spd;
            if (o.x < 104 && o.x + 22 > 80 && py + 24 > 224 - o.h) { dead = true; A.sfx.gameover(); setBest("runner", Math.floor(score / 10)); }
            if (o.x < -30) obs.splice(i, 1);
          });
          stars.forEach((s, i) => {
            s.x -= spd;
            if (Math.abs(s.x - 92) < 22 && Math.abs(s.y - (py + 12)) < 22) { score += 100; stars.splice(i, 1); A.sfx.coin(); }
            else if (s.x < -20) stars.splice(i, 1);
          });
        }
        obs.forEach(o => { ctx.fillStyle = "#287556"; ctx.fillRect(o.x, 224 - o.h, 22, o.h); ctx.fillStyle = "#fff"; ctx.fillRect(o.x + 2, 224 - o.h, 18, 5); });
        stars.forEach(s => { ctx.fillStyle = "#ffd84a"; ctx.fillRect(s.x - 6, s.y - 6, 12, 12); });
        ctx.fillStyle = "#d94350"; ctx.fillRect(80, py, 24, 24);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(84, py - 4, 16, 6);
        body.querySelector("#rnSt").textContent = dead ? `ИТОГ: ${Math.floor(score/10)} (Рекорд: ${getBest("runner")}) — Пробел` : `${Math.floor(score/10)} | Рекорд: ${getBest("runner")}`;
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); };
    }
  });

  // 77. Аэрохоккей
  reg({
    id: "hockey", name: "Аэрохоккей", icon: "hockey", category: "Игры",
    desc: "Ледяной аэрохоккей против Эльфа до 7 шайб!", w: 580, h: 410,
    render(body) {
      let px = 80, py = 150, ax = 440, ay = 150, bx = 260, by = 150, vx = 3.2, vy = 2.0, ps = 0, as = 0, raf;
      body.innerHTML = `<div class="app-toolbar"><span id="hkSt" class="game-stat">0 : 0 (до 7)</span><button class="px-btn" id="hkR">Сброс</button></div>
        <div class="center-box"><canvas id="hkCv" width="520" height="300" class="game-canvas-sm"></canvas></div>`;
      const cv = body.querySelector("#hkCv"), ctx = cv.getContext("2d");
      cv.onpointermove = (e) => {
        const r = cv.getBoundingClientRect();
        px = Math.max(24, Math.min(240, (e.clientX - r.left) * 520 / r.width));
        py = Math.max(24, Math.min(276, (e.clientY - r.top) * 300 / r.height));
      };
      body.querySelector("#hkR").onclick = () => { ps = 0; as = 0; bx = 260; by = 150; vx = 3.2; vy = 2.0; };
      const collide = (mx, my) => {
        const dx = bx - mx, dy = by - my, dist = Math.hypot(dx, dy);
        if (dist < 28 && dist > 0.1) { const nx = dx / dist, ny = dy / dist; vx = nx * 5.8; vy = ny * 5.8; A.sfx.tick(); }
      };
      const loop = () => {
        ctx.fillStyle = "#122642"; ctx.fillRect(0, 0, 520, 300);
        ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(260, 0); ctx.lineTo(260, 300); ctx.stroke();
        ctx.strokeRect(0, 100, 10, 100); ctx.strokeRect(510, 100, 10, 100);
        ay += Math.max(-3.2, Math.min(3.2, by - ay));
        bx += vx; by += vy; vx *= 0.996; vy *= 0.996;
        if (by < 12 || by > 288) vy *= -1;
        if ((bx < 12 && (by < 100 || by > 200)) || (bx > 508 && (by < 100 || by > 200))) vx *= -1;
        collide(px, py); collide(ax, ay);
        if (bx < 0) { as++; bx = 260; by = 150; vx = 3; vy = 1.5; A.sfx.error(); }
        if (bx > 520) { ps++; bx = 260; by = 150; vx = -3; vy = -1.5; A.sfx.coin(); }
        ctx.fillStyle = "#72e8ff"; ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ff5e6c"; ctx.beginPath(); ctx.arc(ax, ay, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd84a"; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
        body.querySelector("#hkSt").textContent = `${ps} : ${as}` + (ps >= 7 ? " — 🏆 ПОБЕДА!" : as >= 7 ? " — Эльф выиграл!" : " (до 7)");
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  // 78. Гонка Саней
  reg({
    id: "sleighrace", name: "Гонка Саней", icon: "sleighrace", category: "Игры",
    desc: "3 полосы — уворачивайся от ёлок и собирай подарки (←/→)!", w: 460, h: 480,
    render(body) {
      let lane = 1, objs = [], score = 0, t = 0, dead = false, raf;
      const lx = (l) => 80 + l * 100;
      body.innerHTML = `<div class="app-toolbar"><span id="srSt" class="game-stat">0 | Рекорд: ${getBest("sleighrace")}</span><button class="px-btn" id="srL">←</button><button class="px-btn" id="srRt">→</button><button class="px-btn" id="srR">Заново</button></div>
        <div class="center-box"><canvas id="srCv" width="360" height="360" class="game-canvas-sm"></canvas></div>`;
      const cv = body.querySelector("#srCv"), ctx = cv.getContext("2d");
      const reset = () => { lane = 1; objs = []; score = 0; t = 0; dead = false; };
      const kd = (e) => {
        if (e.key === "ArrowLeft" || e.key === "a") lane = Math.max(0, lane - 1);
        else if (e.key === "ArrowRight" || e.key === "d") lane = Math.min(2, lane + 1);
        else if (dead && e.key === " ") reset();
      };
      window.addEventListener("keydown", kd);
      body.querySelector("#srL").onclick = () => lane = Math.max(0, lane - 1);
      body.querySelector("#srRt").onclick = () => lane = Math.min(2, lane + 1);
      body.querySelector("#srR").onclick = reset;
      const loop = () => {
        ctx.fillStyle = "#162640"; ctx.fillRect(0, 0, 360, 360);
        ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.setLineDash([12, 12]);
        ctx.beginPath(); ctx.moveTo(130, 0); ctx.lineTo(130, 360); ctx.moveTo(230, 0); ctx.lineTo(230, 360); ctx.stroke(); ctx.setLineDash([]);
        if (!dead) {
          t++; if (t % 38 === 0) objs.push({ lane: Math.floor(Math.random() * 3), y: -24, gift: Math.random() < 0.42 });
          objs.forEach((o, i) => {
            o.y += 4 + Math.min(4, score / 200);
            if (o.lane === lane && o.y > 286 && o.y < 334) {
              if (o.gift) { score += 25; setBest("sleighrace", score); A.sfx.coin(); objs.splice(i, 1); }
              else { dead = true; A.sfx.gameover(); }
            } else if (o.y > 380) { if (!o.gift) score += 5; setBest("sleighrace", score); objs.splice(i, 1); }
          });
        }
        objs.forEach(o => {
          const x = lx(o.lane);
          if (o.gift) { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 14, o.y - 12, 28, 24); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x - 3, o.y - 12, 6, 24); }
          else { ctx.fillStyle = "#287556"; ctx.fillRect(x - 16, o.y - 14, 32, 28); ctx.fillStyle = "#fff"; ctx.fillRect(x - 10, o.y - 14, 20, 6); }
        });
        ctx.fillStyle = "#d94350"; ctx.fillRect(lx(lane) - 18, 296, 36, 38);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(lx(lane) - 12, 302, 24, 10);
        body.querySelector("#srSt").textContent = dead ? `Авария! ${score} (Рек: ${getBest("sleighrace")})` : `${score} | Рекорд: ${getBest("sleighrace")}`;
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); };
    }
  });
})();
