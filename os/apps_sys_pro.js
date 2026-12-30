/* ============================================================================
   os/apps_sys_pro.js — 3 Real OS System Apps (#82..#84):
   82. Диспетчер Задач (taskmgr)     — live FPS graph, DOM stats, kill/focus windows
   83. Центр Уведомлений (notifcenter) — full history of all OS toasts
   84. Скринсейвер 2027 (screensaver) — fullscreen bouncing 2027 + fireworks
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const reg = (def) => OS.regApp(def);

  // 82. Диспетчер Задач
  reg({
    id: "taskmgr", name: "Диспетчер Задач", icon: "taskmgr", category: "Система",
    desc: "Живой график FPS, список открытых окон, закрытие и раскладка!", w: 540, h: 450,
    render(body) {
      let hist = Array(40).fill(60);
      body.innerHTML = `<div class="app-toolbar">
        <button class="px-btn" id="tmTile">Плиткой</button>
        <button class="px-btn" id="tmCasc">Каскадом</button>
        <button class="px-btn accent" id="tmKill">Закрыть все</button>
        <span id="tmStats" class="game-stat">FPS: 60</span>
      </div>
      <div class="center-box"><canvas id="tmCv" width="490" height="100" class="game-canvas-sm" style="width:100%"></canvas></div>
      <div class="app-pad" style="overflow-y:auto" id="tmList"></div>`;
      const cv = body.querySelector("#tmCv"), ctx = cv.getContext("2d");

      const refresh = () => {
        const fps = window.NYPower ? window.NYPower.getFps() : 60;
        hist.push(Math.min(120, fps)); hist.shift();
        const nodes = document.querySelectorAll("*").length;
        const wins = Array.from(document.querySelectorAll(".os-window"));
        body.querySelector("#tmStats").textContent = `FPS: ${fps} | Окон: ${wins.length} | DOM: ${nodes}`;
        ctx.fillStyle = "#0b1024"; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = "#4ef28f"; ctx.lineWidth = 2; ctx.beginPath();
        hist.forEach((v, i) => {
          const x = (i / (hist.length - 1)) * cv.width, y = cv.height - (v / 120) * (cv.height - 8) - 4;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        const box = body.querySelector("#tmList"); box.innerHTML = "";
        wins.forEach(w => {
          const id = w.dataset.app, app = OS.apps.get(id);
          const row = document.createElement("div"); row.className = "todo-row";
          row.innerHTML = `<span><b>${OS.esc(app ? app.name : id)}</b></span><div style="display:flex;gap:4px">
            <button class="px-btn-sm" data-f="${id}">Фокус</button>
            <button class="px-btn-sm" data-x="${id}">Закрыть</button></div>`;
          row.querySelector("[data-f]").onclick = () => OS.openApp(id);
          row.querySelector("[data-x]").onclick = () => { OS.closeWindow(id); refresh(); };
          box.appendChild(row);
        });
      };
      body.querySelector("#tmTile").onclick = OS.tileWindows;
      body.querySelector("#tmCasc").onclick = OS.cascadeWindows;
      body.querySelector("#tmKill").onclick = () => { OS.closeAll(); };
      refresh();
      const iv = setInterval(refresh, 900);
      return () => clearInterval(iv);
    }
  });

  // 83. Центр Уведомлений
  reg({
    id: "notifcenter", name: "Уведомления", icon: "notifcenter", category: "Система",
    desc: "Журнал всех уведомлений ОС с очисткой и тестом!", w: 480, h: 430,
    render(body) {
      const draw = () => {
        const list = window.NYPower ? window.NYPower.getNotifs() : [];
        body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="ncTest">Тест</button><button class="px-btn" id="ncClr">Очистить</button><span class="game-stat">Всего: ${list.length}</span></div>
          <div class="app-pad" style="gap:6px;overflow-y:auto" id="ncList"></div>`;
        const box = body.querySelector("#ncList");
        if (!list.length) box.innerHTML = `<div class="app-hint">Журнал пуст</div>`;
        list.forEach(n => {
          const el = document.createElement("div"); el.className = "card-info";
          el.innerHTML = `<div style="display:flex;justify-content:space-between"><b>${OS.esc(n.title)}</b><span class="fg-8">${OS.esc(n.ts)}</span></div><div>${OS.esc(n.msg)}</div>`;
          box.appendChild(el);
        });
        body.querySelector("#ncTest").onclick = () => { OS.toast("★ Проверка уведомлений", "Всё работает отлично!", "ok"); draw(); };
        body.querySelector("#ncClr").onclick = () => { if (window.NYPower) window.NYPower.clearNotifs(); draw(); };
      };
      draw();
    }
  });

  // 84. Скринсейвер 2027
  reg({
    id: "screensaver", name: "Скринсейвер", icon: "screensaver", category: "Уют",
    desc: "Полноэкранная заставка: прыгающий логотип 2027, снег и салюты!", w: 360, h: 240,
    render(body) {
      body.innerHTML = `<div class="app-pad center-col"><p style="text-align:center">Запустить полноэкранный пиксельный скринсейвер 2027?</p>
        <button class="px-btn accent big-btn" id="ssGo">✨ Запустить!</button></div>`;
      body.querySelector("#ssGo").onclick = () => { if (window.NYPower) window.NYPower.startScreensaver(); };
    }
  });
})();
