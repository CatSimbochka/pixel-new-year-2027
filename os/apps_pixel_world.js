/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (Логичный 1920×1280 онлайн мир!)
   • Настоящие коллизии (AABB со скольжением вдоль стен): нельзя проходить сквозь
     дома, ёлку, замок, ларьки, небоскрёбы, костёр, снеговиков и стволы сосен!
   • Продуманная карта 1920×1280 (3:2) с чёткой границей из хвойного леса и забора:
     - Центральная площадь с гигантской ёлкой и Дедом Морозом
     - Северный городок (4 домика с дорожками к каждой двери)
     - Ледяной замок и замёрзшее озеро (можно кататься по льду!)
     - Новогодняя ярмарка (4 ларька + костёр)
     - Неоновый квартал (3 башни на востоке) и Снежный парк (на западе)
   • 100% честная мини-карта (150×100, ровно 1:1 по тем же массивам объектов!)
   • 10 скинов + полная палитра HEX + постоянный чат (localStorage) + MQTT онлайн
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const STORE_NICK = "pixel_ny_world_nick_v1";
  const STORE_COL = "pixel_ny_world_col_v1";
  const STORE_HAT = "pixel_ny_world_hat_v1";
  const STORE_CHAT = "pixel_ny_world_chat_v1";
  const TOPIC = "pixel-ny-2027/pixel-world/v1";

  const WORLD_W = 1920, WORLD_H = 1280;
  const VIEW_W = 680, VIEW_H = 400;
  const PLAYER_HALF_W = 8, PLAYER_HALF_H = 6; // feet hitbox!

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

  // Single source of truth for map, roads, landmarks, collisions & minimap!
  const DISTRICTS = [
    { id: "plaza",  label: "🎄 Площадь", x: 960,  y: 745 },
    { id: "town",   label: "🏘 Городок", x: 430,  y: 410 },
    { id: "castle", label: "🏰 Замок",   x: 1500, y: 415 },
    { id: "fair",   label: "🎪 Ярмарка", x: 960,  y: 1030 },
    { id: "neon",   label: "🌃 Неон",    x: 1620, y: 760 },
    { id: "park",   label: "⛄ Парк",    x: 310,  y: 760 }
  ];

  const ROADS = [
    { x: 180, y: 610, w: 1560, h: 64 },  // Main East-West avenue
    { x: 928, y: 260, w: 64,   h: 880 }, // Main North-South avenue
    { x: 398, y: 310, w: 64,   h: 320 }, // Town street
    { x: 1468, y: 340, w: 64,  h: 300 }, // Castle approach
    { x: 780, y: 500, w: 360,  h: 280 }  // Central Plaza square
  ];

  const LAKES = [
    { x: 1270, y: 690, w: 280, h: 170, label: "Каток" }, // Skateable frozen pond (no wall!)
    { x: 190,  y: 840, w: 210, h: 130, label: "Пруд" }
  ];

  const HOUSES = [
    { x: 200, y: 180, w: 112, h: 74, roof: "#9c2d3e", wall: "#69412d" },
    { x: 350, y: 150, w: 112, h: 74, roof: "#2c6b54", wall: "#5c3b28" },
    { x: 520, y: 180, w: 112, h: 74, roof: "#355d94", wall: "#6b4733" },
    { x: 200, y: 380, w: 112, h: 74, roof: "#8c4a2d", wall: "#5e3e2d" }
  ];

  const CASTLE = { x: 1360, y: 130, w: 280, h: 186 };

  const TOWERS = [
    { x: 1620, y: 460, w: 80, h: 115, acc: "#ea80fc" },
    { x: 1730, y: 430, w: 86, h: 145, acc: "#72e8ff" },
    { x: 1675, y: 780, w: 92, h: 125, acc: "#4ef28f" }
  ];

  const STALLS = [
    { x: 670,  y: 940, w: 94, h: 48, c1: "#d94350", c2: "#fff6dc", label: "МАНДАРИНЫ" },
    { x: 785,  y: 940, w: 94, h: 48, c1: "#2b8a5e", c2: "#ffd84a", label: "ПОДАРКИ" },
    { x: 1040, y: 940, w: 94, h: 48, c1: "#3a7bd5", c2: "#eef6ff", label: "КАКАО" },
    { x: 1155, y: 940, w: 94, h: 48, c1: "#7d3699", c2: "#ffd84a", label: "ИГРУШКИ" }
  ];

  const CAMPFIRE = { x: 960, y: 1090 };
  const GIANT_TREE = { x: 960, y: 615 };

  const SNOWMEN = [
    { x: 285, y: 720 },
    { x: 430, y: 805 },
    { x: 1200, y: 470 }
  ];

  const LAMPS = [
    [790, 510],[1130, 510],[790, 760],[1130, 760],
    [390, 420],[470, 420],[390, 580],
    [1460, 420],[1540, 420],
    [920, 910],[1000, 910],[650, 1005],[1270, 1005]
  ];

  // Scenic pine trees (placed cleanly around perimeter and park, NEVER overlapping roads/buildings)
  const PINES = [
    // Park (west)
    { x: 140, y: 680, sc: 1.0, lit: true },
    { x: 210, y: 720, sc: 0.9, lit: false },
    { x: 140, y: 810, sc: 1.1, lit: false },
    { x: 450, y: 710, sc: 0.95, lit: true },
    { x: 540, y: 820, sc: 1.15, lit: false },
    { x: 640, y: 770, sc: 0.9, lit: true },
    // North meadow
    { x: 720, y: 200, sc: 1.1, lit: false },
    { x: 790, y: 260, sc: 0.9, lit: true },
    { x: 1120, y: 210, sc: 1.05, lit: false },
    { x: 1210, y: 280, sc: 0.95, lit: true },
    // South corners
    { x: 220, y: 1110, sc: 1.05, lit: false },
    { x: 400, y: 1080, sc: 0.95, lit: true },
    { x: 560, y: 1120, sc: 1.1, lit: false },
    { x: 1380, y: 1100, sc: 1.05, lit: true },
    { x: 1520, y: 1060, sc: 0.95, lit: false },
    { x: 1700, y: 1110, sc: 1.1, lit: false },
    // Forest edge rim (inside 1920x1280)
    ...Array.from({ length: 21 }, (_, i) => ({ x: 80 + i * 88, y: 72, sc: 0.95 + (i % 3) * 0.1, lit: i % 5 === 0 })),
    ...Array.from({ length: 21 }, (_, i) => ({ x: 80 + i * 88, y: 1235, sc: 0.95 + (i % 2) * 0.12, lit: i % 4 === 0 })),
    ...Array.from({ length: 12 }, (_, i) => ({ x: 64, y: 150 + i * 94, sc: 0.95, lit: false })),
    ...Array.from({ length: 12 }, (_, i) => ({ x: 1856, y: 150 + i * 94, sc: 0.95, lit: false }))
  ];

  // Build EXACT ground-level solid colliders (feet hitboxes) from the SAME arrays!
  function buildColliders() {
    const cs = [];
    // Houses: solid lower wall body
    HOUSES.forEach(h => cs.push({ x: h.x + 2, y: h.y + 30, w: h.w - 4, h: h.h - 30 }));
    // Castle: solid base wall (slightly recessed under spires)
    cs.push({ x: CASTLE.x + 4, y: CASTLE.y + 42, w: CASTLE.w - 8, h: CASTLE.h - 44 });
    // Neon towers
    TOWERS.forEach(t => cs.push({ x: t.x + 2, y: t.y + t.h - 46, w: t.w - 4, h: 46 }));
    // Market stalls
    STALLS.forEach(s => cs.push({ x: s.x + 2, y: s.y + 18, w: s.w - 4, h: s.h - 18 }));
    // Giant Christmas tree trunk + gift pile
    cs.push({ x: GIANT_TREE.x - 52, y: GIANT_TREE.y - 22, w: 104, h: 40 });
    // Campfire stone ring
    cs.push({ x: CAMPFIRE.x - 20, y: CAMPFIRE.y - 12, w: 40, h: 20 });
    // Snowmen bases
    SNOWMEN.forEach(s => cs.push({ x: s.x - 10, y: s.y - 12, w: 20, h: 12 }));
    // Pine trunks
    PINES.forEach(p => cs.push({ x: p.x - Math.round(7 * p.sc), y: p.y - 10, w: Math.round(14 * p.sc), h: 10 }));
    return cs;
  }

  const COLLIDERS = buildColliders();

  function hitsAny(px, py) {
    // World rim fence boundary
    if (px < 94 || px > WORLD_W - 94 || py < 104 || py > WORLD_H - 68) return true;
    const l = px - PLAYER_HALF_W, r = px + PLAYER_HALF_W;
    const t = py - PLAYER_HALF_H, b = py + 2;
    for (let i = 0; i < COLLIDERS.length; i++) {
      const c = COLLIDERS[i];
      if (r > c.x && l < c.x + c.w && b > c.y && t < c.y + c.h) return true;
    }
    return false;
  }

  function findSafePoint(x, y) {
    x = Math.max(100, Math.min(WORLD_W - 100, x));
    y = Math.max(115, Math.min(WORLD_H - 76, y));
    if (!hitsAny(x, y)) return { x, y };
    for (let rad = 20; rad <= 260; rad += 20) {
      for (let a = 0; a < 12; a++) {
        const nx = Math.round(x + Math.cos(a * Math.PI / 6) * rad);
        const ny = Math.round(y + Math.sin(a * Math.PI / 6) * rad);
        if (!hitsAny(nx, ny)) return { x: nx, y: ny };
      }
    }
    return { x: 960, y: 745 };
  }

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
  function normHex(v, fb = "#ff5e6c") {
    const s = String(v || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    if (/^[0-9a-f]{6}$/i.test(s)) return "#" + s.toLowerCase();
    return fb;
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

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "Логичный 1920×1280 онлайн-мир с твёрдыми стенами, 6 районами, честной 1:1 картой, 10 скинами и HEX!",
    w: 840,
    h: 600,
    render(body) {
      const myId = "p_" + Math.random().toString(36).slice(2, 9);
      let myNick = safeGet(STORE_NICK, "Гость_" + Math.floor(10 + Math.random() * 89));
      let myCol = normHex(safeGet(STORE_COL, PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]));
      let myHat = safeGet(STORE_HAT, "santa");
      if (!SKINS.some(s => s.id === myHat)) myHat = "santa";

      const spawn = findSafePoint(960, 745);
      let myX = spawn.x, myY = spawn.y;
      let camX = Math.max(0, Math.min(WORLD_W - VIEW_W, myX - VIEW_W / 2));
      let camY = Math.max(0, Math.min(WORLD_H - VIEW_H, myY - VIEW_H / 2));
      let targetX = null, targetY = null;
      let turbo = false;
      let mapOpen = false;
      let myMsg = "", myMsgUntil = 0;
      let myEmote = "", myEmoteUntil = 0;
      let myFacing = 1;
      let myWalk = 0, lastFoot = 0;
      let alive = true;

      const peers = new Map();
      const footprints = [];
      const smoke = [];
      let chatFeed = [];
      try { chatFeed = JSON.parse(safeGet(STORE_CHAT, "[]")) || []; } catch { chatFeed = []; }

      const npcs = [
        { x: 875,  y: 660, nick: "Дед Мороз", col: "#d94350", hat: "santa", msg: "", msgUntil: 0, facing: 1 },
        { x: 485,  y: 345, nick: "Эльф Тим",  col: "#28a863", hat: "elf",   msg: "", msgUntil: 0, facing: -1 },
        { x: 1500, y: 365, nick: "Леди Снег", col: "#72e8ff", hat: "crown", msg: "", msgUntil: 0, facing: 1 },
        { x: 1620, y: 690, nick: "Кибер-2027", col: "#ea80fc", hat: "robot", msg: "", msgUntil: 0, facing: -1 }
      ];
      const NPC_PHRASES = [
        "Стены и дома теперь твёрдые — всё по-честному! ✨",
        "На катке у замка можно покататься по льду! ⛸",
        "Кликай по карте — телепортирует в безопасную точку!",
        "Попробуй 10 скинов и любой HEX-цвет сверху!",
        "На Ярмарке тёплый костёр — подходи греться! 🔥"
      ];

      body.innerHTML = `
        <div class="app-toolbar" style="justify-content:space-between;gap:5px;padding:5px 8px">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            <input id="pwNick" class="px-input" style="max-width:108px" maxlength="16" placeholder="Ник" value="${OS.esc(myNick)}" />
            <select id="pwHat" class="px-select" style="max-width:100px" title="10 скинов">${SKINS.map(s => `<option value="${s.id}" ${s.id === myHat ? "selected" : ""}>${s.label}</option>`).join("")}</select>
            <input id="pwColorPick" type="color" value="${myCol}" title="Палитра HEX" style="width:26px;height:26px;border:2px solid #070a17;padding:0;background:none;cursor:pointer" />
            <input id="pwHex" class="px-input" value="${myCol}" maxlength="7" style="max-width:76px;font-family:var(--font-mono);font-size:12px" title="HEX цвет" />
            <div id="pwCols" style="display:flex;gap:2px">${PRESET_COLORS.map(c => `<button type="button" data-c="${c}" title="${c}" style="width:14px;height:14px;background:${c};border:1px solid ${c === myCol ? "#fff" : "#070a17"};cursor:pointer;padding:0"></button>`).join("")}</div>
          </div>
          <span id="pwStatus" class="fg-e" style="font-size:11px;white-space:nowrap">● Онлайн: 1</span>
        </div>

        <div class="mixer-row" style="padding:3px 8px;background:#111830;border-bottom:2px solid var(--shadow-px);align-items:center">
          ${DISTRICTS.map(d => `<button type="button" class="px-btn-sm pw-tp" data-x="${d.x}" data-y="${d.y}">${d.label}</button>`).join("")}
          <button type="button" class="px-btn-sm" id="pwTurboBtn" title="Бег 2× (или Shift)">⚡ 2×</button>
          <button type="button" class="px-btn-sm" id="pwMapBtn" style="background:var(--accent);color:#0d1328;font-weight:700" title="Карта 1:1 (клавиша M)">🗺 Карта</button>
          <span id="pwCoords" style="margin-left:auto;font-family:var(--font-mono);font-size:11px;color:var(--txt-dim)">X:${myX} Y:${myY}</span>
        </div>

        <div style="position:relative;flex:1;background:#0a1024;display:flex;align-items:center;justify-content:center;overflow:hidden;min-height:230px">
          <canvas id="pwCanvas" width="${VIEW_W}" height="${VIEW_H}" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;cursor:pointer;touch-action:none"></canvas>
          <canvas id="pwMini" width="150" height="100" title="Карта 1:1 — кликни, чтобы телепортироваться или открыть большую!" style="position:absolute;right:8px;top:8px;border:2px solid var(--accent);background:#182a45;cursor:pointer;image-rendering:pixelated;box-shadow:3px 3px 0 #070a17"></canvas>

          <div id="pwMapOverlay" class="hidden" style="position:absolute;inset:0;background:rgba(6,10,24,0.94);z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px">
            <div style="display:flex;align-items:center;gap:8px;width:100%;max-width:600px;margin-bottom:6px">
              <b style="color:var(--accent);font-size:12px">🗺 КАРТА 1920×1280 (1:1 — клик = безопасный телепорт)</b>
              <button type="button" class="px-btn-sm" id="pwMapClose" style="margin-left:auto;background:var(--accent-red);color:#fff">✕ Закрыть</button>
            </div>
            <canvas id="pwBigMap" width="600" height="400" style="width:100%;max-width:600px;height:auto;border:3px solid var(--accent);background:#182a45;cursor:crosshair;image-rendering:pixelated"></canvas>
          </div>

          <div id="pwPad" style="position:absolute;left:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,30px);gap:3px;opacity:0.78">
            <span></span><button type="button" class="px-btn-sm" data-d="up">▲</button><span></span>
            <button type="button" class="px-btn-sm" data-d="left">◀</button><button type="button" class="px-btn-sm" data-d="down">▼</button><button type="button" class="px-btn-sm" data-d="right">▶</button>
          </div>
        </div>

        <div class="mixer-row" style="padding:3px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px);align-items:center">
          ${["👋","🎉","❤️","❄️","🔥","🍊","🎄","⭐","👑","⛸"].map(em => `<button type="button" class="px-btn-sm pw-em">${em}</button>`).join("")}
          <span id="pwZone" style="margin-left:auto;font-size:11px;color:var(--accent)"></span>
        </div>

        <div id="pwChatLog" style="max-height:66px;overflow-y:auto;padding:4px 8px;background:#0d1328;border-top:2px solid var(--shadow-px);font-size:12px;line-height:1.35"></div>

        <div class="app-form-row" style="background:var(--bg-elev)">
          <input id="pwInput" class="px-input" placeholder="Сказать всем (сохраняется в истории)..." maxlength="120" />
          <button type="button" class="px-btn accent" id="pwSend">Сказать ►</button>
        </div>
      `;

      const cv = body.querySelector("#pwCanvas");
      const ctx = cv.getContext("2d");
      const mini = body.querySelector("#pwMini");
      const mctx = mini.getContext("2d");
      const mapOv = body.querySelector("#pwMapOverlay");
      const bigMap = body.querySelector("#pwBigMap");
      const bctx = bigMap.getContext("2d");
      const statusEl = body.querySelector("#pwStatus");
      const coordsEl = body.querySelector("#pwCoords");
      const zoneEl = body.querySelector("#pwZone");
      const chatLogEl = body.querySelector("#pwChatLog");
      const inputEl = body.querySelector("#pwInput");
      const colPick = body.querySelector("#pwColorPick");
      const hexInp = body.querySelector("#pwHex");
      const turboBtn = body.querySelector("#pwTurboBtn");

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
      }
      renderChatLog();

      const snow = Array.from({ length: 70 }, () => ({
        x: Math.random() * VIEW_W, y: Math.random() * VIEW_H,
        s: Math.random() > 0.72 ? 3 : 2, vy: 0.45 + Math.random() * 0.85, vx: (Math.random() - 0.5) * 0.4
      }));

      // Transport
      const bc = ("BroadcastChannel" in window) ? new BroadcastChannel("pixel_ny_pixel_world_v1") : null;
      let client = null, onlineMode = "локально";
      function updateStatus() { statusEl.textContent = `● ${onlineMode} • Онлайн: ${1 + peers.size}`; }
      function publish(payload) {
        if (bc) { try { bc.postMessage(payload); } catch {} }
        if (client && client.connected) { try { client.publish(TOPIC, JSON.stringify(payload)); } catch {} }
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
          p = { id: data.id, nick: data.nick || "Игрок", col: normHex(data.col), hat: data.hat || "santa", x: data.x || 960, y: data.y || 745, tx: data.x || 960, ty: data.y || 745, facing: 1, msg: "", msgUntil: 0, emote: "", emoteUntil: 0, seen: now };
          peers.set(data.id, p);
        }
        if (data.nick) p.nick = String(data.nick).slice(0, 16);
        if (data.col) p.col = normHex(data.col, p.col);
        if (data.hat && SKINS.some(s => s.id === data.hat)) p.hat = data.hat;
        if (typeof data.x === "number") p.tx = Math.max(94, Math.min(WORLD_W - 94, data.x));
        if (typeof data.y === "number") p.ty = Math.max(104, Math.min(WORLD_H - 68, data.y));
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

      function teleportSafe(x, y) {
        const pt = findSafePoint(x, y);
        myX = pt.x; myY = pt.y;
        targetX = null; targetY = null;
        sendState();
        if (A && A.sfx && A.sfx.magic) A.sfx.magic();
      }

      function toggleMap(open) {
        mapOpen = open !== undefined ? open : !mapOpen;
        mapOv.classList.toggle("hidden", !mapOpen);
      }
      body.querySelector("#pwMapBtn").onclick = () => toggleMap();
      body.querySelector("#pwMapClose").onclick = () => toggleMap(false);
      mini.onclick = () => toggleMap(true);
      bigMap.addEventListener("click", (e) => {
        const r = bigMap.getBoundingClientRect();
        const wx = ((e.clientX - r.left) / r.width) * WORLD_W;
        const wy = ((e.clientY - r.top) / r.height) * WORLD_H;
        teleportSafe(wx, wy);
        toggleMap(false);
      });

      // Controls
      const keys = new Set();
      const onKeyDown = (e) => {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const k = e.key.toLowerCase();
        if (k === "m") { toggleMap(); return; }
        if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(k)) {
          keys.add(k); if (k !== "shift") { targetX = null; targetY = null; }
        }
      };
      const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      turboBtn.onclick = () => {
        turbo = !turbo;
        turboBtn.style.background = turbo ? "#ffd84a" : "";
        turboBtn.style.color = turbo ? "#0d1328" : "";
      };
      cv.addEventListener("click", (e) => {
        const r = cv.getBoundingClientRect();
        targetX = camX + ((e.clientX - r.left) / r.width) * VIEW_W;
        targetY = camY + ((e.clientY - r.top) / r.height) * VIEW_H;
      });
      body.querySelectorAll(".pw-tp").forEach(btn => {
        btn.onclick = () => teleportSafe(Number(btn.dataset.x), Number(btn.dataset.y));
      });
      body.querySelectorAll("#pwPad button[data-d]").forEach(btn => {
        const map = { up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright" };
        const start = (e) => { e.preventDefault(); keys.add(map[btn.dataset.d]); targetX = null; targetY = null; };
        const stop = () => keys.delete(map[btn.dataset.d]);
        btn.addEventListener("mousedown", start); btn.addEventListener("touchstart", start, { passive: false });
        btn.addEventListener("mouseup", stop); btn.addEventListener("mouseleave", stop); btn.addEventListener("touchend", stop);
      });

      function applyColor(hex) {
        myCol = normHex(hex, myCol);
        colPick.value = myCol; hexInp.value = myCol;
        safeSet(STORE_COL, myCol);
        body.querySelectorAll("#pwCols button[data-c]").forEach(b => { b.style.borderColor = b.dataset.c.toLowerCase() === myCol ? "#fff" : "#070a17"; });
        sendState();
      }
      colPick.addEventListener("input", () => applyColor(colPick.value));
      hexInp.addEventListener("change", () => applyColor(hexInp.value));
      hexInp.addEventListener("input", () => { if (/^#?[0-9a-f]{6}$/i.test(hexInp.value.trim())) applyColor(hexInp.value); });
      body.querySelectorAll("#pwCols button[data-c]").forEach(b => { b.onclick = () => applyColor(b.dataset.c); });
      body.querySelector("#pwNick").addEventListener("input", (e) => { myNick = e.target.value.trim().slice(0, 16) || "Игрок"; safeSet(STORE_NICK, myNick); });
      body.querySelector("#pwHat").addEventListener("change", (e) => { myHat = e.target.value; safeSet(STORE_HAT, myHat); sendState(); });

      const say = () => {
        const txt = inputEl.value.trim().slice(0, 120);
        if (!txt) return;
        inputEl.value = "";
        myMsg = txt; myMsgUntil = Date.now() + 6000;
        pushFeed(myNick, txt);
        publish({ t: "chat", id: myId, nick: myNick, col: myCol, hat: myHat, x: Math.round(myX), y: Math.round(myY), facing: myFacing, msg: txt });
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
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
        const n = npcs[Math.floor(Math.random() * npcs.length)];
        n.msg = NPC_PHRASES[Math.floor(Math.random() * NPC_PHRASES.length)];
        n.msgUntil = Date.now() + 5000;
      }, 6500);

      // Exact 1:1 world map drawer (shared by minimap and big map!)
      function drawMap(m, w, h, showLabels) {
        const sx = w / WORLD_W, sy = h / WORLD_H;
        m.fillStyle = "#cde0f5"; m.fillRect(0, 0, w, h);
        // Forest border rim
        m.fillStyle = "#2b6b4d";
        m.fillRect(0, 0, w, Math.ceil(90 * sy));
        m.fillRect(0, h - Math.ceil(66 * sy), w, Math.ceil(66 * sy));
        m.fillRect(0, 0, Math.ceil(90 * sx), h);
        m.fillRect(w - Math.ceil(90 * sx), 0, Math.ceil(90 * sx), h);
        // Exact roads
        m.fillStyle = "#7e93b5";
        ROADS.forEach(r => m.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy));
        // Exact lakes
        m.fillStyle = "#5aaef0";
        LAKES.forEach(l => m.fillRect(l.x * sx, l.y * sy, l.w * sx, l.h * sy));
        // Exact houses
        HOUSES.forEach(hm => { m.fillStyle = hm.roof; m.fillRect(hm.x * sx, hm.y * sy, hm.w * sx, hm.h * sy); });
        // Castle
        m.fillStyle = "#4d82ba"; m.fillRect(CASTLE.x * sx, CASTLE.y * sy, CASTLE.w * sx, CASTLE.h * sy);
        // Towers
        TOWERS.forEach(tw => { m.fillStyle = tw.acc; m.fillRect(tw.x * sx, tw.y * sy, tw.w * sx, tw.h * sy); });
        // Stalls
        STALLS.forEach(st => { m.fillStyle = st.c1; m.fillRect(st.x * sx, st.y * sy, st.w * sx, st.h * sy); });
        // Giant tree
        m.fillStyle = "#1f7a4d"; m.fillRect((GIANT_TREE.x - 52) * sx, (GIANT_TREE.y - 40) * sy, 104 * sx, 68 * sy);
        // Campfire
        m.fillStyle = "#ff7828"; m.fillRect((CAMPFIRE.x - 16) * sx, (CAMPFIRE.y - 12) * sy, 32 * sx, 24 * sy);

        // Exact camera viewport box
        m.strokeStyle = "rgba(255,255,255,0.85)"; m.lineWidth = 1;
        m.strokeRect(camX * sx, camY * sy, VIEW_W * sx, VIEW_H * sy);

        if (showLabels) {
          m.font = "bold 11px 'Segoe UI', Arial, sans-serif"; m.textAlign = "center";
          DISTRICTS.forEach(d => {
            m.fillStyle = "rgba(10,16,36,0.78)";
            const tw = m.measureText(d.label).width + 8;
            m.fillRect(d.x * sx - tw / 2, d.y * sy - 16, tw, 14);
            m.fillStyle = "#ffd84a"; m.fillText(d.label, d.x * sx, d.y * sy - 5);
          });
        }
        // Peers
        peers.forEach(p => { m.fillStyle = p.col; m.fillRect(p.x * sx - 2, p.y * sy - 2, 5, 5); });
        // Me
        m.fillStyle = "#ffd84a"; m.fillRect(myX * sx - 3, myY * sy - 3, 6, 6);
        m.strokeStyle = "#070a17"; m.lineWidth = 1; m.strokeRect(myX * sx - 3, myY * sy - 3, 6, 6);
      }

      // Detailed pixel-art drawables
      function drawPine(p, t) {
        const { x: cx, y: cy, sc, lit } = p;
        const w = (n) => Math.round(n * sc);
        ctx.fillStyle = "rgba(10,18,40,0.22)"; ctx.fillRect(cx - w(14), cy - 2, w(28), 6);
        ctx.fillStyle = "#4d2f1d"; ctx.fillRect(cx - w(5), cy - w(10), w(10), w(12));
        ctx.fillStyle = "#195239"; ctx.fillRect(cx - w(20), cy - w(20), w(40), w(12)); ctx.fillRect(cx - w(15), cy - w(30), w(30), w(12)); ctx.fillRect(cx - w(9), cy - w(40), w(18), w(12));
        ctx.fillStyle = "#267350"; ctx.fillRect(cx - w(16), cy - w(20), w(32), w(7)); ctx.fillRect(cx - w(11), cy - w(30), w(22), w(7)); ctx.fillRect(cx - w(5), cy - w(40), w(10), w(7));
        ctx.fillStyle = "#eef6ff"; ctx.fillRect(cx - w(19), cy - w(21), w(38), 3); ctx.fillRect(cx - w(14), cy - w(31), w(28), 3); ctx.fillRect(cx - w(8), cy - w(41), w(16), 3);
        if (lit) {
          const cols = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f"];
          ctx.fillStyle = cols[Math.abs(Math.floor(t * 2 + cx)) % cols.length];
          ctx.fillRect(cx - w(8), cy - w(16), 3, 3); ctx.fillRect(cx + w(6), cy - w(26), 3, 3);
        }
      }

      function drawCharacter(p, t, isMe) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const bob = p.moving ? Math.sin(t * 14) * 2.5 : Math.sin(t * 3 + x) * 0.6;
        const dark = shadeHex(p.col, -36), lite = shadeHex(p.col, 32);
        ctx.fillStyle = "rgba(8,14,32,0.34)"; ctx.fillRect(x - 10, y - 2, 20, 5);
        if (p.hat === "cat") { ctx.fillStyle = p.col; ctx.fillRect(x - 12 * (p.facing >= 0 ? 1 : -1), y - 14 + bob + Math.round(Math.sin(t * 6) * 2), 4, 8); }
        if (p.hat === "hero") { ctx.fillStyle = dark; ctx.fillRect(x - 9, y - 21 + bob, 18, 17); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x - 11 * (p.facing >= 0 ? 1 : -1), y - 20 + bob, 5, 13); }
        const step = p.moving ? Math.round(Math.sin(t * 14) * 3) : 0;
        ctx.fillStyle = p.hat === "snowman" ? "#e8f2ff" : "#1f2947";
        ctx.fillRect(x - 6, y - 8 + step, 4, 7); ctx.fillRect(x + 2, y - 8 - step, 4, 7);
        if (p.hat === "snowman") {
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 9, y - 22 + bob, 18, 15);
          ctx.fillStyle = p.col; ctx.fillRect(x - 2, y - 18 + bob, 4, 4); ctx.fillRect(x - 2, y - 12 + bob, 4, 4);
        } else {
          ctx.fillStyle = p.col; ctx.fillRect(x - 8, y - 22 + bob, 16, 15);
          ctx.fillStyle = lite; ctx.fillRect(x - 8, y - 22 + bob, 3, 15);
          ctx.fillStyle = dark; ctx.fillRect(x + 5, y - 22 + bob, 3, 15);
        }
        ctx.fillStyle = p.hat === "santa" ? "#1e1e26" : "#ffd84a"; ctx.fillRect(x - 8, y - 13 + bob, 16, 2);
        if (p.hat !== "robot") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 23 + bob, 16, 3); }
        ctx.fillStyle = p.hat === "snowman" ? "#fff" : p.hat === "reindeer" ? "#9c623d" : p.hat === "robot" ? "#b8c9ea" : "#ffdfb8";
        ctx.fillRect(x - 7, y - 35 + bob, 14, 13);
        const eo = p.facing >= 0 ? 1 : -1;
        if (p.hat === "robot") {
          ctx.fillStyle = "#0d1328"; ctx.fillRect(x - 6, y - 32 + bob, 12, 6);
          ctx.fillStyle = p.col; ctx.fillRect(x - 4 + eo, y - 30 + bob, 3, 2); ctx.fillRect(x + 2 + eo, y - 30 + bob, 3, 2);
        } else {
          ctx.fillStyle = "#141a33"; ctx.fillRect(x - 4 + eo, y - 30 + bob, 2, 3); ctx.fillRect(x + 2 + eo, y - 30 + bob, 2, 3);
          if (p.hat === "snowman") { ctx.fillStyle = "#f29435"; ctx.fillRect(x + eo * 2, y - 27 + bob, 5, 2); }
          if (p.hat === "reindeer") { ctx.fillStyle = "#ff4d5a"; ctx.fillRect(x - 1 + eo * 2, y - 27 + bob, 4, 3); }
        }
        if (p.hat === "santa") { ctx.fillStyle = "#d94350"; ctx.fillRect(x - 8, y - 40 + bob, 16, 6); ctx.fillRect(x - 4, y - 45 + bob, 8, 5); ctx.fillStyle = "#fff"; ctx.fillRect(x - 9, y - 36 + bob, 18, 3); ctx.fillRect(x + 3, y - 45 + bob, 4, 4); }
        else if (p.hat === "elf") { ctx.fillStyle = "#28a863"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 3, y - 47 + bob, 6, 7); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 36 + bob, 16, 2); }
        else if (p.hat === "snowman") { ctx.fillStyle = "#232a3d"; ctx.fillRect(x - 9, y - 37 + bob, 18, 3); ctx.fillRect(x - 6, y - 46 + bob, 12, 9); ctx.fillStyle = "#d94350"; ctx.fillRect(x - 6, y - 39 + bob, 12, 2); }
        else if (p.hat === "reindeer") { ctx.fillStyle = "#5c341f"; ctx.fillRect(x - 9, y - 44 + bob, 3, 9); ctx.fillRect(x - 12, y - 42 + bob, 4, 2); ctx.fillRect(x + 6, y - 44 + bob, 3, 9); ctx.fillRect(x + 8, y - 42 + bob, 4, 2); }
        else if (p.hat === "crown") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 7, y - 40 + bob, 14, 5); ctx.fillRect(x - 7, y - 44 + bob, 3, 4); ctx.fillRect(x - 1, y - 45 + bob, 3, 5); ctx.fillRect(x + 4, y - 44 + bob, 3, 4); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x, y - 39 + bob, 2, 2); }
        else if (p.hat === "wizard") { ctx.fillStyle = "#3f2e8f"; ctx.fillRect(x - 10, y - 37 + bob, 20, 3); ctx.fillRect(x - 6, y - 44 + bob, 12, 7); ctx.fillRect(x - 3, y - 50 + bob, 6, 6); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 1, y - 43 + bob, 3, 3); }
        else if (p.hat === "cat") { ctx.fillStyle = p.col; ctx.fillRect(x - 7, y - 41 + bob, 4, 6); ctx.fillRect(x + 3, y - 41 + bob, 4, 6); ctx.fillStyle = "#ffadc6"; ctx.fillRect(x - 6, y - 39 + bob, 2, 3); ctx.fillRect(x + 4, y - 39 + bob, 2, 3); }
        else if (p.hat === "robot") { ctx.fillStyle = "#7d92bf"; ctx.fillRect(x - 1, y - 43 + bob, 2, 8); ctx.fillStyle = Math.sin(t * 6) > 0 ? "#4ef28f" : "#ff5e6c"; ctx.fillRect(x - 2, y - 46 + bob, 4, 4); }
        else if (p.hat === "beanie") { ctx.fillStyle = shadeHex(p.col, -12); ctx.fillRect(x - 8, y - 41 + bob, 16, 7); ctx.fillStyle = "#fff"; ctx.fillRect(x - 3, y - 45 + bob, 6, 4); }
        else if (p.hat === "hero") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 37 + bob, 16, 3); }

        ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
        const nw = ctx.measureText(p.nick).width + 8;
        ctx.fillStyle = isMe ? "rgba(242,196,100,0.92)" : "rgba(12,18,38,0.8)";
        ctx.fillRect(Math.round(x - nw / 2), y - 62 + bob, nw, 13);
        ctx.fillStyle = isMe ? "#0d1328" : "#f2f6ff";
        ctx.fillText(p.nick, x, y - 52 + bob);

        if (p.emote && Date.now() < p.emoteUntil) { ctx.font = "18px 'Segoe UI Emoji', sans-serif"; ctx.fillText(p.emote, x, y - 70 + bob); }
        if (p.msg && Date.now() < p.msgUntil) {
          ctx.font = "bold 11px 'Segoe UI', Arial, sans-serif";
          const tw = Math.min(200, ctx.measureText(p.msg).width + 14);
          const bx = Math.round(x - tw / 2), by = y - 86 + bob;
          ctx.fillStyle = "#fff"; ctx.fillRect(bx, by, tw, 19);
          ctx.strokeStyle = "#070a17"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, tw, 19);
          ctx.fillStyle = "#101833";
          ctx.fillText(p.msg.length > 28 ? p.msg.slice(0, 28) + "…" : p.msg, bx + tw / 2, by + 13);
        }
      }

      // Build static render list items sorted by base Y for authentic 2.5D depth
      function drawWorldObjects(t, chars) {
        const list = [];
        HOUSES.forEach(h => list.push({ y: h.y + h.h, draw: () => {
          const { x, y, w, h: hh, roof, wall } = h;
          ctx.fillStyle = "rgba(10,18,40,0.28)"; ctx.fillRect(x - 6, y + hh - 2, w + 12, 10);
          ctx.fillStyle = "#5c3b36"; ctx.fillRect(x + w - 30, y - 14, 16, 26);
          ctx.fillStyle = wall; ctx.fillRect(x, y + 24, w, hh - 24);
          ctx.fillStyle = shadeHex(wall, -18);
          for (let wy = y + 30; wy < y + hh - 2; wy += 8) ctx.fillRect(x, wy, w, 2);
          ctx.fillStyle = "#3a2115"; ctx.fillRect(x + Math.floor(w/2) - 9, y + hh - 30, 18, 30);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x + Math.floor(w/2) + 5, y + hh - 15, 3, 3);
          [14, w - 36].forEach(wx => {
            ctx.fillStyle = "rgba(255,216,102,0.16)"; ctx.fillRect(x + wx - 3, y + 33, 28, 25);
            ctx.fillStyle = "#ffe070"; ctx.fillRect(x + wx, y + 36, 22, 19);
            ctx.fillStyle = "#4d2f1d"; ctx.fillRect(x + wx + 10, y + 36, 2, 19); ctx.fillRect(x + wx, y + 45, 22, 2);
          });
          ctx.fillStyle = roof; ctx.fillRect(x - 8, y + 14, w + 16, 13); ctx.fillRect(x + 4, y + 4, w - 8, 12);
          ctx.fillStyle = "#f0f7ff"; ctx.fillRect(x - 8, y + 12, w + 16, 5); ctx.fillRect(x + 4, y + 2, w - 8, 4);
          if (Math.random() < 0.04) smoke.push({ x: x + w - 22, y: y - 16, vy: -0.45, s: 5, life: 1 });
        }}));

        list.push({ y: CASTLE.y + CASTLE.h, draw: () => {
          const { x, y, w, h } = CASTLE;
          ctx.fillStyle = "rgba(18,40,78,0.28)"; ctx.fillRect(x - 10, y + h - 4, w + 20, 14);
          ctx.fillStyle = "#5d96cc"; ctx.fillRect(x, y + 26, 54, h - 26); ctx.fillRect(x + w - 54, y + 26, 54, h - 26);
          ctx.fillStyle = "#4d82ba"; ctx.fillRect(x + 46, y + 4, w - 92, h - 4);
          ctx.fillStyle = "#76b0e6"; ctx.fillRect(x + 60, y + 4, 38, h - 4);
          ctx.fillStyle = "#bce4ff"; ctx.fillRect(x + 124, y - 54, 32, 60);
          ctx.fillStyle = "#fff"; ctx.fillRect(x + 136, y - 78, 8, 26);
          ctx.fillStyle = "#162d54"; ctx.fillRect(x + 114, y + h - 64, 52, 64);
          ctx.fillStyle = "#72e8ff"; ctx.fillRect(x + 118, y + h - 60, 44, 6);
          [[76, 52],[184, 52],[130, 42]].forEach(([wx, wy]) => {
            ctx.fillStyle = Math.sin(t * 2 + wx) > 0 ? "#a8f0ff" : "#ffe89e";
            ctx.fillRect(x + wx, y + wy, 20, 30);
          });
        }});

        TOWERS.forEach(tw => list.push({ y: tw.y + tw.h, draw: () => {
          ctx.fillStyle = "#182040"; ctx.fillRect(tw.x, tw.y, tw.w, tw.h);
          ctx.fillStyle = tw.acc; ctx.fillRect(tw.x, tw.y, tw.w, 4); ctx.fillRect(tw.x, tw.y, 3, tw.h);
          for (let wy = tw.y + 14; wy < tw.y + tw.h - 14; wy += 16) {
            for (let wx = tw.x + 10; wx < tw.x + tw.w - 14; wx += 14) {
              ctx.fillStyle = ((wx + wy) % 3 === 0) ? tw.acc : ((wx * wy) % 5 === 0 ? "#ffd866" : "#2b3863");
              ctx.fillRect(wx, wy, 8, 9);
            }
          }
        }}));

        STALLS.forEach(st => list.push({ y: st.y + st.h, draw: () => {
          ctx.fillStyle = "#6e462f"; ctx.fillRect(st.x, st.y + 24, st.w, 24);
          for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 === 0 ? st.c1 : st.c2; ctx.fillRect(st.x - 2 + i * 16, st.y, 16, 18); }
          ctx.font = "bold 8px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff6dc";
          ctx.fillText(st.label, st.x + st.w / 2, st.y + 39);
        }}));

        list.push({ y: GIANT_TREE.y + 18, draw: () => {
          const cx = GIANT_TREE.x, cy = GIANT_TREE.y;
          ctx.fillStyle = "rgba(10,18,40,0.34)"; ctx.fillRect(cx - 84, cy - 4, 168, 22);
          ctx.fillStyle = "#5c341f"; ctx.fillRect(cx - 18, cy - 16, 36, 32);
          const tiers = [[78,44],[64,42],[48,40],[30,36]];
          let y = cy - 42;
          tiers.forEach(([hw, hh], ti) => {
            ctx.fillStyle = "#165239"; ctx.fillRect(cx - hw, y, hw * 2, hh);
            ctx.fillStyle = "#1f7350"; ctx.fillRect(cx - hw + 8, y + 2, hw * 2 - 16, hh - 10);
            ctx.fillStyle = "#2d9669"; ctx.fillRect(cx - hw + 18, y + 4, hw * 2 - 36, Math.round(hh * 0.45));
            const bCols = ["#ff5e6c","#ffd84a","#72e8ff","#ea80fc","#4ef28f","#fff"];
            for (let bx = -hw + 12; bx <= hw - 12; bx += 18) {
              const by = y + Math.round(hh * 0.55 + Math.sin(bx * 0.12) * 6);
              ctx.fillStyle = bCols[Math.abs(Math.floor(t * 2.5 + bx + ti)) % bCols.length];
              ctx.fillRect(cx + bx - 3, by - 3, 6, 6);
            }
            y -= hh - 10;
          });
          ctx.fillStyle = "rgba(255,224,102,0.24)"; ctx.fillRect(cx - 28, y - 22, 56, 56);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(cx - 6, y - 10, 12, 32); ctx.fillRect(cx - 16, y, 32, 12);
          ctx.fillStyle = "#fff8cc"; ctx.fillRect(cx - 4, y - 4, 8, 20); ctx.fillRect(cx - 10, y + 2, 20, 8);
          [[-50,6,22,18,"#d94350","#ffd84a"],[-26,10,18,14,"#3a7bd5","#fff"],[12,8,24,16,"#2b9e63","#ff5e6c"],[40,6,20,18,"#9c4dcc","#ffd84a"]].forEach(([gx, gy, gw, gh, c1, c2]) => {
            ctx.fillStyle = c1; ctx.fillRect(cx + gx, cy + gy, gw, gh);
            ctx.fillStyle = c2; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 2, cy + gy, 4, gh); ctx.fillRect(cx + gx, cy + gy + Math.floor(gh / 2) - 2, gw, 4);
          });
        }});

        list.push({ y: CAMPFIRE.y + 8, draw: () => {
          const { x: fx, y: fy } = CAMPFIRE;
          ctx.fillStyle = "rgba(255,140,50,0.22)"; ctx.fillRect(fx - 38, fy - 26, 76, 50);
          ctx.fillStyle = "#6d7fa3"; ctx.fillRect(fx - 20, fy - 10, 40, 18);
          const fh = 16 + Math.round(Math.sin(t * 15) * 4);
          ctx.fillStyle = "#ff6d24"; ctx.fillRect(fx - 8, fy - fh, 16, fh);
          ctx.fillStyle = "#ffe866"; ctx.fillRect(fx - 4, fy - fh + 4, 8, fh - 4);
        }});

        SNOWMEN.forEach(s => list.push({ y: s.y, draw: () => {
          ctx.fillStyle = "rgba(10,18,40,0.2)"; ctx.fillRect(s.x - 10, s.y - 2, 20, 5);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(s.x - 9, s.y - 16, 18, 16); ctx.fillRect(s.x - 6, s.y - 28, 12, 12);
          ctx.fillStyle = "#d94350"; ctx.fillRect(s.x - 7, s.y - 17, 14, 3);
          ctx.fillStyle = "#f29435"; ctx.fillRect(s.x + 1, s.y - 23, 6, 2);
          ctx.fillStyle = "#262b40"; ctx.fillRect(s.x - 7, s.y - 30, 14, 2); ctx.fillRect(s.x - 5, s.y - 38, 10, 8);
        }}));

        PINES.forEach(p => list.push({ y: p.y, draw: () => drawPine(p, t) }));
        chars.forEach(c => list.push({ y: c.y, draw: () => drawCharacter(c, t, !!c.isMe) }));

        list.sort((a, b) => a.y - b.y).forEach(it => it.draw());
      }

      let raf = 0;
      const loop = (nowMs) => {
        if (!alive) return;
        const t = nowMs * 0.001;
        const onIce = LAKES.some(l => myX >= l.x && myX <= l.x + l.w && myY >= l.y && myY <= l.y + l.h);
        const spd = ((turbo || keys.has("shift")) ? 6.0 : 3.2) * (onIce ? 1.35 : 1);
        let moving = false, stepX = 0, stepY = 0;

        if (!mapOpen) {
          let dx = 0, dy = 0;
          if (keys.has("w") || keys.has("arrowup")) dy -= 1;
          if (keys.has("s") || keys.has("arrowdown")) dy += 1;
          if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
          if (keys.has("d") || keys.has("arrowright")) dx += 1;
          if (dx || dy) {
            const len = Math.hypot(dx, dy);
            stepX = (dx / len) * spd; stepY = (dy / len) * spd;
            if (dx !== 0) myFacing = dx > 0 ? 1 : -1;
          } else if (targetX !== null && targetY !== null) {
            const tx = targetX - myX, ty = targetY - myY;
            const dist = Math.hypot(tx, ty);
            if (dist > 5) {
              stepX = (tx / dist) * spd; stepY = (ty / dist) * spd;
              if (Math.abs(tx) > 1) myFacing = tx > 0 ? 1 : -1;
            } else { targetX = null; targetY = null; }
          }
        }

        // Solid AABB axis-sliding movement!
        if (stepX !== 0 || stepY !== 0) {
          const prevX = myX, prevY = myY;
          if (!hitsAny(myX + stepX, myY)) myX += stepX;
          if (!hitsAny(myX, myY + stepY)) myY += stepY;
          moving = (myX !== prevX || myY !== prevY);
          if (!moving) { targetX = null; targetY = null; }
        }

        if (moving) {
          if (nowMs - lastFoot > 120) {
            lastFoot = nowMs;
            footprints.push({ x: myX, y: myY, life: 1 });
            if (footprints.length > 60) footprints.shift();
          }
          if (nowMs - myWalk > 85) { myWalk = nowMs; sendState(); }
        }

        // Smooth bounded camera
        const wantX = Math.max(0, Math.min(WORLD_W - VIEW_W, myX - VIEW_W / 2));
        const wantY = Math.max(0, Math.min(WORLD_H - VIEW_H, myY - VIEW_H / 2));
        camX += (wantX - camX) * 0.16;
        camY += (wantY - camY) * 0.16;
        coordsEl.textContent = `X:${Math.round(myX)} Y:${Math.round(myY)}`;
        const near = DISTRICTS.reduce((best, d) => Math.hypot(d.x - myX, d.y - myY) < Math.hypot(best.x - myX, best.y - myY) ? d : best);
        zoneEl.textContent = onIce ? "⛸ На льду (быстрее!)" : near.label;

        peers.forEach(p => {
          const px = p.tx - p.x, py = p.ty - p.y;
          p.moving = Math.hypot(px, py) > 2;
          p.x += px * 0.22; p.y += py * 0.22;
        });

        ctx.save();
        ctx.translate(-Math.round(camX), -Math.round(camY));

        // Snow ground
        ctx.fillStyle = "#d8e7fa"; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        // Subtle wooden perimeter fence inside forest border
        ctx.strokeStyle = "#6e462f"; ctx.lineWidth = 4;
        ctx.strokeRect(86, 94, WORLD_W - 172, WORLD_H - 154);

        // Roads (exact same array as minimap!)
        ROADS.forEach(r => {
          ctx.fillStyle = "#8a9ebf"; ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.fillStyle = "#a5b7d4"; ctx.fillRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16);
        });

        // Skateable frozen lakes
        LAKES.forEach(l => {
          ctx.fillStyle = "#6bb5eb"; ctx.fillRect(l.x, l.y, l.w, l.h);
          ctx.fillStyle = "#92ccf5"; ctx.fillRect(l.x + 12, l.y + 12, l.w - 24, l.h - 24);
          ctx.fillStyle = "#dff4ff";
          ctx.fillRect(l.x + 28 + Math.round(Math.sin(t) * 6), l.y + 42, 48, 6);
          ctx.fillRect(l.x + l.w - 92, l.y + l.h - 48, 52, 6);
        });

        // Footprints
        for (let i = footprints.length - 1; i >= 0; i--) {
          const fp = footprints[i]; fp.life -= 0.009;
          if (fp.life <= 0) { footprints.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(95,125,175,${fp.life * 0.5})`;
          ctx.fillRect(Math.round(fp.x - 4), Math.round(fp.y - 2), 3, 2);
          ctx.fillRect(Math.round(fp.x + 2), Math.round(fp.y - 1), 3, 2);
        }

        // Streetlamps
        LAMPS.forEach(([lx, ly]) => {
          ctx.fillStyle = "#26304a"; ctx.fillRect(lx - 2, ly - 34, 4, 34);
          ctx.fillStyle = "rgba(255,220,105,0.2)"; ctx.fillRect(lx - 14, ly - 46, 28, 26);
          ctx.fillStyle = "#ffe87a"; ctx.fillRect(lx - 4, ly - 38, 8, 8);
        });

        const chars = [
          ...npcs,
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ];
        drawWorldObjects(t, chars);

        // Chimney smoke
        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i]; s.y += s.vy; s.s += 0.08; s.life -= 0.015;
          if (s.life <= 0) { smoke.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(220,232,248,${s.life * 0.5})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.s), Math.round(s.s));
        }

        ctx.restore();

        // Screen snow
        snow.forEach(s => {
          s.y += s.vy; s.x += s.vx;
          if (s.y > VIEW_H) { s.y = -4; s.x = Math.random() * VIEW_W; }
          if (s.x < 0) s.x = VIEW_W; if (s.x > VIEW_W) s.x = 0;
          ctx.fillStyle = "rgba(255,255,255,0.8)";
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        });

        drawMap(mctx, 150, 100, false);
        if (mapOpen) drawMap(bctx, bigMap.width, bigMap.height, true);

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      sendState();
      updateStatus();

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        clearInterval(hb); clearInterval(npcTimer);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        publish({ t: "bye", id: myId });
        if (bc) bc.close();
        if (client) { try { client.end(true); } catch {} }
      };
    }
  });
})();
