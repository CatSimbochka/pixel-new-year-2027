/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (БЕСКОНЕЧНЫЙ ОТКРЫТЫЙ МИР!)
   • Безграничный процедурный мир на чанках 512×512 (нет рамок и стен — уходи куда угодно!)
   • 6 биомов: Снежная равнина, Хвойный лес, Неоновый мегаполис, Ледяное озеро,
     Горы, Праздничный городок — одинаковы для всех игроков по seed (cx, cy)!
   • Проработанный центр у (0,0): Гигантская ёлка, Деревня, Ледяной замок, Ярмарка с костром
   • Живая мини-карта + полноэкранная интерактивная карта (перетаскивание, зум, телепорт, осмотр!)
   • 10 детальных скинов + полная палитра HEX (#RRGGBB) + Турбо-режим (Shift / кнопка ⚡)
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

  const CHUNK = 512;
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

  // Handcrafted landmark hubs (plus infinite procedural towns everywhere!)
  const LANDMARKS = [
    { id: "plaza",  label: "🎄 Ёлка",       x: 0,     y: 0,    col: "#28a863" },
    { id: "town",   label: "🏘 Городок",    x: -900,  y: -520, col: "#d95b5b" },
    { id: "castle", label: "🏰 Замок",      x: 960,   y: -460, col: "#72e8ff" },
    { id: "fair",   label: "🎪 Ярмарка",    x: 0,     y: 660,  col: "#f29435" },
    { id: "neon",   label: "🌃 Неон-Сити",  x: 1850,  y: 920,  col: "#ea80fc" },
    { id: "port",   label: "⚓ Порт",       x: -1750, y: 840,  col: "#58a6ff" }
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

  // Deterministic chunk RNG (same world for every player globally!)
  function chunkSeed(cx, cy) {
    let h = Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263) ^ 0x2027beef;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  function getBiome(cx, cy) {
    // Keep core around (0,0) cohesive
    if (cx === 0 && cy === 0) return "plaza";
    if (Math.abs(cx + 2) <= 0 && Math.abs(cy + 1) <= 0) return "town";
    if (cx === 2 && cy === -1) return "castle";
    if (cx === 0 && cy === 1) return "fair";
    if (cx >= 3 && cx <= 4 && cy >= 1 && cy <= 2) return "neon";
    if (cx <= -3 && cx >= -4 && cy >= 1 && cy <= 2) return "lake";
    const r = (chunkSeed(cx, cy) % 100);
    if (r < 28) return "forest";
    if (r < 50) return "snow";
    if (r < 66) return "town";
    if (r < 80) return "neon";
    if (r < 90) return "lake";
    return "mountains";
  }

  const BIOME_COLOR = {
    plaza: "#2e4b70",
    snow: "#d8e7fa",
    forest: "#c4daf5",
    town: "#d3dff2",
    castle: "#b6dbf7",
    fair: "#dce5f5",
    neon: "#1f2547",
    lake: "#64b2ed",
    mountains: "#b0c3de"
  };

  const BIOME_MINI = {
    plaza: "#2b8a5e",
    snow: "#c8dcf5",
    forest: "#357a5a",
    town: "#b85c5c",
    castle: "#88d4ff",
    fair: "#e09b4a",
    neon: "#592c85",
    lake: "#4594d9",
    mountains: "#7a91b3"
  };

  // LRU cache of generated chunks (max 64 chunks kept in RAM!)
  const chunkCache = new Map();
  function getChunk(cx, cy) {
    const key = cx + "," + cy;
    let ch = chunkCache.get(key);
    if (ch) return ch;
    const biome = getBiome(cx, cy);
    const rng = makeRng(chunkSeed(cx, cy));
    const x0 = cx * CHUNK, y0 = cy * CHUNK;
    const objs = [];
    const drifts = [];
    const lamps = [];
    const hasHorizRoad = (cy % 2 === 0);
    const hasVertRoad = (cx % 2 === 0);

    // Snowdrifts
    for (let i = 0; i < (biome === "neon" ? 2 : 10); i++) {
      drifts.push({ x: x0 + rng() * (CHUNK - 60), y: y0 + rng() * (CHUNK - 20), w: 28 + rng() * 58, h: 8 + rng() * 14 });
    }

    const onRoad = (px, py) => {
      const lx = px - x0, ly = py - y0;
      if (hasHorizRoad && Math.abs(ly - 256) < 42) return true;
      if (hasVertRoad && Math.abs(lx - 256) < 42) return true;
      return false;
    };

    if (hasHorizRoad) { lamps.push([x0 + 120, y0 + 216], [x0 + 390, y0 + 216]); }
    if (hasVertRoad)  { lamps.push([x0 + 216, y0 + 120], [x0 + 216, y0 + 390]); }

    if (biome === "forest") {
      for (let i = 0; i < 16; i++) {
        const px = x0 + 30 + rng() * (CHUNK - 60), py = y0 + 50 + rng() * (CHUNK - 70);
        if (!onRoad(px, py)) objs.push({ t: "pine", x: px, y: py, sc: 0.75 + rng() * 0.65, lit: rng() > 0.78 });
      }
    } else if (biome === "snow") {
      for (let i = 0; i < 6; i++) {
        const px = x0 + 30 + rng() * (CHUNK - 60), py = y0 + 50 + rng() * (CHUNK - 70);
        if (!onRoad(px, py)) objs.push({ t: "pine", x: px, y: py, sc: 0.7 + rng() * 0.45, lit: rng() > 0.85 });
      }
      if (rng() > 0.65) objs.push({ t: "snowman", x: x0 + 90 + rng() * 320, y: y0 + 90 + rng() * 320 });
    } else if (biome === "town") {
      const roofs = ["#9c2d3e", "#2c6b54", "#355d94", "#8c4a2d", "#6e347a"];
      for (let i = 0; i < 3; i++) {
        const px = x0 + 50 + i * 155, py = y0 + 70 + (i % 2) * 260;
        if (!onRoad(px + 50, py + 40)) {
          objs.push({ t: "house", x: px, y: py, roof: roofs[Math.floor(rng() * roofs.length)], wall: "#64402d" });
        }
      }
      if (rng() > 0.4) objs.push({ t: "pine", x: x0 + 440, y: y0 + 130, sc: 1.0, lit: true });
    } else if (biome === "neon") {
      const accents = ["#ea80fc", "#72e8ff", "#4ef28f", "#ffd84a", "#ff5e6c"];
      for (let i = 0; i < 4; i++) {
        const px = x0 + 40 + (i % 2) * 260 + rng() * 40;
        const py = y0 + 60 + Math.floor(i / 2) * 250;
        if (!onRoad(px + 48, py + 60)) {
          objs.push({ t: "tower", x: px, y: py, w: 72 + Math.floor(rng() * 34), h: 110 + Math.floor(rng() * 65), acc: accents[Math.floor(rng() * accents.length)], seed: Math.floor(rng() * 9999) });
        }
      }
    } else if (biome === "mountains") {
      for (let i = 0; i < 5; i++) {
        const px = x0 + 40 + rng() * (CHUNK - 120), py = y0 + 90 + rng() * (CHUNK - 140);
        if (!onRoad(px, py)) objs.push({ t: "peak", x: px, y: py, w: 90 + rng() * 70, h: 70 + rng() * 65 });
      }
    } else if (biome === "lake") {
      // Frozen lake patch + shimmer cracks + crystal spire
      objs.push({ t: "crystal", x: x0 + 140 + rng() * 220, y: y0 + 140 + rng() * 220 });
    }

    // Center handcrafted overrides
    if (cx === 0 && cy === 0) {
      objs.length = 0;
      objs.push({ t: "gianttree", x: 0, y: 15 });
    } else if (cx === 2 && cy === -1) {
      objs.length = 0;
      objs.push({ t: "castle", x: x0 + 100, y: y0 + 140 });
    } else if (cx === 0 && cy === 1) {
      objs.length = 0;
      objs.push({ t: "stall", x: x0 + 60,  y: y0 + 120, c1: "#d94350", c2: "#fff6dc", label: "МАНДАРИНЫ" });
      objs.push({ t: "stall", x: x0 + 185, y: y0 + 120, c1: "#2b8a5e", c2: "#ffd84a", label: "ПОДАРКИ" });
      objs.push({ t: "stall", x: x0 + 310, y: y0 + 120, c1: "#3a7bd5", c2: "#eef6ff", label: "КАКАО" });
      objs.push({ t: "campfire", x: x0 + 256, y: y0 + 300 });
    }

    objs.sort((a, b) => a.y - b.y);
    ch = { cx, cy, x0, y0, biome, objs, drifts, lamps, hasHorizRoad, hasVertRoad };
    chunkCache.set(key, ch);
    if (chunkCache.size > 64) chunkCache.delete(chunkCache.keys().next().value);
    return ch;
  }

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "БЕСКОНЕЧНЫЙ открытый пиксельный мир без рамок: 6 биомов, города, неон-сити, интерактивная карта, 10 скинов и HEX!",
    w: 840,
    h: 600,
    render(body) {
      const myId = "p_" + Math.random().toString(36).slice(2, 9);
      let myNick = safeGet(STORE_NICK, "Гость_" + Math.floor(10 + Math.random() * 89));
      let myCol = normHex(safeGet(STORE_COL, PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]));
      let myHat = safeGet(STORE_HAT, "santa");
      if (!SKINS.some(s => s.id === myHat)) myHat = "santa";

      let myX = Math.round((Math.random() - 0.5) * 120);
      let myY = 90 + Math.round((Math.random() - 0.5) * 40);
      let camX = myX - VIEW_W / 2, camY = myY - VIEW_H / 2;
      let targetX = null, targetY = null;
      let turbo = false;
      let mapOpen = false;
      let mapCamX = 0, mapCamY = 0, mapZoom = 0.08; // world px -> map px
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
        { x: -95, y: 38, nick: "Дед Мороз", col: "#d94350", hat: "santa", msg: "", msgUntil: 0, facing: 1 },
        { x: -900, y: -490, nick: "Эльф Тим", col: "#28a863", hat: "elf", msg: "", msgUntil: 0, facing: 1 },
        { x: 960, y: -390, nick: "Леди Снег", col: "#72e8ff", hat: "crown", msg: "", msgUntil: 0, facing: -1 },
        { x: 1850, y: 950, nick: "Кибер-2027", col: "#ea80fc", hat: "robot", msg: "", msgUntil: 0, facing: -1 }
      ];
      const NPC_PHRASES = [
        "Этот мир бесконечен — иди за любую границу! 🚀",
        "Нажми «🗺 Карта» (или клавишу M), чтобы смотреть весь мир!",
        "Зажми Shift или кнопку ⚡ для турбо-скорости!",
        "Найди Неон-Сити, Ледяной Замок и бесконечные города!",
        "Выбери любой HEX-цвет и один из 10 скинов сверху!"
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
          ${LANDMARKS.map(d => `<button type="button" class="px-btn-sm pw-tp" data-x="${d.x}" data-y="${d.y}">${d.label}</button>`).join("")}
          <button type="button" class="px-btn-sm" id="pwTurboBtn" title="Турбо 3× (или зажми Shift)">⚡ 3×</button>
          <button type="button" class="px-btn-sm" id="pwMapBtn" style="background:var(--accent);color:#0d1328;font-weight:700" title="Интерактивная карта мира (клавиша M)">🗺 Карта</button>
          <span id="pwCoords" style="margin-left:auto;font-family:var(--font-mono);font-size:11px;color:var(--txt-dim)">X:0 Y:0</span>
        </div>

        <div style="position:relative;flex:1;background:#0a1024;display:flex;align-items:center;justify-content:center;overflow:hidden;min-height:230px">
          <canvas id="pwCanvas" width="${VIEW_W}" height="${VIEW_H}" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;cursor:pointer;touch-action:none"></canvas>
          <canvas id="pwMini" width="132" height="88" title="Кликни — открыть большую карту мира!" style="position:absolute;right:8px;top:8px;border:2px solid var(--accent);background:rgba(10,16,36,0.92);cursor:pointer;image-rendering:pixelated;box-shadow:3px 3px 0 #070a17"></canvas>

          <div id="pwMapOverlay" class="hidden" style="position:absolute;inset:0;background:rgba(6,10,24,0.95);z-index:20;display:flex;flex-direction:column">
            <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;background:#141d38;border-bottom:2px solid var(--accent)">
              <b style="color:var(--accent);font-size:12px">🗺 БЕЗГРАНИЧНАЯ КАРТА МИРА (тяни мышью / колёсико = зум / клик = телепорт)</b>
              <button type="button" class="px-btn-sm" id="pwZmOut">−</button>
              <button type="button" class="px-btn-sm" id="pwZmIn">+</button>
              <button type="button" class="px-btn-sm" id="pwMapMe">Ко мне</button>
              <button type="button" class="px-btn-sm" id="pwMapClose" style="margin-left:auto;background:var(--accent-red);color:#fff">✕ Закрыть</button>
            </div>
            <canvas id="pwBigMap" width="680" height="360" style="flex:1;width:100%;height:100%;cursor:grab;image-rendering:pixelated;touch-action:none"></canvas>
          </div>

          <div id="pwPad" style="position:absolute;left:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,30px);gap:3px;opacity:0.78">
            <span></span><button type="button" class="px-btn-sm" data-d="up">▲</button><span></span>
            <button type="button" class="px-btn-sm" data-d="left">◀</button><button type="button" class="px-btn-sm" data-d="down">▼</button><button type="button" class="px-btn-sm" data-d="right">▶</button>
          </div>
        </div>

        <div class="mixer-row" style="padding:3px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px);align-items:center">
          ${["👋","🎉","❤️","❄️","🔥","🍊","🎄","⭐","👑","🚀"].map(em => `<button type="button" class="px-btn-sm pw-em">${em}</button>`).join("")}
          <span id="pwBiome" style="margin-left:auto;font-size:11px;color:var(--accent)"></span>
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
      const biomeEl = body.querySelector("#pwBiome");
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

      const snow = Array.from({ length: 80 }, () => ({
        x: Math.random() * VIEW_W, y: Math.random() * VIEW_H,
        s: Math.random() > 0.72 ? 3 : 2, vy: 0.45 + Math.random() * 0.9, vx: (Math.random() - 0.5) * 0.45
      }));

      // Transport: BroadcastChannel + MQTT WebSocket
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
          p = { id: data.id, nick: data.nick || "Игрок", col: normHex(data.col), hat: data.hat || "santa", x: data.x || 0, y: data.y || 0, tx: data.x || 0, ty: data.y || 0, facing: 1, msg: "", msgUntil: 0, emote: "", emoteUntil: 0, seen: now };
          peers.set(data.id, p);
        }
        if (data.nick) p.nick = String(data.nick).slice(0, 16);
        if (data.col) p.col = normHex(data.col, p.col);
        if (data.hat && SKINS.some(s => s.id === data.hat)) p.hat = data.hat;
        if (typeof data.x === "number" && Number.isFinite(data.x)) p.tx = data.x;
        if (typeof data.y === "number" && Number.isFinite(data.y)) p.ty = data.y;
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

      // Map Overlay logic (pan, zoom, peek, teleport anywhere!)
      function toggleMap(open) {
        mapOpen = open !== undefined ? open : !mapOpen;
        mapOv.classList.toggle("hidden", !mapOpen);
        if (mapOpen) { mapCamX = myX; mapCamY = myY; }
      }
      body.querySelector("#pwMapBtn").onclick = () => toggleMap();
      mini.onclick = () => toggleMap(true);
      body.querySelector("#pwMapClose").onclick = () => toggleMap(false);
      body.querySelector("#pwMapMe").onclick = () => { mapCamX = myX; mapCamY = myY; };
      body.querySelector("#pwZmIn").onclick = () => { mapZoom = Math.min(0.4, mapZoom * 1.45); };
      body.querySelector("#pwZmOut").onclick = () => { mapZoom = Math.max(0.012, mapZoom / 1.45); };

      let mDrag = false, mMoved = false, mSx = 0, mSy = 0;
      const mPt = (e) => (e.touches && e.touches[0]) ? e.touches[0] : e;
      bigMap.addEventListener("mousedown", (e) => { mDrag = true; mMoved = false; mSx = e.clientX; mSy = e.clientY; bigMap.style.cursor = "grabbing"; });
      bigMap.addEventListener("touchstart", (e) => { const p = mPt(e); mDrag = true; mMoved = false; mSx = p.clientX; mSy = p.clientY; }, { passive: true });
      const mMove = (e) => {
        if (!mDrag) return;
        const p = mPt(e);
        const dx = p.clientX - mSx, dy = p.clientY - mSy;
        if (Math.hypot(dx, dy) > 4) mMoved = true;
        mapCamX -= dx / mapZoom; mapCamY -= dy / mapZoom;
        mSx = p.clientX; mSy = p.clientY;
      };
      const mUp = (e) => {
        if (!mDrag) return;
        mDrag = false; bigMap.style.cursor = "grab";
        if (!mMoved) {
          const p = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : e;
          const r = bigMap.getBoundingClientRect();
          const wx = mapCamX + ((((p.clientX - r.left) / r.width) * bigMap.width) - bigMap.width / 2) / mapZoom;
          const wy = mapCamY + ((((p.clientY - r.top) / r.height) * bigMap.height) - bigMap.height / 2) / mapZoom;
          myX = Math.round(wx); myY = Math.round(wy);
          targetX = null; targetY = null;
          sendState();
          toggleMap(false);
          if (A && A.sfx && A.sfx.magic) A.sfx.magic();
          OS.toast("Телепорт!", `X:${myX} Y:${myY}`);
        }
      };
      window.addEventListener("mousemove", mMove);
      window.addEventListener("touchmove", mMove, { passive: true });
      window.addEventListener("mouseup", mUp);
      window.addEventListener("touchend", mUp);
      bigMap.addEventListener("wheel", (e) => {
        e.preventDefault();
        mapZoom = e.deltaY < 0 ? Math.min(0.4, mapZoom * 1.2) : Math.max(0.012, mapZoom / 1.2);
      }, { passive: false });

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

      // Object draw routines
      function drawPine(cx, cy, sc, lit, t) {
        const w = (n) => Math.round(n * sc);
        ctx.fillStyle = "rgba(10,18,40,0.22)"; ctx.fillRect(cx - w(14), cy - 2, w(28), 6);
        ctx.fillStyle = "#4d2f1d"; ctx.fillRect(cx - w(4), cy - w(8), w(8), w(10));
        ctx.fillStyle = "#195239"; ctx.fillRect(cx - w(20), cy - w(18), w(40), w(12)); ctx.fillRect(cx - w(15), cy - w(28), w(30), w(12)); ctx.fillRect(cx - w(9), cy - w(38), w(18), w(12));
        ctx.fillStyle = "#267350"; ctx.fillRect(cx - w(16), cy - w(18), w(32), w(7)); ctx.fillRect(cx - w(11), cy - w(28), w(22), w(7)); ctx.fillRect(cx - w(5), cy - w(38), w(10), w(7));
        ctx.fillStyle = "#eef6ff"; ctx.fillRect(cx - w(19), cy - w(19), w(38), 3); ctx.fillRect(cx - w(14), cy - w(29), w(28), 3); ctx.fillRect(cx - w(8), cy - w(39), w(16), 3);
        if (lit) {
          const cols = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f"];
          ctx.fillStyle = cols[Math.abs(Math.floor(t * 2 + cx)) % cols.length];
          ctx.fillRect(cx - w(8), cy - w(15), 3, 3); ctx.fillRect(cx + w(6), cy - w(24), 3, 3);
        }
      }

      function drawObj(o, t) {
        if (o.t === "pine") return drawPine(o.x, o.y, o.sc, o.lit, t);
        if (o.t === "snowman") {
          ctx.fillStyle = "rgba(10,18,40,0.2)"; ctx.fillRect(o.x - 10, o.y, 20, 5);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(o.x - 9, o.y - 16, 18, 16); ctx.fillRect(o.x - 6, o.y - 28, 12, 12);
          ctx.fillStyle = "#d94350"; ctx.fillRect(o.x - 7, o.y - 17, 14, 3);
          ctx.fillStyle = "#f29435"; ctx.fillRect(o.x + 1, o.y - 23, 6, 2);
          ctx.fillStyle = "#262b40"; ctx.fillRect(o.x - 7, o.y - 30, 14, 2); ctx.fillRect(o.x - 5, o.y - 38, 10, 8);
          return;
        }
        if (o.t === "house") {
          const { x, y, roof, wall } = o;
          ctx.fillStyle = "rgba(10,18,40,0.26)"; ctx.fillRect(x - 6, y + 66, 118, 10);
          ctx.fillStyle = "#5c3b36"; ctx.fillRect(x + 76, y - 12, 14, 24);
          ctx.fillStyle = wall; ctx.fillRect(x, y + 22, 104, 48);
          ctx.fillStyle = "#3a2115"; ctx.fillRect(x + 44, y + 42, 16, 28);
          [12, 72].forEach(wx => {
            ctx.fillStyle = "rgba(255,216,102,0.16)"; ctx.fillRect(x + wx - 3, y + 31, 26, 24);
            ctx.fillStyle = "#ffe070"; ctx.fillRect(x + wx, y + 34, 20, 18);
            ctx.fillStyle = "#4d2f1d"; ctx.fillRect(x + wx + 9, y + 34, 2, 18); ctx.fillRect(x + wx, y + 42, 20, 2);
          });
          ctx.fillStyle = roof; ctx.fillRect(x - 8, y + 14, 120, 12); ctx.fillRect(x + 4, y + 5, 96, 10);
          ctx.fillStyle = "#f0f7ff"; ctx.fillRect(x - 8, y + 12, 120, 5); ctx.fillRect(x + 4, y + 3, 96, 4);
          if (Math.random() < 0.04) smoke.push({ x: x + 83, y: y - 14, vy: -0.45, s: 5, life: 1 });
          return;
        }
        if (o.t === "tower") {
          ctx.fillStyle = "#182040"; ctx.fillRect(o.x, o.y - o.h + 40, o.w, o.h);
          ctx.fillStyle = o.acc; ctx.fillRect(o.x, o.y - o.h + 40, o.w, 4); ctx.fillRect(o.x, o.y - o.h + 40, 3, o.h);
          for (let wy = o.y - o.h + 54; wy < o.y + 30; wy += 16) {
            for (let wx = o.x + 10; wx < o.x + o.w - 14; wx += 14) {
              ctx.fillStyle = ((wx + wy + o.seed) % 3 === 0) ? o.acc : ((wx * wy) % 5 === 0 ? "#ffd866" : "#2b3863");
              ctx.fillRect(wx, wy, 8, 9);
            }
          }
          return;
        }
        if (o.t === "peak") {
          ctx.fillStyle = "#4d678c"; ctx.fillRect(o.x - o.w/2, o.y - o.h/2, o.w, o.h/2);
          ctx.fillStyle = "#6c8ab5"; ctx.fillRect(o.x - o.w/3, o.y - o.h, o.w*0.66, o.h/2);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(o.x - o.w/4, o.y - o.h, o.w/2, o.h*0.35);
          return;
        }
        if (o.t === "crystal") {
          ctx.fillStyle = "rgba(114,232,255,0.22)"; ctx.fillRect(o.x - 20, o.y - 34, 40, 40);
          ctx.fillStyle = "#72e8ff"; ctx.fillRect(o.x - 8, o.y - 28, 16, 30);
          ctx.fillStyle = "#e6faff"; ctx.fillRect(o.x - 4, o.y - 34, 8, 16);
          return;
        }
        if (o.t === "gianttree") {
          const cx = o.x, cy = o.y;
          ctx.fillStyle = "rgba(10,18,40,0.34)"; ctx.fillRect(cx - 88, cy - 6, 176, 22);
          ctx.fillStyle = "#5c341f"; ctx.fillRect(cx - 18, cy - 16, 36, 32);
          const tiers = [[80,44],[66,42],[50,40],[32,36]];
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
          ctx.fillStyle = "rgba(255,224,102,0.24)"; ctx.fillRect(cx - 30, y - 24, 60, 60);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(cx - 6, y - 10, 12, 32); ctx.fillRect(cx - 16, y, 32, 12);
          ctx.fillStyle = "#fff8cc"; ctx.fillRect(cx - 4, y - 4, 8, 20); ctx.fillRect(cx - 10, y + 2, 20, 8);
          [[-52,8,22,18,"#d94350","#ffd84a"],[-26,12,18,14,"#3a7bd5","#fff"],[14,10,24,16,"#2b9e63","#ff5e6c"],[42,8,20,18,"#9c4dcc","#ffd84a"]].forEach(([gx, gy, gw, gh, c1, c2]) => {
            ctx.fillStyle = c1; ctx.fillRect(cx + gx, cy + gy, gw, gh);
            ctx.fillStyle = c2; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 2, cy + gy, 4, gh); ctx.fillRect(cx + gx, cy + gy + Math.floor(gh / 2) - 2, gw, 4);
          });
          return;
        }
        if (o.t === "castle") {
          const { x, y } = o;
          ctx.fillStyle = "#5d96cc"; ctx.fillRect(x, y, 56, 160); ctx.fillRect(x + 224, y, 56, 160);
          ctx.fillStyle = "#4d82ba"; ctx.fillRect(x + 48, y - 24, 184, 184);
          ctx.fillStyle = "#76b0e6"; ctx.fillRect(x + 62, y - 24, 40, 184);
          ctx.fillStyle = "#bce4ff"; ctx.fillRect(x + 126, y - 96, 28, 74);
          ctx.fillStyle = "#fff"; ctx.fillRect(x + 136, y - 122, 8, 28);
          ctx.fillStyle = "#162d54"; ctx.fillRect(x + 114, y + 92, 52, 68);
          ctx.fillStyle = "#72e8ff"; ctx.fillRect(x + 118, y + 96, 44, 6);
          return;
        }
        if (o.t === "stall") {
          ctx.fillStyle = "#6e462f"; ctx.fillRect(o.x, o.y + 30, 90, 18);
          for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 === 0 ? o.c1 : o.c2; ctx.fillRect(o.x - 4 + i * 16, o.y, 16, 18); }
          ctx.font = "bold 8px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
          ctx.fillText(o.label, o.x + 45, o.y + 42);
          return;
        }
        if (o.t === "campfire") {
          ctx.fillStyle = "rgba(255,140,50,0.22)"; ctx.fillRect(o.x - 38, o.y - 28, 76, 52);
          ctx.fillStyle = "#6d7fa3"; ctx.fillRect(o.x - 18, o.y - 2, 36, 10);
          const fh = 16 + Math.round(Math.sin(t * 15) * 4);
          ctx.fillStyle = "#ff6d24"; ctx.fillRect(o.x - 8, o.y - fh - 2, 16, fh);
          ctx.fillStyle = "#ffe866"; ctx.fillRect(o.x - 4, o.y - fh + 3, 8, fh - 4);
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

      function renderRadar(targetCtx, w, h, centerX, centerY, zoom, drawLabels) {
        targetCtx.fillStyle = "#0d162e"; targetCtx.fillRect(0, 0, w, h);
        const cxMin = Math.floor((centerX - w / 2 / zoom) / CHUNK);
        const cxMax = Math.floor((centerX + w / 2 / zoom) / CHUNK);
        const cyMin = Math.floor((centerY - h / 2 / zoom) / CHUNK);
        const cyMax = Math.floor((centerY + h / 2 / zoom) / CHUNK);
        const cw = Math.ceil(CHUNK * zoom);

        if (cw >= 3) {
          for (let cy = cyMin; cy <= cyMax; cy++) {
            for (let cx = cxMin; cx <= cxMax; cx++) {
              const sx = Math.floor((cx * CHUNK - centerX) * zoom + w / 2);
              const sy = Math.floor((cy * CHUNK - centerY) * zoom + h / 2);
              targetCtx.fillStyle = BIOME_MINI[getBiome(cx, cy)] || "#355078";
              targetCtx.fillRect(sx, sy, cw + 1, cw + 1);
              if (cy % 2 === 0 && cw >= 8) { targetCtx.fillStyle = "rgba(255,255,255,0.18)"; targetCtx.fillRect(sx, sy + Math.floor(cw / 2), cw, Math.max(1, Math.floor(cw * 0.08))); }
              if (cx % 2 === 0 && cw >= 8) { targetCtx.fillStyle = "rgba(255,255,255,0.18)"; targetCtx.fillRect(sx + Math.floor(cw / 2), sy, Math.max(1, Math.floor(cw * 0.08)), cw); }
            }
          }
        }
        LANDMARKS.forEach(lm => {
          const sx = Math.round((lm.x - centerX) * zoom + w / 2);
          const sy = Math.round((lm.y - centerY) * zoom + h / 2);
          if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) return;
          targetCtx.fillStyle = lm.col; targetCtx.fillRect(sx - 3, sy - 3, 6, 6);
          if (drawLabels) {
            targetCtx.font = "bold 10px 'Segoe UI', Arial, sans-serif";
            targetCtx.textAlign = "center"; targetCtx.fillStyle = "#fff";
            targetCtx.fillText(lm.label, sx, sy - 6);
          }
        });
        peers.forEach(p => {
          const sx = Math.round((p.x - centerX) * zoom + w / 2);
          const sy = Math.round((p.y - centerY) * zoom + h / 2);
          targetCtx.fillStyle = p.col; targetCtx.fillRect(sx - 2, sy - 2, 5, 5);
        });
        // Me
        const mx = Math.round((myX - centerX) * zoom + w / 2);
        const my = Math.round((myY - centerY) * zoom + h / 2);
        targetCtx.fillStyle = "#ffd84a"; targetCtx.fillRect(mx - 3, my - 3, 7, 7);
        targetCtx.strokeStyle = "#070a17"; targetCtx.lineWidth = 1; targetCtx.strokeRect(mx - 3, my - 3, 7, 7);
      }

      let raf = 0;
      const loop = (nowMs) => {
        if (!alive) return;
        const t = nowMs * 0.001;
        const spd = (turbo || keys.has("shift")) ? 9.6 : 3.4;
        let moving = false;

        if (!mapOpen) {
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
            if (dist > 5) {
              myX += (tx / dist) * spd; myY += (ty / dist) * spd;
              if (Math.abs(tx) > 1) myFacing = tx > 0 ? 1 : -1;
              moving = true;
            } else { targetX = null; targetY = null; }
          }
        }
        // ZERO WORLD BORDERS! Go as far as you want!
        if (moving) {
          if (nowMs - lastFoot > 110) {
            lastFoot = nowMs;
            footprints.push({ x: myX, y: myY, life: 1 });
            if (footprints.length > 70) footprints.shift();
          }
          if (nowMs - myWalk > 85) { myWalk = nowMs; sendState(); }
        }

        // Smooth camera follows you infinitely everywhere!
        camX += (myX - VIEW_W / 2 - camX) * 0.16;
        camY += (myY - VIEW_H / 2 - camY) * 0.16;
        const curCx = Math.floor(myX / CHUNK), curCy = Math.floor(myY / CHUNK);
        coordsEl.textContent = `X:${Math.round(myX)} Y:${Math.round(myY)}`;
        biomeEl.textContent = `Биом: ${getBiome(curCx, curCy)} • чанк (${curCx},${curCy})`;

        peers.forEach(p => {
          const px = p.tx - p.x, py = p.ty - p.y;
          p.moving = Math.hypot(px, py) > 2;
          p.x += px * 0.22; p.y += py * 0.22;
        });

        // Visible chunks (O(1) — always only 4..9 chunks rendered!)
        const xMinC = Math.floor(camX / CHUNK), xMaxC = Math.floor((camX + VIEW_W) / CHUNK);
        const yMinC = Math.floor(camY / CHUNK), yMaxC = Math.floor((camY + VIEW_H) / CHUNK);
        const visObjs = [];

        ctx.save();
        ctx.translate(-Math.round(camX), -Math.round(camY));

        for (let cy = yMinC; cy <= yMaxC; cy++) {
          for (let cx = xMinC; cx <= xMaxC; cx++) {
            const ch = getChunk(cx, cy);
            ctx.fillStyle = BIOME_COLOR[ch.biome] || "#d8e7fa";
            ctx.fillRect(ch.x0, ch.y0, CHUNK + 1, CHUNK + 1);
            // Drifts / texture
            if (ch.biome === "neon") {
              ctx.fillStyle = "rgba(114,232,255,0.08)";
              for (let g = 0; g < CHUNK; g += 64) { ctx.fillRect(ch.x0 + g, ch.y0, 2, CHUNK); ctx.fillRect(ch.x0, ch.y0 + g, CHUNK, 2); }
            } else {
              ctx.fillStyle = ch.biome === "lake" ? "#a8dfff" : "rgba(255,255,255,0.45)";
              ch.drifts.forEach(d => ctx.fillRect(d.x, d.y, d.w, d.h));
            }
            // Roads
            ctx.fillStyle = ch.biome === "neon" ? "#2e3559" : "#8a9ebf";
            if (ch.hasHorizRoad) ctx.fillRect(ch.x0, ch.y0 + 228, CHUNK, 56);
            if (ch.hasVertRoad)  ctx.fillRect(ch.x0 + 228, ch.y0, 56, CHUNK);
            ctx.fillStyle = ch.biome === "neon" ? "#ffd84a" : "#a5b7d4";
            if (ch.hasHorizRoad) ctx.fillRect(ch.x0, ch.y0 + 254, CHUNK, ch.biome === "neon" ? 3 : 10);
            if (ch.hasVertRoad)  ctx.fillRect(ch.x0 + 254, ch.y0, ch.biome === "neon" ? 3 : 10, CHUNK);
            // Lamps
            ch.lamps.forEach(([lx, ly]) => {
              ctx.fillStyle = "#26304a"; ctx.fillRect(lx - 2, ly - 32, 4, 32);
              ctx.fillStyle = "rgba(255,220,105,0.22)"; ctx.fillRect(lx - 14, ly - 44, 28, 26);
              ctx.fillStyle = "#ffe87a"; ctx.fillRect(lx - 4, ly - 36, 8, 8);
            });
            ch.objs.forEach(o => visObjs.push(o));
          }
        }

        // Footprints
        for (let i = footprints.length - 1; i >= 0; i--) {
          const fp = footprints[i]; fp.life -= 0.008;
          if (fp.life <= 0) { footprints.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(90,120,170,${fp.life * 0.5})`;
          ctx.fillRect(Math.round(fp.x - 4), Math.round(fp.y - 2), 3, 2);
          ctx.fillRect(Math.round(fp.x + 2), Math.round(fp.y - 1), 3, 2);
        }

        visObjs.sort((a, b) => a.y - b.y).forEach(o => drawObj(o, t));

        // Depth-sorted characters (NPCs + Peers + Me)
        const all = [
          ...npcs.filter(n => Math.abs(n.x - myX) < VIEW_W && Math.abs(n.y - myY) < VIEW_H),
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ].sort((a, b) => a.y - b.y);
        all.forEach(p => drawCharacter(p, t, !!p.isMe));

        // Smoke particles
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

        // Live radar minimap (always follows your position!)
        renderRadar(mctx, 132, 88, myX, myY, 0.032, false);
        if (mapOpen) renderRadar(bctx, bigMap.width, bigMap.height, mapCamX, mapCamY, mapZoom, true);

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
        window.removeEventListener("mousemove", mMove);
        window.removeEventListener("touchmove", mMove);
        window.removeEventListener("mouseup", mUp);
        window.removeEventListener("touchend", mUp);
        publish({ t: "bye", id: myId });
        if (bc) bc.close();
        if (client) { try { client.end(true); } catch {} }
      };
    }
  });
})();
