/* ============================================================================
   os/apps_to_100.js — Milestone Pack: Apps #91..#100 (EXACTLY 100 Desktop Apps!)
   91. Реакция (reaction)       96. Математика (mathtrain)
   92. CPS-тест (cps)           97. Код-Матрица PNG (barcode_gen)
   93. Печать (typing)          98. Метроном (metronome)
   94. Дыхание Дзен (breathe)   99. Морзе-Студия (morse_app)
   95. Решатор (decider)       100. Зал Славы 100! (halloffame)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const reg = (def) => OS.regApp(def);

  // 91. Тест реакции
  reg({
    id: "reaction", name: "Реакция (мс)", icon: "reaction", category: "Игры",
    desc: "Жди зелёный экран и кликай как можно быстрее!", w: 420, h: 320,
    render(body) {
      const getLS = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const setLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      let state = "idle", t0 = 0, timer = null, best = Number(getLS("ny_react_best") || 0);
      body.innerHTML = `<button id="rcPad" style="width:100%;height:100%;border:none;background:#1a264d;color:#fff;font-size:20px;font-weight:700;cursor:pointer">Нажми, чтобы начать<br><small style="opacity:.7">Рекорд: ${best ? best + " мс" : "—"}</small></button>`;
      const pad = body.querySelector("#rcPad");
      pad.onclick = () => {
        if (state === "idle" || state === "done") {
          state = "wait"; pad.style.background = "#b52432"; pad.innerHTML = "ЖДИ ЗЕЛЁНЫЙ...";
          timer = setTimeout(() => { state = "go"; t0 = performance.now(); pad.style.background = "#1f8a4c"; pad.innerHTML = "ЖМИ СЕЙЧАС!"; A.sfx.beep(); }, 1200 + Math.random() * 2500);
        } else if (state === "wait") {
          clearTimeout(timer); state = "done"; pad.style.background = "#b86b28"; pad.innerHTML = "Слишком рано! Нажми ещё раз.";
        } else if (state === "go") {
          const ms = Math.round(performance.now() - t0); state = "done";
          if (!best || ms < best) { best = ms; setLS("ny_react_best", String(best)); }
          pad.style.background = "#1a264d"; pad.innerHTML = `⚡ ${ms} мс!<br><small>Рекорд: ${best} мс (клик — заново)</small>`;
          A.sfx.coin();
        }
      };
      return () => clearTimeout(timer);
    }
  });

  // 92. CPS-тест
  reg({
    id: "cps", name: "CPS Тест", icon: "cps", category: "Игры",
    desc: "Сколько кликов в секунду ты сделаешь за 5 секунд?", w: 400, h: 330,
    render(body) {
      const getLS = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const setLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      let running = false, clicks = 0, left = 5, timer = null, best = Number(getLS("ny_cps_best") || 0);
      body.innerHTML = `<div class="app-pad center-col">
        <div id="cpSt" class="app-status">Рекорд: ${best.toFixed(1)} CPS</div>
        <button id="cpBtn" class="px-btn accent big-btn" style="width:240px;height:120px;font-size:20px">КЛИКНИ ДЛЯ СТАРТА</button>
        <div id="cpInfo" class="app-hint">5 секунд на максимум!</div></div>`;
      const btn = body.querySelector("#cpBtn");
      btn.onclick = () => {
        if (!running) {
          running = true; clicks = 1; left = 5;
          btn.textContent = "КЛИКАЙ! (1)";
          timer = setInterval(() => {
            left--;
            const infoEl = body.querySelector("#cpInfo");
            if (infoEl) infoEl.textContent = `Осталось: ${left} с`;
            if (left <= 0) {
              clearInterval(timer); running = false;
              const cps = clicks / 5;
              if (cps > best) { best = cps; setLS("ny_cps_best", String(best)); }
              const stEl = body.querySelector("#cpSt");
              if (stEl) stEl.textContent = `Итог: ${cps.toFixed(1)} CPS (Рекорд: ${best.toFixed(1)})`;
              btn.textContent = "ЕЩЁ РАЗ"; A.sfx.coin();
            }
          }, 1000);
        } else { clicks++; btn.textContent = `КЛИКАЙ! (${clicks})`; }
      };
      return () => clearInterval(timer);
    }
  });

  // 93. Скорость печати
  reg({
    id: "typing", name: "Печать (скорость)", icon: "typing", category: "Игры",
    desc: "Проверь скорость набора новогодних фраз (зн/мин)!", w: 540, h: 350,
    render(body) {
      const phrases = ["С Новым 2027 годом!","Пусть исполнятся самые тёплые мечты.","Оливье и мандарины уже на столе.","Пиксельный снег тихо падает на деревню."];
      let target = phrases[0], t0 = 0;
      body.innerHTML = `<div class="app-pad">
        <div class="card-info" id="tyTxt" style="font-size:18px;color:var(--accent)">${target}</div>
        <input id="tyIn" class="px-input" placeholder="Начни печатать фразу выше..." />
        <div class="mixer-row"><button class="px-btn accent" id="tyNew">Другая фраза</button><span id="tyRes" class="game-stat"></span></div>
      </div>`;
      const inp = body.querySelector("#tyIn");
      inp.oninput = () => {
        if (!t0) t0 = Date.now();
        if (inp.value === target) {
          const sec = (Date.now() - t0) / 1000;
          const cpm = Math.round((target.length / Math.max(0.5, sec)) * 60);
          body.querySelector("#tyRes").textContent = `🏆 ${sec.toFixed(2)} с (${cpm} зн/мин)!`;
          A.sfx.levelup(); t0 = 0;
        }
      };
      body.querySelector("#tyNew").onclick = () => {
        target = phrases[Math.floor(Math.random() * phrases.length)];
        body.querySelector("#tyTxt").textContent = target; inp.value = ""; t0 = 0; body.querySelector("#tyRes").textContent = ""; inp.focus();
      };
    }
  });

  // 94. Дыхание Дзен
  reg({
    id: "breathe", name: "Дыхание Дзен", icon: "breathe", category: "Уют",
    desc: "Анимированный круг дыхания 4-4-6 для спокойствия и перезагрузки!", w: 380, h: 390,
    render(body) {
      let raf, t = 0;
      body.innerHTML = `<div class="app-pad center-col"><canvas id="brCv" width="240" height="240"></canvas><div id="brLbl" class="app-status">Вдох...</div></div>`;
      const cv = body.querySelector("#brCv"), ctx = cv.getContext("2d");
      const loop = () => {
        t += 0.016;
        const cycle = t % 14;
        let r = 45, lbl = "Вдох (4с)";
        if (cycle < 4) { r = 40 + (cycle / 4) * 58; lbl = "Вдох (4с)"; }
        else if (cycle < 8) { r = 98; lbl = "Пауза (4с)"; }
        else { r = 98 - ((cycle - 8) / 6) * 58; lbl = "Выдох (6с)"; }
        ctx.clearRect(0, 0, 240, 240);
        ctx.fillStyle = "rgba(114,232,255,0.18)"; ctx.beginPath(); ctx.arc(120, 120, r + 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#72e8ff"; ctx.beginPath(); ctx.arc(120, 120, r, 0, Math.PI * 2); ctx.fill();
        body.querySelector("#brLbl").textContent = lbl;
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(raf);
    }
  });

  // 95. Решатор
  reg({
    id: "decider", name: "Решатор", icon: "decider", category: "Утилиты",
    desc: "Не можешь выбрать? Впиши варианты — случайный выбор с анимацией!", w: 430, h: 370,
    render(body) {
      body.innerHTML = `<div class="app-pad">
        <textarea id="dcIn" class="px-textarea" style="min-height:110px">Пицца\nСуши\nОливье\nПельмени\nБургер</textarea>
        <button class="px-btn accent" id="dcGo">🎲 Выбрать!</button>
        <div id="dcOut" class="calc-disp" style="text-align:center">—</div>
      </div>`;
      body.querySelector("#dcGo").onclick = () => {
        const list = body.querySelector("#dcIn").value.split("\n").map(s => s.trim()).filter(Boolean);
        if (!list.length) return;
        let i = 0; const iv = setInterval(() => {
          body.querySelector("#dcOut").textContent = list[Math.floor(Math.random() * list.length)];
          A.sfx.tick();
          if (++i > 12) { clearInterval(iv); A.sfx.coin(); }
        }, 70);
      };
    }
  });

  // 96. Математический тренажёр
  reg({
    id: "mathtrain", name: "Математика", icon: "mathtrain", category: "Игры",
    desc: "Быстрый счёт в уме на серию правильных ответов!", w: 390, h: 320,
    render(body) {
      let ans = 0, streak = 0;
      const next = () => {
        const a = 2 + Math.floor(Math.random() * 12), b = 2 + Math.floor(Math.random() * 12);
        const mul = Math.random() > 0.5;
        ans = mul ? a * b : a + b;
        body.querySelector("#mtQ").textContent = `${a} ${mul ? "×" : "+"} ${b} = ?`;
        body.querySelector("#mtIn").value = ""; body.querySelector("#mtSt").textContent = `Серия: ${streak}`;
      };
      body.innerHTML = `<div class="app-pad center-col"><div id="mtSt" class="app-status">Серия: 0</div>
        <div id="mtQ" class="pixel-counter"></div>
        <div class="app-form-row"><input id="mtIn" type="number" class="px-input" style="max-width:120px"/><button class="px-btn accent" id="mtOk">OK</button></div></div>`;
      const check = () => {
        if (Number(body.querySelector("#mtIn").value) === ans) { streak++; A.sfx.coin(); OS.toast("Верно! +1"); }
        else { streak = 0; A.sfx.error(); OS.toast("Ответ: " + ans, "", "err"); }
        next();
      };
      body.querySelector("#mtOk").onclick = check;
      body.querySelector("#mtIn").onkeydown = (e) => { if (e.key === "Enter") check(); };
      next();
    }
  });

  // 97. Код-Матрица PNG
  reg({
    id: "barcode_gen", name: "Код-Матрица", icon: "barcode_gen", category: "Творчество",
    desc: "Преврати любой текст в уникальный пиксельный QR-паттерн (PNG)!", w: 410, h: 410,
    render(body) {
      body.innerHTML = `<div class="app-pad center-col">
        <div class="app-form-row" style="width:100%"><input id="bcIn" class="px-input" value="NewYear2027"/><button class="px-btn accent" id="bcDl">PNG ↓</button></div>
        <canvas id="bcCv" width="220" height="220" class="game-canvas-sm"></canvas></div>`;
      const cv = body.querySelector("#bcCv"), ctx = cv.getContext("2d");
      const draw = () => {
        const s = body.querySelector("#bcIn").value || "2027";
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 220, 220);
        const N = 11, sz = 18, off = 11;
        for (let y = 0; y < N; y++) for (let x = 0; x < 6; x++) {
          h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
          if (h % 2 === 0) {
            ctx.fillStyle = "#0d1328";
            ctx.fillRect(off + x * sz, off + y * sz, sz, sz);
            ctx.fillRect(off + (N - 1 - x) * sz, off + y * sz, sz, sz);
          }
        }
      };
      body.querySelector("#bcIn").oninput = draw;
      body.querySelector("#bcDl").onclick = () => { const a = document.createElement("a"); a.download = "matrix-2027.png"; a.href = cv.toDataURL("image/png"); a.click(); };
      draw();
    }
  });

  // 98. Метроном
  reg({
    id: "metronome", name: "Метроном", icon: "metronome", category: "Музыка",
    desc: "Точный Web Audio метроном 40–220 BPM со световым индикатором!", w: 380, h: 280,
    render(body) {
      let timer = null, beat = 0;
      body.innerHTML = `<div class="app-pad center-col">
        <div id="meVal" class="pixel-counter">120 BPM</div>
        <input id="meRng" type="range" min="40" max="220" value="120" style="width:100%"/>
        <div id="meDot" style="width:28px;height:28px;background:#223057;border:2px solid #070a17"></div>
        <button class="px-btn accent" id="meGo">▶ Старт</button></div>`;
      body.querySelector("#meRng").oninput = (e) => { body.querySelector("#meVal").textContent = e.target.value + " BPM"; };
      const stop = () => { clearTimeout(timer); timer = null; body.querySelector("#meGo").textContent = "▶ Старт"; };
      const tick = () => {
        const dot = body.querySelector("#meDot");
        const hi = beat % 4 === 0;
        A.tone(hi ? 1050 : 750, 0.04, "square", hi ? 0.45 : 0.25);
        dot.style.background = hi ? "#ffd84a" : "#4ef28f";
        setTimeout(() => { if (dot) dot.style.background = "#223057"; }, 90);
        beat++;
        timer = setTimeout(tick, Math.round(60000 / Number(body.querySelector("#meRng").value)));
      };
      body.querySelector("#meGo").onclick = () => { if (timer) stop(); else { body.querySelector("#meGo").textContent = "■ Стоп"; tick(); } };
      return stop;
    }
  });

  // 99. Морзе-Студия
  reg({
    id: "morse_app", name: "Азбука Морзе", icon: "morse_app", category: "Утилиты",
    desc: "Переводи текст в код Морзе и слушай звуковой сигнал!", w: 480, h: 330,
    render(body) {
      const MAP = { a:".-",b:"-...",c:"-.-.",d:"-..",e:".",f:"..-.",g:"--.",h:"....",i:"..",j:".---",k:"-.-",l:".-..",m:"--",n:"-.",o:"---",p:".--.",q:"--.-",r:".-.",s:"...",t:"-",u:"..-",v:"...-",w:".--",x:"-..-",y:"-.--",z:"--..","0":"-----","1":".----","2":"..---","3":"...--","4":"....-","5":".....","6":"-....","7":"--...","8":"---..","9":"----."," ":"/" };
      body.innerHTML = `<div class="app-pad">
        <input id="mrIn" class="px-input" value="HAPPY 2027" placeholder="Латиница или цифры..." />
        <div id="mrOut" class="calc-disp" style="text-align:left;font-size:13px;word-break:break-word"></div>
        <button class="px-btn accent" id="mrPlay">🔊 Воспроизвести сигнал</button>
      </div>`;
      const conv = () => {
        const res = body.querySelector("#mrIn").value.toLowerCase().split("").map(c => MAP[c] || "").join(" ");
        body.querySelector("#mrOut").textContent = res || "—";
        return res;
      };
      body.querySelector("#mrIn").oninput = conv;
      body.querySelector("#mrPlay").onclick = () => {
        const code = conv(); let t = 0;
        for (const ch of code) {
          if (ch === ".") { A.tone(720, 0.08, "sine", 0.35, t); t += 0.13; }
          else if (ch === "-") { A.tone(720, 0.22, "sine", 0.35, t); t += 0.27; }
          else t += 0.12;
        }
      };
      conv();
    }
  });

  // 100. Зал Славы 100!
  reg({
    id: "halloffame", name: "Зал Славы 100!", icon: "halloffame", category: "Праздник",
    desc: "Юбилейное приложение #100 — вся статистика твоей Pixel Village OS 2027!", w: 560, h: 420,
    render(body) {
      const E = window.NYEngine;
      body.innerHTML = `<div class="app-pad center-col">
        <div class="pixel-counter" style="font-size:18px;text-align:center">★ 100 ПРИЛОЖЕНИЙ ★</div>
        <div class="card-info" style="width:100%;line-height:1.7">
          🖥 Приложений на рабочем столе: <b>${OS.appOrder.length}</b><br>
          ⚡ Функций ОС: <b>${OS.featureOrder.length}</b><br>
          ⌨ Команд в cmd.exe: <b>${E ? E.cmdOrder.length : 1000}</b><br>
          💎 Открыто приложений: <b>${OS.state.openedApps.length} / ${OS.appOrder.length}</b><br>
          📚 Контент-база: <b>116 500+ элементов</b><br>
          🏆 Твой уровень: <b>${E ? E.getLevel() + " (" + E.getRank() + ")" : "1"}</b>
        </div>
        <button class="px-btn accent big-btn" id="hfBoom">🎆 ПРАЗДНОВАТЬ 100!</button>
      </div>`;
      body.querySelector("#hfBoom").onclick = () => { A.playSong("fanfare"); A.sfx.applause(); OS.openApp("salute"); OS.toast("★ ПОЗДРАВЛЯЕМ!", "100 приложений в Pixel Village OS 2027!", "ok"); };
    }
  });
})();
