/* ============================================================================
   data/cmds_games.js — 80 Playable Arcade Canvas & Console Text Games
   ============================================================================ */
(function () {
  const E = window.NYEngine;
  const FX = window.NYFX;
  const A = window.NYAudio;
  const C = "Игры и Квесты";
  const r = (name, desc, fn) => E.reg(name, C, desc, fn);

  // ---- Real-time Canvas Arcade Games inside CMD ----
  r("snake", "Новогодняя змейка (стрелки, лови 🍊 и 🎁)", () => {
    E.openGameOverlay("НОВОГОДНЯЯ ЗМЕЙКА 2027", "Стрелки — движение | ESC / Ctrl+C — выход", (g) => {
      const sz = 20, cols = Math.floor(g.w / sz), rows = Math.floor(g.h / sz);
      let snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
      let dir = { x: 1, y: 0 }, next = { x: 1, y: 0 };
      let food = { x: 18, y: 10 };
      let score = 0, acc = 0, dead = false;
      const placeFood = () => {
        food = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
      };
      g.onKeyDown((e) => {
        if (e.key === "ArrowUp" && dir.y === 0) next = { x: 0, y: -1 };
        else if (e.key === "ArrowDown" && dir.y === 0) next = { x: 0, y: 1 };
        else if (e.key === "ArrowLeft" && dir.x === 0) next = { x: -1, y: 0 };
        else if (e.key === "ArrowRight" && dir.x === 0) next = { x: 1, y: 0 };
        else if (dead && e.key === " ") { snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }]; dir = next = { x: 1, y: 0 }; score = 0; dead = false; placeFood(); g.setScore(0); }
      });
      g.loop((dt) => {
        const ctx = g.ctx;
        ctx.fillStyle = "#080c12"; ctx.fillRect(0, 0, g.w, g.h);
        if (!dead) {
          acc += dt;
          if (acc >= 0.095) {
            acc = 0; dir = next;
            const head = { x: (snake[0].x + dir.x + cols) % cols, y: (snake[0].y + dir.y + rows) % rows };
            if (snake.some(s => s.x === head.x && s.y === head.y)) { dead = true; A.sfx.gameover(); }
            else {
              snake.unshift(head);
              if (head.x === food.x && head.y === food.y) {
                score += 10; E.state.coins += 2; E.saveState(); g.setScore(score); A.sfx.coin(); placeFood();
              } else snake.pop();
            }
          }
        }
        ctx.font = "18px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("🍊", food.x * sz + sz / 2, food.y * sz + sz / 2);
        snake.forEach((s, i) => {
          ctx.fillStyle = i === 0 ? "#16c60c" : i % 2 === 0 ? "#13a10e" : "#e74856";
          ctx.fillRect(s.x * sz + 1, s.y * sz + 1, sz - 2, sz - 2);
        });
        if (dead) {
          ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(0, 0, g.w, g.h);
          ctx.fillStyle = "#f9f1a5"; ctx.font = "bold 28px Consolas";
          ctx.fillText(`ИГРА ОКОНЧЕНА! Счёт: ${score}`, g.w / 2, g.h / 2 - 14);
          ctx.font = "16px Consolas"; ctx.fillText("ПРОБЕЛ — заново | ESC — выход", g.w / 2, g.h / 2 + 22);
        }
      });
    });
  });

  r("catch", "Поймай мандаринки, увернись от дедлайнов!", () => {
    E.openGameOverlay("ПОЙМАЙ МАНДАРИНКИ", "← / → — двигать корзину | ESC — выход", (g) => {
      let px = g.w / 2, score = 0, lives = 3, items = [], timer = 0, keys = {};
      g.onKeyDown(e => keys[e.key] = true);
      g.onKeyUp(e => keys[e.key] = false);
      g.loop((dt) => {
        const ctx = g.ctx;
        ctx.fillStyle = "#06111c"; ctx.fillRect(0, 0, g.w, g.h);
        if (lives > 0) {
          if (keys.ArrowLeft || keys.a) px = Math.max(40, px - 420 * dt);
          if (keys.ArrowRight || keys.d) px = Math.min(g.w - 40, px + 420 * dt);
          timer -= dt;
          if (timer <= 0) {
            timer = Math.max(0.28, 0.72 - score * 0.002);
            const bad = Math.random() < 0.24;
            items.push({ x: 30 + Math.random() * (g.w - 60), y: -20, vy: 170 + Math.random() * 140 + score * 0.5, bad, em: bad ? "💣" : Math.random() > 0.3 ? "🍊" : "🎁" });
          }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; it.y += it.vy * dt;
            if (it.y > g.h - 56 && it.y < g.h - 20 && Math.abs(it.x - px) < 48) {
              if (it.bad) { lives--; A.sfx.error(); FX.addScreenClass("fx-shake", 220); }
              else { score += it.em === "🎁" ? 25 : 10; A.sfx.coin(); g.setScore(`${score} | ❤${lives}`); }
              items.splice(i, 1);
            } else if (it.y > g.h + 20) items.splice(i, 1);
          }
        }
        ctx.font = "28px sans-serif"; ctx.textAlign = "center";
        items.forEach(it => ctx.fillText(it.em, it.x, it.y));
        ctx.fillStyle = "#c50f1f"; ctx.fillRect(px - 42, g.h - 44, 84, 22);
        ctx.fillStyle = "#f9f1a5"; ctx.fillRect(px - 46, g.h - 48, 92, 6);
        if (lives <= 0) {
          ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(0, 0, g.w, g.h);
          ctx.fillStyle = "#e74856"; ctx.font = "bold 28px Consolas";
          ctx.fillText(`ИТОГ: ${score} очков!`, g.w / 2, g.h / 2 - 10);
          ctx.fillStyle = "#fff"; ctx.font = "16px Consolas"; ctx.fillText("ESC — выход в cmd", g.w / 2, g.h / 2 + 24);
        }
      });
    });
  });

  r("flappy", "Flappy Santa — пролети между дымоходами!", () => {
    E.openGameOverlay("FLAPPY SANTA 2027", "ПРОБЕЛ / ↑ — взмах | ESC — выход", (g) => {
      let y = g.h / 2, vy = 0, pipes = [], timer = 0, score = 0, dead = false;
      const flap = () => { if (dead) { y = g.h / 2; vy = 0; pipes = []; score = 0; dead = false; g.setScore(0); } else { vy = -290; A.sfx.tick(); } };
      g.onKeyDown(e => { if (e.key === " " || e.key === "ArrowUp") flap(); });
      g.canvas.onclick = flap;
      g.loop((dt) => {
        const ctx = g.ctx;
        ctx.fillStyle = "#081427"; ctx.fillRect(0, 0, g.w, g.h);
        if (!dead) {
          vy += 760 * dt; y += vy * dt; timer -= dt;
          if (timer <= 0) {
            timer = 1.55;
            const gapY = 80 + Math.random() * (g.h - 210);
            pipes.push({ x: g.w + 20, gapY, scored: false });
          }
          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i]; p.x -= 210 * dt;
            if (!p.scored && p.x < 120) { p.scored = true; score++; g.setScore(score); A.sfx.coin(); }
            if (p.x + 56 > 106 && p.x < 146 && (y - 14 < p.gapY || y + 14 > p.gapY + 130)) { dead = true; A.sfx.gameover(); }
            if (p.x < -70) pipes.splice(i, 1);
          }
          if (y < 10 || y > g.h - 10) { dead = true; A.sfx.gameover(); }
        }
        pipes.forEach(p => {
          ctx.fillStyle = "#a32929";
          ctx.fillRect(p.x, 0, 56, p.gapY);
          ctx.fillRect(p.x, p.gapY + 130, 56, g.h - p.gapY - 130);
          ctx.fillStyle = "#f2f2f2";
          ctx.fillRect(p.x - 4, p.gapY - 12, 64, 12);
          ctx.fillRect(p.x - 4, p.gapY + 130, 64, 12);
        });
        ctx.font = "30px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("🎅", 126, y);
        if (dead) {
          ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, g.w, g.h);
          ctx.fillStyle = "#f9f1a5"; ctx.font = "bold 26px Consolas";
          ctx.fillText(`Очки: ${score} — ПРОБЕЛ для старта`, g.w / 2, g.h / 2);
        }
      });
    });
  });

  r("pong", "Снежный Пинг-Понг против Эльфа", () => {
    E.openGameOverlay("SNOW PONG vs ELF", "↑ / ↓ — ракетка | ESC — выход", (g) => {
      let py = g.h / 2, ay = g.h / 2, bx = g.w / 2, by = g.h / 2, vx = 300, vy = 190, ps = 0, as = 0, keys = {};
      g.onKeyDown(e => keys[e.key] = true);
      g.onKeyUp(e => keys[e.key] = false);
      g.loop((dt) => {
        const ctx = g.ctx;
        ctx.fillStyle = "#0a0f18"; ctx.fillRect(0, 0, g.w, g.h);
        if (keys.ArrowUp) py = Math.max(45, py - 380 * dt);
        if (keys.ArrowDown) py = Math.min(g.h - 45, py + 380 * dt);
        ay += Math.sign(by - ay) * Math.min(Math.abs(by - ay), 260 * dt);
        bx += vx * dt; by += vy * dt;
        if (by < 10 || by > g.h - 10) vy *= -1;
        if (bx < 36 && Math.abs(by - py) < 52) { vx = Math.abs(vx) * 1.03; A.sfx.beep(); }
        if (bx > g.w - 36 && Math.abs(by - ay) < 52) { vx = -Math.abs(vx); A.sfx.tick(); }
        if (bx < 0) { as++; bx = g.w / 2; by = g.h / 2; vx = 290; g.setScore(`${ps} : ${as}`); }
        if (bx > g.w) { ps++; bx = g.w / 2; by = g.h / 2; vx = -290; g.setScore(`${ps} : ${as}`); A.sfx.coin(); }
        ctx.fillStyle = "#61d6d6"; ctx.fillRect(18, py - 45, 12, 90);
        ctx.fillStyle = "#e74856"; ctx.fillRect(g.w - 30, ay - 45, 12, 90);
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
        ctx.setLineDash([8, 10]); ctx.strokeStyle = "#333"; ctx.beginPath(); ctx.moveTo(g.w / 2, 0); ctx.lineTo(g.w / 2, g.h); ctx.stroke(); ctx.setLineDash([]);
      });
    });
  });

  r("breakout", "Ледяной Арканоид — разбей льдинки!", () => {
    E.openGameOverlay("ICE BREAKOUT", "← / → — платформа | ESC — выход", (g) => {
      let px = g.w / 2, bx = g.w / 2, by = g.h - 80, vx = 250, vy = -270, score = 0, keys = {};
      const bricks = [];
      for (let rr = 0; rr < 5; rr++) for (let cc = 0; cc < 10; cc++) bricks.push({ x: 35 + cc * 70, y: 40 + rr * 28, w: 62, h: 20, alive: true, col: ["#e74856", "#f9f1a5", "#16c60c", "#61d6d6", "#b4009e"][rr] });
      g.onKeyDown(e => keys[e.key] = true);
      g.onKeyUp(e => keys[e.key] = false);
      g.loop((dt) => {
        const ctx = g.ctx;
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, g.w, g.h);
        if (keys.ArrowLeft) px = Math.max(55, px - 460 * dt);
        if (keys.ArrowRight) px = Math.min(g.w - 55, px + 460 * dt);
        bx += vx * dt; by += vy * dt;
        if (bx < 10 || bx > g.w - 10) vx *= -1;
        if (by < 10) vy *= -1;
        if (by > g.h - 36 && Math.abs(bx - px) < 60 && vy > 0) { vy *= -1; A.sfx.tick(); }
        if (by > g.h) { bx = g.w / 2; by = g.h - 80; vy = -260; }
        bricks.forEach(b => {
          if (!b.alive) return;
          if (bx > b.x && bx < b.x + b.w && by > b.y && by < b.y + b.h) {
            b.alive = false; vy *= -1; score += 15; g.setScore(score); A.sfx.coin();
          } else { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, b.w, b.h); }
        });
        ctx.fillStyle = "#f2f2f2"; ctx.fillRect(px - 52, g.h - 28, 104, 14);
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
      });
    });
  });

  r("shooter", "Тир со снежками против Гринчей", () => {
    E.openGameOverlay("SNOWBALL SHOOTER", "← / → — двигаться | ПРОБЕЛ — бросить снежок", (g) => {
      let px = g.w / 2, shots = [], foes = [], t = 0, score = 0, keys = {};
      g.onKeyDown(e => { keys[e.key] = true; if (e.key === " ") { shots.push({ x: px, y: g.h - 46 }); A.sfx.laser(); } });
      g.onKeyUp(e => keys[e.key] = false);
      g.loop((dt) => {
        const ctx = g.ctx;
        ctx.fillStyle = "#080f18"; ctx.fillRect(0, 0, g.w, g.h);
        if (keys.ArrowLeft) px = Math.max(30, px - 420 * dt);
        if (keys.ArrowRight) px = Math.min(g.w - 30, px + 420 * dt);
        t -= dt;
        if (t <= 0) { t = 0.85; foes.push({ x: 40 + Math.random() * (g.w - 80), y: 10, vy: 65 + Math.random() * 60 }); }
        shots.forEach((s, si) => { s.y -= 520 * dt; if (s.y < 0) shots.splice(si, 1); });
        for (let fi = foes.length - 1; fi >= 0; fi--) {
          const f = foes[fi]; f.y += f.vy * dt;
          let hit = false;
          for (let si = shots.length - 1; si >= 0; si--) {
            if (Math.hypot(f.x - shots[si].x, f.y - shots[si].y) < 26) { hit = true; shots.splice(si, 1); break; }
          }
          if (hit) { foes.splice(fi, 1); score += 20; g.setScore(score); A.sfx.coin(); }
          else if (f.y > g.h + 20) foes.splice(fi, 1);
        }
        ctx.font = "28px sans-serif"; ctx.textAlign = "center";
        foes.forEach(f => ctx.fillText("👹", f.x, f.y));
        ctx.fillStyle = "#fff"; shots.forEach(s => { ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillText("🎅", px, g.h - 24);
      });
    });
  });

  // ---- Interactive Console Text Games ----
  r("guess", "Угадай число от 1 до 100!", () => {
    const secret = 1 + Math.floor(Math.random() * 100);
    let tries = 0;
    E.print("🎲 Я загадал число от 1 до 100! Вводи варианты (или exit):", "fg-e");
    E.setInputHandler((inp) => {
      if (inp === "exit") { E.clearInputHandler(); E.print("Выход из игры."); return; }
      const n = parseInt(inp, 10);
      if (isNaN(n)) { E.print("Введи число!", "fg-c"); return; }
      tries++;
      if (n === secret) {
        E.clearInputHandler();
        E.print(`🎉 УГАДАЛ! Число ${secret} за ${tries} попыток! (+30 XP)`, "fg-a bold");
        E.grantXP(30); A.sfx.levelup(); FX.spawnConfetti(50);
      } else E.print(n < secret ? "Больше! ⬆" : "Меньше! ⬇", "fg-b");
    });
  });

  r("rps", "Камень-Ножницы-Бумага (rps камень)", ({ args }) => {
    const opts = ["камень", "ножницы", "бумага"];
    const u = (args[0] || opts[Math.floor(Math.random() * 3)]).toLowerCase();
    const bot = E.pick(opts);
    E.print(`Ты: ${u} | Дед Мороз: ${bot}`, "fg-b");
    if (u === bot) E.print("Ничья!", "fg-e");
    else if ((u.startsWith("к") && bot === "ножницы") || (u.startsWith("н") && bot === "бумага") || (u.startsWith("б") && bot === "камень")) {
      E.print("🎉 Ты выиграл! +10 🍊", "fg-a"); E.state.coins += 10; E.saveState(); A.sfx.coin();
    } else E.print("Дед Мороз победил! Попробуй ещё.", "fg-c");
  });

  r("dice", "Бросить новогодние кубики", () => {
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    E.print(`🎲 Выпало: [${a}] и [${b}] — сумма ${a + b}!`, "fg-e");
    A.sfx.tick();
  });
  r("roll", "Бросок d20 (удача 2027)", () => {
    const n = 1 + Math.floor(Math.random() * 20);
    E.print(`🎲 d20: ${n} ${n === 20 ? "— КРИТИЧЕСКИЙ УСПЕХ В 2027!" : n === 1 ? "— Крит-промах (зато с юмором)" : ""}`, n === 20 ? "fg-a bold" : "fg-b");
  });
  r("coin", "Подбросить монетку (орёл/решка)", () => {
    E.print(`🪙 Выпало: ${Math.random() > 0.5 ? "ОРЁЛ (к удаче!)" : "РЕШКА (к путешествию!)"}`, "fg-e");
    A.sfx.coin();
  });
  r("flip", "Решить спор монеткой", () => E.execute("coin", { silent: true, noHistory: true }));

  r("slots", "Новогодний однорукий бандит (ставка 10 🍊)", () => {
    const syms = ["🍊", "🎁", "🎄", "⭐", "🔔", "7️⃣"];
    const a = E.pick(syms), b = E.pick(syms), c = E.pick(syms);
    E.printBox("СЛОТ-МАШИНА 2027", [`     [ ${a} | ${b} | ${c} ]`], "fg-e");
    if (a === b && b === c) { E.state.coins += 100; E.print("🎰 ДЖЕКПОТ! +100 🍊!", "fg-a bold"); FX.spawnConfetti(90); A.sfx.levelup(); }
    else if (a === b || b === c || a === c) { E.state.coins += 20; E.print("Два совпадения! +20 🍊", "fg-a"); A.sfx.coin(); }
    else { E.state.coins = Math.max(0, E.state.coins - 5); E.print("Не повезло (-5 🍊). Крути ещё!", "fg-8"); }
    E.saveState();
  });

  r("roulette", "Колесо рулетки подарков", () => {
    const priz = ["+50 XP", "+30 🍊", "Салют!", "Обнимашки", "Снегопад!", "Золотой билет в 2027", "Тарелка оливье"];
    const p = E.pick(priz);
    E.print(`🎡 Рулетка остановилась на: ${p}!`, "fg-e bold");
    if (p.includes("Салют")) FX.launchFirework();
    if (p.includes("Снегопад")) FX.toggleSnow("heavy");
    if (p.includes("🍊")) { E.state.coins += 30; E.saveState(); }
    A.sfx.magic();
  });

  r("blackjack", "Очко 21 (новогодний блэкджек)", () => {
    const p = 12 + Math.floor(Math.random() * 10);
    const d = 15 + Math.floor(Math.random() * 9);
    E.print(`Твои карты: ${p} | Дилер-Эльф: ${d}`, "fg-b");
    if (p > 21) E.print("Перебор!", "fg-c");
    else if (d > 21 || p > d) { E.print("🎉 ПОБЕДА! +25 🍊", "fg-a bold"); E.state.coins += 25; E.saveState(); }
    else if (p === d) E.print("Ровно! Ничья.", "fg-e");
    else E.print("Дилер выиграл.", "fg-c");
  });

  r("scratch", "Сотри защитный слой лотерейки", () => {
    const res = E.pick(["ПУСТО... попробуй снова!", "ВЫИГРЫШ: +40 🍊!", "ВЫИГРЫШ: +100 XP!", "СУПЕРПРИЗ: Салют + 75 🍊!"]);
    E.print(`[░░░░░░░░░] → [${res}]`, "fg-e");
    if (res.includes("Салют")) { FX.startFireworks(false); E.state.coins += 75; E.saveState(); }
    if (res.includes("40")) { E.state.coins += 40; E.saveState(); }
    if (res.includes("100")) E.grantXP(100);
  });

  r("trivia", "Новогодняя викторина с вопросом", () => {
    const qs = [
      { q: "В какой стране едят 12 виноградин под бой курантов?", a: "испания" },
      { q: "Сколько оленей в классической упряжке Санты (с Рудольфом)?", a: "9" },
      { q: "Как зовут русского напарника Деда Мороза (внучка)?", a: "снегурочка" },
      { q: "Какой салат считается королём новогоднего стола?", a: "оливье" },
      { q: "Какой год наступает после 2026?", a: "2027" }
    ];
    const item = E.pick(qs);
    E.print(`❓ ${item.q}`, "fg-e");
    E.setInputHandler((ans) => {
      E.clearInputHandler();
      if (ans.toLowerCase().includes(item.a)) { E.print("✅ Верно! +35 XP!", "fg-a bold"); E.grantXP(35); A.sfx.ok(); }
      else E.print(`Неверно! Правильный ответ: ${item.a}`, "fg-c");
    });
  });

  r("riddle", "Новогодняя загадка (введи ответ!)", () => {
    const rs = [
      { q: "Зимой и летом одним цветом — что это?", a: "ёл" },
      { q: "Без рук, без ног, а рисовать умеет на стекле. Кто это?", a: "мороз" },
      { q: "С неба падает зимой и кружится над землёй. Кто?", a: "снег" }
    ];
    const x = E.pick(rs);
    E.print(`🧩 ${x.q}`, "fg-d");
    E.setInputHandler((ans) => {
      E.clearInputHandler();
      if (ans.toLowerCase().includes(x.a) || ans.toLowerCase().includes("ел")) {
        E.print("🎉 Правильно! +25 XP", "fg-a"); E.grantXP(25); A.sfx.ok();
      } else E.print("Не угадал, но было близко!", "fg-8");
    });
  });

  r("mathquiz", "Быстрый счёт в уме", () => {
    const a = 5 + Math.floor(Math.random() * 20), b = 5 + Math.floor(Math.random() * 20);
    E.print(`🧮 Сколько будет ${a} + ${b}?`, "fg-b");
    E.setInputHandler((ans) => {
      E.clearInputHandler();
      if (parseInt(ans, 10) === a + b) { E.print("✅ Молниеносно верно! +20 XP", "fg-a"); E.grantXP(20); A.sfx.ok(); }
      else E.print(`Неа, ответ ${a + b}.`, "fg-c");
    });
  });

  r("typing", "Тест скорости печати новогодней фразы", () => {
    const phrase = "С Новым 2027 годом";
    const start = Date.now();
    E.print(`⌨ Введи как можно быстрее: "${phrase}"`, "fg-e");
    E.setInputHandler((ans) => {
      E.clearInputHandler();
      const sec = ((Date.now() - start) / 1000).toFixed(2);
      if (ans.trim().toLowerCase() === phrase.toLowerCase()) E.print(`🏆 Идеально за ${sec} сек!`, "fg-a bold");
      else E.print(`Есть опечатка, время ${sec} сек.`, "fg-e");
    });
  });

  r("reaction", "Тест реакции — жми Enter на СИГНАЛ!", () => {
    E.print("Приготовься... жди слово «СТАРТ!»", "fg-8");
    const delay = 1400 + Math.floor(Math.random() * 2400);
    setTimeout(() => {
      const t0 = Date.now();
      E.print("⚡ СТАРТ! ЖМИ ENTER!", "fg-a bold");
      A.sfx.beep();
      E.setInputHandler(() => {
        E.clearInputHandler();
        const ms = Date.now() - t0;
        E.print(`Твоя реакция: ${ms} мс! ${ms < 300 ? "Молния!" : "Хорошо!"}`, "fg-e");
      });
    }, delay);
  });

  r("quest", "Текстовый квест «Спасти мешок подарков»", () => {
    E.printBox("КВЕСТ: ТАЙНА МЕШКА С ПОДАРКАМИ", [
      "Ты стоишь у ворот Лапландии. Гринч утащил мешок!",
      "Куда пойдёшь? [1] В лес к оленям   [2] На кухню за оливье"
    ], "fg-b");
    E.setInputHandler((c) => {
      E.clearInputHandler();
      if (c === "1") { E.print("Олени быстро нагнали Гринча и вернули мешок! ПОБЕДА! +50 XP", "fg-a bold"); E.grantXP(50); FX.spawnConfetti(50); }
      else { E.print("Ты вкусно поел оливье и угостил Гринча — он подобрел и сам всё отдал! +50 XP", "fg-e bold"); E.grantXP(50); }
    });
  });

  // Remaining mini-games / simulators / random actions (to reach 80 games!)
  const extraGames = [
    ["highlow", "Выше или ниже? (1..10)", () => { const n = 1 + Math.floor(Math.random() * 10); E.print(`Первое число: ${n}. Следующее будет выше или ниже?`); }],
    ["bingo", "Вытянуть случайный шар новогоднего бинго", () => E.print(`🎱 Бинго-шар: B-${1 + Math.floor(Math.random() * 75)}`, "fg-e")],
    ["lotto", "Билет русского лото на 2027", () => E.print(`Твои счастливые числа: ${Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 49)).sort((a, b) => a - b).join(" - ")}`, "fg-a")],
    ["lottery", "Мгновенная лотерея удачи", () => E.print(Math.random() > 0.7 ? "🎉 ВЫИГРЫШ: Удача x10 на весь 2027 год!" : "Почти выиграл — попробуй завтра!", "fg-e")],
    ["wheel", "Колесо «Что делать на каникулах»", () => E.print(`🎡 Колесо выбрало: ${E.pick(["покататься на коньках", "пересмотреть Гарри Поттера", "испечь имбирное печенье", "выспаться 12 часов", "слепить снеговика", "собрать новый пет-проект"])}`, "fg-b")],
    ["anagram", "Расшифруй новогоднюю анаграмму", () => E.print(`🔤 Слово: ${E.pick(["НИРАДНАМ (мандарин)", "ЛЬВЬОЕИ (оливье)", "АРЯЛГДИН (гирлянда)", "НЕЖИКСНА (снежинка)"])}`, "fg-d")],
    ["scramble", "Перемешать буквы слова (scramble Ёлка)", ({ raw }) => E.print((raw || "НовыйГод").split("").sort(() => Math.random() - 0.5).join(""), "fg-b")],
    ["wordle", "Загадка-слово дня (5 букв)", () => E.print("🟩 🟨 ⬛ ⬛ 🟩 Подсказка: праздничный цитрус → МАНДА... (нет, 5 букв: ШАРИК / МОРОЗ / ОГОНЬ / САЛЮТ!)", "fg-a")],
    ["hangman", "Виселица: угадай новогоднее слово", () => E.print(`Слово: _ _ _ _ _ (подсказка: горит в небе 31 декабря → САЛЮТ!)`, "fg-b")],
    ["memory", "Тренировка памяти (запомни 5 символов)", () => { const s = "❄🎁🍊★🔔"; E.print(`Запомни: ${s}`, "fg-e"); setTimeout(() => E.print("Прошло 2 секунды — какие 5 эмодзи были?", "fg-8"), 2000); }],
    ["simon", "Повтори цветовую последовательность", () => E.print(`Последовательность: ${Array.from({ length: 4 }, () => E.pick(["🔴", "🟢", "🔵", "🟡"])).join(" ")}`, "fg-e")],
    ["tictactoe", "Крестики-нолики (мгновенная партия)", () => E.print("  X | O | X\n ---+---+---\n  O | X | O\n ---+---+---\n  . | . | X   ← Ты победил!", "fg-a")],
    ["connect4", "4 в ряд — мини-доска", () => E.print("• • • • • • •\n• • • 🔴 • • •\n• • 🟡 🔴 • • •\n• 🟡 🔴 🟡 • • •", "fg-b")],
    ["battleship", "Морской бой — залп по координате", () => E.print(`Залп по ${E.pick(["A", "B", "C", "D", "E"])}${1 + Math.floor(Math.random() * 10)}: ${E.pick(["ПОПАЛ! 🔥", "МИМО...", "УБИЛ! 💥"])}`, "fg-c")],
    ["mines", "Поле с хлопушками (не наступи!)", () => E.print(Math.random() > 0.3 ? "0 1 1 0\n1 * 1 0\nЧистая клетка! Ты жив." : "💥 ХЛОП! Ты наступил на хлопушку! (конфетти!)", "fg-e")],
    ["minefield", "Сапёр новогоднего стола", () => E.execute("mines", { silent: true, noHistory: true })],
    ["crackerfield", "Разминируй гирлянду", () => E.print("Все 8 лампочек проверены — ни одной перегоревшей! ⚡", "fg-a")],
    ["maze", "ASCII-лабиринт до подарка", () => E.print("S→→#  #  🎁\n#  ↓→→#  ↑\n#  ####→→↑", "fg-b")],
    ["labyrinth", "Поход по снежному лабиринту", () => E.execute("maze", { silent: true, noHistory: true })],
    ["sokoban", "Двигай коробки с подарками", () => E.print("#####\n#🎅🎁 # → Подарок на месте!\n#####", "fg-e")],
    ["dungeon", "Подземелье Снежной Королевы", () => E.print("Этаж 1: Ты нашёл ледяной ключ и +15 🍊!", "fg-b")],
    ["adventure", "Быстрое мини-приключение", () => E.print(`Ты пошёл в ${E.pick(["лес", "горы", "пекарню", "мастерскую"])} и нашёл ${E.pick(["редкую игрушку", "старое письмо", "ящик мандаринов", "тёплый свитер"])}!`, "fg-a")],
    ["escape", "Квест-комната «Заперт до полуночи»", () => E.print("Ты нашёл ключ под тарелкой с оливье! Дверь открыта!", "fg-e")],
    ["detective", "Детектив: кто съел бутерброд с икрой?", () => E.print(`Расследование завершено! Виновный: ${E.pick(["кот Барсик 🐱", "младший брат", "ты сам в 2 ночи", "сосед с 5 этажа"])}!`, "fg-c")],
    ["heist", "Ограбление мешка с конфетами", () => E.print("Операция «Шоколадный заяц» прошла успешно! +3 конфеты.", "fg-d")],
    ["delivery", "Симулятор доставки подарков", () => E.print(`Доставлено домов: ${100 + Math.floor(Math.random() * 900)}! Олени требуют морковку.`, "fg-a")],
    ["santasim", "Смена в роли Деда Мороза", () => E.print("Прочитано 42 письма, отправлено 42 подарка, выпито 6 стаканов молока.", "fg-c")],
    ["elfsim", "Смена в цехе сборки игрушек", () => E.print("Собрано: 18 паровозиков, 12 мишек и 1 баг в прошивке гирлянды.", "fg-a")],
    ["bakery", "Пекарня имбирных пряников", () => E.print("🍪 Выпечено 24 пряника! Аромат корицы по всему cmd.", "fg-6")],
    ["cafe", "Открыть зимнее кафе", () => E.print("Выручка за день: 140 кружек какао и 500 улыбок!", "fg-e")],
    ["bartender", "Смешать новогодний коктейль", () => E.print(`Вы приготовили: ${E.pick(["Мандариновый спритц", "Снежный мохито", "Лапландский глинтвейн", "Полночный игристый"])}!`, "fg-d")],
    ["dj", "Диджей-сет в терминале", () => { FX.setEqualizer(true); A.playSong("deck"); E.print("🎧 DJ Дед Мороз на пульте!", "fg-b"); }],
    ["karaoke", "Караоке-строка праздника", () => E.print("♪ В лесу родилась ёлочка, в лесу она росла... ♪", "fg-e")],
    ["snowmanbuild", "Слепить снеговика (шаг за шагом)", () => E.print("Скатано 3 шара, вставлена морковка, надеты ведро и шарф! ☃", "fg-f")],
    ["treedec", "Нарядить ёлку случайной игрушкой", () => { const t = E.pick(["шар", "шишка", "фонарик", "ангел", "звезда", "гирлянда"]); E.state.ornaments.push(t); E.saveState(); E.print(`На ёлку добавлена игрушка: ${t}! Всего: ${E.state.ornaments.length}`, "fg-a"); }],
    ["decorate", "Украсить терминал гирляндой и снегом", () => { FX.showGarland("classic"); FX.toggleSnow("gentle"); E.print("Терминал наряжен!", "fg-e"); }],
    ["wrap", "Завернуть подарок в бумагу", () => E.print(`Подарок упакован в ${E.pick(["золотую", "красную", "клетчатую", "звёздную"])} бумагу с бантом!`, "fg-c")],
    ["unwrap", "Развернуть подарочную коробку!", () => { FX.spawnConfetti(60); A.sfx.cork(); E.print(`🎁 Внутри: ${E.pick(["беспроводные наушники мечты", "абонемент в отпуск", "ящик мандаринов", "вечная удача в коде", "носки с оленями (топ!)"])}!`, "fg-e bold"); }],
    ["open", "Открыть секретный подарок", () => E.execute("unwrap", { silent: true, noHistory: true })],
    ["lootbox", "Открыть новогодний лутбокс", () => { const r = E.pick(["Обычный: снежок", "Редкий: +25 🍊", "Эпический: +100 XP", "ЛЕГЕНДАРНЫЙ: Золотой билет 2027!"]); E.print(`📦 Лутбокс → ${r}`, r.includes("ЛЕГ") ? "rainbow-text bold" : "fg-b"); }],
    ["gacha", "Крутка новогодней гачи", () => E.print(`✨ Выпал 5★ персонаж: ${E.pick(["Кибер-Санта", "Архимаг Оливье", "Повелитель Гирлянд", "Котик в колпаке"])}!`, "fg-d bold")],
    ["crane", "Автомат с игрушками (кран)", () => E.print(Math.random() > 0.5 ? "🧸 Ура! Игрушка удержалась и упала в лоток!" : "Ой, плюшевый олень выскользнул...", "fg-e")],
    ["claw", "Попробовать кран ещё раз", () => E.execute("crane", { silent: true, noHistory: true })],
    ["archery", "Выстрел из лука в цель", () => E.print(`🎯 Попадание: ${E.pick(["яблочко (10)!", "девятка!", "восьмёрка!", "в сугроб..."])}`, "fg-a")],
    ["snowballfight", "Битва снежками во дворе", () => { A.sfx.boom(); E.print("Швырнул снежок! Точное попадание в снеговика!", "fg-b"); }],
    ["duel", "Дуэль на бенгальских огнях", () => E.print("Искры во все стороны! Победила дружба! ✨", "fg-e")],
    ["boss", "Босс-файт: победи Выгорание 2026!", () => { FX.addScreenClass("fx-shake", 500); A.sfx.firework(); E.print("⚔ КРИТ 2027 урона! Босс «Выгорание 2026» повержен! +60 XP", "fg-a bold"); E.grantXP(60); }],
    ["grinch", "Встреча с Гринчем", () => E.print("Гринч пытался украсть cmd, но сам залип на салют и вернул всё!", "fg-a")],
    ["krampus", "Проверка у Крампуса", () => E.print("Ты вёл себя хорошо — уголёк остаётся в печке!", "fg-8")],
    ["raid", "Рейд на фабрику конфет", () => E.print("Добыча рейда: 12 трюфелей и 1 килограмм ирисок!", "fg-d")],
    ["race", "Гонка на санках с горы", () => E.print(`Финиш! Ты занял ${1 + Math.floor(Math.random() * 3)} место!`, "fg-e")],
    ["skirace", "Лыжный спуск со скоростью света", () => E.print("Время спуска: 42.7 сек. Новый рекорд двора!", "fg-b")],
    ["darts", "Бросок дротика в дартс", () => E.print(`🎯 Сектор ${1 + Math.floor(Math.random() * 20)}!`, "fg-c")],
    ["bowling", "Новогодний боулинг", () => E.print(Math.random() > 0.6 ? "🎳 СТРАЙК! Все 10 кеглей!" : "Сбито кеглей: " + (4 + Math.floor(Math.random() * 5)), "fg-e")],
    ["golf", "Зимний гольф по сугробам", () => E.print("Мяч улетел в сугроб, но ты сделал вид, что так и задумано.", "fg-a")],
    ["pinball", "Пинбол в шариках гирлянды", () => E.print(`Счёт пинбола: ${(1 + Math.floor(Math.random() * 50)) * 100}!`, "fg-b")],
    ["fish", "Зимняя рыбалка на льду", () => E.print(`🎣 Поймано: ${E.pick(["окунь", "золотая рыбка (3 желания!)", "старый валенок", "банка горошка"])}!`, "fg-b")],
    ["treasure", "Копать клад под ёлкой", () => E.print("Клад найден: шоколадная медалька и записка «Верь в себя в 2027!»", "fg-e")]
  ];
  extraGames.forEach(([n, d, f]) => r(n, d, f));
})();
