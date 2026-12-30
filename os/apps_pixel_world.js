/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (16-бит HD Indie Pixel Edition!)
   • Предзапечённый террейн 1920×1280 с дизерингом (Bayer), мощёной брусчаткой,
     сугробами, искрами снега, трещинами льда, заборами, скамейками и кустами!
   • Проработанные спрайты с контуром (#12182b), черепицей, брёвнами, сосульками,
     световыми ореолами на снегу, гирляндами в дугах и объёмной ёлкой!
   • Настоящие коллизии (99 AABB со скольжением вдоль стен) + честная 1:1 карта
   • 10 детальных скинов + полная палитра HEX + постоянный чат + MQTT онлайн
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
  const PLAYER_HALF_W = 8, PLAYER_HALF_H = 6;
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

  // Single source of truth for map, collisions & 1:1 minimap
  const DISTRICTS = [
    { id: "plaza",  label: "🎄 Площадь", x: 960,  y: 745 },
    { id: "town",   label: "🏘 Городок", x: 430,  y: 410 },
    { id: "castle", label: "🏰 Замок",   x: 1500, y: 415 },
    { id: "fair",   label: "🎪 Ярмарка", x: 960,  y: 1030 },
    { id: "neon",   label: "🌃 Неон",    x: 1620, y: 760 },
    { id: "park",   label: "⛄ Парк",    x: 310,  y: 760 }
  ];

  const ROADS = [
    { x: 180, y: 610, w: 1560, h: 64 },
    { x: 928, y: 260, w: 64,   h: 880 },
    { x: 398, y: 310, w: 64,   h: 320 },
    { x: 1468, y: 340, w: 64,  h: 300 },
    { x: 780, y: 500, w: 360,  h: 280 }
  ];

  const LAKES = [
    { x: 1270, y: 690, w: 280, h: 170, label: "Каток" },
    { x: 190,  y: 840, w: 210, h: 130, label: "Пруд" }
  ];

  const HOUSES = [
    { x: 200, y: 180, w: 112, h: 74, roof: "#9e2b3f", wall: "#734731", trim: "#f5e3c2" },
    { x: 350, y: 150, w: 112, h: 74, roof: "#266b52", wall: "#66402b", trim: "#f5e8c8" },
    { x: 520, y: 180, w: 112, h: 74, roof: "#2e5c94", wall: "#754c35", trim: "#e6f0ff" },
    { x: 200, y: 380, w: 112, h: 74, roof: "#8f4a2a", wall: "#694330", trim: "#f7e3c8" }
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
  const SNOWMEN = [{ x: 285, y: 720 }, { x: 430, y: 805 }, { x: 1200, y: 470 }];
  const BENCHES = [[830, 565], [1055, 565], [830, 725], [1055, 725], [890, 1082], [1005, 1082]];

  const LAMPS = [
    [790, 510],[1130, 510],[790, 760],[1130, 760],
    [390, 420],[470, 420],[390, 580],
    [1460, 420],[1540, 420],
    [920, 910],[1000, 910],[650, 1005],[1270, 1005]
  ];

  const PINES = [
    { x: 140, y: 680, sc: 1.0, lit: true },
    { x: 210, y: 720, sc: 0.9, lit: false },
    { x: 140, y: 810, sc: 1.1, lit: false },
    { x: 450, y: 710, sc: 0.95, lit: true },
    { x: 540, y: 820, sc: 1.15, lit: false },
    { x: 640, y: 770, sc: 0.9, lit: true },
    { x: 720, y: 200, sc: 1.1, lit: false },
    { x: 790, y: 260, sc: 0.9, lit: true },
    { x: 1120, y: 210, sc: 1.05, lit: false },
    { x: 1210, y: 280, sc: 0.95, lit: true },
    { x: 220, y: 1110, sc: 1.05, lit: false },
    { x: 400, y: 1080, sc: 0.95, lit: true },
    { x: 560, y: 1120, sc: 1.1, lit: false },
    { x: 1380, y: 1100, sc: 1.05, lit: true },
    { x: 1520, y: 1060, sc: 0.95, lit: false },
    { x: 1700, y: 1110, sc: 1.1, lit: false },
    ...Array.from({ length: 21 }, (_, i) => ({ x: 80 + i * 88, y: 72, sc: 0.95 + (i % 3) * 0.1, lit: i % 5 === 0 })),
    ...Array.from({ length: 21 }, (_, i) => ({ x: 80 + i * 88, y: 1235, sc: 0.95 + (i % 2) * 0.12, lit: i % 4 === 0 })),
    ...Array.from({ length: 12 }, (_, i) => ({ x: 64, y: 150 + i * 94, sc: 0.95, lit: false })),
    ...Array.from({ length: 12 }, (_, i) => ({ x: 1856, y: 150 + i * 94, sc: 0.95, lit: false }))
  ];

  function buildColliders() {
    const cs = [];
    HOUSES.forEach(h => cs.push({ x: h.x + 2, y: h.y + 30, w: h.w - 4, h: h.h - 30 }));
    cs.push({ x: CASTLE.x + 4, y: CASTLE.y + 42, w: CASTLE.w - 8, h: CASTLE.h - 44 });
    TOWERS.forEach(t => cs.push({ x: t.x + 2, y: t.y + t.h - 46, w: t.w - 4, h: 46 }));
    STALLS.forEach(s => cs.push({ x: s.x + 2, y: s.y + 18, w: s.w - 4, h: s.h - 18 }));
    cs.push({ x: GIANT_TREE.x - 52, y: GIANT_TREE.y - 22, w: 104, h: 40 });
    cs.push({ x: CAMPFIRE.x - 20, y: CAMPFIRE.y - 12, w: 40, h: 20 });
    SNOWMEN.forEach(s => cs.push({ x: s.x - 10, y: s.y - 12, w: 20, h: 12 }));
    PINES.forEach(p => cs.push({ x: p.x - Math.round(7 * p.sc), y: p.y - 10, w: Math.round(14 * p.sc), h: 10 }));
    return cs;
  }
  const COLLIDERS = buildColliders();

  function hitsAny(px, py) {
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
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  // Bake rich 16-bit twilight snow terrain ONCE to an offscreen canvas (60fps!)
  function bakeTerrain() {
    const tc = document.createElement("canvas");
    tc.width = WORLD_W; tc.height = WORLD_H;
    const g = tc.getContext("2d");
    if (!g || !g.fillRect) return null;
    const rnd = makeRng(20270101);

    // 1. Cozy twilight snow base (blue-lavender shadowed snow, makes warm lights POP!)
    g.fillStyle = "#b8cbe6"; g.fillRect(0, 0, WORLD_W, WORLD_H);

    // 2. Soft layered snowdrifts with bright moonlit crests & subtle shadow undersides
    for (let i = 0; i < 360; i++) {
      const dx = Math.round(rnd() * WORLD_W), dy = Math.round(rnd() * WORLD_H);
      const dw = 36 + Math.round(rnd() * 88), dh = 10 + Math.round(rnd() * 20);
      g.fillStyle = "#a5bad9"; g.fillRect(dx + 2, dy + 4, dw, dh);
      g.fillStyle = "#ccddf2"; g.fillRect(dx, dy, dw, dh);
      g.fillStyle = "#e4effc"; g.fillRect(dx + 6, dy, Math.max(8, dw - 12), 4);
    }

    // 3. Bayer-style sparkle flecks & winter tufts
    for (let i = 0; i < 1600; i++) {
      const sx = Math.round(rnd() * WORLD_W), sy = Math.round(rnd() * WORLD_H);
      const r = rnd();
      g.fillStyle = r > 0.7 ? "#f5fbff" : r > 0.4 ? "#99b1d4" : "#8098bd";
      g.fillRect(sx, sy, r > 0.9 ? 3 : 2, 2);
    }

    // 4. Detailed cobblestone roads with stone masonry, mortar & snow curbs!
    ROADS.forEach(r => {
      // Soft snow curb shadow
      g.fillStyle = "#798ead"; g.fillRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
      g.fillStyle = "#48597a"; g.fillRect(r.x, r.y, r.w, r.h);
      const stones = ["#6b7fa3", "#7b90b5", "#5c6f91", "#8a9fc4"];
      for (let by = r.y + 2; by < r.y + r.h - 2; by += 10) {
        const off = ((by / 10) | 0) % 2 === 0 ? 0 : 8;
        for (let bx = r.x + 2; bx < r.x + r.w - 4; bx += 16) {
          const sx = bx + off;
          if (sx + 13 > r.x + r.w - 2) continue;
          g.fillStyle = stones[(Math.floor(rnd() * stones.length))];
          g.fillRect(sx, by, 13, 8);
          g.fillStyle = "rgba(255,255,255,0.16)";
          g.fillRect(sx, by, 12, 2);
          g.fillStyle = "rgba(18,24,43,0.22)";
          g.fillRect(sx, by + 7, 13, 1);
        }
      }
      // Snow encroachment along road rims
      g.fillStyle = "#dbe8fa";
      for (let sx = r.x; sx < r.x + r.w; sx += 18) {
        if (rnd() > 0.35) g.fillRect(sx, r.y - 3, 10 + Math.round(rnd() * 8), 5);
        if (rnd() > 0.35) g.fillRect(sx, r.y + r.h - 2, 10 + Math.round(rnd() * 8), 5);
      }
    });

    // 5. Ornate central Plaza star mosaic
    g.strokeStyle = "#f2c464"; g.lineWidth = 3;
    g.strokeRect(796, 516, 328, 248);
    g.fillStyle = "rgba(242,196,100,0.14)";
    g.fillRect(880, 560, 160, 160);
    g.strokeStyle = "rgba(255,232,140,0.35)"; g.lineWidth = 2;
    g.strokeRect(880, 560, 160, 160);

    // 6. Detailed frozen lakes with snowy embankments & layered ice depth
    LAKES.forEach(l => {
      // Snowy bank
      g.fillStyle = "#e6f1fc"; g.fillRect(l.x - 10, l.y - 10, l.w + 20, l.h + 20);
      g.fillStyle = "#8aa5cc"; g.fillRect(l.x - 4, l.y - 4, l.w + 8, l.h + 8);
      // Deep outer ice -> bright inner ice
      g.fillStyle = "#3f82bd"; g.fillRect(l.x, l.y, l.w, l.h);
      g.fillStyle = "#5ba4de"; g.fillRect(l.x + 10, l.y + 10, l.w - 20, l.h - 20);
      g.fillStyle = "#7ec1f2"; g.fillRect(l.x + 26, l.y + 24, l.w - 52, l.h - 48);
      // Subtle pixel ice cracks
      g.fillStyle = "rgba(235,248,255,0.45)";
      for (let i = 0; i < 6; i++) {
        const cx = l.x + 30 + Math.round(rnd() * (l.w - 80));
        const cy = l.y + 26 + Math.round(rnd() * (l.h - 52));
        g.fillRect(cx, cy, 22, 2); g.fillRect(cx + 18, cy + 2, 12, 2); g.fillRect(cx + 6, cy - 6, 2, 6);
      }
      // Diagonal pixel specular sheen
      g.fillStyle = "rgba(255,255,255,0.22)";
      for (let i = 0; i < l.w - 40; i += 44) {
        g.fillRect(l.x + 20 + i, l.y + 16, 16, 6);
        g.fillRect(l.x + 14 + i, l.y + 24, 12, 5);
      }
    });

    // 7. Cozy wooden perimeter fence with snow caps!
    const fx1 = 86, fy1 = 94, fx2 = WORLD_W - 86, fy2 = WORLD_H - 60;
    g.fillStyle = "#4d2d1d";
    g.fillRect(fx1, fy1, fx2 - fx1, 4); g.fillRect(fx1, fy1 + 9, fx2 - fx1, 4);
    g.fillRect(fx1, fy2, fx2 - fx1, 4); g.fillRect(fx1, fy2 + 9, fx2 - fx1, 4);
    g.fillRect(fx1, fy1, 4, fy2 - fy1 + 12); g.fillRect(fx2 - 4, fy1, 4, fy2 - fy1 + 12);
    for (let x = fx1; x <= fx2; x += 32) {
      [fy1 - 3, fy2 - 3].forEach(y => {
        g.fillStyle = INK; g.fillRect(x - 1, y - 1, 9, 20);
        g.fillStyle = "#6e422b"; g.fillRect(x, y, 7, 18);
        g.fillStyle = "#8c573b"; g.fillRect(x, y, 2, 18);
        g.fillStyle = "#eef6ff"; g.fillRect(x - 1, y - 2, 9, 4);
      });
    }
    for (let y = fy1; y <= fy2; y += 32) {
      [fx1 - 2, fx2 - 5].forEach(x => {
        g.fillStyle = INK; g.fillRect(x - 1, y - 1, 9, 18);
        g.fillStyle = "#6e422b"; g.fillRect(x, y, 7, 16);
        g.fillStyle = "#eef6ff"; g.fillRect(x - 1, y - 2, 9, 4);
      });
    }

    // 8. Warm ground light pools under every lamp post!
    LAMPS.forEach(([lx, ly]) => {
      g.fillStyle = "rgba(255,214,102,0.10)"; g.fillRect(lx - 48, ly - 24, 96, 52);
      g.fillStyle = "rgba(255,222,120,0.14)"; g.fillRect(lx - 32, ly - 16, 64, 34);
      g.fillStyle = "rgba(255,235,160,0.18)"; g.fillRect(lx - 18, ly - 8, 36, 18);
    });

    // 9. Cozy holly bushes scattered near paths & houses
    [[745,510],[1165,510],[745,755],[1165,755],[188,262],[320,255],[498,255],[640,255],[642,960],[1270,960]].forEach(([bx, by]) => {
      g.fillStyle = INK; g.fillRect(bx - 11, by - 7, 22, 14);
      g.fillStyle = "#1c5e41"; g.fillRect(bx - 10, by - 6, 20, 12);
      g.fillStyle = "#2b8a5e"; g.fillRect(bx - 8, by - 6, 16, 7);
      g.fillStyle = "#eef6ff"; g.fillRect(bx - 9, by - 7, 12, 3);
      g.fillStyle = "#ff4d5a"; g.fillRect(bx - 4, by, 3, 3); g.fillRect(bx + 3, by - 2, 3, 3);
    });

    // 10. Wooden benches
    BENCHES.forEach(([bx, by]) => {
      g.fillStyle = "rgba(18,24,43,0.28)"; g.fillRect(bx - 1, by + 13, 38, 5);
      g.fillStyle = INK; g.fillRect(bx - 1, by - 1, 38, 15);
      g.fillStyle = "#5c341f"; g.fillRect(bx, by + 8, 5, 6); g.fillRect(bx + 31, by + 8, 5, 6);
      g.fillStyle = "#8c573b"; g.fillRect(bx, by, 36, 10);
      g.fillStyle = "#a66c4b"; g.fillRect(bx + 1, by + 1, 34, 3);
      g.fillStyle = "#eef6ff"; g.fillRect(bx, by - 1, 22, 3);
    });

    return tc;
  }

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "16-бит HD пиксельный онлайн-мир: брусчатка, свет фонарей, коллизии, 1:1 карта, 10 скинов и HEX!",
    w: 840,
    h: 600,
    render(body) {
      const myId = "p_" + Math.random().toString(36).slice(2, 9);
      let myNick = safeGet(STORE_NICK, "Гость_" + Math.floor(10 + Math.random() * 89));
      let myCol = normHex(safeGet(STORE_COL, PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]));
      let myHat = safeGet(STORE_HAT, "santa");
      if (!SKINS.some(s => s.id === myHat)) myHat = "santa";

      const terrain = bakeTerrain();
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
      let chatFeed = [];
      try { chatFeed = JSON.parse(safeGet(STORE_CHAT, "[]")) || []; } catch { chatFeed = []; }

      const npcs = [
        { x: 875,  y: 660, nick: "Дед Мороз",  col: "#d94350", hat: "santa", msg: "", msgUntil: 0, facing: 1 },
        { x: 485,  y: 345, nick: "Эльф Тим",   col: "#28a863", hat: "elf",   msg: "", msgUntil: 0, facing: -1 },
        { x: 1500, y: 365, nick: "Леди Снег",  col: "#72e8ff", hat: "crown", msg: "", msgUntil: 0, facing: 1 },
        { x: 1620, y: 690, nick: "Кибер-2027", col: "#ea80fc", hat: "robot", msg: "", msgUntil: 0, facing: -1 }
      ];
      const NPC_PHRASES = [
        "Какая уютная 16-бит деревушка! ✨",
        "Зайди погреться к костру на Ярмарке! 🔥",
        "На катке у замка можно скользить по льду! ⛸",
        "Нажми «🗺 Карта», чтобы увидеть весь мир 1:1!",
        "Попробуй все 10 скинов и любой HEX-цвет!"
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
          <canvas id="pwMini" width="150" height="100" title="Карта 1:1 — кликни, чтобы открыть!" style="position:absolute;right:8px;top:8px;border:2px solid var(--accent);background:#182a45;cursor:pointer;image-rendering:pixelated;box-shadow:3px 3px 0 #070a17"></canvas>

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

      const snow = Array.from({ length: 75 }, () => ({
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

      // Exact 1:1 map renderer
      function drawMap(m, w, h, showLabels) {
        const sx = w / WORLD_W, sy = h / WORLD_H;
        m.fillStyle = "#bdd0e8"; m.fillRect(0, 0, w, h);
        m.fillStyle = "#205941";
        m.fillRect(0, 0, w, Math.ceil(90 * sy));
        m.fillRect(0, h - Math.ceil(66 * sy), w, Math.ceil(66 * sy));
        m.fillRect(0, 0, Math.ceil(90 * sx), h);
        m.fillRect(w - Math.ceil(90 * sx), 0, Math.ceil(90 * sx), h);
        m.fillStyle = "#6c82a6"; ROADS.forEach(r => m.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy));
        m.fillStyle = "#5aaef0"; LAKES.forEach(l => m.fillRect(l.x * sx, l.y * sy, l.w * sx, l.h * sy));
        HOUSES.forEach(hm => { m.fillStyle = hm.roof; m.fillRect(hm.x * sx, hm.y * sy, hm.w * sx, hm.h * sy); });
        m.fillStyle = "#4d82ba"; m.fillRect(CASTLE.x * sx, CASTLE.y * sy, CASTLE.w * sx, CASTLE.h * sy);
        TOWERS.forEach(tw => { m.fillStyle = tw.acc; m.fillRect(tw.x * sx, tw.y * sy, tw.w * sx, tw.h * sy); });
        STALLS.forEach(st => { m.fillStyle = st.c1; m.fillRect(st.x * sx, st.y * sy, st.w * sx, st.h * sy); });
        m.fillStyle = "#1f7a4d"; m.fillRect((GIANT_TREE.x - 52) * sx, (GIANT_TREE.y - 40) * sy, 104 * sx, 68 * sy);
        m.fillStyle = "#ff7828"; m.fillRect((CAMPFIRE.x - 16) * sx, (CAMPFIRE.y - 12) * sy, 32 * sx, 24 * sy);
        m.strokeStyle = "rgba(255,255,255,0.88)"; m.lineWidth = 1;
        m.strokeRect(camX * sx, camY * sy, VIEW_W * sx, VIEW_H * sy);
        if (showLabels) {
          m.font = "bold 11px 'Segoe UI', Arial, sans-serif"; m.textAlign = "center";
          DISTRICTS.forEach(d => {
            m.fillStyle = "rgba(10,16,36,0.82)";
            const tw = m.measureText(d.label).width + 8;
            m.fillRect(d.x * sx - tw / 2, d.y * sy - 16, tw, 14);
            m.fillStyle = "#ffd84a"; m.fillText(d.label, d.x * sx, d.y * sy - 5);
          });
        }
        peers.forEach(p => { m.fillStyle = p.col; m.fillRect(p.x * sx - 2, p.y * sy - 2, 5, 5); });
        m.fillStyle = "#ffd84a"; m.fillRect(myX * sx - 3, myY * sy - 3, 6, 6);
        m.strokeStyle = INK; m.lineWidth = 1; m.strokeRect(myX * sx - 3, myY * sy - 3, 6, 6);
      }

      // Richly shaded & outlined 16-bit sprites!
      function drawPine(p, t) {
        const { x: cx, y: cy, sc, lit } = p;
        const w = (n) => Math.round(n * sc);
        // Contact shadow
        ctx.fillStyle = "rgba(18,28,58,0.28)"; ctx.fillRect(cx - w(17), cy - 2, w(34), 7);
        // Outlined trunk
        ctx.fillStyle = INK; ctx.fillRect(cx - w(6), cy - w(11), w(12), w(13));
        ctx.fillStyle = "#5c3621"; ctx.fillRect(cx - w(4), cy - w(10), w(8), w(11));
        ctx.fillStyle = "#7a4a30"; ctx.fillRect(cx - w(4), cy - w(10), w(3), w(11));
        // Layered scalloped foliage tiers with dark ink outline + moonlit top edge!
        const tiers = [[22, 13, 21], [17, 13, 32], [11, 12, 42]];
        tiers.forEach(([hw, hh, oy]) => {
          ctx.fillStyle = INK; ctx.fillRect(cx - w(hw) - 1, cy - w(oy) - 1, w(hw * 2) + 2, w(hh) + 2);
          ctx.fillStyle = "#144732"; ctx.fillRect(cx - w(hw), cy - w(oy), w(hw * 2), w(hh));
          ctx.fillStyle = "#1f6b4b"; ctx.fillRect(cx - w(hw) + 2, cy - w(oy) + 1, w(hw * 2) - 4, w(hh) - 4);
          ctx.fillStyle = "#318f66"; ctx.fillRect(cx - w(hw) + 4, cy - w(oy) + 1, w(hw) + 2, Math.max(2, w(hh) - 7));
          // Lush snow cap
          ctx.fillStyle = "#d8e9fa"; ctx.fillRect(cx - w(hw) + 1, cy - w(oy), w(hw * 2) - 2, 4);
          ctx.fillStyle = "#f5fbff"; ctx.fillRect(cx - w(hw) + 3, cy - w(oy) - 1, w(hw * 2) - 8, 3);
        });
        if (lit) {
          const cols = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f"];
          [[ -8, 16 ], [ 7, 25 ], [ -2, 35 ]].forEach(([bx, by], i) => {
            const c = cols[Math.abs(Math.floor(t * 2.2 + cx + i)) % cols.length];
            ctx.fillStyle = c; ctx.fillRect(cx + w(bx), cy - w(by), 4, 4);
            ctx.fillStyle = "#fff"; ctx.fillRect(cx + w(bx), cy - w(by), 2, 2);
          });
        }
      }

      function drawCharacter(p, t, isMe) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const bob = p.moving ? Math.sin(t * 14) * 2.2 : Math.sin(t * 3 + x) * 0.5;
        const dark = shadeHex(p.col, -42), lite = shadeHex(p.col, 36);
        const step = p.moving ? Math.round(Math.sin(t * 14) * 3) : 0;

        // Soft pixel shadow
        ctx.fillStyle = "rgba(18,24,43,0.32)"; ctx.fillRect(x - 10, y - 2, 20, 6);
        // Cat tail / Hero cape behind body
        if (p.hat === "cat") {
          ctx.fillStyle = INK; ctx.fillRect(x - 13 * (p.facing >= 0 ? 1 : -1) - 1, y - 15 + bob, 6, 10);
          ctx.fillStyle = p.col; ctx.fillRect(x - 13 * (p.facing >= 0 ? 1 : -1), y - 14 + bob + Math.round(Math.sin(t * 6) * 2), 4, 8);
        }
        if (p.hat === "hero") {
          ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 23 + bob, 22, 19);
          ctx.fillStyle = "#b52432"; ctx.fillRect(x - 10, y - 22 + bob, 20, 17);
          ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x - 11 * (p.facing >= 0 ? 1 : -1), y - 21 + bob, 5, 14);
        }
        // Outlined boots
        ctx.fillStyle = INK; ctx.fillRect(x - 7, y - 9 + step, 6, 9); ctx.fillRect(x + 1, y - 9 - step, 6, 9);
        ctx.fillStyle = p.hat === "snowman" ? "#e8f2ff" : "#253052";
        ctx.fillRect(x - 6, y - 8 + step, 4, 7); ctx.fillRect(x + 2, y - 8 - step, 4, 7);

        // Outlined body with directional cel shading
        ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 24 + bob, 20, 17);
        if (p.hat === "snowman") {
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 9, y - 23 + bob, 18, 15);
          ctx.fillStyle = "#c8ddf5"; ctx.fillRect(x + 5, y - 23 + bob, 4, 15);
          ctx.fillStyle = p.col; ctx.fillRect(x - 2, y - 18 + bob, 4, 4); ctx.fillRect(x - 2, y - 12 + bob, 4, 4);
        } else {
          ctx.fillStyle = p.col; ctx.fillRect(x - 9, y - 23 + bob, 18, 15);
          ctx.fillStyle = lite; ctx.fillRect(x - 9, y - 23 + bob, 4, 15);
          ctx.fillStyle = dark; ctx.fillRect(x + 5, y - 23 + bob, 4, 15);
          ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(x - 8, y - 22 + bob, 10, 2);
        }
        // Belt & Scarf
        ctx.fillStyle = p.hat === "santa" ? "#1e1e26" : "#ffd84a"; ctx.fillRect(x - 9, y - 13 + bob, 18, 2);
        if (p.hat !== "robot") {
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 9, y - 24 + bob, 18, 3);
          ctx.fillStyle = "#e09f34"; ctx.fillRect(x - 9, y - 22 + bob, 18, 1);
        }
        // Outlined head + rosy cheeks
        ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 37 + bob, 16, 15);
        ctx.fillStyle = p.hat === "snowman" ? "#ffffff" : p.hat === "reindeer" ? "#9c623d" : p.hat === "robot" ? "#c2d3f0" : "#ffdfb8";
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
        // Headgear with dark ink contour!
        if (p.hat === "santa") {
          ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 41 + bob, 20, 7); ctx.fillRect(x - 5, y - 47 + bob, 10, 7);
          ctx.fillStyle = "#d94350"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 4, y - 46 + bob, 8, 6);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 9, y - 37 + bob, 18, 3); ctx.fillRect(x + 3, y - 46 + bob, 4, 4);
        } else if (p.hat === "elf") {
          ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 41 + bob, 18, 7); ctx.fillRect(x - 4, y - 48 + bob, 8, 8);
          ctx.fillStyle = "#28a863"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 3, y - 47 + bob, 6, 7);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 37 + bob, 16, 2);
        } else if (p.hat === "snowman") {
          ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 39 + bob, 20, 5); ctx.fillRect(x - 7, y - 48 + bob, 14, 10);
          ctx.fillStyle = "#2a314a"; ctx.fillRect(x - 9, y - 38 + bob, 18, 3); ctx.fillRect(x - 6, y - 47 + bob, 12, 9);
          ctx.fillStyle = "#d94350"; ctx.fillRect(x - 6, y - 40 + bob, 12, 2);
        } else if (p.hat === "reindeer") {
          ctx.fillStyle = "#5c341f";
          ctx.fillRect(x - 9, y - 45 + bob, 3, 9); ctx.fillRect(x - 12, y - 43 + bob, 4, 2);
          ctx.fillRect(x + 6, y - 45 + bob, 3, 9); ctx.fillRect(x + 8, y - 43 + bob, 4, 2);
        } else if (p.hat === "crown") {
          ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 42 + bob, 16, 7);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 7, y - 41 + bob, 14, 5);
          ctx.fillRect(x - 7, y - 45 + bob, 3, 4); ctx.fillRect(x - 1, y - 46 + bob, 3, 5); ctx.fillRect(x + 4, y - 45 + bob, 3, 4);
          ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x, y - 40 + bob, 2, 2);
        } else if (p.hat === "wizard") {
          ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 39 + bob, 22, 5); ctx.fillRect(x - 7, y - 46 + bob, 14, 8); ctx.fillRect(x - 4, y - 52 + bob, 8, 7);
          ctx.fillStyle = "#4833a3"; ctx.fillRect(x - 10, y - 38 + bob, 20, 3); ctx.fillRect(x - 6, y - 45 + bob, 12, 7); ctx.fillRect(x - 3, y - 51 + bob, 6, 6);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 1, y - 44 + bob, 3, 3);
        } else if (p.hat === "cat") {
          ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 43 + bob, 6, 7); ctx.fillRect(x + 2, y - 43 + bob, 6, 7);
          ctx.fillStyle = p.col; ctx.fillRect(x - 7, y - 42 + bob, 4, 6); ctx.fillRect(x + 3, y - 42 + bob, 4, 6);
          ctx.fillStyle = "#ffadc6"; ctx.fillRect(x - 6, y - 40 + bob, 2, 3); ctx.fillRect(x + 4, y - 40 + bob, 2, 3);
        } else if (p.hat === "robot") {
          ctx.fillStyle = "#7d92bf"; ctx.fillRect(x - 1, y - 44 + bob, 2, 8);
          ctx.fillStyle = Math.sin(t * 6) > 0 ? "#4ef28f" : "#ff5e6c"; ctx.fillRect(x - 2, y - 47 + bob, 4, 4);
        } else if (p.hat === "beanie") {
          ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 43 + bob, 18, 9);
          ctx.fillStyle = shadeHex(p.col, -12); ctx.fillRect(x - 8, y - 42 + bob, 16, 7);
          ctx.fillStyle = "#fff"; ctx.fillRect(x - 3, y - 46 + bob, 6, 4);
        } else if (p.hat === "hero") {
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 38 + bob, 16, 3);
        }

        // Crisp pill nickname tag
        ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
        const nw = ctx.measureText(p.nick).width + 8;
        ctx.fillStyle = isMe ? "rgba(242,196,100,0.95)" : "rgba(14,20,42,0.86)";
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

      function drawWorldObjects(t, chars) {
        const list = [];
        HOUSES.forEach(h => list.push({ y: h.y + h.h, draw: () => {
          const { x, y, w, h: hh, roof, wall, trim } = h;
          // Contact shadow + warm snow spill under windows
          ctx.fillStyle = "rgba(18,24,43,0.34)"; ctx.fillRect(x - 6, y + hh - 2, w + 12, 10);
          ctx.fillStyle = "rgba(255,220,110,0.16)"; ctx.fillRect(x + 6, y + hh, 34, 16); ctx.fillRect(x + w - 40, y + hh, 34, 16);
          // Outlined stone chimney
          ctx.fillStyle = INK; ctx.fillRect(x + w - 31, y - 16, 18, 28);
          ctx.fillStyle = "#6e4b45"; ctx.fillRect(x + w - 30, y - 15, 16, 26);
          ctx.fillStyle = "#8a6058"; ctx.fillRect(x + w - 30, y - 15, 6, 26);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x + w - 32, y - 17, 20, 4);
          // Main log cabin body with outline & foundation stones
          ctx.fillStyle = INK; ctx.fillRect(x - 1, y + 22, w + 2, hh - 21);
          ctx.fillStyle = wall; ctx.fillRect(x, y + 24, w, hh - 24);
          for (let wy = y + 29; wy < y + hh - 8; wy += 7) {
            ctx.fillStyle = shadeHex(wall, -20); ctx.fillRect(x, wy, w, 2);
            ctx.fillStyle = shadeHex(wall, 16); ctx.fillRect(x, wy + 2, w, 1);
          }
          ctx.fillStyle = "#5c6c8a"; ctx.fillRect(x, y + hh - 7, w, 7);
          // Corner trim beams
          ctx.fillStyle = trim; ctx.fillRect(x, y + 24, 5, hh - 31); ctx.fillRect(x + w - 5, y + 24, 5, hh - 31);
          // Carved door + wreath + gold knob
          ctx.fillStyle = INK; ctx.fillRect(x + 46, y + hh - 32, 20, 32);
          ctx.fillStyle = "#3f2214"; ctx.fillRect(x + 47, y + hh - 31, 18, 31);
          ctx.fillStyle = "#57311e"; ctx.fillRect(x + 49, y + hh - 29, 6, 12); ctx.fillRect(x + 57, y + hh - 29, 6, 12);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x + 61, y + hh - 16, 3, 3);
          ctx.fillStyle = "#288f5c"; ctx.fillRect(x + 52, y + hh - 27, 8, 8);
          ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x + 55, y + hh - 24, 2, 2);
          // Glowing leaded windows with frost sills
          [13, w - 35].forEach(wx => {
            ctx.fillStyle = "rgba(255,220,108,0.2)"; ctx.fillRect(x + wx - 4, y + 32, 30, 27);
            ctx.fillStyle = INK; ctx.fillRect(x + wx - 1, y + 35, 24, 21);
            ctx.fillStyle = "#ffdc6b"; ctx.fillRect(x + wx, y + 36, 22, 19);
            ctx.fillStyle = "#fff5cc"; ctx.fillRect(x + wx + 1, y + 37, 8, 7);
            ctx.fillStyle = "#4d2f1d"; ctx.fillRect(x + wx + 10, y + 36, 2, 19); ctx.fillRect(x + wx, y + 45, 22, 2);
            ctx.fillStyle = "#eef6ff"; ctx.fillRect(x + wx - 2, y + 55, 26, 4);
          });
          // Layered shingled snowy gable roof + icicles!
          ctx.fillStyle = INK; ctx.fillRect(x - 10, y + 12, w + 20, 16); ctx.fillRect(x + 2, y + 2, w - 4, 14);
          ctx.fillStyle = roof; ctx.fillRect(x - 8, y + 14, w + 16, 13); ctx.fillRect(x + 4, y + 4, w - 8, 12);
          ctx.fillStyle = shadeHex(roof, -24);
          for (let sx = -4; sx < w + 4; sx += 12) ctx.fillRect(x + sx, y + 22, 6, 4);
          ctx.fillStyle = "#dbeafc"; ctx.fillRect(x - 8, y + 12, w + 16, 6); ctx.fillRect(x + 4, y + 2, w - 8, 5);
          ctx.fillStyle = "#f7fbff"; ctx.fillRect(x - 6, y + 11, w + 12, 3); ctx.fillRect(x + 6, y + 1, w - 12, 3);
          ctx.fillStyle = "#a8e6ff";
          for (let ix = -2; ix < w + 2; ix += 14) ctx.fillRect(x + ix, y + 27, 2, 4 + ((ix + Math.floor(t)) % 4));
          if (Math.random() < 0.05) smoke.push({ x: x + w - 22, y: y - 18, vy: -0.45, s: 5, life: 1 });
        }}));

        list.push({ y: CASTLE.y + CASTLE.h, draw: () => {
          const { x, y, w, h } = CASTLE;
          ctx.fillStyle = "rgba(18,36,72,0.34)"; ctx.fillRect(x - 12, y + h - 4, w + 24, 16);
          // Outlined twin towers & spires
          [[x, 54], [x + w - 54, 54]].forEach(([tx, tw]) => {
            ctx.fillStyle = INK; ctx.fillRect(tx - 1, y + 24, tw + 2, h - 24);
            ctx.fillStyle = "#4b84bd"; ctx.fillRect(tx, y + 26, tw, h - 26);
            ctx.fillStyle = "#8bc8fa"; ctx.fillRect(tx + 5, y + 26, 14, h - 26);
            ctx.fillStyle = "#2d5c8f"; ctx.fillRect(tx + tw - 12, y + 26, 12, h - 26);
            ctx.fillStyle = "#e6f5ff"; for (let b = 0; b < tw; b += 14) ctx.fillRect(tx + b, y + 14, 9, 13);
            ctx.fillStyle = "#3f72a8"; ctx.fillRect(tx + 12, y - 14, 30, 30);
            ctx.fillStyle = "#c9ebff"; ctx.fillRect(tx + 23, y - 40, 8, 28);
            ctx.fillStyle = "#ffd84a"; ctx.fillRect(tx + 27, y - 38, 16, 7 + Math.round(Math.sin(t * 4) * 1));
          });
          // Main faceted keep
          ctx.fillStyle = INK; ctx.fillRect(x + 45, y + 2, w - 90, h - 2);
          ctx.fillStyle = "#457ab3"; ctx.fillRect(x + 46, y + 4, w - 92, h - 4);
          ctx.fillStyle = "#76b4eb"; ctx.fillRect(x + 60, y + 4, 42, h - 4);
          ctx.fillStyle = "#2e5c91"; ctx.fillRect(x + w - 76, y + 4, 30, h - 4);
          // Masonry lines
          ctx.fillStyle = "rgba(18,36,72,0.22)";
          for (let my = y + 20; my < y + h; my += 16) ctx.fillRect(x + 46, my, w - 92, 2);
          // Battlements & Grand spire
          ctx.fillStyle = "#eaf6ff"; for (let b = 48; b < w - 50; b += 16) ctx.fillRect(x + b, y - 8, 10, 12);
          ctx.fillStyle = "#72b5eb"; ctx.fillRect(x + 114, y - 50, 52, 46);
          ctx.fillStyle = "#bce6ff"; ctx.fillRect(x + 126, y - 86, 28, 38);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 136, y - 112, 8, 28);
          // Glowing cyan gate portal
          ctx.fillStyle = "#0e2042"; ctx.fillRect(x + 112, y + h - 66, 56, 66);
          ctx.fillStyle = "#72e8ff"; ctx.fillRect(x + 116, y + h - 62, 48, 6); ctx.fillRect(x + 116, y + h - 62, 6, 62); ctx.fillRect(x + 158, y + h - 62, 6, 62);
          ctx.fillStyle = "rgba(114,232,255,0.22)"; ctx.fillRect(x + 122, y + h - 56, 36, 56);
          // Stained-glass arched windows
          [[76, 52], [184, 52], [130, 42]].forEach(([wx, wy]) => {
            ctx.fillStyle = INK; ctx.fillRect(x + wx - 1, y + wy - 1, 22, 32);
            ctx.fillStyle = Math.sin(t * 2 + wx) > 0 ? "#a8f2ff" : "#ffe89e";
            ctx.fillRect(x + wx, y + wy, 20, 30);
            ctx.fillStyle = "#ffffff"; ctx.fillRect(x + wx + 3, y + wy + 3, 5, 10);
          });
        }});

        TOWERS.forEach(tw => list.push({ y: tw.y + tw.h, draw: () => {
          ctx.fillStyle = "rgba(12,18,40,0.4)"; ctx.fillRect(tw.x - 4, tw.y + tw.h - 4, tw.w + 8, 12);
          ctx.fillStyle = INK; ctx.fillRect(tw.x - 1, tw.y - 1, tw.w + 2, tw.h + 2);
          ctx.fillStyle = "#161f42"; ctx.fillRect(tw.x, tw.y, tw.w, tw.h);
          ctx.fillStyle = "#222f5e"; ctx.fillRect(tw.x + 2, tw.y + 2, Math.floor(tw.w * 0.35), tw.h - 4);
          // Neon edge strips
          ctx.fillStyle = tw.acc; ctx.fillRect(tw.x, tw.y, tw.w, 4); ctx.fillRect(tw.x, tw.y, 4, tw.h); ctx.fillRect(tw.x + tw.w - 3, tw.y, 3, tw.h);
          for (let wy = tw.y + 14; wy < tw.y + tw.h - 14; wy += 16) {
            for (let wx = tw.x + 11; wx < tw.x + tw.w - 13; wx += 14) {
              const lit = ((wx + wy + Math.floor(t * 0.5)) % 4 === 0);
              ctx.fillStyle = lit ? tw.acc : ((wx * wy) % 5 === 0 ? "#ffd866" : "#273561");
              ctx.fillRect(wx, wy, 8, 9);
              if (lit) { ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fillRect(wx, wy, 4, 3); }
            }
          }
        }}));

        STALLS.forEach(st => list.push({ y: st.y + st.h, draw: () => {
          ctx.fillStyle = "rgba(18,24,43,0.28)"; ctx.fillRect(st.x - 4, st.y + st.h - 2, st.w + 8, 8);
          ctx.fillStyle = INK; ctx.fillRect(st.x - 1, st.y + 23, st.w + 2, 26);
          ctx.fillStyle = "#6e462f"; ctx.fillRect(st.x, st.y + 24, st.w, 24);
          ctx.fillStyle = "#8a5a3d"; ctx.fillRect(st.x, st.y + 24, st.w, 5);
          ctx.fillStyle = INK; ctx.fillRect(st.x - 3, st.y - 2, st.w + 6, 22);
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 2 === 0 ? st.c1 : st.c2;
            ctx.fillRect(st.x - 2 + i * 16, st.y, 16, 18);
            ctx.fillStyle = "rgba(255,255,255,0.2)"; ctx.fillRect(st.x - 2 + i * 16, st.y, 16, 4);
          }
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(st.x - 2, st.y - 3, st.w + 4, 4);
          ctx.font = "bold 8px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff6dc";
          ctx.fillText(st.label, st.x + st.w / 2, st.y + 40);
        }}));

        list.push({ y: GIANT_TREE.y + 18, draw: () => {
          const cx = GIANT_TREE.x, cy = GIANT_TREE.y;
          ctx.fillStyle = "rgba(18,24,43,0.36)"; ctx.fillRect(cx - 88, cy - 4, 176, 24);
          ctx.fillStyle = INK; ctx.fillRect(cx - 19, cy - 17, 38, 34);
          ctx.fillStyle = "#5c341f"; ctx.fillRect(cx - 18, cy - 16, 36, 32);
          ctx.fillStyle = "#7a492e"; ctx.fillRect(cx - 18, cy - 16, 10, 32);
          const tiers = [[80,45],[66,42],[50,40],[32,36]];
          let y = cy - 42;
          tiers.forEach(([hw, hh], ti) => {
            ctx.fillStyle = INK; ctx.fillRect(cx - hw - 2, y - 2, hw * 2 + 4, hh + 4);
            ctx.fillStyle = "#12422e"; ctx.fillRect(cx - hw, y, hw * 2, hh);
            ctx.fillStyle = "#1f7350"; ctx.fillRect(cx - hw + 6, y + 2, hw * 2 - 12, hh - 8);
            ctx.fillStyle = "#31996e"; ctx.fillRect(cx - hw + 14, y + 3, hw - 8, Math.round(hh * 0.55));
            // Dithered snow clusters
            ctx.fillStyle = "#e6f2fc";
            for (let sx = -hw + 2; sx < hw - 6; sx += 12) ctx.fillRect(cx + sx, y + hh - 5, 8, 5);
            // Draped golden tinsel & glossy ornaments
            const bCols = ["#ff5e6c","#ffd84a","#72e8ff","#ea80fc","#4ef28f","#ffffff"];
            for (let bx = -hw + 12; bx <= hw - 12; bx += 16) {
              const by = y + Math.round(hh * 0.52 + Math.sin(bx * 0.11) * 7);
              ctx.fillStyle = "#f2c464"; ctx.fillRect(cx + bx - 6, by + 2, 12, 2);
              const col = bCols[Math.abs(Math.floor(t * 2.5 + bx + ti)) % bCols.length];
              ctx.fillStyle = INK; ctx.fillRect(cx + bx - 4, by - 4, 8, 8);
              ctx.fillStyle = col; ctx.fillRect(cx + bx - 3, by - 3, 6, 6);
              ctx.fillStyle = "#fff"; ctx.fillRect(cx + bx - 2, by - 2, 2, 2);
            }
            y -= hh - 10;
          });
          // Radiant pixel star bloom
          ctx.fillStyle = "rgba(255,224,102,0.18)"; ctx.fillRect(cx - 38, y - 30, 76, 76);
          ctx.fillStyle = "rgba(255,235,150,0.28)"; ctx.fillRect(cx - 24, y - 18, 48, 52);
          ctx.fillStyle = INK; ctx.fillRect(cx - 8, y - 12, 16, 36); ctx.fillRect(cx - 18, y - 2, 36, 16);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(cx - 6, y - 10, 12, 32); ctx.fillRect(cx - 16, y, 32, 12);
          ctx.fillStyle = "#fff8cc"; ctx.fillRect(cx - 4, y - 4, 8, 20); ctx.fillRect(cx - 10, y + 2, 20, 8);
          // Outlined wrapped gifts
          [[-52,6,22,18,"#d94350","#ffd84a"],[-26,10,18,14,"#3a7bd5","#fff"],[12,8,24,16,"#2b9e63","#ff5e6c"],[40,6,20,18,"#9c4dcc","#ffd84a"]].forEach(([gx, gy, gw, gh, c1, c2]) => {
            ctx.fillStyle = INK; ctx.fillRect(cx + gx - 1, cy + gy - 1, gw + 2, gh + 2);
            ctx.fillStyle = c1; ctx.fillRect(cx + gx, cy + gy, gw, gh);
            ctx.fillStyle = c2; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 2, cy + gy, 4, gh); ctx.fillRect(cx + gx, cy + gy + Math.floor(gh / 2) - 2, gw, 4);
            ctx.fillStyle = "#fff"; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 3, cy + gy - 3, 6, 3);
          });
        }});

        list.push({ y: CAMPFIRE.y + 8, draw: () => {
          const { x: fx, y: fy } = CAMPFIRE;
          ctx.fillStyle = "rgba(255,140,50,0.16)"; ctx.fillRect(fx - 54, fy - 38, 108, 72);
          ctx.fillStyle = "rgba(255,180,70,0.24)"; ctx.fillRect(fx - 34, fy - 22, 68, 44);
          ctx.fillStyle = INK; ctx.fillRect(fx - 21, fy - 11, 42, 20);
          ctx.fillStyle = "#6d7fa3"; ctx.fillRect(fx - 20, fy - 10, 40, 18);
          ctx.fillStyle = "#8ca0c4"; ctx.fillRect(fx - 18, fy - 9, 10, 5); ctx.fillRect(fx + 6, fy - 8, 10, 5);
          ctx.fillStyle = "#4d2c1b"; ctx.fillRect(fx - 12, fy - 4, 24, 6);
          const fh = 16 + Math.round(Math.sin(t * 15) * 4);
          ctx.fillStyle = "#ff6d24"; ctx.fillRect(fx - 9, fy - fh, 18, fh);
          ctx.fillStyle = "#ffb830"; ctx.fillRect(fx - 6, fy - fh + 3, 12, fh - 3);
          ctx.fillStyle = "#fff2a6"; ctx.fillRect(fx - 3, fy - fh + 7, 6, fh - 7);
          if (Math.random() < 0.28) embers.push({ x: fx + (Math.random() - 0.5) * 14, y: fy - fh, vy: -0.7 - Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.5, life: 1 });
        }});

        SNOWMEN.forEach(s => list.push({ y: s.y, draw: () => {
          ctx.fillStyle = "rgba(18,24,43,0.25)"; ctx.fillRect(s.x - 11, s.y - 2, 22, 6);
          ctx.fillStyle = INK; ctx.fillRect(s.x - 10, s.y - 17, 20, 18); ctx.fillRect(s.x - 7, s.y - 29, 14, 13);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(s.x - 9, s.y - 16, 18, 16); ctx.fillRect(s.x - 6, s.y - 28, 12, 12);
          ctx.fillStyle = "#c8ddf5"; ctx.fillRect(s.x + 5, s.y - 16, 4, 16);
          ctx.fillStyle = "#d94350"; ctx.fillRect(s.x - 7, s.y - 17, 14, 3); ctx.fillRect(s.x + 3, s.y - 14, 3, 7);
          ctx.fillStyle = "#f29435"; ctx.fillRect(s.x + 1, s.y - 23, 6, 2);
          ctx.fillStyle = INK; ctx.fillRect(s.x - 8, s.y - 31, 16, 3); ctx.fillRect(s.x - 6, s.y - 39, 12, 9);
          ctx.fillStyle = "#262b40"; ctx.fillRect(s.x - 5, s.y - 38, 10, 8);
          ctx.fillStyle = "#d94350"; ctx.fillRect(s.x - 5, s.y - 33, 10, 2);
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

        // Blit ultra-detailed pre-baked pixel terrain!
        if (terrain && ctx.drawImage) {
          ctx.drawImage(terrain, Math.round(camX), Math.round(camY), VIEW_W, VIEW_H, Math.round(camX), Math.round(camY), VIEW_W, VIEW_H);
        } else {
          ctx.fillStyle = "#b8cbe6"; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }

        // Animated shimmering highlights on frozen lakes
        LAKES.forEach(l => {
          ctx.fillStyle = "rgba(255,255,255,0.28)";
          const sx = Math.round(l.x + 30 + Math.sin(t * 1.4) * 14);
          ctx.fillRect(sx, l.y + 44, 34, 4);
        });

        // Footprints
        for (let i = footprints.length - 1; i >= 0; i--) {
          const fp = footprints[i]; fp.life -= 0.009;
          if (fp.life <= 0) { footprints.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(92,118,160,${fp.life * 0.55})`;
          ctx.fillRect(Math.round(fp.x - 4), Math.round(fp.y - 2), 3, 2);
          ctx.fillRect(Math.round(fp.x + 2), Math.round(fp.y - 1), 3, 2);
        }

        // Detailed Victorian-style pixel streetlamps
        LAMPS.forEach(([lx, ly]) => {
          ctx.fillStyle = INK; ctx.fillRect(lx - 3, ly - 38, 6, 38);
          ctx.fillStyle = "#2b3654"; ctx.fillRect(lx - 2, ly - 37, 4, 36);
          ctx.fillStyle = "rgba(255,220,110,0.2)"; ctx.fillRect(lx - 20, ly - 52, 40, 32);
          ctx.fillStyle = "#ffe87a"; ctx.fillRect(lx - 5, ly - 44, 10, 8);
          ctx.fillStyle = "#fff8cc"; ctx.fillRect(lx - 3, ly - 42, 6, 4);
          ctx.fillStyle = INK; ctx.fillRect(lx - 6, ly - 46, 12, 2);
        });

        const chars = [
          ...npcs,
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ];
        drawWorldObjects(t, chars);

        // Chimney smoke & campfire embers
        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i]; s.y += s.vy; s.x += Math.sin(t + i) * 0.12; s.s += 0.08; s.life -= 0.015;
          if (s.life <= 0) { smoke.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(225,235,250,${s.life * 0.55})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.s), Math.round(s.s));
        }
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i]; e.y += e.vy; e.x += e.vx; e.life -= 0.024;
          if (e.life <= 0) { embers.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(255,216,74,${e.life})`;
          ctx.fillRect(Math.round(e.x), Math.round(e.y), 3, 3);
        }

        ctx.restore();

        // Cozy atmospheric screen-space snow + subtle twilight tint
        snow.forEach(s => {
          s.y += s.vy; s.x += s.vx;
          if (s.y > VIEW_H) { s.y = -4; s.x = Math.random() * VIEW_W; }
          if (s.x < 0) s.x = VIEW_W; if (s.x > VIEW_W) s.x = 0;
          ctx.fillStyle = "rgba(255,255,255,0.85)";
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
