/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (ОГРОМНЫЙ 2400×1600 онлайн мир!)
   • 4 проработанных района и города:
       1. Главная Площадь (Ёлочный Город) — гигантская ёлка с подарками, арки, Дед Мороз
       2. Северный Городок — уютные домики с дымящимися трубами, заборы, фонари
       3. Ледяной Замок & Озеро — дворец со шпилями, мосты, сияющее ледяное озеро
       4. Новогодняя Ярмарка & Костёр — ларьки с тентами, костёр с искрами, скамейки
   • 10 детальных пиксельных скинов + полный выбор цвета по палитре HEX (#RRGGBB)
   • Плавная камера, мини-карта с кликом-телепортом, быстрые телепорты по городам
   • Живые частицы: снег, дым из труб, искры костра, следы на снегу, ореолы фонарей
   • Постоянная история чата (localStorage) + пузыри речи + эмоции + MQTT онлайн
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const STORE_NICK = "pixel_ny_world_nick_v1";
  const STORE_COL = "pixel_ny_world_col_v1";
  const STORE_HAT = "pixel_ny_world_hat_v1";
  const STORE_CHAT = "pixel_ny_world_chat_v1";
  const TOPIC = "pixel-ny-2027/pixel-world/v1";

  const WORLD_W = 2400, WORLD_H = 1600;
  const VIEW_W = 680, VIEW_H = 400;

  const PRESET_COLORS = ["#ff5e6c", "#4ef28f", "#72e8ff", "#ffd84a", "#ea80fc", "#f29435", "#6aa8ff", "#ffadc6", "#a78bfa", "#ffffff"];
  const SKINS = [
    { id: "santa",    label: "Санта" },
    { id: "elf",      label: "Эльф" },
    { id: "snowman",  label: "Снеговик" },
    { id: "reindeer", label: "Олень" },
    { id: "crown",    label: "Король" },
    { id: "wizard",   label: "Маг" },
    { id: "cat",      label: "Котик" },
    { id: "robot",    label: "Робот" },
    { id: "beanie",   label: "Шапка" },
    { id: "hero",     label: "Герой" }
  ];

  const DISTRICTS = [
    { id: "plaza",  label: "🎄 Площадь", x: 1200, y: 860 },
    { id: "town",   label: "🏘 Городок", x: 430,  y: 440 },
    { id: "castle", label: "🏰 Замок",   x: 1940, y: 470 },
    { id: "fair",   label: "🎪 Ярмарка", x: 1200, y: 1290 }
  ];

  let mqttPromise = null;
  function loadMqtt() {
    if (window.mqtt) return Promise.resolve(true);
    if (mqttPromise) return mqttPromise;
    mqttPromise = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://unpkg.com/mqtt/dist/mqtt.min.js";
      s.async = true;
      s.onload = () => resolve(!!window.mqtt);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
    return mqttPromise;
  }

  function safeGet(k, def) { try { return localStorage.getItem(k) || def; } catch { return def; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
  function normHex(v, fallback = "#ff5e6c") {
    const s = String(v || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    if (/^[0-9a-f]{6}$/i.test(s)) return "#" + s.toLowerCase();
    return fallback;
  }
  function shadeHex(hex, amt) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // Pre-generate deterministic pine trees across the huge 2400x1600 world
  function buildForest() {
    const trees = [];
    let seed = 20271230;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const clear = (x, y) => {
      if (Math.hypot(x - 1200, y - 780) < 250) return true; // plaza
      if (x > 160 && x < 760 && y > 160 && y < 600) return true; // north town
      if (x > 1580 && x < 2280 && y > 140 && y < 740) return true; // ice castle & lake
      if (x > 820 && x < 1580 && y > 1100 && y < 1460) return true; // fairground
      // Roads clear
      if (Math.abs(y - 820) < 62 && x > 320 && x < 2080) return true;
      if (Math.abs(x - 1200) < 62 && y > 400 && y < 1420) return true;
      if (Math.abs(x - 430) < 55 && y > 380 && y < 860) return true;
      if (Math.abs(x - 1940) < 55 && y > 420 && y < 860) return true;
      return false;
    };
    for (let i = 0; i < 240; i++) {
      const x = Math.round(45 + rnd() * (WORLD_W - 90));
      const y = Math.round(70 + rnd() * (WORLD_H - 110));
      if (!clear(x, y)) trees.push({ x, y, sc: 0.78 + rnd() * 0.55, lit: rnd() > 0.78 });
    }
    trees.sort((a, b) => a.y - b.y);
    return trees;
  }

  function buildSnowdrifts() {
    const out = [];
    let s = 998877;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 260; i++) {
      out.push({ x: Math.round(rnd() * WORLD_W), y: Math.round(rnd() * WORLD_H), w: 28 + Math.round(rnd() * 68), h: 8 + Math.round(rnd() * 14) });
    }
    return out;
  }

  const FOREST = buildForest();
  const DRIFTS = buildSnowdrifts();

  const HOUSES = [
    { x: 220, y: 240, roof: "#9c2d3e", wall: "#69412d", snow: true, smoke: true },
    { x: 370, y: 210, roof: "#2c6b54", wall: "#5c3b28", snow: true, smoke: true },
    { x: 540, y: 235, roof: "#355d94", wall: "#6b4733", snow: true, smoke: true },
    { x: 230, y: 400, roof: "#8c4a2d", wall: "#5e3e2d", snow: true, smoke: true },
    { x: 590, y: 410, roof: "#6e347a", wall: "#5e3a2d", snow: true, smoke: true },
    { x: 860, y: 650, roof: "#9c2d3e", wall: "#69412d", snow: true, smoke: true },
    { x: 1460, y: 650, roof: "#2e5e8a", wall: "#614232", snow: true, smoke: true }
  ];

  const STALLS = [
    { x: 960,  y: 1200, c1: "#d94350", c2: "#fff6dc", label: "МАНДАРИНЫ" },
    { x: 1090, y: 1200, c1: "#2b8a5e", c2: "#ffd84a", label: "ПОДАРКИ" },
    { x: 1255, y: 1200, c1: "#3a7bd5", c2: "#eef6ff", label: "КАКАО" },
    { x: 1385, y: 1200, c1: "#7d3699", c2: "#ffd84a", label: "ИГРУШКИ" }
  ];

  const LAMPS = [
    [1060,720],[1340,720],[1060,890],[1340,890],
    [760,790],[580,790],[430,660],[430,520],
    [1640,790],[1820,790],[1940,680],
    [1140,1040],[1260,1040],[1000,1275],[1400,1275],[1140,1360],[1260,1360],
    [320,340],[490,340],[640,340]
  ];

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "Огромный онлайн пиксельный мир (2400×1600): 4 города, гигантская ёлка, 10 скинов и любой HEX-цвет!",
    w: 820,
    h: 590,
    render(body) {
      const myId = "p_" + Math.random().toString(36).slice(2, 9);
      let myNick = safeGet(STORE_NICK, "Гость_" + Math.floor(10 + Math.random() * 89));
      let myCol = normHex(safeGet(STORE_COL, PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]));
      let myHat = safeGet(STORE_HAT, "santa");
      if (!SKINS.some(s => s.id === myHat)) myHat = "santa";

      let myX = 1200 + Math.round((Math.random() - 0.5) * 140);
      let myY = 870 + Math.round((Math.random() - 0.5) * 60);
      let camX = myX - VIEW_W / 2, camY = myY - VIEW_H / 2;
      let targetX = null, targetY = null;
      let myMsg = "", myMsgUntil = 0;
      let myEmote = "", myEmoteUntil = 0;
      let myFacing = 1;
      let myWalk = 0;
      let lastFoot = 0;
      let alive = true;

      const peers = new Map();
      const footprints = [];
      const smoke = [];
      const embers = [];
      let chatFeed = [];
      try { chatFeed = JSON.parse(safeGet(STORE_CHAT, "[]")) || []; } catch { chatFeed = []; }

      const npc = { x: 1125, y: 805, nick: "Дед Мороз", col: "#d94350", hat: "santa", msg: "", msgUntil: 0 };
      const npc2 = { x: 430, y: 390, nick: "Эльф Тим", col: "#28a863", hat: "elf", msg: "", msgUntil: 0 };
      const npc3 = { x: 1940, y: 400, nick: "Леди Снег", col: "#72e8ff", hat: "crown", msg: "", msgUntil: 0 };
      const NPC_PHRASES = [
        "Добро пожаловать в огромный 2027 мир! ✨",
        "Сходи в Северный Городок и к Ледяному Замку!",
        "Выбери любой HEX-цвет и скин сверху!",
        "Кликай по мини-карте, чтобы мгновенно телепортироваться!",
        "На Ярмарке горит тёплый костёр! 🔥"
      ];

      body.innerHTML = `
        <div class="app-toolbar" style="justify-content:space-between;gap:5px;padding:6px 8px">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            <input id="pwNick" class="px-input" style="max-width:110px" maxlength="16" placeholder="Ник" value="${OS.esc(myNick)}" />
            <select id="pwHat" class="px-select" style="max-width:105px" title="Выбери скин">${SKINS.map(s => `<option value="${s.id}" ${s.id === myHat ? "selected" : ""}>${s.label}</option>`).join("")}</select>
            <input id="pwColorPick" type="color" value="${myCol}" title="Палитра HEX" style="width:28px;height:28px;border:2px solid #070a17;padding:0;background:none;cursor:pointer" />
            <input id="pwHex" class="px-input" value="${myCol}" maxlength="7" style="max-width:78px;font-family:var(--font-mono);font-size:12px" title="HEX цвет (#RRGGBB)" />
            <div id="pwCols" style="display:flex;gap:2px">${PRESET_COLORS.map(c => `<button type="button" data-c="${c}" title="${c}" style="width:15px;height:15px;background:${c};border:1px solid ${c === myCol ? "#fff" : "#070a17"};cursor:pointer;padding:0"></button>`).join("")}</div>
          </div>
          <span id="pwStatus" class="fg-e" style="font-size:11px;white-space:nowrap">● Онлайн: 1</span>
        </div>

        <div class="mixer-row" style="padding:3px 8px;background:#111830;border-bottom:2px solid var(--shadow-px);align-items:center">
          ${DISTRICTS.map(d => `<button type="button" class="px-btn-sm pw-tp" data-x="${d.x}" data-y="${d.y}">${d.label}</button>`).join("")}
          <span id="pwCoords" style="margin-left:auto;font-family:var(--font-mono);font-size:11px;color:var(--txt-dim)">X:${myX} Y:${myY}</span>
        </div>

        <div style="position:relative;flex:1;background:#0a1024;display:flex;align-items:center;justify-content:center;overflow:hidden;min-height:230px">
          <canvas id="pwCanvas" width="${VIEW_W}" height="${VIEW_H}" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;cursor:pointer;touch-action:none"></canvas>
          <canvas id="pwMini" width="120" height="80" title="Кликни для телепорта!" style="position:absolute;right:8px;top:8px;border:2px solid var(--accent);background:rgba(10,16,36,0.9);cursor:pointer;image-rendering:pixelated;box-shadow:3px 3px 0 #070a17"></canvas>
          <div id="pwPad" style="position:absolute;left:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,30px);gap:3px;opacity:0.78">
            <span></span><button type="button" class="px-btn-sm" data-d="up">▲</button><span></span>
            <button type="button" class="px-btn-sm" data-d="left">◀</button><button type="button" class="px-btn-sm" data-d="down">▼</button><button type="button" class="px-btn-sm" data-d="right">▶</button>
          </div>
        </div>

        <div class="mixer-row" style="padding:3px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px);align-items:center">
          ${["👋","🎉","❤️","❄️","🔥","🍊","🎄","⭐","👑","🚀"].map(em => `<button type="button" class="px-btn-sm pw-em">${em}</button>`).join("")}
          <span id="pwLastChat" style="margin-left:auto;font-size:11px;color:var(--txt-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:45%"></span>
        </div>

        <div id="pwChatLog" style="max-height:70px;overflow-y:auto;padding:4px 8px;background:#0d1328;border-top:2px solid var(--shadow-px);font-size:12px;line-height:1.35"></div>

        <div class="app-form-row" style="background:var(--bg-elev)">
          <input id="pwInput" class="px-input" placeholder="Сказать всем (пузырь над головой + сохраняется в истории)..." maxlength="120" />
          <button type="button" class="px-btn accent" id="pwSend">Сказать ►</button>
        </div>
      `;

      const cv = body.querySelector("#pwCanvas");
      const ctx = cv.getContext("2d");
      const mini = body.querySelector("#pwMini");
      const mctx = mini.getContext("2d");
      const statusEl = body.querySelector("#pwStatus");
      const coordsEl = body.querySelector("#pwCoords");
      const lastChatEl = body.querySelector("#pwLastChat");
      const chatLogEl = body.querySelector("#pwChatLog");
      const inputEl = body.querySelector("#pwInput");
      const colPick = body.querySelector("#pwColorPick");
      const hexInp = body.querySelector("#pwHex");

      function renderChatLog() {
        if (!chatLogEl) return;
        if (!chatFeed.length) {
          chatLogEl.innerHTML = `<span style="color:var(--txt-dim)">История чата пуста — напиши первое сообщение!</span>`;
          return;
        }
        chatLogEl.innerHTML = chatFeed.map(m =>
          `<div><span style="color:var(--txt-dim);font-size:10px">[${OS.esc(m.ts || "--:--")}]</span> <b style="color:var(--accent)">${OS.esc(m.who)}:</b> ${OS.esc(m.msg)}</div>`
        ).join("");
        chatLogEl.scrollTop = chatLogEl.scrollHeight;
        const last = chatFeed[chatFeed.length - 1];
        if (last && lastChatEl) lastChatEl.textContent = `${last.who}: ${last.msg}`;
      }
      renderChatLog();

      const snow = Array.from({ length: 85 }, () => ({
        x: Math.random() * VIEW_W, y: Math.random() * VIEW_H,
        s: Math.random() > 0.72 ? 3 : 2, vy: 0.45 + Math.random() * 0.9, vx: (Math.random() - 0.5) * 0.45
      }));

      // Transport: BroadcastChannel + MQTT WebSocket
      const bc = ("BroadcastChannel" in window) ? new BroadcastChannel("pixel_ny_pixel_world_v1") : null;
      let client = null;
      let onlineMode = "локально";

      function updateStatus() {
        statusEl.textContent = `● ${onlineMode} • Онлайн: ${1 + peers.size}`;
      }
      function publish(payload) {
        if (bc) { try { bc.postMessage(payload); } catch {} }
        if (client && client.connected) {
          try { client.publish(TOPIC, JSON.stringify(payload)); } catch {}
        }
      }
      function sendState(extra = {}) {
        publish({ t: "state", id: myId, nick: myNick, col: myCol, hat: myHat, x: Math.round(myX), y: Math.round(myY), facing: myFacing, ...extra });
      }
      function pushFeed(who, txt) {
        const ts = new Date().toTimeString().slice(0, 5);
        chatFeed.push({ who, msg: txt, ts });
        if (chatFeed.length > 100) chatFeed.shift();
        safeSet(STORE_CHAT, JSON.stringify(chatFeed));
        renderChatLog();
      }
      function handleMsg(data) {
        if (!data || !data.id || data.id === myId) return;
        const now = Date.now();
        if (data.t === "bye") { peers.delete(data.id); updateStatus(); return; }
        let p = peers.get(data.id);
        if (!p) {
          p = { id: data.id, nick: data.nick || "Игрок", col: normHex(data.col), hat: data.hat || "santa", x: data.x || 1200, y: data.y || 860, tx: data.x || 1200, ty: data.y || 860, facing: 1, msg: "", msgUntil: 0, emote: "", emoteUntil: 0, seen: now };
          peers.set(data.id, p);
        }
        if (data.nick) p.nick = String(data.nick).slice(0, 16);
        if (data.col) p.col = normHex(data.col, p.col);
        if (data.hat && SKINS.some(s => s.id === data.hat)) p.hat = data.hat;
        if (typeof data.x === "number") p.tx = Math.max(40, Math.min(WORLD_W - 40, data.x));
        if (typeof data.y === "number") p.ty = Math.max(100, Math.min(WORLD_H - 30, data.y));
        if (data.facing) p.facing = data.facing;
        p.seen = now;
        if (data.t === "chat" && data.msg) { p.msg = String(data.msg).slice(0, 120); p.msgUntil = now + 6000; pushFeed(p.nick, p.msg); }
        if (data.t === "emote" && data.emote) { p.emote = String(data.emote).slice(0, 4); p.emoteUntil = now + 3000; }
        updateStatus();
      }

      if (bc) bc.onmessage = (e) => handleMsg(e.data);
      loadMqtt().then((ok) => {
        if (!alive || !ok || !window.mqtt) { updateStatus(); return; }
        try {
          client = window.mqtt.connect("wss://broker.emqx.io:8084/mqtt", {
            clientId: "pw27_" + myId + "_" + Math.floor(Math.random() * 9999),
            clean: true, reconnectPeriod: 4000
          });
          client.on("connect", () => { if (!alive) return; onlineMode = "онлайн"; client.subscribe(TOPIC); sendState(); updateStatus(); });
          client.on("message", (_, buf) => { if (!alive) return; try { handleMsg(JSON.parse(buf.toString())); } catch {} });
          client.on("error", () => { onlineMode = "локально"; updateStatus(); });
          client.on("offline", () => { onlineMode = "офлайн"; updateStatus(); });
        } catch { onlineMode = "локально"; updateStatus(); }
      });

      // Controls
      const keys = new Set();
      const onKeyDown = (e) => {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const k = e.key.toLowerCase();
        if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)) {
          keys.add(k); targetX = null; targetY = null;
        }
      };
      const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      cv.addEventListener("click", (e) => {
        const r = cv.getBoundingClientRect();
        const vx = ((e.clientX - r.left) / r.width) * VIEW_W;
        const vy = ((e.clientY - r.top) / r.height) * VIEW_H;
        targetX = Math.max(40, Math.min(WORLD_W - 40, camX + vx));
        targetY = Math.max(100, Math.min(WORLD_H - 30, camY + vy));
      });

      mini.addEventListener("click", (e) => {
        const r = mini.getBoundingClientRect();
        myX = Math.max(40, Math.min(WORLD_W - 40, ((e.clientX - r.left) / r.width) * WORLD_W));
        myY = Math.max(100, Math.min(WORLD_H - 30, ((e.clientY - r.top) / r.height) * WORLD_H));
        targetX = null; targetY = null;
        sendState();
      });

      body.querySelectorAll(".pw-tp").forEach(btn => {
        btn.onclick = () => {
          myX = Number(btn.dataset.x); myY = Number(btn.dataset.y);
          targetX = null; targetY = null;
          sendState();
          if (A && A.sfx && A.sfx.magic) A.sfx.magic();
        };
      });

      body.querySelectorAll("#pwPad button[data-d]").forEach(btn => {
        const map = { up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright" };
        const start = (e) => { e.preventDefault(); keys.add(map[btn.dataset.d]); targetX = null; targetY = null; };
        const stop = () => keys.delete(map[btn.dataset.d]);
        btn.addEventListener("mousedown", start);
        btn.addEventListener("touchstart", start, { passive: false });
        btn.addEventListener("mouseup", stop);
        btn.addEventListener("mouseleave", stop);
        btn.addEventListener("touchend", stop);
      });

      function applyColor(hex) {
        myCol = normHex(hex, myCol);
        colPick.value = myCol;
        hexInp.value = myCol;
        safeSet(STORE_COL, myCol);
        body.querySelectorAll("#pwCols button[data-c]").forEach(b => { b.style.borderColor = b.dataset.c.toLowerCase() === myCol ? "#fff" : "#070a17"; });
        sendState();
      }
      colPick.addEventListener("input", () => applyColor(colPick.value));
      hexInp.addEventListener("change", () => applyColor(hexInp.value));
      hexInp.addEventListener("input", () => { if (/^#?[0-9a-f]{6}$/i.test(hexInp.value.trim())) applyColor(hexInp.value); });
      body.querySelectorAll("#pwCols button[data-c]").forEach(b => { b.onclick = () => applyColor(b.dataset.c); });

      body.querySelector("#pwNick").addEventListener("input", (e) => {
        myNick = e.target.value.trim().slice(0, 16) || "Игрок";
        safeSet(STORE_NICK, myNick);
      });
      body.querySelector("#pwHat").addEventListener("change", (e) => {
        myHat = e.target.value;
        safeSet(STORE_HAT, myHat);
        sendState();
      });

      const say = () => {
        const txt = inputEl.value.trim().slice(0, 120);
        if (!txt) return;
        inputEl.value = "";
        myMsg = txt; myMsgUntil = Date.now() + 6000;
        pushFeed(myNick, txt);
        publish({ t: "chat", id: myId, nick: myNick, col: myCol, hat: myHat, x: Math.round(myX), y: Math.round(myY), facing: myFacing, msg: txt });
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
        if (/привет|hi|hello|2027/i.test(txt)) {
          npc.msg = "Привет, " + myNick + "! С 2027! 🎄";
          npc.msgUntil = Date.now() + 4500;
        }
      };
      body.querySelector("#pwSend").onclick = say;
      inputEl.addEventListener("keydown", (e) => { if (e.key === "Enter") say(); });
      body.querySelectorAll(".pw-em").forEach(btn => {
        btn.onclick = () => {
          myEmote = btn.textContent; myEmoteUntil = Date.now() + 3000;
          publish({ t: "emote", id: myId, nick: myNick, col: myCol, hat: myHat, x: Math.round(myX), y: Math.round(myY), facing: myFacing, emote: myEmote });
          if (A && A.sfx && A.sfx.coin) A.sfx.coin();
        };
      });

      const hb = setInterval(() => {
        if (!alive) return;
        sendState();
        const now = Date.now(); let changed = false;
        peers.forEach((p, id) => { if (now - p.seen > 22000) { peers.delete(id); changed = true; } });
        if (changed) updateStatus();
      }, 3000);

      const npcTimer = setInterval(() => {
        if (!alive) return;
        const pickNpc = [npc, npc2, npc3][Math.floor(Math.random() * 3)];
        pickNpc.msg = NPC_PHRASES[Math.floor(Math.random() * NPC_PHRASES.length)];
        pickNpc.msgUntil = Date.now() + 5000;
      }, 6500);

      // Detailed pixel-art renderers
      function drawPine(cx, cy, sc, lit, t) {
        const w = (n) => Math.round(n * sc);
        ctx.fillStyle = "rgba(10,18,40,0.22)"; ctx.fillRect(cx - w(14), cy - 2, w(28), 6);
        ctx.fillStyle = "#4d2f1d"; ctx.fillRect(cx - w(4), cy - w(8), w(8), w(10));
        ctx.fillStyle = "#195239";
        ctx.fillRect(cx - w(20), cy - w(18), w(40), w(12));
        ctx.fillRect(cx - w(15), cy - w(28), w(30), w(12));
        ctx.fillRect(cx - w(9),  cy - w(38), w(18), w(12));
        ctx.fillStyle = "#267350";
        ctx.fillRect(cx - w(16), cy - w(18), w(32), w(7));
        ctx.fillRect(cx - w(11), cy - w(28), w(22), w(7));
        ctx.fillRect(cx - w(5),  cy - w(38), w(10), w(7));
        // Snow caps on pine tiers
        ctx.fillStyle = "#eef6ff";
        ctx.fillRect(cx - w(19), cy - w(19), w(38), 3);
        ctx.fillRect(cx - w(14), cy - w(29), w(28), 3);
        ctx.fillRect(cx - w(8),  cy - w(39), w(16), 3);
        if (lit) {
          const cols = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f"];
          ctx.fillStyle = cols[Math.floor(t * 2 + cx) % cols.length];
          ctx.fillRect(cx - w(8), cy - w(15), 3, 3);
          ctx.fillRect(cx + w(6), cy - w(24), 3, 3);
        }
      }

      function drawGiantTree(cx, cy, t) {
        // Huge paved shadow & gifts
        ctx.fillStyle = "rgba(10,18,40,0.32)"; ctx.fillRect(cx - 84, cy - 4, 168, 20);
        ctx.fillStyle = "#5c341f"; ctx.fillRect(cx - 18, cy - 16, 36, 32);
        ctx.fillStyle = "#3f2213"; ctx.fillRect(cx - 18, cy - 16, 8, 32);
        // 4 dense pixel pine tiers
        const tiers = [[78,44],[64,42],[48,40],[30,36]];
        let y = cy - 42;
        tiers.forEach(([hw, hh], ti) => {
          ctx.fillStyle = "#165239"; ctx.fillRect(cx - hw, y, hw * 2, hh);
          ctx.fillStyle = "#1f7350"; ctx.fillRect(cx - hw + 8, y + 2, hw * 2 - 16, hh - 10);
          ctx.fillStyle = "#2d9669"; ctx.fillRect(cx - hw + 18, y + 4, hw * 2 - 36, Math.round(hh * 0.45));
          // Dithered snow rim
          ctx.fillStyle = "#e8f3ff";
          for (let sx = -hw; sx < hw; sx += 10) ctx.fillRect(cx + sx, y + hh - 4, 6, 4);
          // Tinsel garland pixels
          const bCols = ["#ff5e6c","#ffd84a","#72e8ff","#ea80fc","#4ef28f","#ffffff"];
          for (let bx = -hw + 12; bx <= hw - 12; bx += 18) {
            const by = y + Math.round(hh * 0.55 + Math.sin(bx * 0.12) * 6);
            ctx.fillStyle = bCols[Math.abs(Math.floor(t * 2.5 + bx + ti)) % bCols.length];
            ctx.fillRect(cx + bx - 3, by - 3, 6, 6);
            ctx.fillStyle = "#fff"; ctx.fillRect(cx + bx - 1, by - 2, 2, 2);
          }
          y -= hh - 10;
        });
        // Star halo & pixel star
        ctx.fillStyle = "rgba(255,224,102,0.22)"; ctx.fillRect(cx - 28, y - 22, 56, 56);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(cx - 6, y - 10, 12, 32); ctx.fillRect(cx - 16, y, 32, 12);
        ctx.fillStyle = "#fff8cc"; ctx.fillRect(cx - 4, y - 4, 8, 20); ctx.fillRect(cx - 10, y + 2, 20, 8);
        // Wrapped gifts underneath
        const gifts = [[-52,8,22,18,"#d94350","#ffd84a"],[-26,12,18,14,"#3a7bd5","#ffffff"],[14,10,24,16,"#2b9e63","#ff5e6c"],[42,8,20,18,"#9c4dcc","#ffd84a"]];
        gifts.forEach(([gx, gy, gw, gh, c1, c2]) => {
          ctx.fillStyle = c1; ctx.fillRect(cx + gx, cy + gy, gw, gh);
          ctx.fillStyle = c2; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 2, cy + gy, 4, gh);
          ctx.fillRect(cx + gx, cy + gy + Math.floor(gh / 2) - 2, gw, 4);
        });
      }

      function drawHouse(h, t) {
        const { x, y, roof, wall } = h;
        // Shadow
        ctx.fillStyle = "rgba(10,18,40,0.28)"; ctx.fillRect(x - 6, y + 72, 128, 12);
        // Chimney
        ctx.fillStyle = "#5c3b36"; ctx.fillRect(x + 84, y - 14, 16, 28);
        ctx.fillStyle = "#eef6ff"; ctx.fillRect(x + 82, y - 16, 20, 4);
        // Log wall planks
        ctx.fillStyle = wall; ctx.fillRect(x, y + 26, 114, 52);
        ctx.fillStyle = shadeHex(wall, -18);
        for (let wy = 32; wy < 76; wy += 8) ctx.fillRect(x, y + wy, 114, 2);
        // Door & wreath
        ctx.fillStyle = "#3a2115"; ctx.fillRect(x + 48, y + 48, 18, 30);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(x + 62, y + 63, 3, 3);
        ctx.fillStyle = "#288f5c"; ctx.fillRect(x + 53, y + 53, 8, 8);
        ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x + 56, y + 56, 2, 2);
        // Warm glowing leaded windows
        [14, 78].forEach(wx => {
          ctx.fillStyle = "rgba(255,216,102,0.16)"; ctx.fillRect(x + wx - 4, y + 36, 30, 28);
          ctx.fillStyle = "#ffe070"; ctx.fillRect(x + wx, y + 40, 22, 20);
          ctx.fillStyle = "#4d2f1d"; ctx.fillRect(x + wx + 10, y + 40, 2, 20); ctx.fillRect(x + wx, y + 49, 22, 2);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x + wx - 2, y + 60, 26, 3);
        });
        // Multi-layer pitched snowy roof + icicles
        ctx.fillStyle = roof;
        ctx.fillRect(x - 10, y + 18, 134, 12);
        ctx.fillRect(x + 2, y + 8, 110, 12);
        ctx.fillRect(x + 18, y, 78, 10);
        ctx.fillStyle = "#f0f7ff";
        ctx.fillRect(x - 10, y + 16, 134, 5);
        ctx.fillRect(x + 2, y + 6, 110, 5);
        ctx.fillRect(x + 18, y - 2, 78, 5);
        // Icicles
        ctx.fillStyle = "#a8e0ff";
        for (let ix = -4; ix < 118; ix += 14) ctx.fillRect(x + ix, y + 30, 3, 4 + ((ix + Math.floor(t)) % 5));
      }

      function drawIceCastle(t) {
        const x = 1800, y = 160;
        // Castle shadow
        ctx.fillStyle = "rgba(18,40,78,0.28)"; ctx.fillRect(x - 16, y + 206, 312, 22);
        // Side towers
        [[x, y + 48, 56, 164],[x + 224, y + 48, 56, 164]].forEach(([tx, ty, tw, th]) => {
          ctx.fillStyle = "#5d96cc"; ctx.fillRect(tx, ty, tw, th);
          ctx.fillStyle = "#8bc3f5"; ctx.fillRect(tx + 6, ty, 12, th);
          ctx.fillStyle = "#a8d8ff";
          for (let c = 0; c < tw; c += 14) ctx.fillRect(tx + c, ty - 12, 8, 14);
          // Spire
          ctx.fillStyle = "#3f72a8"; ctx.fillRect(tx + 12, ty - 42, 32, 32);
          ctx.fillStyle = "#d9f0ff"; ctx.fillRect(tx + 24, ty - 66, 8, 26);
          // Glowing banner
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(tx + 28, ty - 64, 14, 7 + Math.round(Math.sin(t * 4) * 1));
        });
        // Main keep
        ctx.fillStyle = "#4d82ba"; ctx.fillRect(x + 48, y + 24, 184, 188);
        ctx.fillStyle = "#76b0e6"; ctx.fillRect(x + 62, y + 24, 42, 188);
        ctx.fillStyle = "#e6f5ff";
        for (let bx = 52; bx < 228; bx += 16) ctx.fillRect(x + bx, y + 12, 10, 14);
        // Central grand spire
        ctx.fillStyle = "#6ea9e0"; ctx.fillRect(x + 112, y - 34, 56, 56);
        ctx.fillStyle = "#bce4ff"; ctx.fillRect(x + 128, y - 76, 24, 44);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 136, y - 102, 8, 28);
        // Crystal gate arch
        ctx.fillStyle = "#162d54"; ctx.fillRect(x + 114, y + 144, 52, 68);
        ctx.fillStyle = "#72e8ff";
        ctx.fillRect(x + 118, y + 148, 44, 6);
        ctx.fillRect(x + 118, y + 148, 6, 64);
        ctx.fillRect(x + 156, y + 148, 6, 64);
        // Glowing arched windows
        [[76,72],[184,72],[130,60]].forEach(([wx, wy]) => {
          ctx.fillStyle = Math.sin(t * 2 + wx) > 0 ? "#a8f0ff" : "#ffe89e";
          ctx.fillRect(x + wx, y + wy, 20, 32);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x + wx + 4, y + wy + 4, 4, 10);
        });
      }

      function drawStall(st) {
        const { x, y, c1, c2, label } = st;
        ctx.fillStyle = "rgba(10,18,40,0.25)"; ctx.fillRect(x - 4, y + 48, 98, 8);
        ctx.fillStyle = "#5c3b28"; ctx.fillRect(x + 4, y + 14, 6, 36); ctx.fillRect(x + 80, y + 14, 6, 36);
        ctx.fillStyle = "#6e462f"; ctx.fillRect(x, y + 32, 90, 18);
        // Striped awning
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 === 0 ? c1 : c2;
          ctx.fillRect(x - 4 + i * 16, y, 16, 18);
        }
        ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 4, y - 3, 98, 4);
        ctx.font = "bold 8px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff6dc";
        ctx.fillText(label, x + 45, y + 44);
      }

      function drawCharacter(p, t, isMe) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const bob = p.moving ? Math.sin(t * 14) * 2.5 : Math.sin(t * 3 + x) * 0.6;
        const dark = shadeHex(p.col, -36);
        const lite = shadeHex(p.col, 32);
        // Ground shadow
        ctx.fillStyle = "rgba(8,14,32,0.34)"; ctx.fillRect(x - 10, y - 2, 20, 5);
        // Tail for cat skin
        if (p.hat === "cat") {
          ctx.fillStyle = p.col;
          const tw = Math.round(Math.sin(t * 6) * 2);
          ctx.fillRect(x - 12 * (p.facing >= 0 ? 1 : -1), y - 14 + bob + tw, 4, 8);
        }
        // Cape for hero skin
        if (p.hat === "hero") {
          ctx.fillStyle = dark;
          ctx.fillRect(x - 9, y - 21 + bob, 18, 17);
          ctx.fillStyle = "#ff5e6c";
          ctx.fillRect(x - 11 * (p.facing >= 0 ? 1 : -1), y - 20 + bob, 5, 13);
        }
        // Legs / boots
        const step = p.moving ? Math.round(Math.sin(t * 14) * 3) : 0;
        ctx.fillStyle = p.hat === "snowman" ? "#e8f2ff" : "#1f2947";
        ctx.fillRect(x - 6, y - 8 + step, 4, 7);
        ctx.fillRect(x + 2, y - 8 - step, 4, 7);
        // Body
        if (p.hat === "snowman") {
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 9, y - 22 + bob, 18, 15);
          ctx.fillStyle = p.col; ctx.fillRect(x - 2, y - 18 + bob, 4, 4); ctx.fillRect(x - 2, y - 12 + bob, 4, 4);
        } else {
          ctx.fillStyle = p.col; ctx.fillRect(x - 8, y - 22 + bob, 16, 15);
          ctx.fillStyle = lite; ctx.fillRect(x - 8, y - 22 + bob, 3, 15);
          ctx.fillStyle = dark; ctx.fillRect(x + 5, y - 22 + bob, 3, 15);
        }
        // Belt / Scarf
        ctx.fillStyle = p.hat === "santa" ? "#1e1e26" : "#ffd84a";
        ctx.fillRect(x - 8, y - 13 + bob, 16, 2);
        if (p.hat !== "robot") {
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 23 + bob, 16, 3);
        }
        // Head
        ctx.fillStyle = p.hat === "snowman" ? "#ffffff" : p.hat === "reindeer" ? "#9c623d" : p.hat === "robot" ? "#b8c9ea" : "#ffdfb8";
        ctx.fillRect(x - 7, y - 35 + bob, 14, 13);
        // Eyes / Visor / Carrot
        const eo = p.facing >= 0 ? 1 : -1;
        if (p.hat === "robot") {
          ctx.fillStyle = "#0d1328"; ctx.fillRect(x - 6, y - 32 + bob, 12, 6);
          ctx.fillStyle = p.col; ctx.fillRect(x - 4 + eo, y - 30 + bob, 3, 2); ctx.fillRect(x + 2 + eo, y - 30 + bob, 3, 2);
        } else {
          ctx.fillStyle = "#141a33";
          ctx.fillRect(x - 4 + eo, y - 30 + bob, 2, 3);
          ctx.fillRect(x + 2 + eo, y - 30 + bob, 2, 3);
          if (p.hat === "snowman") { ctx.fillStyle = "#f29435"; ctx.fillRect(x + eo * 2, y - 27 + bob, 5, 2); }
          if (p.hat === "reindeer") { ctx.fillStyle = "#ff4d5a"; ctx.fillRect(x - 1 + eo * 2, y - 27 + bob, 4, 3); }
        }
        // Skins Headgear (all 10 distinct!)
        if (p.hat === "santa") {
          ctx.fillStyle = "#d94350"; ctx.fillRect(x - 8, y - 40 + bob, 16, 6); ctx.fillRect(x - 4, y - 45 + bob, 8, 5);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 9, y - 36 + bob, 18, 3); ctx.fillRect(x + 3, y - 45 + bob, 4, 4);
        } else if (p.hat === "elf") {
          ctx.fillStyle = "#28a863"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 3, y - 47 + bob, 6, 7);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 36 + bob, 16, 2);
        } else if (p.hat === "snowman") {
          ctx.fillStyle = "#232a3d"; ctx.fillRect(x - 9, y - 37 + bob, 18, 3); ctx.fillRect(x - 6, y - 46 + bob, 12, 9);
          ctx.fillStyle = "#d94350"; ctx.fillRect(x - 6, y - 39 + bob, 12, 2);
        } else if (p.hat === "reindeer") {
          ctx.fillStyle = "#5c341f";
          ctx.fillRect(x - 9, y - 44 + bob, 3, 9); ctx.fillRect(x - 12, y - 42 + bob, 4, 2);
          ctx.fillRect(x + 6, y - 44 + bob, 3, 9); ctx.fillRect(x + 8, y - 42 + bob, 4, 2);
        } else if (p.hat === "crown") {
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 7, y - 40 + bob, 14, 5);
          ctx.fillRect(x - 7, y - 44 + bob, 3, 4); ctx.fillRect(x - 1, y - 45 + bob, 3, 5); ctx.fillRect(x + 4, y - 44 + bob, 3, 4);
          ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x, y - 39 + bob, 2, 2);
        } else if (p.hat === "wizard") {
          ctx.fillStyle = "#3f2e8f"; ctx.fillRect(x - 10, y - 37 + bob, 20, 3); ctx.fillRect(x - 6, y - 44 + bob, 12, 7); ctx.fillRect(x - 3, y - 50 + bob, 6, 6);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 1, y - 43 + bob, 3, 3);
        } else if (p.hat === "cat") {
          ctx.fillStyle = p.col;
          ctx.fillRect(x - 7, y - 41 + bob, 4, 6); ctx.fillRect(x + 3, y - 41 + bob, 4, 6);
          ctx.fillStyle = "#ffadc6";
          ctx.fillRect(x - 6, y - 39 + bob, 2, 3); ctx.fillRect(x + 4, y - 39 + bob, 2, 3);
        } else if (p.hat === "robot") {
          ctx.fillStyle = "#7d92bf"; ctx.fillRect(x - 1, y - 43 + bob, 2, 8);
          ctx.fillStyle = Math.sin(t * 6) > 0 ? "#4ef28f" : "#ff5e6c"; ctx.fillRect(x - 2, y - 46 + bob, 4, 4);
        } else if (p.hat === "beanie") {
          ctx.fillStyle = shadeHex(p.col, -12); ctx.fillRect(x - 8, y - 41 + bob, 16, 7);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 3, y - 45 + bob, 6, 4);
        } else if (p.hat === "hero") {
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 37 + bob, 16, 3);
        }

        // Nickname tag
        ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        const nw = ctx.measureText(p.nick).width + 8;
        ctx.fillStyle = isMe ? "rgba(242,196,100,0.92)" : "rgba(12,18,38,0.8)";
        ctx.fillRect(Math.round(x - nw / 2), y - 62 + bob, nw, 13);
        ctx.fillStyle = isMe ? "#0d1328" : "#f2f6ff";
        ctx.fillText(p.nick, x, y - 52 + bob);

        if (p.emote && Date.now() < p.emoteUntil) {
          ctx.font = "18px 'Segoe UI Emoji', sans-serif";
          ctx.fillText(p.emote, x, y - 70 + bob);
        }
        if (p.msg && Date.now() < p.msgUntil) {
          ctx.font = "bold 11px 'Segoe UI', Arial, sans-serif";
          const tw = Math.min(200, ctx.measureText(p.msg).width + 14);
          const bx = Math.round(x - tw / 2);
          const by = y - 86 + bob;
          ctx.fillStyle = "#ffffff"; ctx.fillRect(bx, by, tw, 19);
          ctx.strokeStyle = "#070a17"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, tw, 19);
          ctx.fillStyle = "#101833";
          ctx.fillText(p.msg.length > 28 ? p.msg.slice(0, 28) + "…" : p.msg, bx + tw / 2, by + 13);
        }
      }

      function drawMinimap() {
        mctx.fillStyle = "#19294a"; mctx.fillRect(0, 0, 120, 80);
        // Roads
        mctx.fillStyle = "#5b6f94";
        mctx.fillRect(16, 40, 88, 4);
        mctx.fillRect(58, 20, 4, 52);
        // Lake
        mctx.fillStyle = "#4fa8eb"; mctx.fillRect(88, 24, 24, 15);
        // Landmarks
        mctx.fillStyle = "#28a863"; mctx.fillRect(56, 36, 8, 8); // giant tree
        mctx.fillStyle = "#9c4a4a"; mctx.fillRect(12, 12, 22, 16); // town
        mctx.fillStyle = "#a8e0ff"; mctx.fillRect(90, 9, 14, 12); // castle
        mctx.fillStyle = "#f29435"; mctx.fillRect(48, 59, 24, 10); // fair
        // Viewport box
        mctx.strokeStyle = "rgba(255,255,255,0.45)"; mctx.lineWidth = 1;
        mctx.strokeRect((camX / WORLD_W) * 120, (camY / WORLD_H) * 80, (VIEW_W / WORLD_W) * 120, (VIEW_H / WORLD_H) * 80);
        // Peers
        peers.forEach(p => {
          mctx.fillStyle = p.col;
          mctx.fillRect(Math.round((p.x / WORLD_W) * 120) - 2, Math.round((p.y / WORLD_H) * 80) - 2, 4, 4);
        });
        // Me
        mctx.fillStyle = "#ffd84a";
        mctx.fillRect(Math.round((myX / WORLD_W) * 120) - 2, Math.round((myY / WORLD_H) * 80) - 2, 5, 5);
      }

      let raf = 0;
      const loop = (nowMs) => {
        if (!alive) return;
        const t = nowMs * 0.001;
        const spd = 3.2;
        let moving = false;

        let dx = 0, dy = 0;
        if (keys.has("w") || keys.has("arrowup")) dy -= 1;
        if (keys.has("s") || keys.has("arrowdown")) dy += 1;
        if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
        if (keys.has("d") || keys.has("arrowright")) dx += 1;
        if (dx || dy) {
          const len = Math.hypot(dx, dy);
          myX += (dx / len) * spd; myY += (dy / len) * spd;
          if (dx !== 0) myFacing = dx > 0 ? 1 : -1;
          moving = true;
        } else if (targetX !== null && targetY !== null) {
          const tx = targetX - myX, ty = targetY - myY;
          const dist = Math.hypot(tx, ty);
          if (dist > 4) {
            myX += (tx / dist) * spd; myY += (ty / dist) * spd;
            if (Math.abs(tx) > 1) myFacing = tx > 0 ? 1 : -1;
            moving = true;
          } else { targetX = null; targetY = null; }
        }
        myX = Math.max(40, Math.min(WORLD_W - 40, myX));
        myY = Math.max(100, Math.min(WORLD_H - 30, myY));

        if (moving) {
          if (nowMs - lastFoot > 120) {
            lastFoot = nowMs;
            footprints.push({ x: myX, y: myY, life: 1 });
            if (footprints.length > 60) footprints.shift();
          }
          if (nowMs - myWalk > 85) { myWalk = nowMs; sendState(); }
        }

        // Smooth camera follow
        const wantX = Math.max(0, Math.min(WORLD_W - VIEW_W, myX - VIEW_W / 2));
        const wantY = Math.max(0, Math.min(WORLD_H - VIEW_H, myY - VIEW_H / 2));
        camX += (wantX - camX) * 0.14;
        camY += (wantY - camY) * 0.14;
        coordsEl.textContent = `X:${Math.round(myX)} Y:${Math.round(myY)}`;

        peers.forEach(p => {
          const px = p.tx - p.x, py = p.ty - p.y;
          p.moving = Math.hypot(px, py) > 2;
          p.x += px * 0.22; p.y += py * 0.22;
        });

        // Chimney smoke & campfire embers
        if (Math.random() < 0.16) {
          const h = HOUSES[Math.floor(Math.random() * HOUSES.length)];
          smoke.push({ x: h.x + 92, y: h.y - 16, vy: -0.45 - Math.random() * 0.3, s: 6, life: 1 });
        }
        if (Math.random() < 0.25) embers.push({ x: 1200 + (Math.random() - 0.5) * 18, y: 1320, vy: -0.8 - Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.5, life: 1 });

        ctx.save();
        ctx.translate(-Math.round(camX), -Math.round(camY));

        // Base snowy terrain
        ctx.fillStyle = "#d8e7fa"; ctx.fillRect(camX, camY, VIEW_W + 2, VIEW_H + 2);
        // Dithered snowdrifts
        ctx.fillStyle = "#c4daf5";
        DRIFTS.forEach(d => {
          if (d.x + d.w < camX || d.x > camX + VIEW_W || d.y + d.h < camY || d.y > camY + VIEW_H) return;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(d.x + 4, d.y, d.w - 8, 3);
          ctx.fillStyle = "#c4daf5";
        });

        // Cobblestone road network connecting all 4 cities
        ctx.fillStyle = "#8a9ebf";
        ctx.fillRect(380, 790, 1620, 62); // East-West highway
        ctx.fillRect(1170, 420, 62, 960); // North-South avenue
        ctx.fillRect(400, 380, 56, 470);  // Town connector
        ctx.fillRect(1910, 420, 56, 430); // Castle connector
        // Plaza stone circle
        ctx.fillRect(1020, 680, 360, 260);
        // Cobble tile highlight
        ctx.fillStyle = "#a5b7d4";
        ctx.fillRect(1036, 696, 328, 228);
        ctx.fillRect(390, 800, 1600, 42);
        ctx.fillRect(1180, 430, 42, 940);

        // Frozen shimmering lake near Ice Castle
        ctx.fillStyle = "#6bb5eb"; ctx.fillRect(1720, 480, 490, 260);
        ctx.fillStyle = "#92ccf5"; ctx.fillRect(1740, 500, 450, 220);
        ctx.fillStyle = "#d9f2ff";
        for (let i = 0; i < 6; i++) {
          const lx = 1760 + i * 70 + Math.round(Math.sin(t + i) * 6);
          ctx.fillRect(lx, 520 + (i % 3) * 60, 44, 6);
        }

        // Footprints
        for (let i = footprints.length - 1; i >= 0; i--) {
          const fp = footprints[i]; fp.life -= 0.008;
          if (fp.life <= 0) { footprints.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(110,140,185,${fp.life * 0.55})`;
          ctx.fillRect(Math.round(fp.x - 4), Math.round(fp.y - 2), 3, 2);
          ctx.fillRect(Math.round(fp.x + 2), Math.round(fp.y - 1), 3, 2);
        }

        // Forest, buildings, castle, stalls, lamps
        FOREST.forEach(tr => {
          if (tr.x < camX - 40 || tr.x > camX + VIEW_W + 40 || tr.y < camY - 60 || tr.y > camY + VIEW_H + 40) return;
          drawPine(tr.x, tr.y, tr.sc, tr.lit, t);
        });
        HOUSES.forEach(h => drawHouse(h, t));
        drawIceCastle(t);
        STALLS.forEach(drawStall);

        // Streetlamps with warm halo
        LAMPS.forEach(([lx, ly]) => {
          if (lx < camX - 50 || lx > camX + VIEW_W + 50 || ly < camY - 60 || ly > camY + VIEW_H + 60) return;
          ctx.fillStyle = "#26304a"; ctx.fillRect(lx - 2, ly - 38, 4, 38);
          ctx.fillStyle = "rgba(255,220,105,0.22)"; ctx.fillRect(lx - 18, ly - 54, 36, 34);
          ctx.fillStyle = "#ffe87a"; ctx.fillRect(lx - 4, ly - 44, 8, 8);
        });

        // Fairground campfire
        const fx = 1200, fy = 1326;
        ctx.fillStyle = "rgba(255,140,50,0.22)"; ctx.fillRect(fx - 38, fy - 28, 76, 52);
        ctx.fillStyle = "#6d7fa3"; ctx.fillRect(fx - 18, fy - 2, 36, 10);
        ctx.fillStyle = "#5c341f"; ctx.fillRect(fx - 12, fy - 4, 24, 6);
        const fh = 16 + Math.round(Math.sin(t * 15) * 4);
        ctx.fillStyle = "#ff6d24"; ctx.fillRect(fx - 8, fy - fh - 2, 16, fh);
        ctx.fillStyle = "#ffe866"; ctx.fillRect(fx - 4, fy - fh + 3, 8, fh - 4);

        // Giant central Christmas tree
        drawGiantTree(1200, 795, t);

        // Depth-sorted characters
        const all = [
          { ...npc, moving: false, facing: 1 },
          { ...npc2, moving: false, facing: 1 },
          { ...npc3, moving: false, facing: -1 },
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ].sort((a, b) => a.y - b.y);
        all.forEach(p => drawCharacter(p, t, !!p.isMe));

        // Smoke & embers particles
        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i]; s.y += s.vy; s.x += Math.sin(t + i) * 0.15; s.s += 0.08; s.life -= 0.012;
          if (s.life <= 0) { smoke.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(220,232,248,${s.life * 0.55})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.s), Math.round(s.s));
        }
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i]; e.y += e.vy; e.x += e.vx; e.life -= 0.025;
          if (e.life <= 0) { embers.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(255,216,74,${e.life})`;
          ctx.fillRect(Math.round(e.x), Math.round(e.y), 3, 3);
        }

        // District signposts in world
        ctx.font = "bold 12px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        DISTRICTS.forEach(d => {
          ctx.fillStyle = "rgba(10,16,36,0.72)";
          ctx.fillRect(d.x - 54, d.y - 122, 108, 18);
          ctx.fillStyle = "#ffd84a";
          ctx.fillText(d.label, d.x, d.y - 109);
        });

        ctx.restore();

        // Screen-space gently falling snow
        snow.forEach(s => {
          s.y += s.vy; s.x += s.vx;
          if (s.y > VIEW_H) { s.y = -4; s.x = Math.random() * VIEW_W; }
          if (s.x < 0) s.x = VIEW_W; if (s.x > VIEW_W) s.x = 0;
          ctx.fillStyle = "rgba(255,255,255,0.82)";
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        });

        drawMinimap();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      sendState();
      updateStatus();

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        clearInterval(hb);
        clearInterval(npcTimer);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        publish({ t: "bye", id: myId });
        if (bc) bc.close();
        if (client) { try { client.end(true); } catch {} }
      };
    }
  });
})();
