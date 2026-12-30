/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (AAA AI Pixel Art Edition!)
   • Основа мира — высокодетализированная 16-бит карта os/world_bg.jpg (1920×1280):
     центральная площадь с гигантской ёлкой, 4 домика, Ледяной замок и каток,
     4 ларька ярмарки с костром, парк с утками и квартал сияющих фонариков!
   • Живые эффекты поверх арта: пульсирующее сияние звезды, огонь и искры костра,
     дым из труб, переливы фонариков, салюты над замком, 3-слойный снег и виньетка!
   • Точные твёрдые коллизии (AABB со скольжением вдоль стен) по координатам карты
   • Честная 1:1 мини-карта и большая карта прямо из самой os/world_bg.jpg!
   • 10 детальных скинов с контуром + полная HEX-палитра + постоянный чат + MQTT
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
  const PLAYER_HALF_W = 9, PLAYER_HALF_H = 7;
  const INK = "#12182b";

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

  // Exact measured coordinates on os/world_bg.jpg (1920×1280)
  const DISTRICTS = [
    { id: "plaza",    label: "🎄 Ёлка",      x: 960,  y: 745 },
    { id: "town",     label: "🏘 Домики",    x: 345,  y: 590 },
    { id: "castle",   label: "🏰 Замок",     x: 1550, y: 425 },
    { id: "rink",     label: "⛸ Каток",     x: 1550, y: 525 },
    { id: "fair",     label: "🎪 Ярмарка",   x: 960,  y: 960 },
    { id: "lanterns", label: "🏮 Фонарики",  x: 1550, y: 920 },
    { id: "park",     label: "🦆 Парк",      x: 315,  y: 790 }
  ];

  // Skateable ice skating rink (x1.35 speed boost!)
  const ICE_RINKS = [
    { x: 1355, y: 455, w: 380, h: 145 }
  ];

  // Solid AABB colliders precisely matching buildings, tree, stalls, ponds, campfire
  const COLLIDERS = [
    // Giant central Christmas tree + gifts
    { x: 840,  y: 530, w: 240, h: 150 },
    // 4 log cabins (top-left)
    { x: 120,  y: 305, w: 185, h: 165 },
    { x: 255,  y: 155, w: 195, h: 155 },
    { x: 510,  y: 105, w: 182, h: 160 },
    { x: 405,  y: 365, w: 185, h: 175 },
    // Ice Castle (top-right)
    { x: 1388, y: 115, w: 335, h: 280 },
    // Duck pond water (bottom-left)
    { x: 185,  y: 890, w: 255, h: 125 },
    // 4 Market stalls (bottom-center)
    { x: 748,  y: 915, w: 136, h: 105 },
    { x: 1036, y: 915, w: 120, h: 105 },
    { x: 748,  y: 1068, w: 118, h: 105 },
    { x: 1036, y: 1068, w: 120, h: 105 },
    // Campfire stone ring
    { x: 928,  y: 1044, w: 64, h: 48 },
    // Lantern district stalls (bottom-right)
    { x: 1648, y: 780, w: 115, h: 98 },
    { x: 1700, y: 896, w: 108, h: 92 },
    { x: 1678, y: 1018, w: 118, h: 102 }
  ];

  // Live animated glow points matched directly to art landmarks
  const CHIMNEYS = [[178, 290], [312, 140], [642, 118], [462, 345]];
  const TREE_STAR = { x: 960, y: 392 };
  const FIRE_POS = { x: 960, y: 1068 };
  const TREE_LIGHTS = [
    [940,460],[980,468],[920,510],[965,505],[1005,522],[900,565],[950,558],[998,572],[1032,588],[885,615],[938,608],[1015,620]
  ];
  const LANTERN_GLOWS = [
    [1490,810,"#ea80fc"],[1535,818,"#72e8ff"],[1580,810,"#ea80fc"],[1625,818,"#72e8ff"],
    [1495,1010,"#ea80fc"],[1540,1018,"#ffd84a"],[1585,1010,"#72e8ff"],[1630,1018,"#ea80fc"]
  ];

  function hitsAny(px, py) {
    if (px < 80 || px > WORLD_W - 80 || py < 115 || py > WORLD_H - 72) return true;
    const l = px - PLAYER_HALF_W, r = px + PLAYER_HALF_W;
    const t = py - PLAYER_HALF_H, b = py + 2;
    for (let i = 0; i < COLLIDERS.length; i++) {
      const c = COLLIDERS[i];
      if (r > c.x && l < c.x + c.w && b > c.y && t < c.y + c.h) return true;
    }
    return false;
  }

  function findSafePoint(x, y) {
    x = Math.max(92, Math.min(WORLD_W - 92, x));
    y = Math.max(125, Math.min(WORLD_H - 80, y));
    if (!hitsAny(x, y)) return { x, y };
    for (let rad = 20; rad <= 280; rad += 20) {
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

  // Lazy shared map image loader
  let bgImg = null, bgReady = false;
  function getBgImg() {
    if (bgImg) return bgImg;
    if (typeof Image === "undefined") return null;
    bgImg = new Image();
    bgImg.onload = () => { bgReady = true; };
    bgImg.src = "os/world_bg.jpg";
    return bgImg;
  }

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "Роскошная 16-бит пиксельная деревня с живым светом, салютами, коллизиями, 1:1 картой, 10 скинами и HEX!",
    w: 840,
    h: 600,
    render(body) {
      getBgImg();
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
      const embers = [];
      const sparks = [];
      let chatFeed = [];
      try { chatFeed = JSON.parse(safeGet(STORE_CHAT, "[]")) || []; } catch { chatFeed = []; }

      const npcs = [
        { x: 785,  y: 650, nick: "Дед Мороз",  col: "#d94350", hat: "santa", msg: "", msgUntil: 0, facing: 1 },
        { x: 350,  y: 590, nick: "Эльф Тим",   col: "#28a863", hat: "elf",   msg: "", msgUntil: 0, facing: 1 },
        { x: 1550, y: 425, nick: "Леди Снег",  col: "#72e8ff", hat: "crown", msg: "", msgUntil: 0, facing: -1 },
        { x: 1550, y: 925, nick: "Кибер-2027", col: "#ea80fc", hat: "robot", msg: "", msgUntil: 0, facing: -1 }
      ];
      const NPC_PHRASES = [
        "Добро пожаловать в самую красивую деревню 2027! ✨",
        "Прогуляйся к Ледяному замку — там салюты! 🎆",
        "На катке можно скользить быстрее! ⛸",
        "Загляни в квартал сияющих фонариков справа! 🏮",
        "На Ярмарке горит тёплый костёр! 🔥"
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
          <canvas id="pwCanvas" width="${VIEW_W}" height="${VIEW_H}" style="width:100%;height:100%;object-fit:contain;image-rendering:auto;cursor:pointer;touch-action:none"></canvas>
          <canvas id="pwMini" width="150" height="100" title="Карта 1:1 — кликни, чтобы открыть!" style="position:absolute;right:8px;top:8px;border:2px solid var(--accent);background:#121b33;cursor:pointer;box-shadow:3px 3px 0 #070a17"></canvas>

          <div id="pwMapOverlay" class="hidden" style="position:absolute;inset:0;background:rgba(6,10,24,0.94);z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px">
            <div style="display:flex;align-items:center;gap:8px;width:100%;max-width:600px;margin-bottom:6px">
              <b style="color:var(--accent);font-size:12px">🗺 КАРТА 1920×1280 (1:1 — клик = безопасный телепорт)</b>
              <button type="button" class="px-btn-sm" id="pwMapClose" style="margin-left:auto;background:var(--accent-red);color:#fff">✕ Закрыть</button>
            </div>
            <canvas id="pwBigMap" width="600" height="400" style="width:100%;max-width:600px;height:auto;border:3px solid var(--accent);background:#121b33;cursor:crosshair"></canvas>
          </div>

          <div id="pwPad" style="position:absolute;left:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,30px);gap:3px;opacity:0.78">
            <span></span><button type="button" class="px-btn-sm" data-d="up">▲</button><span></span>
            <button type="button" class="px-btn-sm" data-d="left">◀</button><button type="button" class="px-btn-sm" data-d="down">▼</button><button type="button" class="px-btn-sm" data-d="right">▶</button>
          </div>
        </div>

        <div class="mixer-row" style="padding:3px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px);align-items:center">
          ${["👋","🎉","❤️","❄️","🔥","🍊","🎄","⭐","🎆","⛸"].map(em => `<button type="button" class="px-btn-sm pw-em">${em}</button>`).join("")}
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

      // 3-layer parallax snow (depth feels dreamy & alive!)
      const snow = Array.from({ length: 110 }, (_, i) => {
        const layer = i % 3;
        return {
          x: Math.random() * VIEW_W, y: Math.random() * VIEW_H,
          s: layer === 2 ? 3 : layer === 1 ? 2 : 1.5,
          vy: 0.35 + layer * 0.42 + Math.random() * 0.25,
          vx: (Math.random() - 0.5) * 0.3,
          a: 0.35 + layer * 0.25,
          p: Math.random() * Math.PI * 2
        };
      });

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
        if (typeof data.x === "number") p.tx = Math.max(80, Math.min(WORLD_W - 80, data.x));
        if (typeof data.y === "number") p.ty = Math.max(115, Math.min(WORLD_H - 72, data.y));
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
        teleportSafe(((e.clientX - r.left) / r.width) * WORLD_W, ((e.clientY - r.top) / r.height) * WORLD_H);
        toggleMap(false);
      });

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
      body.querySelectorAll(".pw-tp").forEach(btn => { btn.onclick = () => teleportSafe(Number(btn.dataset.x), Number(btn.dataset.y)); });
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

      // Periodic magical fireworks bursts over the Ice Castle!
      function spawnFirework() {
        const fx = 1420 + Math.random() * 260;
        const fy = 120 + Math.random() * 140;
        const cols = ["#ffd84a", "#ff5e6c", "#72e8ff", "#4ef28f", "#ea80fc"];
        const col = cols[Math.floor(Math.random() * cols.length)];
        for (let i = 0; i < 20; i++) {
          const a = (Math.PI * 2 * i) / 20;
          const sp = 1.2 + Math.random() * 2.2;
          sparks.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 1 });
        }
      }
      const fwTimer = setInterval(() => { if (alive) spawnFirework(); }, 2800);

      function drawCharacter(p, t, isMe) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const bob = p.moving ? Math.sin(t * 14) * 2.2 : Math.sin(t * 3 + x) * 0.5;
        const dark = shadeHex(p.col, -42), lite = shadeHex(p.col, 36);
        const step = p.moving ? Math.round(Math.sin(t * 14) * 3) : 0;

        ctx.fillStyle = "rgba(12,18,36,0.4)"; ctx.fillRect(x - 11, y - 2, 22, 6);
        if (p.hat === "cat") { ctx.fillStyle = INK; ctx.fillRect(x - 13 * (p.facing >= 0 ? 1 : -1) - 1, y - 15 + bob, 6, 10); ctx.fillStyle = p.col; ctx.fillRect(x - 13 * (p.facing >= 0 ? 1 : -1), y - 14 + bob + Math.round(Math.sin(t * 6) * 2), 4, 8); }
        if (p.hat === "hero") { ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 23 + bob, 22, 19); ctx.fillStyle = "#b52432"; ctx.fillRect(x - 10, y - 22 + bob, 20, 17); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x - 11 * (p.facing >= 0 ? 1 : -1), y - 21 + bob, 5, 14); }
        ctx.fillStyle = INK; ctx.fillRect(x - 7, y - 9 + step, 6, 9); ctx.fillRect(x + 1, y - 9 - step, 6, 9);
        ctx.fillStyle = p.hat === "snowman" ? "#e8f2ff" : "#253052"; ctx.fillRect(x - 6, y - 8 + step, 4, 7); ctx.fillRect(x + 2, y - 8 - step, 4, 7);
        ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 24 + bob, 20, 17);
        if (p.hat === "snowman") {
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 9, y - 23 + bob, 18, 15);
          ctx.fillStyle = "#c8ddf5"; ctx.fillRect(x + 5, y - 23 + bob, 4, 15);
          ctx.fillStyle = p.col; ctx.fillRect(x - 2, y - 18 + bob, 4, 4); ctx.fillRect(x - 2, y - 12 + bob, 4, 4);
        } else {
          ctx.fillStyle = p.col; ctx.fillRect(x - 9, y - 23 + bob, 18, 15);
          ctx.fillStyle = lite; ctx.fillRect(x - 9, y - 23 + bob, 4, 15);
          ctx.fillStyle = dark; ctx.fillRect(x + 5, y - 23 + bob, 4, 15);
        }
        ctx.fillStyle = p.hat === "santa" ? "#1e1e26" : "#ffd84a"; ctx.fillRect(x - 9, y - 13 + bob, 18, 2);
        if (p.hat !== "robot") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 9, y - 24 + bob, 18, 3); }
        ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 37 + bob, 16, 15);
        ctx.fillStyle = p.hat === "snowman" ? "#fff" : p.hat === "reindeer" ? "#9c623d" : p.hat === "robot" ? "#c2d3f0" : "#ffdfb8";
        ctx.fillRect(x - 7, y - 36 + bob, 14, 13);
        const eo = p.facing >= 0 ? 1 : -1;
        if (p.hat === "robot") {
          ctx.fillStyle = "#0d1328"; ctx.fillRect(x - 6, y - 33 + bob, 12, 6);
          ctx.fillStyle = p.col; ctx.fillRect(x - 4 + eo, y - 31 + bob, 3, 2); ctx.fillRect(x + 2 + eo, y - 31 + bob, 3, 2);
        } else {
          ctx.fillStyle = INK; ctx.fillRect(x - 4 + eo, y - 31 + bob, 2, 3); ctx.fillRect(x + 2 + eo, y - 31 + bob, 2, 3);
          ctx.fillStyle = "rgba(255,120,130,0.45)"; ctx.fillRect(x - 6 + eo, y - 27 + bob, 2, 2); ctx.fillRect(x + 4 + eo, y - 27 + bob, 2, 2);
          if (p.hat === "snowman") { ctx.fillStyle = "#f29435"; ctx.fillRect(x + eo * 2, y - 28 + bob, 5, 2); }
          if (p.hat === "reindeer") { ctx.fillStyle = "#ff4d5a"; ctx.fillRect(x - 1 + eo * 2, y - 28 + bob, 4, 3); ctx.fillStyle = "#fff"; ctx.fillRect(x + eo * 2, y - 28 + bob, 1, 1); }
        }
        if (p.hat === "santa") { ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 41 + bob, 20, 7); ctx.fillRect(x - 5, y - 47 + bob, 10, 7); ctx.fillStyle = "#d94350"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 4, y - 46 + bob, 8, 6); ctx.fillStyle = "#fff"; ctx.fillRect(x - 9, y - 37 + bob, 18, 3); ctx.fillRect(x + 3, y - 46 + bob, 4, 4); }
        else if (p.hat === "elf") { ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 41 + bob, 18, 7); ctx.fillRect(x - 4, y - 48 + bob, 8, 8); ctx.fillStyle = "#28a863"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 3, y - 47 + bob, 6, 7); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 37 + bob, 16, 2); }
        else if (p.hat === "snowman") { ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 39 + bob, 20, 5); ctx.fillRect(x - 7, y - 48 + bob, 14, 10); ctx.fillStyle = "#2a314a"; ctx.fillRect(x - 9, y - 38 + bob, 18, 3); ctx.fillRect(x - 6, y - 47 + bob, 12, 9); ctx.fillStyle = "#d94350"; ctx.fillRect(x - 6, y - 40 + bob, 12, 2); }
        else if (p.hat === "reindeer") { ctx.fillStyle = "#5c341f"; ctx.fillRect(x - 9, y - 45 + bob, 3, 9); ctx.fillRect(x - 12, y - 43 + bob, 4, 2); ctx.fillRect(x + 6, y - 45 + bob, 3, 9); ctx.fillRect(x + 8, y - 43 + bob, 4, 2); }
        else if (p.hat === "crown") { ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 42 + bob, 16, 7); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 7, y - 41 + bob, 14, 5); ctx.fillRect(x - 7, y - 45 + bob, 3, 4); ctx.fillRect(x - 1, y - 46 + bob, 3, 5); ctx.fillRect(x + 4, y - 45 + bob, 3, 4); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x, y - 40 + bob, 2, 2); }
        else if (p.hat === "wizard") { ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 39 + bob, 22, 5); ctx.fillRect(x - 7, y - 46 + bob, 14, 8); ctx.fillRect(x - 4, y - 52 + bob, 8, 7); ctx.fillStyle = "#4833a3"; ctx.fillRect(x - 10, y - 38 + bob, 20, 3); ctx.fillRect(x - 6, y - 45 + bob, 12, 7); ctx.fillRect(x - 3, y - 51 + bob, 6, 6); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 1, y - 44 + bob, 3, 3); }
        else if (p.hat === "cat") { ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 43 + bob, 6, 7); ctx.fillRect(x + 2, y - 43 + bob, 6, 7); ctx.fillStyle = p.col; ctx.fillRect(x - 7, y - 42 + bob, 4, 6); ctx.fillRect(x + 3, y - 42 + bob, 4, 6); ctx.fillStyle = "#ffadc6"; ctx.fillRect(x - 6, y - 40 + bob, 2, 3); ctx.fillRect(x + 4, y - 40 + bob, 2, 3); }
        else if (p.hat === "robot") { ctx.fillStyle = "#7d92bf"; ctx.fillRect(x - 1, y - 44 + bob, 2, 8); ctx.fillStyle = Math.sin(t * 6) > 0 ? "#4ef28f" : "#ff5e6c"; ctx.fillRect(x - 2, y - 47 + bob, 4, 4); }
        else if (p.hat === "beanie") { ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 43 + bob, 18, 9); ctx.fillStyle = shadeHex(p.col, -12); ctx.fillRect(x - 8, y - 42 + bob, 16, 7); ctx.fillStyle = "#fff"; ctx.fillRect(x - 3, y - 46 + bob, 6, 4); }
        else if (p.hat === "hero") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 38 + bob, 16, 3); }

        ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
        const nw = ctx.measureText(p.nick).width + 8;
        ctx.fillStyle = isMe ? "rgba(242,196,100,0.95)" : "rgba(12,18,38,0.86)";
        ctx.fillRect(Math.round(x - nw / 2), y - 64 + bob, nw, 13);
        ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(Math.round(x - nw / 2), y - 64 + bob, nw, 13);
        ctx.fillStyle = isMe ? "#0d1328" : "#f2f6ff";
        ctx.fillText(p.nick, x, y - 54 + bob);

        if (p.emote && Date.now() < p.emoteUntil) { ctx.font = "18px 'Segoe UI Emoji', sans-serif"; ctx.fillText(p.emote, x, y - 72 + bob); }
        if (p.msg && Date.now() < p.msgUntil) {
          ctx.font = "bold 11px 'Segoe UI', Arial, sans-serif";
          const tw = Math.min(200, ctx.measureText(p.msg).width + 14);
          const bx = Math.round(x - tw / 2), by = y - 88 + bob;
          ctx.fillStyle = "#ffffff"; ctx.fillRect(bx, by, tw, 19);
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(bx, by, tw, 19);
          ctx.fillStyle = "#101833";
          ctx.fillText(p.msg.length > 28 ? p.msg.slice(0, 28) + "…" : p.msg, bx + tw / 2, by + 13);
        }
      }

      // Exact 1:1 map using the ACTUAL gorgeous AI artwork!
      function drawMap(m, w, h, showLabels) {
        const sx = w / WORLD_W, sy = h / WORLD_H;
        if (bgReady && bgImg && m.drawImage) {
          m.drawImage(bgImg, 0, 0, w, h);
        } else {
          m.fillStyle = "#1b2d52"; m.fillRect(0, 0, w, h);
        }
        m.strokeStyle = "rgba(255,255,255,0.9)"; m.lineWidth = 1.5;
        m.strokeRect(camX * sx, camY * sy, VIEW_W * sx, VIEW_H * sy);
        if (showLabels) {
          m.font = "bold 11px 'Segoe UI', Arial, sans-serif"; m.textAlign = "center";
          DISTRICTS.forEach(d => {
            const tw = m.measureText(d.label).width + 8;
            m.fillStyle = "rgba(10,16,36,0.82)";
            m.fillRect(d.x * sx - tw / 2, d.y * sy - 16, tw, 14);
            m.fillStyle = "#ffd84a"; m.fillText(d.label, d.x * sx, d.y * sy - 5);
          });
        }
        peers.forEach(p => { m.fillStyle = p.col; m.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6); });
        m.fillStyle = "#ffd84a"; m.fillRect(myX * sx - 3, myY * sy - 3, 7, 7);
        m.strokeStyle = INK; m.lineWidth = 1; m.strokeRect(myX * sx - 3, myY * sy - 3, 7, 7);
      }

      function drawGlow(x, y, rad, color, alpha) {
        if (!ctx.createRadialGradient) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = alpha;
        const gr = ctx.createRadialGradient(x, y, 2, x, y, rad);
        gr.addColorStop(0, color);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        ctx.restore();
      }

      let raf = 0;
      const loop = (nowMs) => {
        if (!alive) return;
        const t = nowMs * 0.001;
        const onIce = ICE_RINKS.some(l => myX >= l.x && myX <= l.x + l.w && myY >= l.y && myY <= l.y + l.h);
        const spd = ((turbo || keys.has("shift")) ? 6.2 : 3.4) * (onIce ? 1.35 : 1);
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
            if (footprints.length > 55) footprints.shift();
          }
          if (nowMs - myWalk > 85) { myWalk = nowMs; sendState(); }
        }

        const wantX = Math.max(0, Math.min(WORLD_W - VIEW_W, myX - VIEW_W / 2));
        const wantY = Math.max(0, Math.min(WORLD_H - VIEW_H, myY - VIEW_H / 2));
        camX += (wantX - camX) * 0.16;
        camY += (wantY - camY) * 0.16;
        coordsEl.textContent = `X:${Math.round(myX)} Y:${Math.round(myY)}`;
        const near = DISTRICTS.reduce((best, d) => Math.hypot(d.x - myX, d.y - myY) < Math.hypot(best.x - myX, best.y - myY) ? d : best);
        zoneEl.textContent = onIce ? "⛸ На катке (×1.35!)" : near.label;

        peers.forEach(p => {
          const px = p.tx - p.x, py = p.ty - p.y;
          p.moving = Math.hypot(px, py) > 2;
          p.x += px * 0.22; p.y += py * 0.22;
        });

        // Chimney smoke & campfire embers
        if (Math.random() < 0.12) {
          const c = CHIMNEYS[Math.floor(Math.random() * CHIMNEYS.length)];
          smoke.push({ x: c[0], y: c[1], vy: -0.45 - Math.random() * 0.2, s: 7, life: 1 });
        }
        if (Math.random() < 0.28) {
          embers.push({ x: FIRE_POS.x + (Math.random() - 0.5) * 18, y: FIRE_POS.y - 6, vy: -0.8 - Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.5, life: 1 });
        }

        ctx.save();
        ctx.translate(-Math.round(camX), -Math.round(camY));

        // 1. Draw the breathtaking 16-bit AI village map!
        if (bgReady && bgImg && ctx.drawImage) {
          const sx = Math.max(0, Math.round(camX));
          const sy = Math.max(0, Math.round(camY));
          const ix = bgImg.naturalWidth / WORLD_W;
          const iy = bgImg.naturalHeight / WORLD_H;
          ctx.drawImage(bgImg, sx * ix, sy * iy, VIEW_W * ix, VIEW_H * iy, sx, sy, VIEW_W, VIEW_H);
        } else {
          ctx.fillStyle = "#182747"; ctx.fillRect(camX, camY, VIEW_W, VIEW_H);
        }

        // 2. Footprints on snow/cobblestone
        for (let i = footprints.length - 1; i >= 0; i--) {
          const fp = footprints[i]; fp.life -= 0.009;
          if (fp.life <= 0) { footprints.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(40,60,100,${fp.life * 0.32})`;
          ctx.fillRect(Math.round(fp.x - 4), Math.round(fp.y - 2), 3, 2);
          ctx.fillRect(Math.round(fp.x + 2), Math.round(fp.y - 1), 3, 2);
        }

        // 3. Dynamic glowing lighting blooms over landmarks!
        drawGlow(TREE_STAR.x, TREE_STAR.y, 75, "#ffe87a", 0.38 + Math.sin(t * 3) * 0.12);
        drawGlow(FIRE_POS.x, FIRE_POS.y, 92 + Math.sin(t * 11) * 10, "#ff9933", 0.42 + Math.sin(t * 14) * 0.08);
        TREE_LIGHTS.forEach(([lx, ly], i) => {
          const cols = ["#ffd84a", "#ff5e6c", "#72e8ff", "#4ef28f"];
          drawGlow(lx, ly, 22, cols[(i + Math.floor(t * 2)) % cols.length], 0.35 + Math.sin(t * 4 + i) * 0.15);
        });
        LANTERN_GLOWS.forEach(([lx, ly, lc], i) => {
          drawGlow(lx, ly, 42, lc, 0.32 + Math.sin(t * 2.5 + i) * 0.1);
        });

        // 4. Depth-sorted characters
        const chars = [
          ...npcs,
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ].sort((a, b) => a.y - b.y);
        chars.forEach(p => drawCharacter(p, t, !!p.isMe));

        // 5. Chimney smoke, campfire embers & fireworks over castle
        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i]; s.y += s.vy; s.x += Math.sin(t + i) * 0.2; s.s += 0.1; s.life -= 0.011;
          if (s.life <= 0) { smoke.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(230,240,255,${s.life * 0.42})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.s), Math.round(s.s));
        }
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i]; e.y += e.vy; e.x += e.vx; e.life -= 0.022;
          if (e.life <= 0) { embers.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(255,220,90,${e.life})`;
          ctx.fillRect(Math.round(e.x), Math.round(e.y), 3, 3);
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]; sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.03; sp.life -= 0.016;
          if (sp.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = sp.life; ctx.fillStyle = sp.col;
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 4, 4);
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        // 6. 3-layer parallax snow across screen
        snow.forEach(s => {
          s.y += s.vy; s.x += s.vx + Math.sin(t + s.p) * 0.25;
          if (s.y > VIEW_H) { s.y = -4; s.x = Math.random() * VIEW_W; }
          if (s.x < 0) s.x = VIEW_W; if (s.x > VIEW_W) s.x = 0;
          ctx.fillStyle = `rgba(255,255,255,${s.a})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        });

        // 7. Subtle cozy cinematic vignette
        if (ctx.createRadialGradient) {
          const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.65);
          vg.addColorStop(0, "rgba(0,0,0,0)");
          vg.addColorStop(1, "rgba(8,12,28,0.42)");
          ctx.fillStyle = vg;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }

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
        clearInterval(hb); clearInterval(npcTimer); clearInterval(fwTimer);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        publish({ t: "bye", id: myId });
        if (bc) bc.close();
        if (client) { try { client.end(true); } catch {} }
      };
    }
  });
})();
