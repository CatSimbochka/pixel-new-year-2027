/* ============================================================================
   os/apps_games.js — 16 Real Playable Desktop Games (Arcade, Board, Casino)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const reg = (def) => OS.regApp(def);

  // Helper for simple key-driven canvas game inside a window
  function mkCanvas(body, w = 520, h = 340, hudText = "") {
    body.innerHTML = `<div class="app-toolbar"><span class="game-stat" id="gStat">${hudText}</span><button class="px-btn" id="gRestart">Заново</button></div>
      <div class="center-box"><canvas width="${w}" height="${h}" class="game-canvas-sm" id="gCv"></canvas></div>`;
    return { cv: body.querySelector("#gCv"), ctx: body.querySelector("#gCv").getContext("2d"), stat: body.querySelector("#gStat"), restart: body.querySelector("#gRestart") };
  }

  // 11. Змейка 2027
  reg({
    id: "snake", name: "Змейка 2027", icon: "snake", category: "Игры",
    desc: "Классическая пиксельная змейка — собирай мандарины!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "Счёт: 0 | Стрелки");
      const sz = 20, cols = 24, rows = 16;
      let snake, dir, food, score, dead, acc = 0, last = performance.now(), raf;
      const reset = () => { snake = [{ x: 10, y: 8 }, { x: 9, y: 8 }]; dir = { x: 1, y: 0 }; food = { x: 16, y: 8 }; score = 0; dead = false; stat.textContent = "Счёт: 0 | Стрелки"; };
      const kd = (e) => {
        if (e.key === "ArrowUp" && dir.y === 0) dir = { x: 0, y: -1 };
        else if (e.key === "ArrowDown" && dir.y === 0) dir = { x: 0, y: 1 };
        else if (e.key === "ArrowLeft" && dir.x === 0) dir = { x: -1, y: 0 };
        else if (e.key === "ArrowRight" && dir.x === 0) dir = { x: 1, y: 0 };
      };
      window.addEventListener("keydown", kd);
      restart.onclick = reset;
      reset();
      const loop = (now) => {
        const dt = (now - last) / 1000; last = now;
        ctx.fillStyle = "#0b1124"; ctx.fillRect(0, 0, 480, 320);
        if (!dead) {
          acc += dt;
          if (acc >= 0.11) {
            acc = 0;
            const h = { x: (snake[0].x + dir.x + cols) % cols, y: (snake[0].y + dir.y + rows) % rows };
            if (snake.some(s => s.x === h.x && s.y === h.y)) { dead = true; A.sfx.gameover(); stat.textContent = `Итог: ${score}! Нажми «Заново»`; }
            else {
              snake.unshift(h);
              if (h.x === food.x && h.y === food.y) {
                score += 10; stat.textContent = `Счёт: ${score}`; A.sfx.coin();
                food = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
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

  // 12. Поймай мандаринки
  reg({
    id: "catch", name: "Мандаринопад", icon: "catch", category: "Игры",
    desc: "Лови падающие мандарины и подарки, уворачивайся от бомбочек!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "Счёт: 0 | ❤ 3 | Мышь/←→");
      let px = 240, items = [], score = 0, lives = 3, t = 0, raf;
      const reset = () => { px = 240; items = []; score = 0; lives = 3; stat.textContent = "Счёт: 0 | ❤ 3"; };
      cv.onmousemove = (e) => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * 480 / r.width; };
      restart.onclick = reset;
      const loop = () => {
        ctx.fillStyle = "#0b1329"; ctx.fillRect(0, 0, 480, 320);
        if (lives > 0) {
          t++;
          if (t % 28 === 0) { const bad = Math.random() < 0.25; items.push({ x: 24 + Math.random() * 432, y: -12, vy: 2.6 + Math.random() * 1.8, bad }); }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; it.y += it.vy;
            if (it.y > 276 && it.y < 304 && Math.abs(it.x - px) < 42) {
              if (it.bad) { lives--; A.sfx.error(); } else { score += 10; A.sfx.coin(); }
              stat.textContent = `Счёт: ${score} | ❤ ${lives}`; items.splice(i, 1);
            } else if (it.y > 330) items.splice(i, 1);
          }
        }
        items.forEach(it => { ctx.fillStyle = it.bad ? "#ff5e6c" : "#ff9933"; ctx.fillRect(it.x - 10, it.y - 10, 20, 20); ctx.fillStyle = "#4ef28f"; if (!it.bad) ctx.fillRect(it.x - 2, it.y - 14, 4, 4); });
        ctx.fillStyle = "#d94350"; ctx.fillRect(px - 36, 286, 72, 18); ctx.fillStyle = "#ffd84a"; ctx.fillRect(px - 40, 282, 80, 6);
        if (lives <= 0) { ctx.fillStyle = "#ffd84a"; ctx.font = "bold 20px monospace"; ctx.textAlign = "center"; ctx.fillText("ИТОГ: " + score, 240, 160); }
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  // 13. Flappy Santa
  reg({
    id: "flappy", name: "Flappy Santa", icon: "flappy", category: "Игры",
    desc: "Кликай, чтобы пролететь на санях между дымоходами!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "Счёт: 0 | Клик / Пробел");
      let y = 140, vy = 0, pipes = [], t = 0, score = 0, dead = false, raf;
      const reset = () => { y = 140; vy = 0; pipes = []; t = 0; score = 0; dead = false; stat.textContent = "Счёт: 0 | Клик"; };
      const flap = () => { if (dead) reset(); else { vy = -5.2; A.sfx.tick(); } };
      cv.onclick = flap; restart.onclick = reset;
      const loop = () => {
        ctx.fillStyle = "#0e1a36"; ctx.fillRect(0, 0, 480, 320);
        if (!dead) {
          vy += 0.24; y += vy; t++;
          if (t % 92 === 0) pipes.push({ x: 500, g: 55 + Math.random() * 120, sc: false });
          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i]; p.x -= 2.4;
            if (!p.sc && p.x < 96) { p.sc = true; score++; stat.textContent = `Счёт: ${score}`; A.sfx.coin(); }
            if (p.x < 120 && p.x + 42 > 88 && (y - 10 < p.g || y + 10 > p.g + 96)) { dead = true; A.sfx.gameover(); }
            if (p.x < -50) pipes.splice(i, 1);
          }
          if (y < 8 || y > 312) { dead = true; A.sfx.gameover(); }
        }
        pipes.forEach(p => { ctx.fillStyle = "#a32929"; ctx.fillRect(p.x, 0, 42, p.g); ctx.fillRect(p.x, p.g + 96, 42, 320); ctx.fillStyle = "#fff"; ctx.fillRect(p.x - 3, p.g - 8, 48, 8); ctx.fillRect(p.x - 3, p.g + 96, 48, 8); });
        ctx.fillStyle = "#ff5e6c"; ctx.fillRect(92, y - 10, 22, 20); ctx.fillStyle = "#ffd84a"; ctx.fillRect(92, y - 14, 22, 6);
        if (dead) { ctx.fillStyle = "#ffd84a"; ctx.font = "bold 18px monospace"; ctx.textAlign = "center"; ctx.fillText("Счёт: " + score + " — клик", 240, 160); }
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  // 14. Snow Pong
  reg({
    id: "pong", name: "Snow Pong", icon: "pong", category: "Игры",
    desc: "Снежный пинг-понг против эльфа (двигай мышкой)", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "0 : 0 | Мышь");
      let py = 160, ay = 160, bx = 240, by = 160, vx = 3.5, vy = 2.4, ps = 0, as = 0, raf;
      cv.onmousemove = (e) => { const r = cv.getBoundingClientRect(); py = (e.clientY - r.top) * 320 / r.height; };
      restart.onclick = () => { ps = 0; as = 0; bx = 240; by = 160; stat.textContent = "0 : 0"; };
      const loop = () => {
        ctx.fillStyle = "#0b1124"; ctx.fillRect(0, 0, 480, 320);
        ay += Math.sign(by - ay) * 2.4; bx += vx; by += vy;
        if (by < 6 || by > 314) vy *= -1;
        if (bx < 26 && Math.abs(by - py) < 36) { vx = Math.abs(vx); A.sfx.beep(); }
        if (bx > 454 && Math.abs(by - ay) < 36) { vx = -Math.abs(vx); A.sfx.tick(); }
        if (bx < 0) { as++; bx = 240; by = 160; vx = 3.5; stat.textContent = `${ps} : ${as}`; }
        if (bx > 480) { ps++; bx = 240; by = 160; vx = -3.5; stat.textContent = `${ps} : ${as}`; A.sfx.coin(); }
        ctx.fillStyle = "#72e8ff"; ctx.fillRect(14, py - 32, 10, 64);
        ctx.fillStyle = "#ff5e6c"; ctx.fillRect(456, ay - 32, 10, 64);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(bx - 5, by - 5, 10, 10);
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  // 15. Ледяной Арканоид
  reg({
    id: "breakout", name: "Арканоид", icon: "breakout", category: "Игры",
    desc: "Разбей все ледяные кирпичики снежком!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "Счёт: 0 | Мышь");
      let px = 240, bx = 240, by = 260, vx = 3, vy = -3.2, bricks = [], score = 0, raf;
      const reset = () => {
        score = 0; bx = 240; by = 260; vx = 3; vy = -3.2; bricks = [];
        for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) bricks.push({ x: 24 + c * 55, y: 28 + r * 24, alive: true, col: ["#ff5e6c","#ffd84a","#4ef28f","#72e8ff"][r] });
        stat.textContent = "Счёт: 0";
      };
      cv.onmousemove = (e) => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * 480 / r.width; };
      restart.onclick = reset; reset();
      const loop = () => {
        ctx.fillStyle = "#0b1124"; ctx.fillRect(0, 0, 480, 320);
        bx += vx; by += vy;
        if (bx < 6 || bx > 474) vx *= -1;
        if (by < 6) vy *= -1;
        if (by > 286 && by < 306 && Math.abs(bx - px) < 48 && vy > 0) { vy *= -1; A.sfx.tick(); }
        if (by > 326) { bx = 240; by = 240; vy = -3.2; }
        bricks.forEach(b => {
          if (!b.alive) return;
          if (bx > b.x && bx < b.x + 48 && by > b.y && by < b.y + 18) { b.alive = false; vy *= -1; score += 15; stat.textContent = `Счёт: ${score}`; A.sfx.coin(); }
          else { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, 48, 18); }
        });
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(px - 42, 294, 84, 12);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(bx - 5, by - 5, 10, 10);
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  // 16. Тир со снежками
  reg({
    id: "shooter", name: "Тир Снежков", icon: "shooter", category: "Игры",
    desc: "Кликай по Гринчам и сбивай их снежками!", w: 560, h: 430,
    render(body) {
      const { cv, ctx, stat, restart } = mkCanvas(body, 480, 320, "Попаданий: 0 | Кликай!");
      let score = 0, targets = [{ x: 100, y: 120, vx: 2.2 }, { x: 300, y: 200, vx: -2.6 }], raf;
      cv.onclick = (e) => {
        const r = cv.getBoundingClientRect();
        const mx = (e.clientX - r.left) * 480 / r.width, my = (e.clientY - r.top) * 320 / r.height;
        A.sfx.laser();
        targets.forEach(t => {
          if (Math.abs(mx - t.x) < 26 && Math.abs(my - t.y) < 26) {
            score += 10; stat.textContent = `Попаданий: ${score}`; A.sfx.coin();
            t.x = 30 + Math.random() * 420; t.y = 40 + Math.random() * 240; t.vx = (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 2.5);
          }
        });
      };
      restart.onclick = () => { score = 0; stat.textContent = "Попаданий: 0"; };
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

  // 17. Крестики-нолики vs AI
  reg({
    id: "xo", name: "Крестики-нолики", icon: "xo", category: "Игры",
    desc: "Партия против эльфа-бота!", w: 360, h: 400,
    render(body) {
      let b = Array(9).fill(""), over = false;
      const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const check = () => { for (const [a,c,d] of wins) if (b[a] && b[a]===b[c] && b[a]===b[d]) return b[a]; return b.includes("") ? "" : "D"; };
      body.innerHTML = `<div class="app-pad"><div id="xoSt" class="app-status">Твой ход (X)</div><div class="xo-grid" id="xoG"></div><button class="px-btn" id="xoR" style="margin-top:10px">Новая игра</button></div>`;
      const draw = () => {
        const g = body.querySelector("#xoG"); g.innerHTML = "";
        b.forEach((v, i) => {
          const btn = document.createElement("button"); btn.className = "xo-cell " + (v === "X" ? "fg-c" : "fg-b"); btn.textContent = v;
          btn.onclick = () => {
            if (over || b[i]) return;
            b[i] = "X"; let w = check();
            if (!w) { const emp = b.map((x, idx) => x ? -1 : idx).filter(x => x >= 0); b[emp[Math.floor(Math.random() * emp.length)]] = "O"; w = check(); }
            if (w) { over = true; body.querySelector("#xoSt").textContent = w === "D" ? "Ничья!" : w === "X" ? "🎉 Победа!" : "Эльф выиграл!"; }
            draw();
          };
          g.appendChild(btn);
        });
      };
      body.querySelector("#xoR").onclick = () => { b = Array(9).fill(""); over = false; body.querySelector("#xoSt").textContent = "Твой ход (X)"; draw(); };
      draw();
    }
  });

  // 18. Сапёр Хлопушек 8x8
  reg({
    id: "mines", name: "Сапёр Хлопушек", icon: "mines", category: "Игры",
    desc: "Классический Сапёр 8×8 — правый клик ставит флажок!", w: 380, h: 430,
    render(body) {
      const N = 8, MINES = 10;
      let board, open, flags, over;
      const init = () => {
        board = Array(N * N).fill(0); open = Array(N * N).fill(false); flags = Array(N * N).fill(false); over = false;
        let placed = 0;
        while (placed < MINES) { const p = Math.floor(Math.random() * N * N); if (board[p] !== -1) { board[p] = -1; placed++; } }
        for (let i = 0; i < N * N; i++) {
          if (board[i] === -1) continue;
          const x = i % N, y = Math.floor(i / N);
          let cnt = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < N && ny < N && board[ny * N + nx] === -1) cnt++;
          }
          board[i] = cnt;
        }
        draw();
      };
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar"><span id="mnSt" class="game-stat">Хлопушек: 10</span><button class="px-btn" id="mnR">Заново</button></div><div class="mine-grid" id="mnG"></div></div>`;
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
        for (let i = 0; i < N * N; i++) {
          const btn = document.createElement("button");
          btn.className = "mine-cell" + (open[i] ? " open" : "");
          if (open[i]) btn.textContent = board[i] === -1 ? "💥" : board[i] || "";
          else if (flags[i]) btn.textContent = "🚩";
          btn.onclick = () => {
            if (over || flags[i]) return;
            if (board[i] === -1) { open.fill(true); over = true; body.querySelector("#mnSt").textContent = "БУМ! Конфетти!"; A.sfx.boom(); }
            else { reveal(i); A.sfx.tick(); }
            draw();
          };
          btn.oncontextmenu = (e) => { e.preventDefault(); if (!open[i] && !over) { flags[i] = !flags[i]; draw(); } };
          g.appendChild(btn);
        }
      };
      body.querySelector("#mnR").onclick = init;
      init();
    }
  });

  // 19. Мемори
  reg({
    id: "memory", name: "Мемори 2027", icon: "memory", category: "Игры",
    desc: "Найди все 8 новогодних пар карточек!", w: 410, h: 430,
    render(body) {
      const syms = ["🍊","🎁","🎄","⭐","🔔","⛄","🥂","🍪"];
      let cards, flipped = [], matched = [], moves = 0;
      const init = () => {
        cards = [...syms, ...syms].sort(() => Math.random() - 0.5);
        flipped = []; matched = []; moves = 0; draw();
      };
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar"><span id="mmSt" class="game-stat">Ходов: 0</span><button class="px-btn" id="mmR">Заново</button></div><div class="mem-grid" id="mmG"></div></div>`;
      const draw = () => {
        body.querySelector("#mmSt").textContent = matched.length === 16 ? `🎉 Победа за ${moves} ходов!` : `Ходов: ${moves}`;
        const g = body.querySelector("#mmG"); g.innerHTML = "";
        cards.forEach((s, i) => {
          const vis = flipped.includes(i) || matched.includes(i);
          const b = document.createElement("button"); b.className = "mem-card" + (vis ? " vis" : "");
          b.textContent = vis ? s : "✦";
          b.onclick = () => {
            if (vis || flipped.length >= 2) return;
            flipped.push(i); draw();
            if (flipped.length === 2) {
              moves++;
              const [a, c] = flipped;
              if (cards[a] === cards[c]) { matched.push(a, c); flipped = []; A.sfx.coin(); draw(); }
              else setTimeout(() => { flipped = []; draw(); }, 650);
            }
          };
          g.appendChild(b);
        });
      };
      body.querySelector("#mmR").onclick = init;
      init();
    }
  });

  // 20. 2048 Подарки
  reg({
    id: "g2048", name: "2048 Подарки", icon: "g2048", category: "Игры",
    desc: "Складывай плитки стрелками или кнопками до 2048!", w: 390, h: 450,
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
        if (g.join(",") !== prev) { add(); A.sfx.tick(); }
        draw();
      };
      body.innerHTML = `<div class="app-pad"><div class="app-toolbar"><span id="s20" class="game-stat">Счёт: 0</span><button class="px-btn" id="r20">Заново</button></div><div class="g2048-grid" id="b20"></div>
        <div class="mixer-row" style="justify-content:center;margin-top:8px"><button class="px-btn" data-d="L">←</button><button class="px-btn" data-d="U">↑</button><button class="px-btn" data-d="D">↓</button><button class="px-btn" data-d="R">→</button></div></div>`;
      const draw = () => {
        body.querySelector("#s20").textContent = `Счёт: ${score}`;
        const el = body.querySelector("#b20"); el.innerHTML = "";
        g.forEach(v => { const d = document.createElement("div"); d.className = "g2048-cell v" + v; d.textContent = v || ""; el.appendChild(d); });
      };
      body.querySelectorAll("[data-d]").forEach(b => b.onclick = () => move(b.dataset.d));
      body.querySelector("#r20").onclick = () => { g = Array(16).fill(0); score = 0; add(); add(); draw(); };
      add(); add(); draw();
    }
  });

  // 21. Слот-машина 2027
  reg({
    id: "slots", name: "Слоты 2027", icon: "slots", category: "Игры",
    desc: "Новогодний однорукий бандит на мандарины!", w: 420, h: 330,
    render(body) {
      const syms = ["🍊","🎁","🎄","⭐","🔔","7️⃣"];
      body.innerHTML = `<div class="app-pad center-col"><div class="slot-reels" id="slR"><span>🍊</span><span>⭐</span><span>🎁</span></div>
        <div id="slMsg" class="app-status">Крути барабаны! (ставка 5 🍊)</div>
        <button class="px-btn accent big-btn" id="slBtn">🎰 КРУТИТЬ!</button></div>`;
      body.querySelector("#slBtn").onclick = () => {
        const res = [0,1,2].map(() => syms[Math.floor(Math.random() * syms.length)]);
        const reels = body.querySelector("#slR");
        reels.innerHTML = res.map(x => `<span>${x}</span>`).join("");
        const E = window.NYEngine;
        if (res[0] === res[1] && res[1] === res[2]) { if (E) { E.state.coins += 120; E.saveState(); } body.querySelector("#slMsg").textContent = "🎉 ДЖЕКПОТ! +120 🍊!"; A.sfx.levelup(); }
        else if (res[0] === res[1] || res[1] === res[2] || res[0] === res[2]) { if (E) { E.state.coins += 20; E.saveState(); } body.querySelector("#slMsg").textContent = "Два совпадения! +20 🍊"; A.sfx.coin(); }
        else { if (E) { E.state.coins = Math.max(0, E.state.coins - 5); E.saveState(); } body.querySelector("#slMsg").textContent = "Не повезло (-5 🍊)"; A.sfx.tick(); }
      };
    }
  });

  // 22. Колесо Фортуны
  reg({
    id: "wheel", name: "Колесо Фортуны", icon: "wheel", category: "Игры",
    desc: "Покрути колесо, чтобы выбрать занятие или приз на вечер!", w: 420, h: 430,
    render(body) {
      const prizes = ["Салют!","Оливье","Фильм","Прогулка","Сон 12ч","+50 🍊"];
      const cols = ["#d94350","#ffd84a","#4ef28f","#72e8ff","#ea80fc","#f29435"];
      let angle = 0;
      body.innerHTML = `<div class="center-box"><canvas id="whCv" width="300" height="300" class="game-canvas-sm"></canvas></div>
        <div class="app-toolbar" style="justify-content:center"><button class="px-btn accent" id="whSpin">Крутить!</button><span id="whOut" class="game-stat"></span></div>`;
      const cv = body.querySelector("#whCv"), ctx = cv.getContext("2d");
      const draw = () => {
        ctx.clearRect(0, 0, 300, 300);
        const seg = (Math.PI * 2) / prizes.length;
        prizes.forEach((p, i) => {
          ctx.beginPath(); ctx.moveTo(150, 150); ctx.arc(150, 150, 130, angle + i * seg, angle + (i + 1) * seg);
          ctx.fillStyle = cols[i]; ctx.fill(); ctx.strokeStyle = "#0d1328"; ctx.lineWidth = 3; ctx.stroke();
          ctx.save(); ctx.translate(150, 150); ctx.rotate(angle + (i + 0.5) * seg);
          ctx.fillStyle = "#0d1328"; ctx.font = "bold 14px sans-serif"; ctx.fillText(p, 52, 5); ctx.restore();
        });
        ctx.fillStyle = "#fff"; ctx.fillRect(144, 6, 12, 24);
      };
      body.querySelector("#whSpin").onclick = () => {
        let spd = 0.35 + Math.random() * 0.25;
        const iv = setInterval(() => {
          angle += spd; spd *= 0.96; draw();
          if (spd < 0.01) { clearInterval(iv); A.sfx.coin(); body.querySelector("#whOut").textContent = "🎉 " + prizes[Math.floor(((-angle - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) / (Math.PI * 2) * prizes.length) % prizes.length]; }
        }, 25);
      };
      draw();
    }
  });

  // 23. Кликер Мандаринов
  reg({
    id: "clicker", name: "Кликер 🍊", icon: "clicker", category: "Игры",
    desc: "Кликай по мандарину и покупай эльфов-помощников!", w: 410, h: 390,
    render(body) {
      body.innerHTML = `<div class="app-pad center-col">
        <div id="clCnt" class="pixel-counter">0 🍊</div>
        <button class="big-mandarin" id="clBtn" type="button">🍊</button>
        <div class="mixer-row">
          <button class="px-btn" id="clUp1">Рука +1 (25 🍊)</button>
          <button class="px-btn" id="clUp2">Эльф +1/с (60 🍊)</button>
        </div></div>`;
      const upd = () => { body.querySelector("#clCnt").textContent = `${OS.state.clickerCount} 🍊 (+${OS.state.clickerAuto}/с)`; };
      body.querySelector("#clBtn").onclick = () => { OS.state.clickerCount += OS.state.clickerMult; OS.save(); A.sfx.tick(); upd(); };
      body.querySelector("#clUp1").onclick = () => { if (OS.state.clickerCount >= 25) { OS.state.clickerCount -= 25; OS.state.clickerMult++; OS.save(); A.sfx.coin(); upd(); } };
      body.querySelector("#clUp2").onclick = () => { if (OS.state.clickerCount >= 60) { OS.state.clickerCount -= 60; OS.state.clickerAuto++; OS.save(); A.sfx.coin(); upd(); } };
      const iv = setInterval(() => { if (OS.state.clickerAuto > 0) { OS.state.clickerCount += OS.state.clickerAuto; upd(); } }, 1000);
      upd();
      return () => clearInterval(iv);
    }
  });

  // 24. Викторина 2027
  reg({
    id: "quiz", name: "Викторина", icon: "quiz", category: "Игры",
    desc: "Проверь знания о новогодних традициях со всего мира!", w: 480, h: 340,
    render(body) {
      const qs = [
        { q: "В какой стране едят 12 виноградин под бой часов?", opts: ["Испания","Канада","Япония"], a: 0 },
        { q: "Сколько оленей в классической упряжке с Рудольфом?", opts: ["7","9","12"], a: 1 },
        { q: "Какой салат считается королём новогоднего стола?", opts: ["Греческий","Цезарь","Оливье"], a: 2 },
        { q: "Какой год наступает после 2026?", opts: ["2027","2028","2030"], a: 0 }
      ];
      let idx = 0, score = 0;
      const show = () => {
        if (idx >= qs.length) { body.innerHTML = `<div class="app-pad center-col"><h2>Счёт: ${score}/${qs.length} 🎉</h2><button class="px-btn accent" id="qzR">Сыграть ещё</button></div>`; body.querySelector("#qzR").onclick = () => { idx = 0; score = 0; show(); }; return; }
        const cur = qs[idx];
        body.innerHTML = `<div class="app-pad"><div class="app-status">Вопрос ${idx + 1}/${qs.length} • Счёт: ${score}</div><h3>${cur.q}</h3><div class="col-btns" id="qzO"></div></div>`;
        cur.opts.forEach((o, i) => {
          const b = document.createElement("button"); b.className = "px-btn"; b.textContent = o;
          b.onclick = () => { if (i === cur.a) { score++; A.sfx.coin(); OS.toast("Верно!"); } else { A.sfx.error(); OS.toast("Не угадал!"); } idx++; show(); };
          body.querySelector("#qzO").appendChild(b);
        });
      };
      show();
    }
  });

  // 25. Блэкджек 21
  reg({
    id: "blackjack", name: "Блэкджек 21", icon: "blackjack", category: "Игры",
    desc: "Сыграй в новогоднее Очко 21 против Эльфа-крупье!", w: 420, h: 320,
    render(body) {
      let player = [], dealer = [], over = false;
      const drawCard = () => Math.min(10, 1 + Math.floor(Math.random() * 11));
      const sum = (a) => a.reduce((s, x) => s + x, 0);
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

  // 26. Симон: Гирлянда
  reg({
    id: "simon", name: "Симон: Гирлянда", icon: "simon", category: "Игры",
    desc: "Повтори последовательность мигающих огоньков гирлянды!", w: 380, h: 400,
    render(body) {
      const cols = ["#ff5e6c","#4ef28f","#ffd84a","#58a6ff"];
      const freqs = [261, 329, 392, 523];
      let seq = [], user = [], busy = false;
      body.innerHTML = `<div class="app-pad center-col"><div id="smSt" class="app-status">Нажми «Старт»!</div>
        <div class="simon-grid">${cols.map((c, i) => `<button class="simon-pad" data-i="${i}" style="background:${c}"></button>`).join("")}</div>
        <button class="px-btn accent" id="smGo" style="margin-top:12px">Старт</button></div>`;
      const pads = body.querySelectorAll(".simon-pad");
      const flash = (i) => { pads[i].classList.add("lit"); A.tone(freqs[i], 0.25, "triangle", 0.5); setTimeout(() => pads[i].classList.remove("lit"), 280); };
      const playSeq = () => {
        busy = true; user = []; seq.push(Math.floor(Math.random() * 4));
        body.querySelector("#smSt").textContent = `Уровень ${seq.length}`;
        seq.forEach((v, idx) => setTimeout(() => flash(v), 500 * (idx + 1)));
        setTimeout(() => busy = false, 500 * seq.length + 350);
      };
      pads.forEach(p => p.onclick = () => {
        if (busy || !seq.length) return;
        const i = Number(p.dataset.i); flash(i); user.push(i);
        const pos = user.length - 1;
        if (user[pos] !== seq[pos]) { body.querySelector("#smSt").textContent = `Ошибка! Рекорд: ${seq.length - 1}`; seq = []; A.sfx.gameover(); }
        else if (user.length === seq.length) setTimeout(playSeq, 550);
      });
      body.querySelector("#smGo").onclick = () => { seq = []; playSeq(); };
    }
  });
})();
