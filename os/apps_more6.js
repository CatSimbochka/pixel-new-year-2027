/* ============================================================================
   os/apps_more6.js — 6 More Real Standalone Apps (#85..#90)
   85. Песочница Кода (codepad)   — live HTML/CSS/JS sandbox with templates
   86. Помодоро Фокус (pomodoro)  — 25/5/15 timer + progress ring + chime
   87. Платформер (platformer)    — jumping Santa collecting gifts
   88. Пароли (passgen)           — secure crypto password generator
   89. Конвертер (converter)      — length, weight, temp, speed, data
   90. Настроение (moodtrack)     — persistent mood diary & bar chart
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const reg = (def) => OS.regApp(def);

  // 85. Песочница Кода
  reg({
    id: "codepad", name: "Песочница Кода", icon: "codepad", category: "Система",
    desc: "Пиши HTML/CSS/JS и сразу смотри результат в окне!", w: 740, h: 490,
    render(body) {
      const tpls = {
        card: `<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0d1328;color:#ffd84a;font-family:sans-serif;text-align:center}h1{font-size:32px;text-shadow:0 0 18px #ffd84a}</style><div><h1>★ С 2027 ГОДОМ! ★</h1><p style="color:#72e8ff">Измени этот код слева!</p></div>`,
        btn: `<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#101830}button{padding:16px 28px;font-size:20px;background:#d94350;color:#fff;border:3px solid #ffd84a;cursor:pointer}</style><button onclick="this.textContent='УРА! '+(+this.dataset.n+1);this.dataset.n=+this.dataset.n+1" data-n="0">Жми! 0</button>`,
        snow: `<style>body{margin:0;overflow:hidden;background:#091024}</style><canvas id=c></canvas><script>const c=document.getElementById('c'),g=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const s=Array.from({length:80},()=>({x:Math.random()*c.width,y:Math.random()*c.height,v:1+Math.random()*2}));function f(){g.fillStyle='rgba(9,16,36,.3)';g.fillRect(0,0,c.width,c.height);g.fillStyle='#fff';s.forEach(p=>{p.y+=p.v;if(p.y>c.height)p.y=0;g.fillRect(p.x,p.y,3,3)});requestAnimationFrame(f)}f()</script>`
      };
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn accent" id="cpRun">▶ Запустить</button>
        <button class="px-btn" data-t="card">Открытка</button>
        <button class="px-btn" data-t="btn">Кликер</button>
        <button class="px-btn" data-t="snow">Снег JS</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px;flex:1;min-height:0">
        <textarea id="cpCode" class="px-textarea" style="font-family:var(--font-mono);font-size:12px">${OS.esc(tpls.card)}</textarea>
        <iframe id="cpFrame" sandbox="allow-scripts" style="width:100%;height:100%;border:2px solid var(--line-soft);background:#fff"></iframe>
      </div>`;
      const run = () => { body.querySelector("#cpFrame").srcdoc = body.querySelector("#cpCode").value; };
      body.querySelector("#cpRun").onclick = run;
      body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { body.querySelector("#cpCode").value = tpls[b.dataset.t]; run(); });
      run();
    }
  });

  // 86. Помодоро Фокус
  reg({
    id: "pomodoro", name: "Помодоро", icon: "pomodoro", category: "Утилиты",
    desc: "Таймер фокусировки 25 / 5 / 15 минут с кольцом прогресса и звуком!", w: 380, h: 410,
    render(body) {
      let total = 25 * 60, left = total, timer = null, sessions = 0;
      body.innerHTML = `<div class="app-pad center-col">
        <div class="mixer-row"><button class="px-btn active" data-m="25">25 мин</button><button class="px-btn" data-m="5">5 мин</button><button class="px-btn" data-m="15">15 мин</button></div>
        <canvas id="pmCv" width="200" height="200"></canvas>
        <div class="mixer-row"><button class="px-btn accent" id="pmGo">▶ Старт</button><button class="px-btn" id="pmR">Сброс</button></div>
        <div id="pmSt" class="app-hint">Сессий завершено: 0</div>
      </div>`;
      const cv = body.querySelector("#pmCv"), ctx = cv.getContext("2d");
      const draw = () => {
        ctx.clearRect(0, 0, 200, 200);
        const pct = 1 - left / Math.max(1, total);
        ctx.strokeStyle = "#223057"; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(100, 100, 78, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#4ef28f"; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(100, 100, 78, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.stroke();
        const m = Math.floor(left / 60), s = left % 60;
        ctx.fillStyle = "#ffd84a"; ctx.font = "bold 28px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`, 100, 100);
      };
      body.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
        clearInterval(timer); timer = null; body.querySelector("#pmGo").textContent = "▶ Старт";
        total = Number(b.dataset.m) * 60; left = total;
        body.querySelectorAll("[data-m]").forEach(x => x.classList.remove("active")); b.classList.add("active"); draw();
      });
      body.querySelector("#pmGo").onclick = (e) => {
        if (timer) { clearInterval(timer); timer = null; e.target.textContent = "▶ Старт"; return; }
        e.target.textContent = "❚❚ Пауза";
        timer = setInterval(() => {
          left--;
          if (left <= 0) {
            clearInterval(timer); timer = null; left = 0; sessions++;
            body.querySelector("#pmGo").textContent = "▶ Старт";
            body.querySelector("#pmSt").textContent = `Сессий завершено: ${sessions}`;
            A.sfx.chime(); OS.toast("⏰ Помодоро завершён!", "Сделай короткий перерыв!", "ok");
          }
          draw();
        }, 1000);
      };
      body.querySelector("#pmR").onclick = () => { clearInterval(timer); timer = null; left = total; body.querySelector("#pmGo").textContent = "▶ Старт"; draw(); };
      draw();
      return () => clearInterval(timer);
    }
  });

  // 87. Платформер 2027
  reg({
    id: "platformer", name: "Платформер", icon: "platformer", category: "Игры",
    desc: "Прыгай по снежным платформам и собери все 6 подарков (←→ / Пробел)!", w: 620, h: 410,
    render(body) {
      const plats = [
        { x: 0, y: 270, w: 560, h: 40 },
        { x: 60, y: 210, w: 110, h: 16 }, { x: 220, y: 170, w: 120, h: 16 },
        { x: 380, y: 130, w: 130, h: 16 }, { x: 140, y: 110, w: 110, h: 16 }
      ];
      let px, py, vx, vy, onG, gifts, got, keys = {}, raf;
      const reset = () => {
        px = 40; py = 230; vx = 0; vy = 0; onG = false; got = 0;
        gifts = [{ x: 110, y: 186, ok: true }, { x: 270, y: 146, ok: true }, { x: 430, y: 106, ok: true }, { x: 185, y: 86, ok: true }, { x: 490, y: 246, ok: true }, { x: 330, y: 246, ok: true }];
      };
      body.innerHTML = `<div class="app-toolbar"><span id="pfSt" class="game-stat">Подарков: 0 / 6</span><button class="px-btn" id="pfR">Заново</button></div>
        <div class="center-box"><canvas id="pfCv" width="560" height="300" class="game-canvas-sm"></canvas></div>
        <div class="mixer-row" style="justify-content:center;padding:4px 8px 8px">
          <button type="button" class="px-btn" id="pfL">◀ Влево</button>
          <button type="button" class="px-btn accent" id="pfJ">▲ Прыжок</button>
          <button type="button" class="px-btn" id="pfRt">Вправо ▶</button>
        </div>`;
      const cv = body.querySelector("#pfCv"), ctx = cv.getContext("2d");
      const kd = (e) => { keys[e.key] = true; if (["ArrowUp","ArrowLeft","ArrowRight"," "].includes(e.key) && e.target.tagName !== "INPUT") e.preventDefault(); if ((e.key === " " || e.key === "ArrowUp") && onG) { vy = -10.5; onG = false; A.sfx.tick(); } };
      const ku = (e) => { keys[e.key] = false; };
      window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
      const bindHold = (sel, k) => {
        const el = body.querySelector(sel);
        const on = (e) => { e.preventDefault(); keys[k] = true; };
        const off = () => { keys[k] = false; };
        el.addEventListener("mousedown", on); el.addEventListener("touchstart", on, { passive: false });
        el.addEventListener("mouseup", off); el.addEventListener("mouseleave", off); el.addEventListener("touchend", off);
      };
      bindHold("#pfL", "ArrowLeft"); bindHold("#pfRt", "ArrowRight");
      body.querySelector("#pfJ").addEventListener("pointerdown", (e) => { e.preventDefault(); if (onG) { vy = -10.5; onG = false; A.sfx.tick(); } });
      body.querySelector("#pfR").onclick = reset; reset();
      const loop = () => {
        vx = (keys.ArrowRight || keys.d ? 3.8 : 0) - (keys.ArrowLeft || keys.a ? 3.8 : 0);
        vy += 0.5; px = Math.max(0, Math.min(538, px + vx)); py += vy; onG = false;
        plats.forEach(p => {
          if (px + 22 > p.x && px < p.x + p.w && vy >= 0 && py + 24 >= p.y && py + 24 <= p.y + 18) { py = p.y - 24; vy = 0; onG = true; }
        });
        gifts.forEach(g => { if (g.ok && Math.hypot(px + 11 - g.x, py + 12 - g.y) < 22) { g.ok = false; got++; A.sfx.coin(); } });
        ctx.fillStyle = "#0e1a36"; ctx.fillRect(0, 0, 560, 300);
        plats.forEach(p => { ctx.fillStyle = "#287556"; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = "#eef6ff"; ctx.fillRect(p.x, p.y, p.w, 5); });
        gifts.forEach(g => { if (g.ok) { ctx.fillStyle = "#ffd84a"; ctx.fillRect(g.x - 9, g.y - 9, 18, 18); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(g.x - 2, g.y - 9, 4, 18); } });
        ctx.fillStyle = "#d94350"; ctx.fillRect(px, py, 22, 24); ctx.fillStyle = "#ffd84a"; ctx.fillRect(px + 3, py - 4, 16, 5);
        body.querySelector("#pfSt").textContent = got === 6 ? "🏆 ВСЕ ПОДАРКИ СОБРАНЫ!" : `Подарков: ${got} / 6 (←→ Пробел)`;
        raf = requestAnimationFrame(loop);
      };
      loop();
      return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
    }
  });

  // 88. Генератор Паролей
  reg({
    id: "passgen", name: "Пароли", icon: "passgen", category: "Утилиты",
    desc: "Надёжный генератор паролей на Web Crypto API с копированием!", w: 460, h: 350,
    render(body) {
      body.innerHTML = `<div class="app-pad">
        <div id="pgOut" class="calc-disp" style="text-align:center;font-size:14px;word-break:break-all"></div>
        <label class="px-label">Длина: <b id="pgLenV">16</b> <input id="pgLen" type="range" min="8" max="36" value="16" /></label>
        <div class="mixer-row">
          <label><input id="pgUp" type="checkbox" checked /> A-Z</label>
          <label><input id="pgNum" type="checkbox" checked /> 0-9</label>
          <label><input id="pgSym" type="checkbox" checked /> !@#$</label>
        </div>
        <div class="mixer-row"><button class="px-btn accent" id="pgGen">Сгенерировать</button><button class="px-btn" id="pgCp">Копировать</button></div>
      </div>`;
      const gen = () => {
        let chars = "abcdefghijklmnopqrstuvwxyz";
        if (body.querySelector("#pgUp").checked) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        if (body.querySelector("#pgNum").checked) chars += "0123456789";
        if (body.querySelector("#pgSym").checked) chars += "!@#$%^&*-_=+?";
        const len = Number(body.querySelector("#pgLen").value);
        body.querySelector("#pgLenV").textContent = len;
        const buf = new Uint32Array(len);
        const c = window.crypto || window.msCrypto;
        if (c && c.getRandomValues) c.getRandomValues(buf);
        else for (let i = 0; i < len; i++) buf[i] = Math.floor(Math.random() * 0xffffffff);
        body.querySelector("#pgOut").textContent = Array.from(buf, x => chars[x % chars.length]).join("");
      };
      body.querySelector("#pgLen").oninput = gen;
      body.querySelector("#pgGen").onclick = () => { gen(); A.sfx.tick(); };
      body.querySelector("#pgCp").onclick = () => {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(body.querySelector("#pgOut").textContent).catch(() => {});
        OS.toast("Пароль скопирован!", "", "ok");
      };
      gen();
    }
  });

  // 89. Конвертер единиц
  reg({
    id: "converter", name: "Конвертер", icon: "converter", category: "Утилиты",
    desc: "Быстрый перевод температуры, длины, веса и мегабайт!", w: 460, h: 350,
    render(body) {
      const modes = {
        temp: ["°C → °F", v => (v * 9 / 5 + 32).toFixed(1) + " °F"],
        len:  ["км → мили", v => (v * 0.621371).toFixed(2) + " миль"],
        wt:   ["кг → фунты", v => (v * 2.20462).toFixed(2) + " lb"],
        data: ["ГБ → МБ", v => (v * 1024).toFixed(0) + " МБ"],
        spd:  ["км/ч → м/с", v => (v / 3.6).toFixed(2) + " м/с"]
      };
      body.innerHTML = `<div class="app-pad">
        <select id="cvMode" class="px-select">${Object.entries(modes).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join("")}</select>
        <input id="cvVal" type="number" class="px-input" value="10" />
        <div id="cvOut" class="calc-disp" style="text-align:center">50.0 °F</div>
      </div>`;
      const upd = () => {
        const m = modes[body.querySelector("#cvMode").value] || modes.temp;
        body.querySelector("#cvOut").textContent = m[1](Number(body.querySelector("#cvVal").value) || 0);
      };
      body.querySelector("#cvMode").onchange = upd;
      body.querySelector("#cvVal").oninput = upd;
      upd();
    }
  });

  // 90. Трекер Настроения
  reg({
    id: "moodtrack", name: "Настроение", icon: "moodtrack", category: "Уют",
    desc: "Отмечай своё настроение каждый день и смотри статистику!", w: 470, h: 410,
    render(body) {
      const KEY = "ny_moods_v1";
      let logs = [];
      try { logs = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify(logs.slice(-40))); } catch {} };
      const draw = () => {
        body.innerHTML = `<div class="app-pad">
          <div class="app-status">Как ты сегодня?</div>
          <div class="mixer-row">${[["😄","Отлично"],["😊","Хорошо"],["😐","Норм"],["😴","Устал"],["🥶","Морозно"]].map(([em, lbl]) => `<button class="px-btn" data-m="${em} ${lbl}">${em} ${lbl}</button>`).join("")}</div>
          <div class="app-status" style="margin-top:8px">История (${logs.length}):</div>
          <div id="mdList" class="col-btns" style="max-height:210px;overflow-y:auto"></div>
        </div>`;
        body.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
          logs.unshift({ val: b.dataset.m, date: new Date().toLocaleString("ru-RU").slice(0, 16) });
          save(); A.sfx.coin(); OS.toast("Настроение записано!", b.dataset.m, "ok"); draw();
        });
        logs.forEach(l => {
          const r = document.createElement("div"); r.className = "todo-row";
          r.innerHTML = `<span>${OS.esc(l.val)}</span><span class="fg-8">${OS.esc(l.date)}</span>`;
          body.querySelector("#mdList").appendChild(r);
        });
      };
      draw();
    }
  });
})();
