/* ============================================================================
   os/apps_games.js — All 16 Playable Games (Upgraded + Bug-Fixed + High Scores!)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const C = () => window.NYContent || {};
  const reg = (def) => OS.regApp(def);

  function getBest(k) { try { return Number(localStorage.getItem("ny_best_" + k) || 0); } catch { return 0; } }
  function setBest(k, v) { const b = getBest(k); if (v > b) { try { localStorage.setItem("ny_best_" + k, String(v)); } catch {} return v; } return b; }

  function mkCanvas(body, w = 480, h = 320, hudText = "") {
    body.innerHTML = `<div class="app-toolbar"><span class="game-stat" id="gStat">${hudText}</span><button class="px-btn" id="gRestart">Заново</button></div>
      <div class="center-box"><canvas width="${w}" height="${h}" class="game-canvas-sm" id="gCv"></canvas></div>`;
    return { cv: body.querySelector("#gCv"), ctx: body.querySelector("#gCv").getContext("2d"), stat: body.querySelector("#gStat"), restart: body.querySelector("#gRestart") };
  }

  reg({
    id: "snake", name: "Змейка 2027", icon: "snake", category: "Игры",
    desc: "Пиксельная змейка с очередью поворотов и таблицей рекордов!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, `Счёт: 0 | Рекорд: ${getBest("snake")}`);
      const pad = document.createElement("div");
      pad.className = "mixer-row"; pad.style.cssText = "justify-content:center;padding:4px 8px 8px";
      pad.innerHTML = `<button type="button" class="px-btn" data-sd="l">◀</button><button type="button" class="px-btn" data-sd="u">▲</button><button type="button" class="px-btn" data-sd="d">▼</button><button type="button" class="px-btn" data-sd="r">▶</button>`;
      body.appendChild(pad);
      const sz = 20, cols = 24, rows = 16;
      let snake, dir, nextDir, food, score, dead, acc = 0, last = performance.now(), raf;
      const placeFood = () => {
        do { food = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) }; }
        while (snake.some(s => s.x === food.x && s.y === food.y));
      };
      const reset = () => { snake = [{ x: 10, y: 8 }, { x: 9, y: 8 }]; dir = nextDir = { x: 1, y: 0 }; score = 0; dead = false; placeFood(); stat.textContent = `Счёт: 0 | Рекорд: ${getBest("snake")}`; };
      pad.querySelectorAll("[data-sd]").forEach(b => b.onclick = () => {
        const sd = b.dataset.sd;
        if (sd === "u" && dir.y === 0) nextDir = { x: 0, y: -1 };
        else if (sd === "d" && dir.y === 0) nextDir = { x: 0, y: 1 };
        else if (sd === "l" && dir.x === 0) nextDir = { x: -1, y: 0 };
        else if (sd === "r" && dir.x === 0) nextDir = { x: 1, y: 0 };
      });
      const kd = (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
        const k = e.key;
        if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(k)) e.preventDefault();
        if ((k === "ArrowUp" || k === "w") && dir.y === 0) nextDir = { x: 0, y: -1 };
        else if ((k === "ArrowDown" || k === "s") && dir.y === 0) nextDir = { x: 0, y: 1 };
        else if ((k === "ArrowLeft" || k === "a") && dir.x === 0) nextDir = { x: -1, y: 0 };
        else if ((k === "ArrowRight" || k === "d") && dir.x === 0) nextDir = { x: 1, y: 0 };
        else if (dead && k === " ") reset();
      };
      window.addEventListener("keydown", kd);
      restart.onclick = reset; reset();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        ctx.fillStyle = "#0b1124"; ctx.fillRect(0, 0, 480, 320);
        if (!dead) {
          acc += dt;
          if (acc >= 0.1) {
            acc = 0; dir = nextDir;
            const h = { x: (snake[0].x + dir.x + cols) % cols, y: (snake[0].y + dir.y + rows) % rows };
            if (snake.some(s => s.x === h.x && s.y === h.y)) { dead = true; A.sfx.gameover(); const b = setBest("snake", score); stat.textContent = `Итог: ${score} | Рекорд: ${b} (Пробел)`; }
            else {
              snake.unshift(h);
              if (h.x === food.x && h.y === food.y) {
                score += 10; const b = setBest("snake", score); stat.textContent = `Счёт: ${score} | Рекорд: ${b}`; A.sfx.coin(); placeFood();
                if (window.NYEngine) { window.NYEngine.state.coins += 2; window.NYEngine.saveState(); }
              } else snake.pop();
            }
          }
        }
        ctx.fillStyle = "#ff9933"; ctx.fillRect(food.x * sz + 2, food.y * sz + 2, 16, 16);
        snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? "#4ef28f" : i % 2 === 0 ? "#287556" : "#d94350"; ctx.fillRect(s.x * sz + 1, s.y * sz + 1, 18, 18); });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); };
    }
  });

  reg({
    id: "catch", name: "Мандаринопад", icon: "catch", category: "Игры",
    desc: "Лови мандаринки мышкой, пальцем или стрелками!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, `Счёт: 0 | ❤ 3 | Рекорд: ${getBest("catch")}`);
      let px = 240, items = [], score = 0, lives = 3, t = 0, raf, keys = {};
      const reset = () => { px = 240; items = []; score = 0; lives = 3; stat.textContent = `Счёт: 0 | ❤ 3 | Рекорд: ${getBest("catch")}`; };
      cv.onpointermove = (e) => { const r = cv.getBoundingClientRect(); px = Math.max(40, Math.min(440, (e.clientX - r.left) * 480 / r.width)); };
      const kd = (e) => { keys[e.key] = true; }, ku = (e) => { keys[e.key] = false; };
      window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
      restart.onclick = reset;
      const loop = () => {
        ctx.fillStyle = "#0b1329"; ctx.fillRect(0, 0, 480, 320);
        if (lives > 0) {
          if (keys.ArrowLeft || keys.a) px = Math.max(40, px - 5.5);
          if (keys.ArrowRight || keys.d) px = Math.min(440, px + 5.5);
          t++;
          if (t % Math.max(16, 28 - Math.floor(score / 40)) === 0) {
            const bad = Math.random() < 0.24;
            items.push({ x: 24 + Math.random() * 432, y: -12, vy: 2.5 + Math.random() * 1.8 + score * 0.005, bad });
          }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; it.y += it.vy;
            if (it.y > 276 && it.y < 306 && Math.abs(it.x - px) < 44) {
              if (it.bad) { lives--; A.sfx.error(); } else { score += 10; setBest("catch", score); A.sfx.coin(); }
              stat.textContent = `Счёт: ${score} | ❤ ${lives} | Рекорд: ${getBest("catch")}`; items.splice(i, 1);
            } else if (it.y > 330) items.splice(i, 1);
          }
        }
        items.forEach(it => { ctx.fillStyle = it.bad ? "#ff5e6c" : "#ff9933"; ctx.fillRect(it.x - 10, it.y - 10, 20, 20); ctx.fillStyle = "#4ef28f"; if (!it.bad) ctx.fillRect(it.x - 2, it.y - 14, 4, 4); });
        ctx.fillStyle = "#d94350"; ctx.fillRect(px - 36, 286, 72, 18); ctx.fillStyle = "#ffd84a"; ctx.fillRect(px - 40, 282, 80, 6);
        if (lives <= 0) { ctx.fillStyle = "#ffd84a"; ctx.font = "bold 20px monospace"; ctx.textAlign = "center"; ctx.fillText(`ИТОГ: ${score} (Рекорд: ${getBest("catch")})`, 240, 160); }
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
    }
  });

  reg({
    id: "flappy", name: "Flappy Santa", icon: "flappy", category: "Игры",
    desc: "Кликай или жми Пробел, чтобы пролететь между дымоходами!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, `Счёт: 0 | Рекорд: ${getBest("flappy")}`);
      let y = 140, vy = 0, pipes = [], t = 0, score = 0, dead = false, raf;
      const reset = () => { y = 140; vy = 0; pipes = []; t = 0; score = 0; dead = false; stat.textContent = `Счёт: 0 | Рекорд: ${getBest("flappy")}`; };
      const flap = () => { if (dead) reset(); else { vy = -5.1; A.sfx.tick(); } };
      const kd = (e) => { if (e.target.tagName !== "INPUT" && (e.key === " " || e.key === "ArrowUp")) { e.preventDefault(); flap(); } };
      window.addEventListener("keydown", kd); cv.onpointerdown = flap; restart.onclick = reset;
      const loop = () => {
        ctx.fillStyle = "#0e1a36"; ctx.fillRect(0, 0, 480, 320);
        if (!dead) {
          vy += 0.23; y += vy; t++;
          if (t % 92 === 0) pipes.push({ x: 500, g: 55 + Math.random() * 120, sc: false });
          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i]; p.x -= 2.4;
            if (!p.sc && p.x < 96) { p.sc = true; score++; setBest("flappy", score); stat.textContent = `Счёт: ${score} | Рекорд: ${getBest("flappy")}`; A.sfx.coin(); }
            if (p.x < 114 && p.x + 42 > 92 && (y - 9 < p.g || y + 9 > p.g + 100)) { dead = true; A.sfx.gameover(); }
            if (p.x < -50) pipes.splice(i, 1);
          }
          if (y < 8 || y > 312) { dead = true; A.sfx.gameover(); }
        }
        pipes.forEach(p => { ctx.fillStyle = "#a32929"; ctx.fillRect(p.x, 0, 42, p.g); ctx.fillRect(p.x, p.g + 100, 42, 320); ctx.fillStyle = "#fff"; ctx.fillRect(p.x - 3, p.g - 8, 48, 8); ctx.fillRect(p.x - 3, p.g + 100, 48, 8); });
        ctx.fillStyle = "#ff5e6c"; ctx.fillRect(92, y - 10, 22, 20); ctx.fillStyle = "#ffd84a"; ctx.fillRect(92, y - 14, 22, 6);
        if (dead) { ctx.fillStyle = "#ffd84a"; ctx.font = "bold 18px monospace"; ctx.textAlign = "center"; ctx.fillText(`Счёт: ${score} — Пробел/Клик`, 240, 160); }
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); };
    }
  });

  reg({
    id: "pong", name: "Snow Pong", icon: "pong", category: "Игры",
    desc: "Снежный пинг-понг против эльфа (мышь или стрелки ↑↓)", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "0 : 0");
      let py = 160, ay = 160, bx = 240, by = 160, vx = 3.5, vy = 2.2, ps = 0, as = 0, raf, keys = {};
      cv.onpointermove = (e) => { const r = cv.getBoundingClientRect(); py = Math.max(32, Math.min(288, (e.clientY - r.top) * 320 / r.height)); };
      const kd = (e) => keys[e.key] = true, ku = (e) => keys[e.key] = false;
      window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
      restart.onclick = () => { ps = 0; as = 0; bx = 240; by = 160; vx = 3.5; vy = 2.2; stat.textContent = "0 : 0"; };
      const loop = () => {
        ctx.fillStyle = "#0b1124"; ctx.fillRect(0, 0, 480, 320);
        if (keys.ArrowUp) py = Math.max(32, py - 5);
        if (keys.ArrowDown) py = Math.min(288, py + 5);
        ay += Math.max(-2.7, Math.min(2.7, by - ay));
        bx += vx; by += vy;
        if (by < 6) { by = 6; vy = Math.abs(vy); }
        if (by > 314) { by = 314; vy = -Math.abs(vy); }
        if (vx < 0 && bx <= 26 && bx >= 12 && Math.abs(by - py) < 38) {
          vx = Math.min(7.2, Math.abs(vx) * 1.04);
          vy = Math.max(-5, Math.min(5, (by - py) * 0.14)); A.sfx.beep();
        }
        if (vx > 0 && bx >= 454 && bx <= 468 && Math.abs(by - ay) < 38) {
          vx = -Math.min(7.2, Math.abs(vx) * 1.02); A.sfx.tick();
        }
        if (bx < 0) { as++; bx = 240; by = 160; vx = 3.5; vy = 2.1; stat.textContent = `${ps} : ${as}`; }
        if (bx > 480) { ps++; bx = 240; by = 160; vx = -3.5; vy = -2.1; stat.textContent = `${ps} : ${as}`; A.sfx.coin(); }
        ctx.fillStyle = "#72e8ff"; ctx.fillRect(14, py - 32, 10, 64);
        ctx.fillStyle = "#ff5e6c"; ctx.fillRect(456, ay - 32, 10, 64);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(bx - 5, by - 5, 10, 10);
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
    }
  });

  reg({
    id: "breakout", name: "Арканоид", icon: "breakout", category: "Игры",
    desc: "Разбей все ледяные кирпичики снежком!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, `Счёт: 0 | Рекорд: ${getBest("breakout")}`);
      let px = 240, bx = 240, by = 260, vx = 3, vy = -3.2, bricks = [], score = 0, lives = 3, raf;
      const reset = () => {
        score = 0; lives = 3; bx = 240; by = 260; vx = 3; vy = -3.2; bricks = [];
        for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) bricks.push({ x: 24 + c * 55, y: 28 + r * 24, alive: true, col: ["#ff5e6c","#ffd84a","#4ef28f","#72e8ff"][r] });
        stat.textContent = `Счёт: 0 | ❤ ${lives} | Рекорд: ${getBest("breakout")}`;
      };
      cv.onpointermove = (e) => { const r = cv.getBoundingClientRect(); px = Math.max(44, Math.min(436, (e.clientX - r.left) * 480 / r.width)); };
      restart.onclick = reset; reset();
      const loop = () => {
        ctx.fillStyle = "#0b1124"; ctx.fillRect(0, 0, 480, 320);
        const left = bricks.filter(b => b.alive).length;
        if (left > 0 && lives > 0) {
          bx += vx; by += vy;
          if (Math.abs(vy) < 1.2) vy = vy >= 0 ? 1.8 : -1.8;
          if (bx < 6) { bx = 6; vx = Math.abs(vx); }
          if (bx > 474) { bx = 474; vx = -Math.abs(vx); }
          if (by < 6) { by = 6; vy = Math.abs(vy); }
          if (by > 286 && by < 306 && Math.abs(bx - px) < 48 && vy > 0) {
            vy = -Math.abs(vy); vx = Math.max(-5, Math.min(5, (bx - px) * 0.12)); A.sfx.tick();
          }
          if (by > 326) { lives--; bx = 240; by = 240; vx = 3; vy = -3.2; stat.textContent = `Счёт: ${score} | ❤ ${lives} | Рекорд: ${getBest("breakout")}`; }
          bricks.forEach(b => {
            if (!b.alive) return;
            if (bx > b.x && bx < b.x + 48 && by > b.y && by < b.y + 18) { b.alive = false; vy *= -1; score += 15; setBest("breakout", score); stat.textContent = `Счёт: ${score} | ❤ ${lives} | Рекорд: ${getBest("breakout")}`; A.sfx.coin(); }
            else { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, 48, 18); }
          });
        } else {
          ctx.fillStyle = "#ffd84a"; ctx.font = "bold 20px monospace"; ctx.textAlign = "center";
          ctx.fillText(left === 0 ? "🎉 ПОБЕДА! " + score : "ИГРА ОКОНЧЕНА: " + score, 240, 160);
        }
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(px - 42, 294, 84, 12);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(bx - 5, by - 5, 10, 10);
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  reg({
    id: "shooter", name: "Тир Снежков", icon: "shooter", category: "Игры",
    desc: "Сбивай Гринчей снежками! (Рекорд сохраняется)", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, `Счёт: 0 | Рекорд: ${getBest("shooter")}`);
      let score = 0, targets = [{ x: 100, y: 110, vx: 2.2 }, { x: 300, y: 200, vx: -2.6 }, { x: 200, y: 70, vx: 3.1 }], raf;
      cv.onpointerdown = (e) => {
        const r = cv.getBoundingClientRect();
        const mx = (e.clientX - r.left) * 480 / r.width, my = (e.clientY - r.top) * 320 / r.height;
        A.sfx.laser();
        targets.forEach(t => {
          if (Math.abs(mx - t.x) < 28 && Math.abs(my - t.y) < 28) {
            score += 10; setBest("shooter", score); stat.textContent = `Счёт: ${score} | Рекорд: ${getBest("shooter")}`; A.sfx.coin();
            t.x = 30 + Math.random() * 420; t.y = 40 + Math.random() * 240; t.vx = (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.8);
          }
        });
      };
      restart.onclick = () => { score = 0; stat.textContent = `Счёт: 0 | Рекорд: ${getBest("shooter")}`; };
      const loop = () => {
        ctx.fillStyle = "#0e152b"; ctx.fillRect(0, 0, 480, 320);
        targets.forEach(t => {
          t.x += t.vx; if (t.x < 24 || t.x > 456) t.vx *= -1;
          ctx.fillStyle = "#4ef28f"; ctx.fillRect(t.x - 16, t.y - 16, 32, 32);
          ctx.fillStyle = "#0d1328"; ctx.fillRect(t.x - 8, t.y - 6, 5, 5); ctx.fillRect(t.x + 3, t.y - 6, 5, 5);
          ctx.fillStyle = "#d94350"; ctx.fillRect(t.x - 10, t.y + 6, 20, 4);
        });
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  reg({
    id: "xo", name: "Крестики-нолики", icon: "xo", category: "Игры",
    desc: "Партия против умного эльфа-бота или вдвоём!", w: 380, h: 430,
    render(body) {
      let b = Array(9).fill(""), over = false, turn = "X", pvp = false, sx = 0, so = 0;
      const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const check = () => { for (const [a,c,d] of wins) if (b[a] && b[a]===b[c] && b[a]===b[d]) return b[a]; return b.includes("") ? "" : "D"; };
      const bestBot = () => {
        for (const sym of ["O", "X"]) {
          for (const [a,c,d] of wins) {
            const line = [b[a], b[c], b[d]];
            if (line.filter(x => x === sym).length === 2 && line.includes("")) return [a,c,d][line.indexOf("")];
          }
        }
        if (!b[4]) return 4;
        const emp = b.map((x, idx) => x ? -1 : idx).filter(x => x >= 0);
        return emp[Math.floor(Math.random() * emp.length)];
      };
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar" style="padding:4px"><span id="xoSt" class="game-stat">Ход X (0:0)</span><button class="px-btn" id="xoMode">Бот</button><button class="px-btn" id="xoR">Заново</button></div><div class="xo-grid" id="xoG"></div></div>`;
      const draw = () => {
        const g = body.querySelector("#xoG"); g.innerHTML = "";
        b.forEach((v, i) => {
          const btn = document.createElement("button"); btn.className = "xo-cell " + (v === "X" ? "fg-c" : "fg-b"); btn.textContent = v;
          btn.onclick = () => {
            if (over || b[i]) return;
            b[i] = pvp ? turn : "X"; let w = check();
            if (!w && !pvp) { const m = bestBot(); if (m !== undefined) b[m] = "O"; w = check(); }
            else if (!w && pvp) turn = turn === "X" ? "O" : "X";
            if (w) {
              over = true; if (w === "X") sx++; else if (w === "O") so++;
              body.querySelector("#xoSt").textContent = (w === "D" ? "Ничья!" : w === "X" ? "Победа X!" : "Победа O!") + ` (${sx}:${so})`;
            } else body.querySelector("#xoSt").textContent = `Ход ${pvp ? turn : "X"} (${sx}:${so})`;
            draw();
          };
          g.appendChild(btn);
        });
      };
      body.querySelector("#xoMode").onclick = (e) => { pvp = !pvp; e.target.textContent = pvp ? "2 игрока" : "Бот"; b = Array(9).fill(""); over = false; turn = "X"; draw(); };
      body.querySelector("#xoR").onclick = () => { b = Array(9).fill(""); over = false; turn = "X"; body.querySelector("#xoSt").textContent = `Ход X (${sx}:${so})`; draw(); };
      draw();
    }
  });

  reg({
    id: "mines", name: "Сапёр Хлопушек", icon: "mines", category: "Игры",
    desc: "Безопасный первый клик, флажки ПКМ и победный салют!", w: 410, h: 460,
    render(body) {
      let N = 8, MINES = 10, board, open, flags, over, first, sec, tiv;
      const setupMines = (safeIdx) => {
        let placed = 0;
        while (placed < MINES) { const p = Math.floor(Math.random() * N * N); if (p !== safeIdx && board[p] !== -1) { board[p] = -1; placed++; } }
        for (let i = 0; i < N * N; i++) {
          if (board[i] === -1) continue;
          const x = i % N, y = Math.floor(i / N); let cnt = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < N && ny < N && board[ny * N + nx] === -1) cnt++;
          }
          board[i] = cnt;
        }
      };
      const init = () => { clearInterval(tiv); sec = 0; first = true; over = false; board = Array(N * N).fill(0); open = Array(N * N).fill(false); flags = Array(N * N).fill(false); draw(); };
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar"><span id="mnSt" class="game-stat">💣 ${MINES} | 0с</span><button class="px-btn" id="mnR">Заново</button></div><div class="mine-grid" id="mnG"></div></div>`;
      const reveal = (i) => {
        if (open[i] || flags[i]) return;
        open[i] = true;
        if (board[i] === 0) {
          const x = i % N, y = Math.floor(i / N);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < N && ny < N) reveal(ny * N + nx);
          }
        }
      };
      const draw = () => {
        const g = body.querySelector("#mnG"); g.innerHTML = "";
        const opened = open.filter(Boolean).length, fl = flags.filter(Boolean).length;
        if (!over && opened === N * N - MINES) { over = true; clearInterval(tiv); A.sfx.levelup(); body.querySelector("#mnSt").textContent = `🎉 ПОБЕДА за ${sec}с!`; }
        else if (!over) body.querySelector("#mnSt").textContent = `💣 ${MINES - fl} | ${sec}с`;
        for (let i = 0; i < N * N; i++) {
          const btn = document.createElement("button"); btn.className = "mine-cell" + (open[i] ? " open" : "");
          if (open[i]) btn.textContent = board[i] === -1 ? "💥" : board[i] || "";
          else if (flags[i]) btn.textContent = "🚩";
          btn.onclick = () => {
            if (over || flags[i]) return;
            if (first) { first = false; setupMines(i); tiv = setInterval(() => { sec++; if (!over) draw(); }, 1000); }
            if (board[i] === -1) { open.fill(true); over = true; clearInterval(tiv); body.querySelector("#mnSt").textContent = "БУМ! Конфетти!"; A.sfx.boom(); }
            else { reveal(i); A.sfx.tick(); }
            draw();
          };
          btn.oncontextmenu = (e) => { e.preventDefault(); if (!open[i] && !over) { flags[i] = !flags[i]; draw(); } };
          g.appendChild(btn);
        }
      };
      body.querySelector("#mnR").onclick = init; init();
      return () => clearInterval(tiv);
    }
  });

  reg({
    id: "memory", name: "Мемори 2027", icon: "memory", category: "Игры",
    desc: "Найди все 8 новогодних пар за минимум ходов!", w: 420, h: 430,
    render(body) {
      const syms = ["🍊","🎁","🎄","⭐","🔔","⛄","🥂","🍪"];
      let cards, flipped = [], matched = [], moves = 0, locked = false;
      const init = () => { cards = [...syms, ...syms].sort(() => Math.random() - 0.5); flipped = []; matched = []; moves = 0; locked = false; draw(); };
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar"><span id="mmSt" class="game-stat">Ходов: 0</span><button class="px-btn" id="mmR">Заново</button></div><div class="mem-grid" id="mmG"></div></div>`;
      const draw = () => {
        body.querySelector("#mmSt").textContent = matched.length === 16 ? `🎉 Победа за ${moves} ходов!` : `Ходов: ${moves}`;
        const g = body.querySelector("#mmG"); g.innerHTML = "";
        cards.forEach((s, i) => {
          const vis = flipped.includes(i) || matched.includes(i);
          const b = document.createElement("button"); b.className = "mem-card" + (vis ? " vis" : ""); b.textContent = vis ? s : "✦";
          b.onclick = () => {
            if (locked || vis || flipped.length >= 2) return;
            flipped.push(i); draw();
            if (flipped.length === 2) {
              moves++; locked = true; const [a, c] = flipped;
              if (cards[a] === cards[c]) { matched.push(a, c); flipped = []; locked = false; A.sfx.coin(); draw(); }
              else setTimeout(() => { flipped = []; locked = false; draw(); }, 600);
            }
          };
          g.appendChild(b);
        });
      };
      body.querySelector("#mmR").onclick = init; init();
    }
  });

  reg({
    id: "g2048", name: "2048 Подарки", icon: "g2048", category: "Игры",
    desc: "Складывай плитки стрелками/WASD или кнопками до 2048!", w: 400, h: 465,
    render(body) {
      let g = Array(16).fill(0), score = 0;
      const add = () => { const emp = g.map((v, i) => v ? -1 : i).filter(x => x >= 0); if (emp.length) g[emp[Math.floor(Math.random() * emp.length)]] = Math.random() < 0.9 ? 2 : 4; };
      const slide = (arr) => {
        const a = arr.filter(Boolean);
        for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a[i + 1] = 0; }
        const res = a.filter(Boolean); while (res.length < 4) res.push(0); return res;
      };
      const move = (d) => {
        const prev = g.join(",");
        for (let i = 0; i < 4; i++) {
          let line = d === "L" || d === "R" ? g.slice(i * 4, i * 4 + 4) : [g[i], g[i + 4], g[i + 8], g[i + 12]];
          if (d === "R" || d === "D") line.reverse();
          line = slide(line);
          if (d === "R" || d === "D") line.reverse();
          for (let j = 0; j < 4; j++) { if (d === "L" || d === "R") g[i * 4 + j] = line[j]; else g[i + j * 4] = line[j]; }
        }
        if (g.join(",") !== prev) { add(); setBest("g2048", score); A.sfx.tick(); }
        draw();
      };
      const kd = (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
        const map = { ArrowLeft:"L", ArrowRight:"R", ArrowUp:"U", ArrowDown:"D", a:"L", d:"R", w:"U", s:"D" };
        if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
      };
      window.addEventListener("keydown", kd);
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar"><span id="s20" class="game-stat">Счёт: 0 | Рекорд: ${getBest("g2048")}</span><button class="px-btn" id="r20">Заново</button></div><div class="g2048-grid" id="b20"></div>
        <div class="mixer-row" style="justify-content:center;margin-top:8px"><button class="px-btn" data-d="L">←</button><button class="px-btn" data-d="U">↑</button><button class="px-btn" data-d="D">↓</button><button class="px-btn" data-d="R">→</button></div></div>`;
      const draw = () => {
        body.querySelector("#s20").textContent = `Счёт: ${score} | Рекорд: ${getBest("g2048")}`;
        const el = body.querySelector("#b20"); el.innerHTML = "";
        g.forEach(v => { const d = document.createElement("div"); d.className = "g2048-cell v" + Math.min(2048, v); d.textContent = v || ""; el.appendChild(d); });
      };
      body.querySelectorAll("[data-d]").forEach(b => b.onclick = () => move(b.dataset.d));
      body.querySelector("#r20").onclick = () => { g = Array(16).fill(0); score = 0; add(); add(); draw(); };
      add(); add(); draw();
      return () => window.removeEventListener("keydown", kd);
    }
  });

  reg({
    id: "slots", name: "Слоты 2027", icon: "slots", category: "Игры",
    desc: "Новогодний однорукий бандит с анимацией барабанов!", w: 420, h: 340,
    render(body) {
      const syms = ["🍊","🎁","🎄","⭐","🔔","7️⃣"];
      let spinning = false;
      body.innerHTML = `<div class="app-pad center-col"><div class="slot-reels" id="slR"><span>🍊</span><span>⭐</span><span>🎁</span></div>
        <div id="slMsg" class="app-status">Крути барабаны! (ставка 5 🍊)</div>
        <button class="px-btn accent big-btn" id="slBtn">🎰 КРУТИТЬ!</button></div>`;
      body.querySelector("#slBtn").onclick = () => {
        if (spinning) return; spinning = true; let n = 0;
        const iv = setInterval(() => {
          n++; const res = [0,1,2].map(() => syms[Math.floor(Math.random() * syms.length)]);
          body.querySelector("#slR").innerHTML = res.map(x => `<span>${x}</span>`).join("");
          if (n >= 8) {
            clearInterval(iv); spinning = false; const E = window.NYEngine;
            if (res[0] === res[1] && res[1] === res[2]) { if (E) { E.state.coins += 120; E.saveState(); } body.querySelector("#slMsg").textContent = "🎉 ДЖЕКПОТ! +120 🍊!"; A.sfx.levelup(); }
            else if (res[0] === res[1] || res[1] === res[2] || res[0] === res[2]) { if (E) { E.state.coins += 20; E.saveState(); } body.querySelector("#slMsg").textContent = "Два совпадения! +20 🍊"; A.sfx.coin(); }
            else { if (E) { E.state.coins = Math.max(0, E.state.coins - 5); E.saveState(); } body.querySelector("#slMsg").textContent = "Не повезло (-5 🍊)"; A.sfx.tick(); }
          }
        }, 70);
      };
    }
  });

  reg({
    id: "wheel", name: "Колесо Фортуны", icon: "wheel", category: "Игры",
    desc: "Выбери тему колеса (занятия, еда, фильмы, призы) и крути!", w: 430, h: 460,
    render(body) {
      const sets = {
        prizes: ["Салют!","Оливье","Фильм","Прогулка","Сон 12ч","+50 🍊"],
        food:   ["Оливье","Шуба","Пицца","Роллы","Пельмени","Мандарины"],
        movie:  ["Один дома","Клаус","Ирония","Гарри Поттер","Эльф","Морозко"]
      };
      let prizes = sets.prizes, angle = 0, spinning = false;
      const cols = ["#d94350","#ffd84a","#4ef28f","#72e8ff","#ea80fc","#f29435"];
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn active" data-ws="prizes">Призы</button><button class="px-btn" data-ws="food">Еда</button><button class="px-btn" data-ws="movie">Кино</button></div>
        <div class="center-box"><canvas id="whCv" width="300" height="300" class="game-canvas-sm"></canvas></div>
        <div class="app-toolbar" style="justify-content:center"><button class="px-btn accent" id="whSpin">Крутить!</button><span id="whOut" class="game-stat"></span></div>`;
      const cv = body.querySelector("#whCv"), ctx = cv.getContext("2d");
      const draw = () => {
        ctx.clearRect(0, 0, 300, 300);
        const seg = (Math.PI * 2) / prizes.length;
        prizes.forEach((p, i) => {
          ctx.beginPath(); ctx.moveTo(150, 150); ctx.arc(150, 150, 130, angle + i * seg, angle + (i + 1) * seg);
          ctx.fillStyle = cols[i % cols.length]; ctx.fill(); ctx.strokeStyle = "#0d1328"; ctx.lineWidth = 3; ctx.stroke();
          ctx.save(); ctx.translate(150, 150); ctx.rotate(angle + (i + 0.5) * seg);
          ctx.fillStyle = "#0d1328"; ctx.font = "bold 13px sans-serif"; ctx.fillText(p, 46, 5); ctx.restore();
        });
        ctx.fillStyle = "#fff"; ctx.fillRect(144, 6, 12, 24);
      };
      body.querySelectorAll("[data-ws]").forEach(b => b.onclick = () => { prizes = sets[b.dataset.ws]; body.querySelectorAll("[data-ws]").forEach(x => x.classList.remove("active")); b.classList.add("active"); draw(); });
      body.querySelector("#whSpin").onclick = () => {
        if (spinning) return; spinning = true; let spd = 0.34 + Math.random() * 0.25;
        const iv = setInterval(() => {
          angle += spd; spd *= 0.96; draw();
          if (spd < 0.008) {
            clearInterval(iv); spinning = false; A.sfx.coin();
            const norm = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const idx = Math.floor(norm / ((Math.PI * 2) / prizes.length)) % prizes.length;
            body.querySelector("#whOut").textContent = "🎉 " + prizes[idx];
          }
        }, 25);
      };
      draw();
    }
  });

  reg({
    id: "clicker", name: "Кликер 🍊", icon: "clicker", category: "Игры",
    desc: "Кликай по мандарину — 6 апгрейдов от руки до фабрики Санты!", w: 460, h: 460,
    render(body) {
      const upgrades = [
        ["Рука +1 клик", 25, "m", 1], ["Эльф +1/с", 60, "a", 1],
        ["Олень +3/с", 160, "a", 3], ["Пекарня +8/с", 400, "a", 8],
        ["Сани +20/с", 950, "a", 20], ["Фабрика +50/с", 2400, "a", 50]
      ];
      body.innerHTML = `<div class="app-pad center-col">
        <div id="clCnt" class="pixel-counter">0 🍊</div>
        <button class="big-mandarin" id="clBtn" type="button">🍊</button>
        <div id="clUps" class="mixer-row" style="justify-content:center"></div></div>`;
      const upd = () => { const el = body.querySelector("#clCnt"); if (el) el.textContent = `${OS.state.clickerCount} 🍊 (+${OS.state.clickerAuto}/с)`; };
      body.querySelector("#clBtn").onclick = () => { OS.state.clickerCount += OS.state.clickerMult; OS.save(); A.sfx.tick(); upd(); };
      upgrades.forEach(([label, cost, kind, val]) => {
        const b = document.createElement("button"); b.className = "px-btn"; b.textContent = `${label} (${cost})`;
        b.onclick = () => {
          if (OS.state.clickerCount >= cost) {
            OS.state.clickerCount -= cost;
            if (kind === "m") OS.state.clickerMult += val; else OS.state.clickerAuto += val;
            OS.save(); A.sfx.coin(); upd();
          } else OS.toast("Мало мандаринов", "", "err");
        };
        body.querySelector("#clUps").appendChild(b);
      });
      const iv = setInterval(() => { if (OS.state.clickerAuto > 0) { OS.state.clickerCount += OS.state.clickerAuto; OS.save(); upd(); } }, 1000);
      upd();
      return () => clearInterval(iv);
    }
  });

  reg({
    id: "quiz", name: "Викторина (50→10)", icon: "quiz", category: "Игры",
    desc: "Из 50 вопросов выбираются случайные 10 — каждый раз новый порядок вопросов и ответов!", w: 510, h: 380,
    render(body) {
      const fy = (arr) => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
      const pickPool = () => {
        const bank = (C().quiz && C().quiz.length) ? C().quiz : [{ q: "Какой год наступает после 2026?", opts: ["2027","2028","2025","2029"], a: 0 }];
        return fy(bank).slice(0, Math.min(10, bank.length)).map(item => {
          const tagged = item.opts.map((text, idx) => ({ text, ok: idx === item.a }));
          const sh = fy(tagged);
          return { q: item.q, opts: sh.map(x => x.text), a: sh.findIndex(x => x.ok) };
        });
      };
      let pool = pickPool(), idx = 0, score = 0;
      const show = () => {
        if (idx >= pool.length) {
          setBest("quiz", score);
          body.innerHTML = `<div class="app-pad center-col"><h2>Счёт: ${score}/${pool.length} 🎉</h2><div class="app-status">Рекорд: ${getBest("quiz")}/10 • Банк: ${(C().quiz || []).length} вопросов</div><button class="px-btn accent" id="qzR">Новые 10 случайных</button></div>`;
          body.querySelector("#qzR").onclick = () => { pool = pickPool(); idx = 0; score = 0; show(); };
          return;
        }
        const cur = pool[idx];
        body.innerHTML = `<div class="app-pad"><div class="app-status">Вопрос ${idx + 1}/${pool.length} • Счёт: ${score}</div><h3>${OS.esc(cur.q)}</h3><div class="col-btns" id="qzO"></div></div>`;
        cur.opts.forEach((o, i) => {
          const b = document.createElement("button"); b.className = "px-btn"; b.textContent = o;
          b.onclick = () => { if (i === cur.a) { score++; A.sfx.coin(); OS.toast("Верно!"); } else { A.sfx.error(); OS.toast("Ответ: " + cur.opts[cur.a]); } idx++; show(); };
          body.querySelector("#qzO").appendChild(b);
        });
      };
      show();
    }
  });

  reg({
    id: "blackjack", name: "Блэкджек 21", icon: "blackjack", category: "Игры",
    desc: "Настоящее Очко 21 с мягким тузом (11→1)!", w: 430, h: 330,
    render(body) {
      let player = [], dealer = [], over = false;
      const drawCard = () => { const r = Math.floor(Math.random() * 13) + 1; return r === 1 ? 11 : Math.min(10, r); };
      const sum = (hand) => {
        let s = hand.reduce((a, b) => a + b, 0), aces = hand.filter(x => x === 11).length;
        while (s > 21 && aces > 0) { s -= 10; aces--; }
        return s;
      };
      const render = (msg = "") => {
        body.innerHTML = `<div class="app-pad center-col">
          <div class="app-status">Дилер: ${over ? dealer.join(" + ") + " = " + sum(dealer) : dealer[0] + " + ?"}</div>
          <div class="pixel-counter">${player.join(" + ")} = ${sum(player)}</div>
          <div class="app-status">${msg}</div>
          <div class="mixer-row"><button class="px-btn accent" id="bjHit" ${over ? "disabled" : ""}>Ещё</button><button class="px-btn" id="bjSt" ${over ? "disabled" : ""}>Хватит</button><button class="px-btn" id="bjNew">Новая</button></div></div>`;
        body.querySelector("#bjHit").onclick = () => { player.push(drawCard()); if (sum(player) > 21) { over = true; A.sfx.gameover(); render("Перебор!"); } else render(); };
        body.querySelector("#bjSt").onclick = () => { over = true; while (sum(dealer) < 17) dealer.push(drawCard()); const ps = sum(player), ds = sum(dealer); const m = ds > 21 || ps > ds ? "🎉 Победа!" : ps === ds ? "Ничья!" : "Дилер выиграл!"; A.sfx.coin(); render(m); };
        body.querySelector("#bjNew").onclick = start;
      };
      const start = () => { player = [drawCard(), drawCard()]; dealer = [drawCard(), drawCard()]; over = false; render("Твой ход!"); };
      start();
    }
  });

  reg({
    id: "simon", name: "Симон: Гирлянда", icon: "simon", category: "Игры",
    desc: "Повтори узор мигающих огоньков гирлянды!", w: 380, h: 420,
    render(body) {
      const cols = ["#ff5e6c","#4ef28f","#ffd84a","#58a6ff"], freqs = [261, 329, 392, 523];
      let seq = [], user = [], busy = false, timers = [], alive = true;
      body.innerHTML = `<div class="app-pad center-col"><div id="smSt" class="app-status">Рекорд: ${getBest("simon")} — жми Старт!</div>
        <div class="simon-grid">${cols.map((c, i) => `<button class="simon-pad" data-i="${i}" style="background:${c}"></button>`).join("")}</div>
        <button class="px-btn accent" id="smGo" style="margin-top:12px">Старт</button></div>`;
      const pads = body.querySelectorAll(".simon-pad");
      const flash = (i) => { if (!alive) return; pads[i].classList.add("lit"); A.tone(freqs[i], 0.25, "triangle", 0.5); timers.push(setTimeout(() => pads[i].classList.remove("lit"), 280)); };
      const playSeq = () => {
        busy = true; user = []; seq.push(Math.floor(Math.random() * 4));
        body.querySelector("#smSt").textContent = `Уровень ${seq.length} | Рекорд: ${getBest("simon")}`;
        seq.forEach((v, idx) => timers.push(setTimeout(() => flash(v), 500 * (idx + 1))));
        timers.push(setTimeout(() => { busy = false; }, 500 * seq.length + 350));
      };
      pads.forEach(p => p.onclick = () => {
        if (busy || !seq.length) return;
        const i = Number(p.dataset.i); flash(i); user.push(i); const pos = user.length - 1;
        if (user[pos] !== seq[pos]) { setBest("simon", seq.length - 1); body.querySelector("#smSt").textContent = `Ошибка! Рекорд: ${getBest("simon")}`; seq = []; A.sfx.gameover(); }
        else if (user.length === seq.length) timers.push(setTimeout(playSeq, 550));
      });
      body.querySelector("#smGo").onclick = () => { timers.forEach(clearTimeout); timers = []; seq = []; playSeq(); };
      return () => { alive = false; timers.forEach(clearTimeout); };
    }
  });
})();
