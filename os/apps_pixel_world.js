/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (Pure Code 16-bit Masterpiece!)
   • 100% чистый код пиксель-арт (без чужих картинок) — единая палитра,
     Bayer 4×4 дизеринг, контур #10162b, объёмное затенение и тёплый свет!
   • 100% ТОЧНЫЕ хитбоксы (каждый коллайдер строится из тех же координат, что и спрайт):
     нельзя пройти сквозь стены, ёлку, замок, пруд с утками, ларьки, костёр и стволы!
   • 6 продуманных районов 1920×1280:
     - Центральная площадь с мозаикой, 5-ярусной ёлкой и Дедом Морозом
     - Северный городок (4 домика: поленницы, наличники, венки, дым, почтовые ящики)
     - Ледяной замок и огороженный каток (ускорение ×1.35 на льду!)
     - Зимняя ярмарка (4 тематических ларька с товарами + костёр с искрами и скамейками)
     - Квартал фонариков (арки с качающимися светящимися фонариками + 3 башни)
     - Снежный парк (пруд с плавающими уточками и кругами на воде, снеговики, тропинки)
   • Режим FULLSCREEN (⛶ Полный экран) + честная 1:1 мини-карта и большая карта
   • 10 детальных скинов + полная HEX-палитра + постоянный чат + MQTT онлайн
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const STORE_NICK = "pixel_ny_world_nick_v1";
  const STORE_COL = "pixel_ny_world_col_v1";
  const STORE_HAT = "pixel_ny_world_hat_v1";
  const STORE_CHAT = "pixel_ny_world_chat_v1";
  const STORE_ORANGES = "pixel_ny_world_mandarins_v1";
  const TOPIC = "pixel-ny-2027/pixel-world/v1";

  const WORLD_W = 1920, WORLD_H = 1280;
  const VIEW_W = 680, VIEW_H = 400;
  const PLAYER_HW = 8, PLAYER_HH = 5;
  const INK = "#10162b";

  // Unified Celeste / Stardew twilight winter palette
  const PAL = {
    snowDark: "#9eb4d4",
    snowMid:  "#c0d3eb",
    snowLit:  "#dfeafa",
    snowTop:  "#f5faff",
    mortar:   "#3c4d6e",
    stone:    ["#576c91", "#687ea6", "#7a91ba", "#8da4cc"],
    woodDark: "#3b2014",
    woodMid:  "#5e3621",
    woodLit:  "#804d31",
    woodHi:   "#a36846",
    pine0:    "#0d3323",
    pine1:    "#154d36",
    pine2:    "#206e4d",
    pine3:    "#309468",
    pine4:    "#4cb888",
    ice0:     "#2b5d91",
    ice1:     "#4684bf",
    ice2:     "#6daee3",
    ice3:     "#9cd2fa",
    ice4:     "#e0f3ff"
  };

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

  // Single source of truth for rendering, minimap, teleports & EXACT hitboxes!
  const DISTRICTS = [
    { id: "plaza",    label: "🎄 Площадь",   x: 960,  y: 745 },
    { id: "town",     label: "🏘 Городок",   x: 420,  y: 430 },
    { id: "castle",   label: "🏰 Замок",     x: 1500, y: 405 },
    { id: "rink",     label: "⛸ Каток",     x: 1470, y: 550 },
    { id: "fair",     label: "🎪 Ярмарка",   x: 960,  y: 1005 },
    { id: "lanterns", label: "🏮 Фонарики",  x: 1560, y: 920 },
    { id: "park",     label: "🦆 Парк",      x: 330,  y: 770 }
  ];

  const ROADS = [
    { x: 160,  y: 612, w: 1600, h: 66 },  // Main East-West avenue
    { x: 927,  y: 250, w: 66,   h: 920 }, // Main North-South avenue
    { x: 388,  y: 300, w: 64,   h: 340 }, // North town street
    { x: 1468, y: 340, w: 64,   h: 300 }, // Castle avenue
    { x: 760,  y: 480, w: 400,  h: 310 }, // Central Plaza square
    { x: 1480, y: 678, w: 58,   h: 340 }, // Lantern district promenade
    { x: 298,  y: 678, w: 58,   h: 140 }  // Park entrance path
  ];

  // Skating rink (walkable + x1.35 speed) vs Duck pond (solid water!)
  const ICE_RINK = { x: 1320, y: 458, w: 300, h: 128 };
  const DUCK_POND = { x: 190, y: 830, w: 250, h: 150 };

  // 4 Log cabins (foundation hitbox matches exact rendered wall!)
  const HOUSES = [
    { x: 196, y: 190, w: 124, h: 86, roof: "#a82d42", wall: "#6e432b", trim: "#f5e3c2", chimney: true, wood: "left" },
    { x: 358, y: 146, w: 124, h: 86, roof: "#246e54", wall: "#613a25", trim: "#f5e9cb", chimney: true, wood: "right" },
    { x: 526, y: 190, w: 124, h: 86, roof: "#2e5e96", wall: "#70452e", trim: "#e6f0ff", chimney: true, wood: "left" },
    { x: 196, y: 382, w: 124, h: 86, roof: "#944a2a", wall: "#633e2a", trim: "#f7e3c8", chimney: true, wood: "right" }
  ];

  const CASTLE = { x: 1360, y: 132, w: 280, h: 198 };

  const TOWERS = [
    { x: 1648, y: 695, w: 82, h: 122, acc: "#ea80fc" },
    { x: 1690, y: 868, w: 88, h: 136, acc: "#72e8ff" },
    { x: 1580, y: 970, w: 86, h: 118, acc: "#4ef28f" }
  ];

  const LANTERN_ARCHES = [
    { x: 1474, y: 740, w: 72 },
    { x: 1474, y: 900, w: 72 }
  ];

  const STALLS = [
    { x: 676,  y: 924, w: 102, h: 58, c1: "#d94358", c2: "#fff6dc", label: "МАНДАРИНЫ", kind: "oranges" },
    { x: 800,  y: 924, w: 102, h: 58, c1: "#25875a", c2: "#ffd84a", label: "ПОДАРКИ",   kind: "gifts" },
    { x: 1018, y: 924, w: 102, h: 58, c1: "#3576cc", c2: "#eef6ff", label: "КАКАО",     kind: "cocoa" },
    { x: 1142, y: 924, w: 102, h: 58, c1: "#7d3699", c2: "#ffd84a", label: "ИГРУШКИ",   kind: "toys" }
  ];

  const CAMPFIRE = { x: 960, y: 1086 };
  const GIANT_TREE = { x: 960, y: 608 };
  const SNOWMEN = [{ x: 256, y: 752 }, { x: 486, y: 822 }, { x: 1185, y: 468 }, { x: 1405, y: 885 }];
  const BENCHES = [[806, 560], [1076, 560], [806, 728], [1076, 728], [886, 1076], [1000, 1076], [280, 1004]];

  const LAMPS = [
    [776, 496],[1144, 496],[776, 774],[1144, 774],
    [376, 415],[464, 415],[376, 588],
    [1456, 388],[1544, 388],[1646, 588],
    [912, 898],[1008, 898],[646, 1006],[1274, 1006],
    [1464, 795],[1554, 795],[260, 795]
  ];

  const PINES = [
    // Park (west)
    { x: 138, y: 716, sc: 1.05, lit: true },
    { x: 146, y: 834, sc: 0.92, lit: false },
    { x: 144, y: 960, sc: 1.1,  lit: true },
    { x: 500, y: 720, sc: 0.95, lit: true },
    { x: 582, y: 810, sc: 1.12, lit: false },
    { x: 656, y: 734, sc: 0.88, lit: true },
    { x: 482, y: 944, sc: 1.02, lit: false },
    // North meadows
    { x: 732, y: 206, sc: 1.12, lit: false },
    { x: 806, y: 274, sc: 0.92, lit: true },
    { x: 1116, y: 214, sc: 1.06, lit: false },
    { x: 1204, y: 280, sc: 0.95, lit: true },
    // East / South meadows
    { x: 1732, y: 318, sc: 1.08, lit: true },
    { x: 1796, y: 520, sc: 0.96, lit: false },
    { x: 224, y: 1118, sc: 1.08, lit: false },
    { x: 386, y: 1094, sc: 0.96, lit: true },
    { x: 552, y: 1126, sc: 1.1,  lit: false },
    { x: 1364, y: 1106, sc: 1.05, lit: true },
    { x: 1484, y: 1138, sc: 0.94, lit: false },
    // Clean forest border inside perimeter
    ...Array.from({ length: 21 }, (_, i) => ({ x: 82 + i * 88, y: 74, sc: 0.95 + (i % 3) * 0.08, lit: i % 5 === 0 })),
    ...Array.from({ length: 21 }, (_, i) => ({ x: 82 + i * 88, y: 1236, sc: 0.95 + (i % 2) * 0.1, lit: i % 4 === 0 })),
    ...Array.from({ length: 12 }, (_, i) => ({ x: 64, y: 152 + i * 94, sc: 0.95, lit: false })),
    ...Array.from({ length: 12 }, (_, i) => ({ x: 1856, y: 152 + i * 94, sc: 0.95, lit: false }))
  ];

  // EVERY SINGLE collider is derived EXACTLY from its visual ground base rectangle!
  function buildColliders() {
    const cs = [];
    // Houses: exact rendered wall footprint (y+30 .. y+h)
    HOUSES.forEach(h => cs.push({ x: h.x, y: h.y + 30, w: h.w, h: h.h - 30 }));
    // Castle: exact base footprint (y+44 .. y+h)
    cs.push({ x: CASTLE.x + 2, y: CASTLE.y + 44, w: CASTLE.w - 4, h: CASTLE.h - 44 });
    // Neon towers: exact lower wall footprint
    TOWERS.forEach(t => cs.push({ x: t.x, y: t.y + t.h - 48, w: t.w, h: 48 }));
    // Market stalls: exact counter base
    STALLS.forEach(s => cs.push({ x: s.x, y: s.y + 22, w: s.w, h: s.h - 22 }));
    // Giant Christmas tree: exact trunk + gifts ring
    cs.push({ x: GIANT_TREE.x - 56, y: GIANT_TREE.y - 22, w: 112, h: 44 });
    // Campfire stone ring
    cs.push({ x: CAMPFIRE.x - 22, y: CAMPFIRE.y - 12, w: 44, h: 24 });
    // Duck pond water (solid!)
    cs.push({ x: DUCK_POND.x + 6, y: DUCK_POND.y + 6, w: DUCK_POND.w - 12, h: DUCK_POND.h - 12 });
    // Snowmen exact bases
    SNOWMEN.forEach(s => cs.push({ x: s.x - 10, y: s.y - 12, w: 20, h: 12 }));
    // Benches
    BENCHES.forEach(([bx, by]) => cs.push({ x: bx, y: by + 2, w: 36, h: 12 }));
    // Pine trunks (exact trunk width * scale!)
    PINES.forEach(p => {
      const tw = Math.round(12 * p.sc);
      cs.push({ x: p.x - Math.floor(tw / 2), y: p.y - 10, w: tw, h: 10 });
    });
    // Lantern arch pillars
    LANTERN_ARCHES.forEach(a => {
      cs.push({ x: a.x - 6, y: a.y - 10, w: 12, h: 12 });
      cs.push({ x: a.x + a.w - 6, y: a.y - 10, w: 12, h: 12 });
    });
    // Lamp post bases
    LAMPS.forEach(([lx, ly]) => cs.push({ x: lx - 4, y: ly - 6, w: 8, h: 7 }));
    return cs;
  }
  const COLLIDERS = buildColliders();

  function hitsAny(px, py) {
    // Exact wooden fence rim boundary!
    if (px < 94 || px > WORLD_W - 94 || py < 104 || py > WORLD_H - 68) return true;
    const l = px - PLAYER_HW, r = px + PLAYER_HW;
    const t = py - PLAYER_HH, b = py + 2;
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
    for (let rad = 18; rad <= 260; rad += 18) {
      for (let a = 0; a < 12; a++) {
        const nx = Math.round(x + Math.cos(a * Math.PI / 6) * rad);
        const ny = Math.round(y + Math.sin(a * Math.PI / 6) * rad);
        if (!hitsAny(nx, ny)) return { x: nx, y: ny };
      }
    }
    return { x: 960, y: 745 };
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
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

  // Ordered Bayer 4x4 dithering matrix for authentic 16-bit gradients!
  const BAYER = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];

  // Pre-bake ultra-crisp 1920x1280 terrain canvas ONCE (60 FPS every frame!)
  function bakeTerrain() {
    const tc = document.createElement("canvas");
    tc.width = WORLD_W; tc.height = WORLD_H;
    const g = tc.getContext("2d");
    if (!g || !g.fillRect) return null;
    const rnd = makeRng(20271231);

    // 1. Twilight layered snowfield with Bayer dither bands
    for (let y = 0; y < WORLD_H; y += 8) {
      const f = y / WORLD_H;
      for (let x = 0; x < WORLD_W; x += 8) {
        const wave = Math.sin(x * 0.008) * 0.08 + Math.cos(y * 0.011) * 0.07;
        const b = BAYER[((y >> 3) & 3) * 4 + ((x >> 3) & 3)] / 16;
        const v = f * 0.55 + wave + 0.22;
        g.fillStyle = v + b * 0.22 > 0.65 ? PAL.snowDark : v + b * 0.2 > 0.42 ? PAL.snowMid : PAL.snowLit;
        g.fillRect(x, y, 8, 8);
      }
    }

    // 2. Soft contoured snowdrifts with top highlight & shadow lip
    for (let i = 0; i < 320; i++) {
      const dx = Math.round(rnd() * WORLD_W), dy = Math.round(rnd() * WORLD_H);
      const dw = 34 + Math.round(rnd() * 82), dh = 10 + Math.round(rnd() * 18);
      g.fillStyle = "#95accf"; g.fillRect(dx + 2, dy + 3, dw, dh);
      g.fillStyle = PAL.snowLit; g.fillRect(dx, dy, dw, dh);
      g.fillStyle = PAL.snowTop; g.fillRect(dx + 6, dy, Math.max(8, dw - 12), 4);
    }

    // 3. Subtle sparkles & winter twigs
    for (let i = 0; i < 1400; i++) {
      const sx = Math.round(rnd() * WORLD_W), sy = Math.round(rnd() * WORLD_H);
      const r = rnd();
      g.fillStyle = r > 0.68 ? "#ffffff" : r > 0.35 ? "#95aed1" : "#7c94b8";
      g.fillRect(sx, sy, r > 0.88 ? 3 : 2, 2);
    }

    // 4. Detailed cobblestone roads with stone curb, bevels & snow encroachment
    ROADS.forEach(r => {
      g.fillStyle = "#7a8fb0"; g.fillRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
      g.fillStyle = PAL.mortar; g.fillRect(r.x, r.y, r.w, r.h);
      for (let by = r.y + 2; by < r.y + r.h - 2; by += 10) {
        const off = (((by - r.y) / 10) | 0) % 2 === 0 ? 0 : 8;
        for (let bx = r.x + 2; bx < r.x + r.w - 4; bx += 16) {
          const sx = bx + off;
          if (sx + 13 > r.x + r.w - 2) continue;
          g.fillStyle = PAL.stone[Math.floor(rnd() * PAL.stone.length)];
          g.fillRect(sx, by, 13, 8);
          g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(sx, by, 12, 2);
          g.fillStyle = "rgba(16,22,43,0.28)"; g.fillRect(sx, by + 7, 13, 1);
        }
      }
      // Snow tufts spilling over road edges
      g.fillStyle = PAL.snowLit;
      for (let sx = r.x; sx < r.x + r.w; sx += 18) {
        if (rnd() > 0.38) g.fillRect(sx, r.y - 3, 9 + Math.round(rnd() * 8), 5);
        if (rnd() > 0.38) g.fillRect(sx, r.y + r.h - 2, 9 + Math.round(rnd() * 8), 5);
      }
    });

    // 5. Ornate Central Plaza Mosaic Compass (golden brass inlay!)
    g.strokeStyle = "#f2c464"; g.lineWidth = 3;
    g.strokeRect(776, 496, 368, 278);
    g.fillStyle = "rgba(242,196,100,0.14)";
    g.fillRect(850, 528, 220, 214);
    g.strokeStyle = "rgba(255,232,140,0.45)"; g.lineWidth = 2;
    g.strokeRect(850, 528, 220, 214);
    // Corner diamond inlays
    [[792,512],[1124,512],[792,756],[1124,756]].forEach(([dx, dy]) => {
      g.fillStyle = "#ffd866"; g.fillRect(dx - 4, dy - 4, 8, 8);
      g.fillStyle = "#fff8d6"; g.fillRect(dx - 2, dy - 2, 4, 4);
    });

    // 6. Skating Rink (top-right) & Duck Pond (bottom-left)
    const drawLake = (l, fenced) => {
      g.fillStyle = PAL.snowTop; g.fillRect(l.x - 10, l.y - 10, l.w + 20, l.h + 20);
      g.fillStyle = "#88a4cc"; g.fillRect(l.x - 4, l.y - 4, l.w + 8, l.h + 8);
      g.fillStyle = PAL.ice0; g.fillRect(l.x, l.y, l.w, l.h);
      g.fillStyle = PAL.ice1; g.fillRect(l.x + 8, l.y + 8, l.w - 16, l.h - 16);
      g.fillStyle = PAL.ice2; g.fillRect(l.x + 22, l.y + 20, l.w - 44, l.h - 40);
      // Cracks & diagonal sheen
      g.fillStyle = "rgba(235,248,255,0.45)";
      for (let i = 0; i < 6; i++) {
        const cx = l.x + 28 + Math.round(rnd() * (l.w - 76));
        const cy = l.y + 22 + Math.round(rnd() * (l.h - 48));
        g.fillRect(cx, cy, 20, 2); g.fillRect(cx + 16, cy + 2, 10, 2); g.fillRect(cx + 6, cy - 5, 2, 5);
      }
      g.fillStyle = "rgba(255,255,255,0.22)";
      for (let i = 0; i < l.w - 48; i += 48) {
        g.fillRect(l.x + 20 + i, l.y + 14, 18, 6);
        g.fillRect(l.x + 12 + i, l.y + 22, 14, 5);
      }
      if (fenced) {
        g.strokeStyle = PAL.woodMid; g.lineWidth = 3;
        g.strokeRect(l.x - 6, l.y - 6, l.w + 12, l.h + 12);
        // Open entrance gap on bottom of skating rink
        g.fillStyle = PAL.snowTop; g.fillRect(l.x + l.w / 2 - 28, l.y + l.h + 2, 56, 10);
      }
    };
    drawLake(ICE_RINK, true);
    drawLake(DUCK_POND, false);

    // 7. Stepping stones leading to duck pond bench
    [[310, 795],[322, 812],[300, 822],[288, 995],[312, 1002]].forEach(([sx, sy]) => {
      g.fillStyle = INK; g.fillRect(sx - 9, sy - 5, 18, 10);
      g.fillStyle = PAL.stone[1]; g.fillRect(sx - 8, sy - 4, 16, 8);
      g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(sx - 7, sy - 3, 12, 2);
    });

    // 8. Snow-capped perimeter wooden log fence
    const fx1 = 86, fy1 = 94, fx2 = WORLD_W - 86, fy2 = WORLD_H - 60;
    g.fillStyle = PAL.woodDark;
    g.fillRect(fx1, fy1, fx2 - fx1, 4); g.fillRect(fx1, fy1 + 9, fx2 - fx1, 4);
    g.fillRect(fx1, fy2, fx2 - fx1, 4); g.fillRect(fx1, fy2 + 9, fx2 - fx1, 4);
    g.fillRect(fx1, fy1, 4, fy2 - fy1 + 12); g.fillRect(fx2 - 4, fy1, 4, fy2 - fy1 + 12);
    for (let x = fx1; x <= fx2; x += 32) {
      [fy1 - 3, fy2 - 3].forEach(y => {
        g.fillStyle = INK; g.fillRect(x - 1, y - 1, 9, 20);
        g.fillStyle = PAL.woodMid; g.fillRect(x, y, 7, 18);
        g.fillStyle = PAL.woodLit; g.fillRect(x, y, 2, 18);
        g.fillStyle = PAL.snowTop; g.fillRect(x - 1, y - 2, 9, 4);
      });
    }
    for (let y = fy1; y <= fy2; y += 32) {
      [fx1 - 2, fx2 - 5].forEach(x => {
        g.fillStyle = INK; g.fillRect(x - 1, y - 1, 9, 18);
        g.fillStyle = PAL.woodMid; g.fillRect(x, y, 7, 16);
        g.fillStyle = PAL.snowTop; g.fillRect(x - 1, y - 2, 9, 4);
      });
    }

    // 9. Warm golden ground pools under every lamp post!
    LAMPS.forEach(([lx, ly]) => {
      g.fillStyle = "rgba(255,214,102,0.10)"; g.fillRect(lx - 48, ly - 24, 96, 52);
      g.fillStyle = "rgba(255,222,120,0.15)"; g.fillRect(lx - 32, ly - 16, 64, 34);
      g.fillStyle = "rgba(255,236,160,0.20)"; g.fillRect(lx - 18, ly - 8, 36, 18);
    });

    // 10. Holly berry bushes framing paths & houses
    [[744,504],[1176,504],[744,768],[1176,768],[184,274],[332,272],[512,272],[662,272],[646,956],[1274,956],[1438,690],[1568,690]].forEach(([bx, by]) => {
      g.fillStyle = INK; g.fillRect(bx - 12, by - 8, 24, 15);
      g.fillStyle = PAL.pine1; g.fillRect(bx - 11, by - 7, 22, 13);
      g.fillStyle = PAL.pine3; g.fillRect(bx - 9, by - 7, 18, 7);
      g.fillStyle = PAL.snowTop; g.fillRect(bx - 10, by - 8, 12, 3);
      g.fillStyle = "#ff4d5a"; g.fillRect(bx - 5, by, 3, 3); g.fillRect(bx + 3, by - 2, 3, 3);
    });

    // 11. Wooden benches (with exact matching collider)
    BENCHES.forEach(([bx, by]) => {
      g.fillStyle = "rgba(16,22,43,0.3)"; g.fillRect(bx - 1, by + 13, 38, 5);
      g.fillStyle = INK; g.fillRect(bx - 1, by - 1, 38, 15);
      g.fillStyle = PAL.woodDark; g.fillRect(bx, by + 9, 5, 5); g.fillRect(bx + 31, by + 9, 5, 5);
      g.fillStyle = PAL.woodMid; g.fillRect(bx, by, 36, 10);
      g.fillStyle = PAL.woodHi; g.fillRect(bx + 1, by + 1, 34, 3);
      g.fillStyle = PAL.snowTop; g.fillRect(bx, by - 1, 22, 3);
    });

    return tc;
  }

  const MQTT_CDNS = [
    "https://cdn.jsdelivr.net/npm/mqtt@5/dist/mqtt.min.js",
    "https://unpkg.com/mqtt/dist/mqtt.min.js"
  ];
  const MQTT_BROKERS = [
    { name: "InstaBox",  url: "wss://8090-agricreggysn6ms2wes3iy7ize.instabox.tech/mqtt" },
    { name: "EMQX-CN",   url: "wss://broker-cn.emqx.io:8084/mqtt" },
    { name: "EMQX",      url: "wss://broker.emqx.io:8084/mqtt" },
    { name: "Mosquitto", url: "wss://test.mosquitto.org:8081/mqtt" },
    { name: "HiveMQ",    url: "wss://broker.hivemq.com:8884/mqtt" },
    { name: "Dashboard", url: "wss://broker.mqttdashboard.com:8884/mqtt" }
  ];
  let mqttPromise = null;
  function loadMqtt() {
    if (window.mqtt) return Promise.resolve(true);
    if (mqttPromise) return mqttPromise;
    mqttPromise = new Promise((resolve) => {
      const tryIdx = (i) => {
        if (i >= MQTT_CDNS.length) { resolve(false); return; }
        const s = document.createElement("script");
        s.src = MQTT_CDNS[i];
        s.async = true;
        s.onload = () => window.mqtt ? resolve(true) : tryIdx(i + 1);
        s.onerror = () => tryIdx(i + 1);
        document.head.appendChild(s);
      };
      tryIdx(0);
    });
    return mqttPromise;
  }

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "Чистый 16-бит пиксель-арт онлайн-мир: точные хитбоксы, Fullscreen, 6 районов, 1:1 карта, 10 скинов и HEX!",
    w: 840,
    h: 600,
    render(body) {
      let myId = "";
      try {
        myId = sessionStorage.getItem("pixel_ny_world_pid_v1") || "";
        if (!myId) {
          myId = "p_" + Math.random().toString(36).slice(2, 9);
          sessionStorage.setItem("pixel_ny_world_pid_v1", myId);
        }
      } catch {
        myId = "p_" + Math.random().toString(36).slice(2, 9);
      }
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
      let isFS = false;
      let myMsg = "", myMsgUntil = 0;
      let myEmote = "", myEmoteUntil = 0;
      let myFacing = 1;
      let myZ = 0, myVZ = 0;
      let myWalk = 0, lastFoot = 0;
      let insideHouse = null;
      let inX = 340, inY = 290;
      let alive = true;

      const peers = new Map();
      const footprints = [];
      const smoke = [];
      const embers = [];
      const sparks = [];
      const snowballs = [];
      let myOranges = 0;
      try { myOranges = Math.max(0, Number(safeGet(STORE_ORANGES, "0")) || 0); } catch {}
      let lastDirX = 1, lastDirY = 0;
      let lastThrow = 0;
      let activeDlgNpc = null;
      let dlgNodeId = "start";
      let chatFeed = [];
      try { chatFeed = JSON.parse(safeGet(STORE_CHAT, "[]")) || []; } catch { chatFeed = []; }

      // 12 pickable glowing mandarins on verified safe spots across the village!
      const mandarinSpots = [
        [890, 742], [1030, 742], [730, 1005], [852, 1005], [1068, 1005], [1192, 1005],
        [430, 495], [330, 325], [1500, 415], [1470, 560], [1550, 860], [340, 725]
      ];
      const mandarins = mandarinSpots.map(([x, y], i) => {
        const pt = findSafePoint(x, y);
        return { id: i, x: pt.x, y: pt.y, active: true, respawnAt: 0 };
      });

      const npcs = [
        { id: "santa",  x: 855,  y: 662, nick: "Дед Мороз",  col: "#d94350", hat: "santa", msg: "", msgUntil: 0, facing: 1 },
        { id: "simbach",x: 1065, y: 662, nick: "Simbach",    col: "#ffd84a", hat: "crown", msg: "", msgUntil: 0, facing: -1 },
        { id: "elf",    x: 486,  y: 356, nick: "Эльф Тим",   col: "#28a863", hat: "elf",   msg: "", msgUntil: 0, facing: -1 },
        { id: "snow",   x: 1500, y: 365, nick: "Леди Снег",  col: "#72e8ff", hat: "wizard",msg: "", msgUntil: 0, facing: 1 },
        { id: "cyber",  x: 1560, y: 845, nick: "Кибер-2027", col: "#ea80fc", hat: "robot", msg: "", msgUntil: 0, facing: -1 }
      ];

      // Branching RPG dialogues for ALL 5 NPCs (selectable questions & replies!)
      const DIALOGUES = {
        santa: {
          start: {
            text: "Хо-хо-хо! Привет, путник! Добро пожаловать на площадь 2027! О чём поговорим?",
            opts: [
              { label: "🎁 Как получить подарок?", next: "gift" },
              { label: "🍊 Хочешь мандаринку?", action: "giveOrange", next: "thanks" },
              { label: "❄ Можно кидаться снежками?", next: "snow" },
              { label: "Пока!", next: "close" }
            ]
          },
          gift: { text: "Собирай 🍊 мандаринки по всей деревне и общайся с Simbach и друзьями! Главный подарок — уютный 2027 год!", opts: [{ label: "Круто, спасибо!", next: "start" }, { label: "До встречи!", next: "close" }] },
          thanks: { text: "Ого, настоящий спелый мандарин! Спасибо огромное! Держи праздничное благословение и +15 XP! ✨", opts: [{ label: "Всегда пожалуйста!", next: "close" }] },
          snow: { text: "Конечно! Жми Пробел или кнопку ❄ — но только не в мою бороду! Хо-хо-хо!", opts: [{ label: "Не обещаю 😄", next: "close" }, { label: "Назад", next: "start" }] }
        },
        simbach: {
          start: {
            text: "Йо! Я Simbach — создатель этой Pixel Village OS 2027! Как тебе наш мир?",
            opts: [
              { label: "🔥 Мир супер! Что ещё есть?", next: "about" },
              { label: "🍊 Держи мандарин за старания!", action: "giveOrange", next: "thanks" },
              { label: "🎮 Чем тут заняться?", next: "todo" },
              { label: "Увидимся!", next: "close" }
            ]
          },
          about: { text: "В ОС уже 104 приложения, 300 функций, 1000 команд в cmd.exe, Вселенная 1M, QA 2M и даже видео-генератор!", opts: [{ label: "Мощно! Что посоветуешь?", next: "todo" }, { label: "Окей, пойду смотреть!", next: "close" }] },
          todo: { text: "Собери все 12 мандаринок, сгоняй на каток у замка (там ×1.35 скорость!), покидайся снежками (Пробел) и поболтай со всеми NPC!", opts: [{ label: "Принял, погнал!", next: "close" }, { label: "Назад", next: "start" }] },
          thanks: { text: "Опа, лучший! Забираю мандаринку 🍊 и кидаю респект +15 XP! В 2027 году сделаем ещё круче! 🚀", opts: [{ label: "За 2027! 🥂", next: "close" }] }
        },
        elf: {
          start: {
            text: "Привет! Я Эльф Тим, слежу за дымоходами и домиками Северного городка!",
            opts: [
              { label: "🏘 Кто живёт в домиках?", next: "houses" },
              { label: "🍊 Угостить мандарином", action: "giveOrange", next: "thanks" },
              { label: "Пока, Тим!", next: "close" }
            ]
          },
          houses: { text: "Здесь мастера гирлянд, пекари имбирных пряников и дежурные по снегопаду. Заметил, как красиво дымят трубы?", opts: [{ label: "Да, очень уютно!", next: "close" }, { label: "Назад", next: "start" }] },
          thanks: { text: "Ммм, пахнет Новым годом! Спасибо, держи +15 XP! ✨", opts: [{ label: "Пока!", next: "close" }] }
        },
        snow: {
          start: {
            text: "Здравствуй у Ледяного замка! На нашем катке лёд зеркальный.",
            opts: [
              { label: "⛸ Как попасть на каток?", next: "rink" },
              { label: "🎆 Откуда салюты?", next: "fw" },
              { label: "🍊 Подарить мандарин", action: "giveOrange", next: "thanks" },
              { label: "До встречи!", next: "close" }
            ]
          },
          rink: { text: "Просто спустись чуть южнее замка — на льду скорость вырастает на ×1.35! Можно красиво проскользить!", opts: [{ label: "Побежал кататься!", next: "close" }, { label: "Назад", next: "start" }] },
          fw: { text: "Салюты запускаются каждые пару секунд над шпилями замка — в честь наступающего 2027 года!", opts: [{ label: "Очень красиво!", next: "close" }] },
          thanks: { text: "Как тепло на душе даже среди льда! Благодарю, +15 XP! ❄", opts: [{ label: "С праздником!", next: "close" }] }
        },
        cyber: {
          start: {
            text: "СИСТЕМА 2027 ОНЛАЙН! Я Кибер-2027 из квартала фонариков. Что спросишь?",
            opts: [
              { label: "🌐 Как работает онлайн?", next: "net" },
              { label: "🍊 Передать мандарин.exe", action: "giveOrange", next: "thanks" },
              { label: "Завершить сеанс", next: "close" }
            ]
          },
          net: { text: "Мы работаем по WebSocket MQTT с 3 резервными серверами (EMQX, HiveMQ, Mosquitto) — твои шаги, снежки и чат видят все онлайн!", opts: [{ label: "Технологично!", next: "close" }, { label: "Назад", next: "start" }] },
          thanks: { text: "ПРИНЯТО: мандарин.exe! Энергия +100%, бонус +15 XP начислен! 🚀", opts: [{ label: "Удачи!", next: "close" }] }
        }
      };

      const HIT_REACTIONS = [
        "Ой, холодно! ❄",
        "Хэй, снежками? 😄",
        "Меткий бросок!",
        "Бррр, за шиворот попало!"
      ];
      const NPC_PHRASES = [
        "100% чистый код пиксель-арт — каждый пиксель на месте! ✨",
        "Жми «⛶ Экран» для полного экрана игры!",
        "На катке у замка скользишь на ×1.35 быстрее! ⛸",
        "В парке слева плавают пиксельные уточки! 🦆",
        "На Ярмарке горит тёплый костёр с искрами! 🔥"
      ];

      body.innerHTML = `
        <div id="pwRoot" class="pw-root" style="display:flex;flex-direction:column;width:100%;height:100%;background:#0a1024">
          <div class="app-toolbar pw-bar" style="justify-content:space-between;gap:5px;padding:5px 8px">
            <div class="pw-controls" style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <input id="pwNick" class="px-input" style="max-width:106px" maxlength="16" placeholder="Ник" value="${OS.esc(myNick)}" />
              <select id="pwHat" class="px-select" style="max-width:100px" title="10 скинов (клавиша K)">${SKINS.map(s => `<option value="${s.id}" ${s.id === myHat ? "selected" : ""}>${s.label}</option>`).join("")}</select>
              <input id="pwColorPick" type="color" value="${myCol}" title="Палитра HEX (клавиша C — следующий цвет)" style="width:26px;height:26px;border:2px solid #070a17;padding:0;background:none;cursor:pointer;flex-shrink:0" />
              <input id="pwHex" class="px-input" value="${myCol}" maxlength="7" style="max-width:74px;font-family:var(--font-mono);font-size:12px" title="HEX цвет" />
              <div id="pwCols" style="display:flex;gap:2px;flex-shrink:0">${PRESET_COLORS.map(c => `<button type="button" data-c="${c}" title="${c}" style="width:14px;height:14px;background:${c};border:1px solid ${c === myCol ? "#fff" : "#070a17"};cursor:pointer;padding:0"></button>`).join("")}</div>
            </div>
            <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
              <span id="pwStatus" class="fg-e" style="font-size:11px;white-space:nowrap">● Подкл...</span>
              <button type="button" class="px-btn-sm" id="pwReconn" title="Переподключить онлайн (клавиша R)">↻ [R]</button>
            </div>
          </div>

          <div class="mixer-row pw-bar pw-districts" style="padding:3px 8px;background:#111830;border-bottom:2px solid var(--shadow-px);align-items:center">
            ${DISTRICTS.map((d, i) => `<button type="button" class="px-btn-sm pw-tp" data-x="${d.x}" data-y="${d.y}" title="Телепорт (клавиша ${i + 1})">[${i + 1}] ${d.label}</button>`).join("")}
            <button type="button" class="px-btn-sm" id="pwOrangeCnt" title="Собранные мандарины" style="background:#3d2410;color:#ffb84d;font-weight:700">🍊 ${myOranges}</button>
            <button type="button" class="px-btn-sm" id="pwSnowBtn" title="Бросить снежок (клавиша Q)" style="background:#1c3d5e;color:#fff;font-weight:700">❄ [Q]</button>
            <button type="button" class="px-btn-sm" id="pwTalkBtn" title="Взаимодействовать / говорить (клавиша E)" style="background:#2b6b52;color:#fff;font-weight:700">💬 [E]</button>
            <button type="button" class="px-btn-sm" id="pwTurboBtn" title="Бег 2× (Shift или клавиша T)">⚡ [T]</button>
            <button type="button" class="px-btn-sm" id="pwMapBtn" style="background:var(--accent);color:#0d1328;font-weight:700" title="Карта 1:1 (клавиша M)">🗺 [M]</button>
            <button type="button" class="px-btn-sm" id="pwFsBtn" style="background:#314b80;color:#fff;font-weight:700" title="Полный экран игры (клавиша F)">⛶ [F]</button>
            <span id="pwCoords" class="pw-coords" style="margin-left:auto;font-family:var(--font-mono);font-size:11px;color:var(--txt-dim)">X:${myX} Y:${myY}</span>
          </div>

          <div class="pw-stage" style="position:relative;flex:1;background:#0a1024;display:flex;align-items:center;justify-content:center;overflow:hidden;min-height:200px">
            <canvas id="pwCanvas" width="${VIEW_W}" height="${VIEW_H}" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;image-rendering:crisp-edges;cursor:pointer;touch-action:none"></canvas>
            <canvas id="pwMini" class="pw-mini" width="150" height="100" title="Карта 1:1 — кликни, чтобы открыть!" style="position:absolute;right:8px;top:8px;border:2px solid var(--accent);background:#182a45;cursor:pointer;image-rendering:pixelated;box-shadow:3px 3px 0 #070a17"></canvas>

            <div id="pwDlg" class="hidden" style="position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(520px,94%);background:rgba(14,20,42,0.96);border:3px solid var(--accent);box-shadow:5px 5px 0 #070a17;padding:10px;z-index:25">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
                <b id="pwDlgName" style="color:var(--accent);font-size:13px"></b>
                <button type="button" class="px-btn-sm" id="pwDlgClose">✕</button>
              </div>
              <div id="pwDlgText" style="font-size:13px;line-height:1.4;color:#f2f6ff;margin-bottom:8px"></div>
              <div id="pwDlgOpts" style="display:flex;flex-wrap:wrap;gap:6px"></div>
            </div>

            <div id="pwMapOverlay" class="hidden" style="position:absolute;inset:0;background:rgba(6,10,24,0.94);z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px">
              <div style="display:flex;align-items:center;gap:8px;width:100%;max-width:600px;margin-bottom:6px">
                <b style="color:var(--accent);font-size:12px">🗺 КАРТА 1920×1280 (1:1 — клик = безопасный телепорт)</b>
                <button type="button" class="px-btn-sm" id="pwMapClose" style="margin-left:auto;background:var(--accent-red);color:#fff">✕ Закрыть</button>
              </div>
              <canvas id="pwBigMap" width="600" height="400" style="width:100%;max-width:600px;height:auto;border:3px solid var(--accent);background:#182a45;cursor:crosshair;image-rendering:pixelated"></canvas>
            </div>

            <div id="pwPad" class="pw-pad" style="position:absolute;left:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,34px);gap:3px;opacity:0.82">
              <span></span><button type="button" class="px-btn-sm" data-d="up">▲</button><span></span>
              <button type="button" class="px-btn-sm" data-d="left">◀</button><button type="button" class="px-btn-sm" data-d="down">▼</button><button type="button" class="px-btn-sm" data-d="right">▶</button>
            </div>
          </div>

          <div class="mixer-row pw-bar pw-em-bar" style="padding:3px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px);align-items:center">
            ${["👋","🎉","❤️","❄️","🔥","🍊","🎄","⭐","🎆","⛸"].map(em => `<button type="button" class="px-btn-sm pw-em">${em}</button>`).join("")}
            <span id="pwZone" style="margin-left:auto;font-size:11px;color:var(--accent)"></span>
          </div>

          <div id="pwChatLog" class="pw-chatlog" style="max-height:64px;overflow-y:auto;padding:4px 8px;background:#0d1328;border-top:2px solid var(--shadow-px);font-size:12px;line-height:1.35"></div>

          <div class="app-form-row pw-input-row" style="background:var(--bg-elev);padding:5px 8px">
            <input id="pwInput" class="px-input" placeholder="Сказать всем..." maxlength="120" />
            <button type="button" class="px-btn accent" id="pwSend">►</button>
          </div>
        </div>
      `;

      const rootEl = body.querySelector("#pwRoot");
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
      const fsBtn = body.querySelector("#pwFsBtn");
      const orangeCntEl = body.querySelector("#pwOrangeCnt");
      const dlgEl = body.querySelector("#pwDlg");
      const dlgNameEl = body.querySelector("#pwDlgName");
      const dlgTextEl = body.querySelector("#pwDlgText");
      const dlgOptsEl = body.querySelector("#pwDlgOpts");

      function updateOrangeUI() {
        if (orangeCntEl) orangeCntEl.textContent = `🍊 ${myOranges}`;
      }
      function burst(x, y, col, count = 10) {
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
          const sp = 0.8 + Math.random() * 1.8;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 1 });
        }
      }
      function throwSnowball(dirX = lastDirX, dirY = lastDirY) {
        const now = Date.now();
        if (now - lastThrow < 260) return;
        lastThrow = now;
        const len = Math.hypot(dirX, dirY) || 1;
        const vx = (dirX / len) * 6.8, vy = (dirY / len) * 6.8;
        const sbObj = { x: myX, y: myY - 14, vx, vy, life: 1.4, owner: myId };
        snowballs.push(sbObj);
        publish({ t: "snowball", id: myId, x: Math.round(sbObj.x), y: Math.round(sbObj.y), vx: +vx.toFixed(2), vy: +vy.toFixed(2) });
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
      }

      function closeDialogue() {
        activeDlgNpc = null;
        if (dlgEl) dlgEl.classList.add("hidden");
      }
      function renderDialogue() {
        if (!activeDlgNpc || !dlgEl) return;
        const tree = DIALOGUES[activeDlgNpc.id];
        if (!tree || !tree[dlgNodeId]) { closeDialogue(); return; }
        const node = tree[dlgNodeId];
        dlgNameEl.textContent = `${activeDlgNpc.nick}`;
        dlgTextEl.textContent = node.text;
        dlgOptsEl.innerHTML = "";
        node.opts.forEach(opt => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "px-btn-sm";
          b.style.cssText = "padding:6px 10px;font-size:12px;background:#243563;color:#fff;border:2px solid var(--line-soft)";
          b.textContent = opt.label;
          b.onclick = () => {
            if (opt.action === "giveOrange") {
              if (myOranges <= 0) {
                dlgTextEl.textContent = "У тебя пока нет 🍊 мандаринов — собери их на площади или на Ярмарке!";
                return;
              }
              myOranges--; safeSet(STORE_ORANGES, String(myOranges)); updateOrangeUI();
              if (window.NYEngine && window.NYEngine.grantXP) window.NYEngine.grantXP(15);
              if (A && A.sfx && A.sfx.coin) A.sfx.coin();
              activeDlgNpc.msg = "Спасибо за 🍊! ✨"; activeDlgNpc.msgUntil = Date.now() + 4500;
              burst(activeDlgNpc.x, activeDlgNpc.y - 24, "#ffb84d", 12);
            }
            if (opt.next === "close") closeDialogue();
            else { dlgNodeId = opt.next || "start"; renderDialogue(); }
          };
          dlgOptsEl.appendChild(b);
        });
        dlgEl.classList.remove("hidden");
      }
      function openDialogue(npc) {
        if (!npc) return;
        activeDlgNpc = npc;
        dlgNodeId = "start";
        renderDialogue();
        if (A && A.sfx && A.sfx.ok) A.sfx.ok();
      }
      function nearestNpc(maxDist = 92) {
        let best = null, bd = maxDist;
        for (const n of npcs) {
          const d = Math.hypot(n.x - myX, n.y - myY);
          if (d < bd) { bd = d; best = n; }
        }
        return best;
      }

      // Interactables across the ENTIRE world (houses, castle, tree, stalls, campfire, pond, snowmen, benches, towers, arches, lamps, rink!)
      const stallCooldown = {};
      const WORLD_INTERACTS = [];
      WORLD_INTERACTS.push({ id: "tree", x: GIANT_TREE.x, y: GIANT_TREE.y + 8, r: 92, label: "Ёлка", act: "Зажечь огни", run() {
        const wishes = ["С Новым 2027 годом! ✨", "Пусть сбудутся все мечты! 🎄", "Удачи, тепла и подарков! 🎁", "Здоровья и ярких идей! ⭐"];
        burst(GIANT_TREE.x, GIANT_TREE.y - 70, "#ffd84a", 24);
        burst(GIANT_TREE.x, GIANT_TREE.y - 40, "#4ef28f", 18);
        burst(GIANT_TREE.x, GIANT_TREE.y - 95, "#ff5e6c", 16);
        if (A && A.sfx && A.sfx.firework) A.sfx.firework();
        myMsg = wishes[Math.floor(Math.random() * wishes.length)]; myMsgUntil = Date.now() + 4500;
        if (window.NYEngine && window.NYEngine.grantXP) window.NYEngine.grantXP(5);
        pushFeed("Ёлка", myMsg);
      }});
      const HOUSE_ROOMS = [
        {
          name: "Пряничная пекарня",
          wall: "#593524", floor: "#78492e", floor2: "#693e25", rug: "#a82d42", rugTrim: "#ffd84a",
          accent: "#ff9933", feat: "oven", featName: "Печь с пряниками",
          featMsg: "Ммм, свежие имбирные пряники прямо из печи! 🍪",
          tableMsg: "Горячее какао и мандарины на столе! ☕🍊"
        },
        {
          name: "Мастерская гирлянд",
          wall: "#254036", floor: "#69452c", floor2: "#5a3a24", rug: "#246e54", rugTrim: "#ffd84a",
          accent: "#4ef28f", feat: "tree", featName: "Домашняя ёлка",
          featMsg: "Гирлянды сияют всеми цветами! ✨🎄",
          tableMsg: "Упаковал ещё один подарок! 🎁 +10 XP", tableXp: 10
        },
        {
          name: "Штаб снегопада",
          wall: "#263a59", floor: "#5f4938", floor2: "#523d2e", rug: "#2e5e96", rugTrim: "#72e8ff",
          accent: "#72e8ff", feat: "map", featName: "Пульт снегопада",
          featMsg: "Морозный режим 2027 активирован! ❄🌨",
          tableMsg: "На карте деревни всё спокойно и красиво! 🗺"
        },
        {
          name: "Изба с камином",
          wall: "#523225", floor: "#704229", floor2: "#613822", rug: "#944a2a", rugTrim: "#ffe8a6",
          accent: "#ffb830", feat: "fire", featName: "Камин",
          featMsg: "У камина так тепло и трещат дрова! 🔥",
          tableMsg: "Нашёл старую сказку о Новом 2027 годе! 📖"
        }
      ];
      function enterHouse(i) {
        insideHouse = i;
        inX = VIEW_W / 2;
        inY = 304;
        targetX = null; targetY = null;
        const r = HOUSE_ROOMS[i];
        myMsg = "Внутри: " + r.name + "!"; myMsgUntil = Date.now() + 2600;
        if (A && A.sfx && A.sfx.ok) A.sfx.ok();
      }
      function exitHouse() {
        if (insideHouse === null) return;
        const h = HOUSES[insideHouse];
        myX = h.x + Math.floor(h.w / 2);
        myY = h.y + h.h + 18;
        insideHouse = null;
        targetX = null; targetY = null;
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
      }
      function getRoomInteracts() {
        if (insideHouse === null) return [];
        const rm = HOUSE_ROOMS[insideHouse];
        return [
          { x: VIEW_W / 2, y: 318, act: "Выйти на улицу", r: 48, run: exitHouse },
          { x: 205, y: 158, act: rm.featName, r: 58, run() {
            myMsg = rm.featMsg; myMsgUntil = Date.now() + 3800;
            burst(205, 130, rm.accent, 14);
            if (A && A.sfx && A.sfx.magic) A.sfx.magic();
          }},
          { x: 465, y: 185, act: "Стол", r: 58, run() {
            myMsg = rm.tableMsg; myMsgUntil = Date.now() + 3800;
            burst(465, 162, "#ffd84a", 12);
            if (rm.tableXp && window.NYEngine && window.NYEngine.grantXP) window.NYEngine.grantXP(rm.tableXp);
            if (A && A.sfx && A.sfx.coin) A.sfx.coin();
          }}
        ];
      }
      function drawHouseInterior(t) {
        const rm = HOUSE_ROOMS[insideHouse];
        const rx = 120, ry = 56, rw = 440, rh = 276;
        // Dark cozy outside surround
        ctx.fillStyle = "#080d1e"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        // Back wall
        ctx.fillStyle = INK; ctx.fillRect(rx - 6, ry - 6, rw + 12, rh + 12);
        ctx.fillStyle = rm.wall; ctx.fillRect(rx, ry, rw, 92);
        // Horizontal log planks on wall
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        for (let wy = ry + 18; wy < ry + 92; wy += 18) ctx.fillRect(rx, wy, rw, 3);
        // Baseboard
        ctx.fillStyle = PAL.woodDark; ctx.fillRect(rx, ry + 86, rw, 8);
        // Planked wood floor
        ctx.fillStyle = rm.floor; ctx.fillRect(rx, ry + 94, rw, rh - 94);
        ctx.fillStyle = rm.floor2;
        for (let fy = ry + 94; fy < ry + rh; fy += 20) ctx.fillRect(rx, fy, rw, 3);
        // Center woven rug
        ctx.fillStyle = INK; ctx.fillRect(rx + 126, ry + 132, 188, 92);
        ctx.fillStyle = rm.rug; ctx.fillRect(rx + 129, ry + 135, 182, 86);
        ctx.fillStyle = rm.rugTrim; ctx.strokeStyle = rm.rugTrim; ctx.lineWidth = 2;
        ctx.strokeRect(rx + 135, ry + 141, 170, 74);
        // Window with falling night snow
        const wx = rx + 188, wy = ry + 20, ww = 64, wh = 44;
        ctx.fillStyle = INK; ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        ctx.fillStyle = "#16294f"; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 6; i++) {
          const sx = wx + ((i * 13 + Math.floor(t * 8)) % (ww - 4)) + 2;
          const sy = wy + ((i * 17 + Math.floor(t * 18)) % (wh - 4)) + 2;
          ctx.fillRect(sx, sy, 2, 2);
        }
        ctx.fillStyle = "#f5e3c2";
        ctx.fillRect(wx + ww / 2 - 1, wy, 3, wh);
        ctx.fillRect(wx, wy + wh / 2 - 1, ww, 3);
        // Twinkling wall garland
        const gCols = ["#ff5e6c","#ffd84a","#4ef28f","#72e8ff"];
        for (let gx = rx + 24; gx < rx + rw - 20; gx += 28) {
          const gy = ry + 10 + Math.round(Math.sin(gx * 0.08) * 3);
          ctx.fillStyle = gCols[(Math.floor(t * 3) + gx) % gCols.length];
          ctx.fillRect(gx, gy, 5, 5);
        }
        // Left landmark feature
        if (rm.feat === "oven" || rm.feat === "fire") {
          glow(205, ry + 96, 86 + Math.sin(t * 9) * 8, rm.accent, 0.34);
          ctx.fillStyle = INK; ctx.fillRect(172, ry + 34, 66, 74);
          ctx.fillStyle = "#7a5342"; ctx.fillRect(175, ry + 37, 60, 68);
          ctx.fillStyle = "#1b1111"; ctx.fillRect(187, ry + 64, 36, 36);
          const fh = 18 + Math.round(Math.sin(t * 14) * 4);
          ctx.fillStyle = "#ff6d24"; ctx.fillRect(195, ry + 100 - fh, 20, fh);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(199, ry + 100 - fh + 5, 12, fh - 5);
        } else if (rm.feat === "tree") {
          glow(205, ry + 84, 72, "#4ef28f", 0.28);
          ctx.fillStyle = PAL.woodDark; ctx.fillRect(199, ry + 88, 12, 22);
          ctx.fillStyle = PAL.pine2; ctx.fillRect(175, ry + 66, 60, 26);
          ctx.fillStyle = PAL.pine3; ctx.fillRect(183, ry + 48, 44, 24);
          ctx.fillStyle = PAL.pine4; ctx.fillRect(192, ry + 32, 26, 20);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(201, ry + 22, 8, 8);
        } else {
          glow(205, ry + 78, 66, "#72e8ff", 0.28);
          ctx.fillStyle = INK; ctx.fillRect(172, ry + 56, 66, 48);
          ctx.fillStyle = "#2b4a78"; ctx.fillRect(175, ry + 59, 60, 42);
          ctx.fillStyle = "#72e8ff"; ctx.fillRect(182, ry + 66, 46, 24);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(190, ry + 72, 6, 6); ctx.fillRect(212, ry + 76, 4, 4);
        }
        // Right wooden table with festive treats
        ctx.fillStyle = INK; ctx.fillRect(426, ry + 96, 80, 42);
        ctx.fillStyle = PAL.woodLit; ctx.fillRect(429, ry + 99, 74, 36);
        ctx.fillStyle = "#f2f6ff"; ctx.fillRect(436, ry + 104, 22, 10);
        ctx.fillStyle = "#ff8c24"; ctx.fillRect(468, ry + 106, 9, 9);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(482, ry + 104, 9, 11);
        // Exit door at bottom center
        ctx.fillStyle = INK; ctx.fillRect(VIEW_W / 2 - 26, ry + rh - 10, 52, 16);
        ctx.fillStyle = "#ffd84a"; ctx.fillRect(VIEW_W / 2 - 22, ry + rh - 8, 44, 10);
        // Title banner
        ctx.font = "bold 12px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#ffe8a6";
        ctx.fillText(`🏠 ${rm.name}  •  [E] Взаимодействовать  •  [Esc] Выйти`, VIEW_W / 2, 34);
        // Draw player inside room
        drawCharacter({ id: myId, nick: myNick, col: myCol, hat: myHat, x: inX, y: inY, z: myZ, facing: myFacing, moving: false, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }, t, true);
        // Draw sparks inside room
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]; sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.03; sp.life -= 0.016;
          if (sp.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = sp.life; ctx.fillStyle = sp.col; ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 4, 4); ctx.globalAlpha = 1;
        }
        // Prompt [E] above nearest indoor interactable
        const ri = getRoomInteracts().find(it => Math.hypot(it.x - inX, it.y - inY) < it.r);
        if (ri) {
          ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
          const lbl = `[E] ${ri.act}`;
          const tw = ctx.measureText(lbl).width + 10;
          ctx.fillStyle = "rgba(242,196,100,0.96)"; ctx.fillRect(Math.round(ri.x - tw / 2), Math.round(ri.y - 46), tw, 14);
          ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(Math.round(ri.x - tw / 2), Math.round(ri.y - 46), tw, 14);
          ctx.fillStyle = "#0d1328"; ctx.fillText(lbl, ri.x, Math.round(ri.y - 36));
        }
      }

      HOUSES.forEach((h, i) => {
        WORLD_INTERACTS.push({ id: "house" + i, x: h.x + h.w / 2, y: h.y + h.h, r: 62, label: "Дом", act: "Войти в дом", run() {
          enterHouse(i);
        }});
      });
      WORLD_INTERACTS.push({ id: "castle", x: CASTLE.x + CASTLE.w / 2, y: CASTLE.y + CASTLE.h, r: 78, label: "Замок", act: "Войти", run() {
        burst(CASTLE.x + CASTLE.w / 2, CASTLE.y + 90, "#72e8ff", 24);
        burst(CASTLE.x + CASTLE.w / 2, CASTLE.y + 130, "#ffffff", 16);
        myMsg = "Снежная королева приветствует тебя! 👑"; myMsgUntil = Date.now() + 4500;
        if (A && A.sfx && A.sfx.magic) A.sfx.magic();
        pushFeed("Ледяной замок", myMsg);
      }});
      STALLS.forEach((s) => {
        WORLD_INTERACTS.push({ id: "stall_" + s.kind, x: s.x + s.w / 2, y: s.y + s.h, r: 58, label: s.label, act: s.kind === "oranges" ? "Взять 🍊" : s.kind === "gifts" ? "Подарок" : s.kind === "cocoa" ? "Какао ☕" : "Позвонить", run() {
          const now = Date.now();
          if (s.kind === "oranges") {
            if (stallCooldown.oranges && now < stallCooldown.oranges) {
              myMsg = "Свежая партия мандаринов скоро подъедет! 🍊"; myMsgUntil = now + 3000; return;
            }
            stallCooldown.oranges = now + 8000;
            myOranges++; safeSet(STORE_ORANGES, String(myOranges)); updateOrangeUI();
            if (window.NYEngine && window.NYEngine.state) { window.NYEngine.state.coins = (window.NYEngine.state.coins || 0) + 1; window.NYEngine.saveState && window.NYEngine.saveState(); }
            burst(s.x + s.w / 2, s.y + 20, "#ffb84d", 14);
            myMsg = "Ура! +1 🍊 мандарин с ярмарки!"; myMsgUntil = now + 3800;
            if (A && A.sfx && A.sfx.coin) A.sfx.coin();
          } else if (s.kind === "gifts") {
            const gifts = ["+10 XP и хлопушка! 🎉", "Волшебный шар желаний! 🔮", "Золотая снежинка! ❄", "Билет на северное сияние! ✨"];
            const txt = gifts[Math.floor(Math.random() * gifts.length)];
            burst(s.x + s.w / 2, s.y + 18, "#4ef28f", 16);
            if (window.NYEngine && window.NYEngine.grantXP) window.NYEngine.grantXP(10);
            myMsg = "🎁 " + txt; myMsgUntil = now + 4200;
            if (A && A.sfx && A.sfx.coin) A.sfx.coin();
          } else if (s.kind === "cocoa") {
            burst(s.x + s.w / 2, s.y + 18, "#f2c464", 12);
            myMsg = "Ммм, горячее какао с маршмеллоу! ☕"; myMsgUntil = now + 4000;
            if (A && A.sfx && A.sfx.ok) A.sfx.ok();
          } else {
            burst(s.x + s.w / 2, s.y + 18, "#ea80fc", 14);
            myMsg = "Динь-динь! Ёлочный колокольчик звенит! 🔔"; myMsgUntil = now + 4000;
            if (A && A.sfx && A.sfx.bell) A.sfx.bell(); else if (A && A.sfx && A.sfx.coin) A.sfx.coin();
          }
          pushFeed(s.label, myMsg);
        }});
      });
      WORLD_INTERACTS.push({ id: "campfire", x: CAMPFIRE.x, y: CAMPFIRE.y, r: 62, label: "Костёр", act: "Погреться", run() {
        for (let i = 0; i < 16; i++) embers.push({ x: CAMPFIRE.x + (Math.random() - 0.5) * 18, y: CAMPFIRE.y - 4, vx: (Math.random() - 0.5) * 0.8, vy: -0.9 - Math.random() * 1.1, life: 1 });
        myMsg = "У костра так тепло и уютно! 🔥"; myMsgUntil = Date.now() + 4000;
        if (A && A.sfx && A.sfx.ok) A.sfx.ok();
      }});
      WORLD_INTERACTS.push({ id: "pond", x: DUCK_POND.x + DUCK_POND.w / 2, y: DUCK_POND.y + DUCK_POND.h / 2, r: 155, label: "Пруд", act: "Покормить уток", run() {
        burst(DUCK_POND.x + DUCK_POND.w / 2, DUCK_POND.y + DUCK_POND.h / 2, "#72e8ff", 16);
        myMsg = "Кря-кря! Уточки довольны! 🦆"; myMsgUntil = Date.now() + 4000;
        if (A && A.sfx && A.sfx.coin) A.sfx.coin();
      }});
      SNOWMEN.forEach((sm, i) => {
        WORLD_INTERACTS.push({ id: "snowman" + i, x: sm.x, y: sm.y, r: 44, label: "Снеговик", act: "Поздороваться", run() {
          const lines = ["Хрум! Морковка на месте! 🥕", "Не таю, я зимний профи! ☃", "Давай в снежки! ❄", "Обнимашки со снегом! 💙"];
          burst(sm.x, sm.y - 18, "#ffffff", 12);
          myMsg = lines[i % lines.length]; myMsgUntil = Date.now() + 3600;
          if (A && A.sfx && A.sfx.tick) A.sfx.tick();
        }});
      });
      BENCHES.forEach(([bx, by], i) => {
        WORLD_INTERACTS.push({ id: "bench" + i, x: bx + 18, y: by + 8, r: 38, label: "Скамейка", act: "Отдохнуть", run() {
          myMsg = "Присел отдохнуть и поймать снежинку 🪑❄"; myMsgUntil = Date.now() + 3800;
          if (A && A.sfx && A.sfx.tick) A.sfx.tick();
        }});
      });
      TOWERS.forEach((tw, i) => {
        WORLD_INTERACTS.push({ id: "tower" + i, x: tw.x + tw.w / 2, y: tw.y + tw.h, r: 66, label: "Башня", act: "Включить неон", run() {
          burst(tw.x + tw.w / 2, tw.y + 30, tw.acc, 24);
          myMsg = "Неоновая башня переливается! ⚡"; myMsgUntil = Date.now() + 4000;
          if (A && A.sfx && A.sfx.magic) A.sfx.magic();
        }});
      });
      LANTERN_ARCHES.forEach((ar, i) => {
        WORLD_INTERACTS.push({ id: "arch" + i, x: ar.x + ar.w / 2, y: ar.y, r: 52, label: "Арка", act: "Загадать желание", run() {
          burst(ar.x + ar.w / 2, ar.y - 44, "#ffd84a", 18);
          myMsg = "Фонарики сияют — желание загадано! 🏮"; myMsgUntil = Date.now() + 4200;
          if (A && A.sfx && A.sfx.magic) A.sfx.magic();
        }});
      });
      LAMPS.forEach(([lx, ly], i) => {
        WORLD_INTERACTS.push({ id: "lamp" + i, x: lx, y: ly, r: 34, label: "Фонарь", act: "Искра", run() {
          burst(lx, ly - 32, "#ffe89e", 10);
          myMsg = "Фонарик вспыхнул теплее! 💡"; myMsgUntil = Date.now() + 2600;
          if (A && A.sfx && A.sfx.tick) A.sfx.tick();
        }});
      });
      WORLD_INTERACTS.push({ id: "rink", x: ICE_RINK.x + ICE_RINK.w / 2, y: ICE_RINK.y + ICE_RINK.h / 2, r: 105, label: "Каток", act: "Пируэт ⛸", run() {
        burst(myX, myY - 12, "#bfe9ff", 16);
        myEmote = "⛸"; myEmoteUntil = Date.now() + 2500;
        myMsg = "Двойной аксель на льду! ⛸✨"; myMsgUntil = Date.now() + 3500;
        if (A && A.sfx && A.sfx.coin) A.sfx.coin();
      }});

      function nearestInteract(maxDist = 66) {
        let best = null, bd = maxDist;
        for (const it of WORLD_INTERACTS) {
          const d = Math.hypot(it.x - myX, it.y - myY);
          const limit = Math.min(maxDist, it.r || maxDist);
          if (d < limit && d < bd) { bd = d; best = it; }
        }
        return best;
      }

      function interactNearest() {
        if (insideHouse !== null) {
          const ri = getRoomInteracts().find(it => Math.hypot(it.x - inX, it.y - inY) < it.r);
          if (ri) { ri.run(); return true; }
          return false;
        }
        const n = nearestNpc(95);
        if (n) { openDialogue(n); return true; }
        const it = nearestInteract(95);
        if (it) { it.run(); return true; }
        return false;
      }

      function cycleColor() {
        const idx = PRESET_COLORS.findIndex(c => c.toLowerCase() === myCol.toLowerCase());
        applyColor(PRESET_COLORS[(idx + 1) % PRESET_COLORS.length]);
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
      }
      function cycleSkin() {
        const idx = SKINS.findIndex(s => s.id === myHat);
        const next = SKINS[(idx + 1) % SKINS.length];
        myHat = next.id;
        safeSet(STORE_HAT, myHat);
        const sel = body.querySelector("#pwHat");
        if (sel) sel.value = myHat;
        sendState();
        myMsg = "Скин: " + next.label; myMsgUntil = Date.now() + 2200;
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
      }

      body.querySelector("#pwDlgClose").onclick = closeDialogue;
      body.querySelector("#pwSnowBtn").onclick = () => throwSnowball();
      body.querySelector("#pwTalkBtn").onclick = () => {
        if (!interactNearest()) {
          const n = npcs.find(x => x.id === "simbach");
          if (n) openDialogue(n);
        }
      };

      // Fullscreen toggle (native Fullscreen API + fixed-position fallback!)
      function toggleFullscreen() {
        if (!document.fullscreenElement && !isFS) {
          if (rootEl.requestFullscreen) {
            rootEl.requestFullscreen().catch(() => {
              isFS = true;
              rootEl.style.cssText = "display:flex;flex-direction:column;position:fixed;inset:0;z-index:9999;background:#0a1024;width:100vw;height:100dvh";
              fsBtn.textContent = "✕ Выход";
            });
          } else {
            isFS = true;
            rootEl.style.cssText = "display:flex;flex-direction:column;position:fixed;inset:0;z-index:9999;background:#0a1024;width:100vw;height:100dvh";
            fsBtn.textContent = "✕ Выход";
          }
        } else {
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
          isFS = false;
          rootEl.style.cssText = "display:flex;flex-direction:column;width:100%;height:100%;background:#0a1024";
          fsBtn.textContent = "⛶ Экран";
        }
      }
      const onFsChange = () => { fsBtn.textContent = (document.fullscreenElement || isFS) ? "✕ Выход" : "⛶ Экран"; };
      fsBtn.onclick = toggleFullscreen;
      document.addEventListener("fullscreenchange", onFsChange);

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

      const snow = Array.from({ length: 100 }, (_, i) => {
        const layer = i % 3;
        return {
          x: Math.random() * VIEW_W, y: Math.random() * VIEW_H,
          s: layer === 2 ? 3 : 2, vy: 0.35 + layer * 0.38, vx: (Math.random() - 0.5) * 0.3,
          a: 0.38 + layer * 0.24, p: Math.random() * Math.PI * 2
        };
      });

      // Transport: BroadcastChannel + Multi-Broker MQTT 3.1.1 failover + instant hello handshake!
      const bc = ("BroadcastChannel" in window) ? new BroadcastChannel("pixel_ny_pixel_world_v1") : null;
      let client = null, onlineMode = "локально", brokerIdx = 0;
      function updateStatus() {
        statusEl.textContent = `● ${onlineMode} • ${1 + peers.size}`;
        statusEl.className = onlineMode.startsWith("онлайн") ? "fg-a" : "fg-e";
      }
      function publish(payload) {
        if (bc) { try { bc.postMessage(payload); } catch {} }
        if (client && client.connected) { try { client.publish(TOPIC, JSON.stringify(payload), { qos: 0, retain: false }); } catch {} }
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
        if (data.t === "snowball" && typeof data.x === "number") {
          snowballs.push({ x: data.x, y: data.y, vx: data.vx || 0, vy: data.vy || 0, life: 1.4, owner: data.id });
          return;
        }
        // Instant discovery reply when a new player joins!
        if (data.t === "hello") sendState();
        // Remove stale ghost with the exact same nickname from another socket
        if (data.nick) {
          peers.forEach((old, oid) => {
            if (oid !== data.id && old.nick === data.nick && (now - old.seen > 4000)) {
              peers.delete(oid);
            }
          });
        }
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
      function connectMqtt(startIdx = 0) {
        if (client) { try { client.end(true); } catch {} client = null; }
        brokerIdx = startIdx;
        onlineMode = "подкл...";
        updateStatus();
        loadMqtt().then((ok) => {
          if (!alive) return;
          if (!ok || !window.mqtt) { onlineMode = "локально"; updateStatus(); return; }
          const br = MQTT_BROKERS[brokerIdx % MQTT_BROKERS.length];
          let opened = false;
          let fallbackTimer = setTimeout(() => {
            if (!opened && alive && brokerIdx + 1 < MQTT_BROKERS.length) {
              connectMqtt(brokerIdx + 1);
            }
          }, 4500);
          try {
            const c = window.mqtt.connect(br.url, {
              clientId: "pw27_" + myId + "_" + Math.floor(Math.random() * 9999),
              clean: true,
              protocolVersion: 4,
              keepalive: 20,
              connectTimeout: 4500,
              reconnectPeriod: 5000,
              will: {
                topic: TOPIC,
                payload: JSON.stringify({ t: "bye", id: myId }),
                qos: 0,
                retain: false
              }
            });
            client = c;
            c.on("connect", () => {
              if (!alive || client !== c) return;
              opened = true; clearTimeout(fallbackTimer);
              c.subscribe(TOPIC, { qos: 0 }, () => {
                if (!alive || client !== c) return;
                onlineMode = `онлайн (${br.name})`;
                updateStatus();
                sendState({ t: "hello" });
                setTimeout(() => alive && sendState(), 350);
              });
            });
            c.on("message", (_, buf) => {
              if (!alive || client !== c) return;
              try { handleMsg(JSON.parse(buf.toString())); } catch {}
            });
            c.on("error", () => {
              if (!alive || client !== c) return;
              if (!opened && brokerIdx + 1 < MQTT_BROKERS.length) {
                clearTimeout(fallbackTimer);
                connectMqtt(brokerIdx + 1);
              } else {
                onlineMode = "локально";
                updateStatus();
              }
            });
            c.on("offline", () => { if (alive && client === c) { onlineMode = "офлайн"; updateStatus(); } });
          } catch {
            clearTimeout(fallbackTimer);
            onlineMode = "локально";
            updateStatus();
          }
        });
      }
      connectMqtt(0);
      body.querySelector("#pwReconn").onclick = () => { connectMqtt(0); OS.toast("Пиксель-Мир", "Переподключение к онлайн-серверу..."); };

      function teleportSafe(x, y) {
        insideHouse = null;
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

      function doJump() {
        if (myZ > 0.5) return;
        myVZ = 5.6;
        burst(myX, myY, "#eef6ff", 6);
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
      }
      const KEY_CODE_MAP = {
        KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d",
        KeyE: "e", KeyQ: "q", KeyM: "m", KeyF: "f",
        KeyT: "t", KeyC: "c", KeyK: "k", KeyR: "r",
        ArrowUp: "arrowup", ArrowDown: "arrowdown", ArrowLeft: "arrowleft", ArrowRight: "arrowright",
        ShiftLeft: "shift", ShiftRight: "shift", Space: " "
      };
      const normKey = (e) => KEY_CODE_MAP[e.code] || (e.key ? e.key.toLowerCase() : "");
      const keys = new Set();
      const onKeyDown = (e) => {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
          if (e.key === "Escape") document.activeElement.blur();
          return;
        }
        const k = normKey(e);
        if (k === "enter") { e.preventDefault(); inputEl.focus(); return; }
        if (k === "m") { toggleMap(); return; }
        if (k === "f") { toggleFullscreen(); return; }
        if (k === "t") { turboBtn.click(); return; }
        if (k === "c") { cycleColor(); return; }
        if (k === "k") { cycleSkin(); return; }
        if (k === "r") { connectMqtt(0); OS.toast("Пиксель-Мир", "Переподключение к онлайн-серверу..."); return; }
        if (e.key >= "1" && e.key <= String(DISTRICTS.length)) {
          const d = DISTRICTS[Number(e.key) - 1];
          if (d) { teleportSafe(d.x, d.y); myMsg = d.label; myMsgUntil = Date.now() + 2000; }
          return;
        }
        if (k === " ") { e.preventDefault(); doJump(); return; }
        if (k === "q") { throwSnowball(); return; }
        if (k === "e") {
          if (activeDlgNpc) closeDialogue();
          else interactNearest();
          return;
        }
        if (k === "escape" && activeDlgNpc) { closeDialogue(); return; }
        if (k === "escape" && insideHouse !== null) { exitHouse(); return; }
        if (k === "escape" && mapOpen) { toggleMap(false); return; }
        if (k === "escape" && isFS) { toggleFullscreen(); return; }
        if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(k)) {
          if (k.startsWith("arrow")) e.preventDefault();
          keys.add(k); if (k !== "shift") { targetX = null; targetY = null; }
        }
      };
      const onKeyUp = (e) => {
        const k = normKey(e);
        keys.delete(k);
        if (e.key) keys.delete(e.key.toLowerCase());
      };
      const onWinBlur = () => keys.clear();
      const onVisChange = () => { if (document.hidden) keys.clear(); };
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", onWinBlur);
      document.addEventListener("visibilitychange", onVisChange);

      turboBtn.onclick = () => {
        turbo = !turbo;
        turboBtn.style.background = turbo ? "#ffd84a" : "";
        turboBtn.style.color = turbo ? "#0d1328" : "";
      };
      cv.addEventListener("click", (e) => {
        if (document.activeElement && document.activeElement.blur && document.activeElement !== document.body) {
          const t = document.activeElement.tagName;
          if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || t === "BUTTON") document.activeElement.blur();
        }
        const r = cv.getBoundingClientRect();
        const wx = camX + ((e.clientX - r.left) / r.width) * VIEW_W;
        const wy = camY + ((e.clientY - r.top) / r.height) * VIEW_H;
        // Click directly on an NPC to talk!
        const clickedNpc = npcs.find(n => Math.hypot(n.x - wx, (n.y - 18) - wy) < 28);
        if (clickedNpc) {
          openDialogue(clickedNpc);
          return;
        }
        // Click directly on any interactive world object!
        const clickedObj = WORLD_INTERACTS.find(it => it.id !== "rink" && Math.hypot(it.x - wx, (it.y - 16) - wy) < Math.min(48, it.r));
        if (clickedObj) {
          clickedObj.run();
          return;
        }
        targetX = wx; targetY = wy;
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

      const onLeave = () => {
        publish({ t: "bye", id: myId });
      };
      window.addEventListener("pagehide", onLeave);
      window.addEventListener("beforeunload", onLeave);

      const hb = setInterval(() => {
        if (!alive) return;
        sendState();
        const now = Date.now(); let changed = false;
        peers.forEach((p, id) => { if (now - p.seen > 16000) { peers.delete(id); changed = true; } });
        if (changed) updateStatus();
      }, 3000);
      const npcTimer = setInterval(() => {
        if (!alive) return;
        const n = npcs[Math.floor(Math.random() * npcs.length)];
        n.msg = NPC_PHRASES[Math.floor(Math.random() * NPC_PHRASES.length)];
        n.msgUntil = Date.now() + 5000;
      }, 6500);
      const fwTimer = setInterval(() => {
        if (!alive) return;
        const fx = 1410 + Math.random() * 200, fy = 70 + Math.random() * 85;
        const cols = ["#ffd84a", "#ff5e6c", "#72e8ff", "#4ef28f", "#ea80fc"];
        const col = cols[Math.floor(Math.random() * cols.length)];
        for (let i = 0; i < 18; i++) {
          const a = (Math.PI * 2 * i) / 18, sp = 1.1 + Math.random() * 2.0;
          sparks.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 1 });
        }
      }, 3200);

      // Exact 1:1 map (drawn from the exact same arrays as world & colliders!)
      function drawMap(m, w, h, showLabels) {
        const sx = w / WORLD_W, sy = h / WORLD_H;
        m.fillStyle = PAL.snowMid; m.fillRect(0, 0, w, h);
        m.fillStyle = PAL.pine1;
        m.fillRect(0, 0, w, Math.ceil(90 * sy));
        m.fillRect(0, h - Math.ceil(66 * sy), w, Math.ceil(66 * sy));
        m.fillRect(0, 0, Math.ceil(90 * sx), h);
        m.fillRect(w - Math.ceil(90 * sx), 0, Math.ceil(90 * sx), h);
        m.fillStyle = PAL.stone[1]; ROADS.forEach(r => m.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy));
        m.fillStyle = PAL.ice2; m.fillRect(ICE_RINK.x * sx, ICE_RINK.y * sy, ICE_RINK.w * sx, ICE_RINK.h * sy);
        m.fillStyle = PAL.ice1; m.fillRect(DUCK_POND.x * sx, DUCK_POND.y * sy, DUCK_POND.w * sx, DUCK_POND.h * sy);
        HOUSES.forEach(hm => { m.fillStyle = hm.roof; m.fillRect(hm.x * sx, hm.y * sy, hm.w * sx, hm.h * sy); });
        m.fillStyle = PAL.ice1; m.fillRect(CASTLE.x * sx, CASTLE.y * sy, CASTLE.w * sx, CASTLE.h * sy);
        TOWERS.forEach(tw => { m.fillStyle = tw.acc; m.fillRect(tw.x * sx, tw.y * sy, tw.w * sx, tw.h * sy); });
        STALLS.forEach(st => { m.fillStyle = st.c1; m.fillRect(st.x * sx, st.y * sy, st.w * sx, st.h * sy); });
        m.fillStyle = PAL.pine2; m.fillRect((GIANT_TREE.x - 56) * sx, (GIANT_TREE.y - 40) * sy, 112 * sx, 68 * sy);
        m.fillStyle = "#ff7828"; m.fillRect((CAMPFIRE.x - 18) * sx, (CAMPFIRE.y - 12) * sy, 36 * sx, 24 * sy);
        m.strokeStyle = "rgba(255,255,255,0.9)"; m.lineWidth = 1;
        m.strokeRect(camX * sx, camY * sy, VIEW_W * sx, VIEW_H * sy);
        if (showLabels) {
          m.font = "bold 11px 'Segoe UI', Arial, sans-serif"; m.textAlign = "center";
          DISTRICTS.forEach(d => {
            const tw = m.measureText(d.label).width + 8;
            m.fillStyle = "rgba(10,16,36,0.84)";
            m.fillRect(d.x * sx - tw / 2, d.y * sy - 16, tw, 14);
            m.fillStyle = "#ffd84a"; m.fillText(d.label, d.x * sx, d.y * sy - 5);
          });
        }
        peers.forEach(p => { m.fillStyle = p.col; m.fillRect(p.x * sx - 2, p.y * sy - 2, 5, 5); });
        m.fillStyle = "#ffd84a"; m.fillRect(myX * sx - 3, myY * sy - 3, 6, 6);
        m.strokeStyle = INK; m.lineWidth = 1; m.strokeRect(myX * sx - 3, myY * sy - 3, 6, 6);
      }

      // Soft warm bloom helper
      function glow(x, y, rad, color, alpha) {
        if (!ctx.createRadialGradient) return;
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = alpha;
        const gr = ctx.createRadialGradient(x, y, 2, x, y, rad);
        gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        ctx.restore();
      }

      function drawPine(p, t) {
        const { x: cx, y: cy, sc, lit } = p;
        const w = (n) => Math.round(n * sc);
        ctx.fillStyle = "rgba(16,22,43,0.28)"; ctx.fillRect(cx - w(17), cy - 2, w(34), 7);
        ctx.fillStyle = INK; ctx.fillRect(cx - w(7), cy - w(11), w(14), w(13));
        ctx.fillStyle = PAL.woodMid; ctx.fillRect(cx - w(5), cy - w(10), w(10), w(11));
        ctx.fillStyle = PAL.woodLit; ctx.fillRect(cx - w(5), cy - w(10), w(4), w(11));
        [[22, 13, 21], [17, 13, 32], [11, 12, 42]].forEach(([hw, hh, oy]) => {
          ctx.fillStyle = INK; ctx.fillRect(cx - w(hw) - 1, cy - w(oy) - 1, w(hw * 2) + 2, w(hh) + 2);
          ctx.fillStyle = PAL.pine0; ctx.fillRect(cx - w(hw), cy - w(oy), w(hw * 2), w(hh));
          ctx.fillStyle = PAL.pine2; ctx.fillRect(cx - w(hw) + 2, cy - w(oy) + 1, w(hw * 2) - 4, w(hh) - 4);
          ctx.fillStyle = PAL.pine3; ctx.fillRect(cx - w(hw) + 4, cy - w(oy) + 1, w(hw) + 2, Math.max(2, w(hh) - 7));
          ctx.fillStyle = PAL.snowLit; ctx.fillRect(cx - w(hw) + 1, cy - w(oy), w(hw * 2) - 2, 4);
          ctx.fillStyle = PAL.snowTop; ctx.fillRect(cx - w(hw) + 3, cy - w(oy) - 1, w(hw * 2) - 8, 3);
        });
        if (lit) {
          const cols = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f"];
          [[-8,16],[7,25],[-2,35]].forEach(([bx, by], i) => {
            const c = cols[Math.abs(Math.floor(t * 2.2 + cx + i)) % cols.length];
            ctx.fillStyle = c; ctx.fillRect(cx + w(bx), cy - w(by), 4, 4);
            ctx.fillStyle = "#fff"; ctx.fillRect(cx + w(bx), cy - w(by), 2, 2);
          });
        }
      }

      function drawCharacter(p, t, isMe) {
        const x = Math.round(p.x), gy = Math.round(p.y);
        const z = Math.round(p.z || 0);
        const y = gy - z;
        const bob = z > 0 ? 0 : (p.moving ? Math.sin(t * 14) * 2.2 : Math.sin(t * 3 + x) * 0.5);
        const dark = shadeHex(p.col, -42), lite = shadeHex(p.col, 36);
        const step = z > 0 ? 2 : (p.moving ? Math.round(Math.sin(t * 14) * 3) : 0);
        const shScale = Math.max(0.45, 1 - z * 0.018);
        const shW = Math.round(20 * shScale);
        ctx.fillStyle = "rgba(16,22,43,0.34)"; ctx.fillRect(x - Math.floor(shW / 2), gy - 2, shW, 6);
        if (p.hat === "cat") { ctx.fillStyle = INK; ctx.fillRect(x - 13 * (p.facing >= 0 ? 1 : -1) - 1, y - 15 + bob, 6, 10); ctx.fillStyle = p.col; ctx.fillRect(x - 13 * (p.facing >= 0 ? 1 : -1), y - 14 + bob + Math.round(Math.sin(t * 6) * 2), 4, 8); }
        if (p.hat === "hero") { ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 23 + bob, 22, 19); ctx.fillStyle = "#ad2d42"; ctx.fillRect(x - 10, y - 22 + bob, 20, 17); ctx.fillStyle = "#ff6e82"; ctx.fillRect(x - 11 * (p.facing >= 0 ? 1 : -1), y - 21 + bob, 5, 14); }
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
        if (p.hat === "santa") { ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 41 + bob, 20, 7); ctx.fillRect(x - 5, y - 47 + bob, 10, 7); ctx.fillStyle = "#d94358"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 4, y - 46 + bob, 8, 6); ctx.fillStyle = "#fff"; ctx.fillRect(x - 9, y - 37 + bob, 18, 3); ctx.fillRect(x + 3, y - 46 + bob, 4, 4); }
        else if (p.hat === "elf") { ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 41 + bob, 18, 7); ctx.fillRect(x - 4, y - 48 + bob, 8, 8); ctx.fillStyle = "#28a863"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 3, y - 47 + bob, 6, 7); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 37 + bob, 16, 2); }
        else if (p.hat === "snowman") { ctx.fillStyle = INK; ctx.fillRect(x - 10, y - 39 + bob, 20, 5); ctx.fillRect(x - 7, y - 48 + bob, 14, 10); ctx.fillStyle = "#2a314a"; ctx.fillRect(x - 9, y - 38 + bob, 18, 3); ctx.fillRect(x - 6, y - 47 + bob, 12, 9); ctx.fillStyle = "#d94358"; ctx.fillRect(x - 6, y - 40 + bob, 12, 2); }
        else if (p.hat === "reindeer") { ctx.fillStyle = "#5c341f"; ctx.fillRect(x - 9, y - 45 + bob, 3, 9); ctx.fillRect(x - 12, y - 43 + bob, 4, 2); ctx.fillRect(x + 6, y - 45 + bob, 3, 9); ctx.fillRect(x + 8, y - 43 + bob, 4, 2); }
        else if (p.hat === "crown") { ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 42 + bob, 16, 7); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 7, y - 41 + bob, 14, 5); ctx.fillRect(x - 7, y - 45 + bob, 3, 4); ctx.fillRect(x - 1, y - 46 + bob, 3, 5); ctx.fillRect(x + 4, y - 45 + bob, 3, 4); ctx.fillStyle = "#ff5e6c"; ctx.fillRect(x, y - 40 + bob, 2, 2); }
        else if (p.hat === "wizard") { ctx.fillStyle = INK; ctx.fillRect(x - 11, y - 39 + bob, 22, 5); ctx.fillRect(x - 7, y - 46 + bob, 14, 8); ctx.fillRect(x - 4, y - 52 + bob, 8, 7); ctx.fillStyle = "#4833a3"; ctx.fillRect(x - 10, y - 38 + bob, 20, 3); ctx.fillRect(x - 6, y - 45 + bob, 12, 7); ctx.fillRect(x - 3, y - 51 + bob, 6, 6); ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 1, y - 44 + bob, 3, 3); }
        else if (p.hat === "cat") { ctx.fillStyle = INK; ctx.fillRect(x - 8, y - 43 + bob, 6, 7); ctx.fillRect(x + 2, y - 43 + bob, 6, 7); ctx.fillStyle = p.col; ctx.fillRect(x - 7, y - 42 + bob, 4, 6); ctx.fillRect(x + 3, y - 42 + bob, 4, 6); ctx.fillStyle = "#ffadc6"; ctx.fillRect(x - 6, y - 40 + bob, 2, 3); ctx.fillRect(x + 4, y - 40 + bob, 2, 3); }
        else if (p.hat === "robot") { ctx.fillStyle = "#7d92bf"; ctx.fillRect(x - 1, y - 44 + bob, 2, 8); ctx.fillStyle = Math.sin(t * 6) > 0 ? "#4ef28f" : "#ff5e6c"; ctx.fillRect(x - 2, y - 47 + bob, 4, 4); }
        else if (p.hat === "beanie") { ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 43 + bob, 18, 9); ctx.fillStyle = shadeHex(p.col, -12); ctx.fillRect(x - 8, y - 42 + bob, 16, 7); ctx.fillStyle = "#fff"; ctx.fillRect(x - 3, y - 46 + bob, 6, 4); }
        else if (p.hat === "hero") { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 38 + bob, 16, 3); }

        ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
        const nw = ctx.measureText(p.nick).width + 8;
        ctx.fillStyle = isMe ? "rgba(242,196,100,0.95)" : "rgba(14,20,42,0.88)";
        ctx.fillRect(Math.round(x - nw / 2), y - 64 + bob, nw, 13);
        ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(Math.round(x - nw / 2), y - 64 + bob, nw, 13);
        ctx.fillStyle = isMe ? "#0d1328" : "#f2f6ff";
        ctx.fillText(p.nick, x, y - 54 + bob);

        if (p.emote && Date.now() < p.emoteUntil) { ctx.font = "18px 'Segoe UI Emoji', sans-serif"; ctx.fillText(p.emote, x, y - 72 + bob); }
        if (p.msg && Date.now() < p.msgUntil) {
          ctx.font = "bold 11px 'Segoe UI', Arial, sans-serif";
          const tw = Math.min(200, ctx.measureText(p.msg).width + 14);
          const bx = Math.round(x - tw / 2), by = y - 88 + bob;
          ctx.fillStyle = "#fff"; ctx.fillRect(bx, by, tw, 19);
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(bx, by, tw, 19);
          ctx.fillStyle = "#101833";
          ctx.fillText(p.msg.length > 28 ? p.msg.slice(0, 28) + "…" : p.msg, bx + tw / 2, by + 13);
        }
      }

      function drawWorldObjects(t, chars) {
        const list = [];

        // 4 Detailed Log Cabins
        HOUSES.forEach(h => list.push({ y: h.y + h.h, draw: () => {
          const { x, y, w, h: hh, roof, wall, trim, wood } = h;
          ctx.fillStyle = "rgba(16,22,43,0.34)"; ctx.fillRect(x - 6, y + hh - 2, w + 12, 11);
          // Woodpile stack next to cabin
          const wx0 = wood === "left" ? x - 16 : x + w + 2;
          ctx.fillStyle = INK; ctx.fillRect(wx0, y + hh - 18, 14, 18);
          ctx.fillStyle = PAL.woodLit; ctx.fillRect(wx0 + 1, y + hh - 17, 12, 16);
          ctx.fillStyle = PAL.woodDark; ctx.fillRect(wx0 + 1, y + hh - 12, 12, 2); ctx.fillRect(wx0 + 1, y + hh - 7, 12, 2);
          // Stone chimney
          ctx.fillStyle = INK; ctx.fillRect(x + w - 32, y - 16, 18, 28);
          ctx.fillStyle = "#6e4b45"; ctx.fillRect(x + w - 31, y - 15, 16, 26);
          ctx.fillStyle = "#8f655c"; ctx.fillRect(x + w - 31, y - 15, 6, 26);
          ctx.fillStyle = PAL.snowTop; ctx.fillRect(x + w - 33, y - 17, 20, 4);
          // Main wall (EXACT collider bounds x..x+w, y+30..y+hh!)
          ctx.fillStyle = INK; ctx.fillRect(x - 1, y + 22, w + 2, hh - 21);
          ctx.fillStyle = wall; ctx.fillRect(x, y + 24, w, hh - 24);
          for (let wy = y + 29; wy < y + hh - 9; wy += 7) {
            ctx.fillStyle = shadeHex(wall, -20); ctx.fillRect(x, wy, w, 2);
            ctx.fillStyle = shadeHex(wall, 16); ctx.fillRect(x, wy + 2, w, 1);
          }
          ctx.fillStyle = "#5c6c8a"; ctx.fillRect(x, y + hh - 8, w, 8);
          ctx.fillStyle = trim; ctx.fillRect(x, y + 24, 6, hh - 32); ctx.fillRect(x + w - 6, y + 24, 6, hh - 32);
          // Door + wreath + mat
          const dx = x + Math.floor(w / 2) - 10;
          ctx.fillStyle = INK; ctx.fillRect(dx, y + hh - 34, 20, 34);
          ctx.fillStyle = "#3f2214"; ctx.fillRect(dx + 1, y + hh - 33, 18, 33);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(dx + 15, y + hh - 16, 3, 3);
          ctx.fillStyle = "#288f5c"; ctx.fillRect(dx + 6, y + hh - 29, 8, 8);
          ctx.fillStyle = "#ff5e6c"; ctx.fillRect(dx + 9, y + hh - 26, 2, 2);
          // Warm leaded windows + light spill onto snow!
          [14, w - 38].forEach(wx => {
            glow(x + wx + 12, y + hh + 6, 30, "#ffd866", 0.22);
            ctx.fillStyle = INK; ctx.fillRect(x + wx - 1, y + 36, 26, 22);
            ctx.fillStyle = "#ffdc6b"; ctx.fillRect(x + wx, y + 37, 24, 20);
            ctx.fillStyle = "#fff5cc"; ctx.fillRect(x + wx + 1, y + 38, 8, 7);
            ctx.fillStyle = PAL.woodDark; ctx.fillRect(x + wx + 11, y + 37, 2, 20); ctx.fillRect(x + wx, y + 46, 24, 2);
            ctx.fillStyle = PAL.snowTop; ctx.fillRect(x + wx - 2, y + 57, 28, 4);
          });
          // Layered shingled snowy roof + icicles
          ctx.fillStyle = INK; ctx.fillRect(x - 10, y + 12, w + 20, 17); ctx.fillRect(x + 2, y + 2, w - 4, 15);
          ctx.fillStyle = roof; ctx.fillRect(x - 8, y + 14, w + 16, 14); ctx.fillRect(x + 4, y + 4, w - 8, 13);
          ctx.fillStyle = shadeHex(roof, -24);
          for (let sx = -4; sx < w + 4; sx += 12) ctx.fillRect(x + sx, y + 23, 6, 4);
          ctx.fillStyle = PAL.snowLit; ctx.fillRect(x - 8, y + 12, w + 16, 6); ctx.fillRect(x + 4, y + 2, w - 8, 5);
          ctx.fillStyle = PAL.snowTop; ctx.fillRect(x - 6, y + 11, w + 12, 3); ctx.fillRect(x + 6, y + 1, w - 12, 3);
          ctx.fillStyle = "#a8e6ff";
          for (let ix = -2; ix < w + 2; ix += 15) ctx.fillRect(x + ix, y + 29, 2, 4 + ((ix + Math.floor(t)) % 4));
          if (Math.random() < 0.05) smoke.push({ x: x + w - 23, y: y - 18, vy: -0.45, s: 6, life: 1 });
        }}));

        // Monumental Crystal Ice Castle
        list.push({ y: CASTLE.y + CASTLE.h, draw: () => {
          const { x, y, w, h } = CASTLE;
          ctx.fillStyle = "rgba(18,36,72,0.34)"; ctx.fillRect(x - 12, y + h - 4, w + 24, 16);
          [[x, 54], [x + w - 54, 54]].forEach(([tx, tw]) => {
            ctx.fillStyle = INK; ctx.fillRect(tx - 1, y + 24, tw + 2, h - 24);
            ctx.fillStyle = PAL.ice1; ctx.fillRect(tx, y + 26, tw, h - 26);
            ctx.fillStyle = PAL.ice3; ctx.fillRect(tx + 5, y + 26, 14, h - 26);
            ctx.fillStyle = PAL.ice0; ctx.fillRect(tx + tw - 12, y + 26, 12, h - 26);
            ctx.fillStyle = PAL.ice4; for (let b = 0; b < tw; b += 14) ctx.fillRect(tx + b, y + 14, 9, 13);
            ctx.fillStyle = PAL.ice1; ctx.fillRect(tx + 12, y - 14, 30, 30);
            ctx.fillStyle = PAL.ice3; ctx.fillRect(tx + 23, y - 40, 8, 28);
            ctx.fillStyle = "#ffd84a"; ctx.fillRect(tx + 27, y - 38, 16, 7 + Math.round(Math.sin(t * 4) * 1));
          });
          ctx.fillStyle = INK; ctx.fillRect(x + 45, y + 2, w - 90, h - 2);
          ctx.fillStyle = PAL.ice1; ctx.fillRect(x + 46, y + 4, w - 92, h - 4);
          ctx.fillStyle = PAL.ice2; ctx.fillRect(x + 60, y + 4, 42, h - 4);
          ctx.fillStyle = PAL.ice0; ctx.fillRect(x + w - 76, y + 4, 30, h - 4);
          ctx.fillStyle = "rgba(18,36,72,0.22)";
          for (let my = y + 20; my < y + h; my += 16) ctx.fillRect(x + 46, my, w - 92, 2);
          ctx.fillStyle = PAL.ice4; for (let b = 48; b < w - 50; b += 16) ctx.fillRect(x + b, y - 8, 10, 12);
          ctx.fillStyle = PAL.ice2; ctx.fillRect(x + 114, y - 50, 52, 46);
          ctx.fillStyle = PAL.ice3; ctx.fillRect(x + 126, y - 86, 28, 38);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 136, y - 112, 8, 28);
          // Portal
          ctx.fillStyle = "#0e2042"; ctx.fillRect(x + 112, y + h - 66, 56, 66);
          ctx.fillStyle = "#72e8ff"; ctx.fillRect(x + 116, y + h - 62, 48, 6); ctx.fillRect(x + 116, y + h - 62, 6, 62); ctx.fillRect(x + 158, y + h - 62, 6, 62);
          glow(x + 140, y + h - 30, 42, "#72e8ff", 0.25);
          [[76, 56], [184, 56], [130, 44]].forEach(([wx, wy]) => {
            ctx.fillStyle = INK; ctx.fillRect(x + wx - 1, y + wy - 1, 22, 32);
            ctx.fillStyle = Math.sin(t * 2 + wx) > 0 ? "#a8f2ff" : "#ffe89e";
            ctx.fillRect(x + wx, y + wy, 20, 30);
            ctx.fillStyle = "#fff"; ctx.fillRect(x + wx + 3, y + wy + 3, 5, 10);
          });
        }});

        // Neon Festival Towers
        TOWERS.forEach(tw => list.push({ y: tw.y + tw.h, draw: () => {
          ctx.fillStyle = "rgba(12,18,40,0.4)"; ctx.fillRect(tw.x - 4, tw.y + tw.h - 4, tw.w + 8, 12);
          ctx.fillStyle = INK; ctx.fillRect(tw.x - 1, tw.y - 1, tw.w + 2, tw.h + 2);
          ctx.fillStyle = "#161f42"; ctx.fillRect(tw.x, tw.y, tw.w, tw.h);
          ctx.fillStyle = "#222f5e"; ctx.fillRect(tw.x + 2, tw.y + 2, Math.floor(tw.w * 0.35), tw.h - 4);
          ctx.fillStyle = tw.acc; ctx.fillRect(tw.x, tw.y, tw.w, 4); ctx.fillRect(tw.x, tw.y, 4, tw.h); ctx.fillRect(tw.x + tw.w - 3, tw.y, 3, tw.h);
          for (let wy = tw.y + 14; wy < tw.y + tw.h - 14; wy += 16) {
            for (let wx = tw.x + 11; wx < tw.x + tw.w - 13; wx += 14) {
              const lit = ((wx + wy + Math.floor(t * 0.5)) % 4 === 0);
              ctx.fillStyle = lit ? tw.acc : ((wx * wy) % 5 === 0 ? "#ffd866" : "#273561");
              ctx.fillRect(wx, wy, 8, 9);
            }
          }
        }}));

        // Hanging paper lantern arches!
        LANTERN_ARCHES.forEach(a => list.push({ y: a.y + 4, draw: () => {
          ctx.fillStyle = INK; ctx.fillRect(a.x - 5, a.y - 52, 10, 56); ctx.fillRect(a.x + a.w - 5, a.y - 52, 10, 56);
          ctx.fillStyle = PAL.woodMid; ctx.fillRect(a.x - 4, a.y - 50, 8, 52); ctx.fillRect(a.x + a.w - 4, a.y - 50, 8, 52);
          ctx.fillStyle = PAL.pine2; ctx.fillRect(a.x - 4, a.y - 54, a.w + 8, 8);
          const lCols = ["#ea80fc", "#72e8ff", "#ffd84a", "#4ef28f"];
          for (let i = 0; i < 4; i++) {
            const lx = a.x + 10 + i * 17, ly = a.y - 44 + Math.round(Math.sin(t * 3 + i) * 2);
            glow(lx, ly + 4, 24, lCols[i], 0.34);
            ctx.fillStyle = INK; ctx.fillRect(lx - 4, ly - 1, 8, 10);
            ctx.fillStyle = lCols[i]; ctx.fillRect(lx - 3, ly, 6, 8);
            ctx.fillStyle = "#fff"; ctx.fillRect(lx - 1, ly + 1, 2, 3);
          }
        }}));

        // Market Stalls with real merchandise props!
        STALLS.forEach(st => list.push({ y: st.y + st.h, draw: () => {
          ctx.fillStyle = "rgba(16,22,43,0.3)"; ctx.fillRect(st.x - 4, st.y + st.h - 2, st.w + 8, 8);
          ctx.fillStyle = INK; ctx.fillRect(st.x - 1, st.y + 23, st.w + 2, 36);
          ctx.fillStyle = PAL.woodMid; ctx.fillRect(st.x, st.y + 24, st.w, 34);
          ctx.fillStyle = PAL.woodHi; ctx.fillRect(st.x, st.y + 24, st.w, 6);
          // Merchandise on counter
          for (let i = 0; i < 4; i++) {
            const mx = st.x + 10 + i * 22, my = st.y + 18;
            ctx.fillStyle = st.kind === "oranges" ? "#ff8c24" : st.kind === "gifts" ? "#ff5e6c" : st.kind === "cocoa" ? "#f5e3c2" : "#72e8ff";
            ctx.fillRect(mx, my, 12, 8);
            ctx.fillStyle = "#fff"; ctx.fillRect(mx + 2, my + 1, 3, 2);
          }
          ctx.fillStyle = INK; ctx.fillRect(st.x - 3, st.y - 2, st.w + 6, 22);
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 2 === 0 ? st.c1 : st.c2;
            ctx.fillRect(st.x - 2 + i * 17, st.y, 17, 18);
          }
          ctx.fillStyle = PAL.snowTop; ctx.fillRect(st.x - 2, st.y - 3, st.w + 4, 4);
          ctx.font = "bold 8px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff6dc";
          ctx.fillText(st.label, st.x + st.w / 2, st.y + 47);
        }}));

        // Giant 5-tier Central Christmas Tree
        list.push({ y: GIANT_TREE.y + 22, draw: () => {
          const cx = GIANT_TREE.x, cy = GIANT_TREE.y;
          ctx.fillStyle = "rgba(16,22,43,0.36)"; ctx.fillRect(cx - 88, cy - 4, 176, 26);
          ctx.fillStyle = INK; ctx.fillRect(cx - 19, cy - 17, 38, 34);
          ctx.fillStyle = PAL.woodMid; ctx.fillRect(cx - 18, cy - 16, 36, 32);
          ctx.fillStyle = PAL.woodLit; ctx.fillRect(cx - 18, cy - 16, 10, 32);
          const tiers = [[82,42],[68,40],[54,38],[40,34],[24,30]];
          let y = cy - 40;
          tiers.forEach(([hw, hh], ti) => {
            ctx.fillStyle = INK; ctx.fillRect(cx - hw - 2, y - 2, hw * 2 + 4, hh + 4);
            ctx.fillStyle = PAL.pine0; ctx.fillRect(cx - hw, y, hw * 2, hh);
            ctx.fillStyle = PAL.pine2; ctx.fillRect(cx - hw + 6, y + 2, hw * 2 - 12, hh - 8);
            ctx.fillStyle = PAL.pine3; ctx.fillRect(cx - hw + 14, y + 3, hw - 6, Math.round(hh * 0.55));
            ctx.fillStyle = PAL.snowLit;
            for (let sx = -hw + 2; sx < hw - 6; sx += 12) ctx.fillRect(cx + sx, y + hh - 5, 8, 5);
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
          glow(cx, y + 4, 62, "#ffe87a", 0.36 + Math.sin(t * 3) * 0.1);
          ctx.fillStyle = INK; ctx.fillRect(cx - 8, y - 12, 16, 36); ctx.fillRect(cx - 18, y - 2, 36, 16);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(cx - 6, y - 10, 12, 32); ctx.fillRect(cx - 16, y, 32, 12);
          ctx.fillStyle = "#fff8cc"; ctx.fillRect(cx - 4, y - 4, 8, 20); ctx.fillRect(cx - 10, y + 2, 20, 8);
          [[-52,6,22,18,"#d94350","#ffd84a"],[-26,10,18,14,"#3a7bd5","#fff"],[12,8,24,16,"#2b9e63","#ff5e6c"],[40,6,20,18,"#9c4dcc","#ffd84a"]].forEach(([gx, gy, gw, gh, c1, c2]) => {
            ctx.fillStyle = INK; ctx.fillRect(cx + gx - 1, cy + gy - 1, gw + 2, gh + 2);
            ctx.fillStyle = c1; ctx.fillRect(cx + gx, cy + gy, gw, gh);
            ctx.fillStyle = c2; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 2, cy + gy, 4, gh); ctx.fillRect(cx + gx, cy + gy + Math.floor(gh / 2) - 2, gw, 4);
            ctx.fillStyle = "#fff"; ctx.fillRect(cx + gx + Math.floor(gw / 2) - 3, cy + gy - 3, 6, 3);
          });
        }});

        // Animated campfire
        list.push({ y: CAMPFIRE.y + 12, draw: () => {
          const { x: fx, y: fy } = CAMPFIRE;
          glow(fx, fy - 4, 82 + Math.sin(t * 11) * 8, "#ff9933", 0.36);
          ctx.fillStyle = INK; ctx.fillRect(fx - 22, fy - 12, 44, 24);
          ctx.fillStyle = "#6d7fa3"; ctx.fillRect(fx - 20, fy - 10, 40, 20);
          ctx.fillStyle = "#8ca0c4"; ctx.fillRect(fx - 18, fy - 9, 10, 5); ctx.fillRect(fx + 6, fy - 8, 10, 5);
          ctx.fillStyle = PAL.woodDark; ctx.fillRect(fx - 12, fy - 4, 24, 6);
          const fh = 16 + Math.round(Math.sin(t * 15) * 4);
          ctx.fillStyle = "#ff6d24"; ctx.fillRect(fx - 9, fy - fh, 18, fh);
          ctx.fillStyle = "#ffb830"; ctx.fillRect(fx - 6, fy - fh + 3, 12, fh - 3);
          ctx.fillStyle = "#fff2a6"; ctx.fillRect(fx - 3, fy - fh + 7, 6, fh - 7);
          if (Math.random() < 0.28) embers.push({ x: fx + (Math.random() - 0.5) * 14, y: fy - fh, vy: -0.7 - Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.5, life: 1 });
        }});

        SNOWMEN.forEach(s => list.push({ y: s.y, draw: () => {
          ctx.fillStyle = "rgba(16,22,43,0.28)"; ctx.fillRect(s.x - 11, s.y - 2, 22, 6);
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
        if (insideHouse !== null) {
          const rSpd = (turbo || keys.has("shift")) ? 4.2 : 2.6;
          let rdx = 0, rdy = 0;
          if (keys.has("w") || keys.has("arrowup")) rdy -= 1;
          if (keys.has("s") || keys.has("arrowdown")) rdy += 1;
          if (keys.has("a") || keys.has("arrowleft")) rdx -= 1;
          if (keys.has("d") || keys.has("arrowright")) rdx += 1;
          if (rdx || rdy) {
            const rl = Math.hypot(rdx, rdy);
            inX = Math.max(138, Math.min(542, inX + (rdx / rl) * rSpd));
            inY = Math.max(166, Math.min(318, inY + (rdy / rl) * rSpd));
            if (rdx !== 0) myFacing = rdx > 0 ? 1 : -1;
          }
          if (myZ > 0 || myVZ > 0) {
            myZ += myVZ; myVZ -= 0.36;
            if (myZ <= 0) { myZ = 0; myVZ = 0; }
          }
          drawHouseInterior(t);
          zoneEl.textContent = "🏠 " + HOUSE_ROOMS[insideHouse].name;
          raf = requestAnimationFrame(loop);
          return;
        }
        const onIce = myX >= ICE_RINK.x && myX <= ICE_RINK.x + ICE_RINK.w && myY >= ICE_RINK.y && myY <= ICE_RINK.y + ICE_RINK.h;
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
            lastDirX = dx / len; lastDirY = dy / len;
            if (dx !== 0) myFacing = dx > 0 ? 1 : -1;
          } else if (targetX !== null && targetY !== null) {
            const tx = targetX - myX, ty = targetY - myY;
            const dist = Math.hypot(tx, ty);
            if (dist > 5) {
              stepX = (tx / dist) * spd; stepY = (ty / dist) * spd;
              lastDirX = tx / dist; lastDirY = ty / dist;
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
        zoneEl.textContent = onIce ? "⛸ На катке (×1.35!)" : near.label;

        peers.forEach(p => {
          const px = p.tx - p.x, py = p.ty - p.y;
          p.moving = Math.hypot(px, py) > 2;
          p.x += px * 0.22; p.y += py * 0.22;
        });

        ctx.save();
        ctx.translate(-Math.round(camX), -Math.round(camY));

        if (terrain && ctx.drawImage) {
          ctx.drawImage(terrain, Math.round(camX), Math.round(camY), VIEW_W, VIEW_H, Math.round(camX), Math.round(camY), VIEW_W, VIEW_H);
        } else {
          ctx.fillStyle = PAL.snowMid; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }

        // Animated shimmering highlights on skating rink & swimming pixel ducks in park pond!
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(Math.round(ICE_RINK.x + 36 + Math.sin(t * 1.4) * 16), ICE_RINK.y + 42, 34, 4);
        [[0, 48], [2.6, 98]].forEach(([ph, oy]) => {
          const dx = Math.round(DUCK_POND.x + 125 + Math.sin(t * 0.7 + ph) * 65);
          const dy = Math.round(DUCK_POND.y + oy + Math.cos(t * 1.1 + ph) * 10);
          ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(dx - 8, dy + 4, 16, 2);
          ctx.fillStyle = INK; ctx.fillRect(dx - 5, dy - 3, 10, 7);
          ctx.fillStyle = "#5c3b28"; ctx.fillRect(dx - 4, dy - 2, 8, 5);
          ctx.fillStyle = "#2b8a5e"; ctx.fillRect(dx + 2, dy - 6, 5, 5);
          ctx.fillStyle = "#f29435"; ctx.fillRect(dx + 6, dy - 4, 3, 2);
        });

        for (let i = footprints.length - 1; i >= 0; i--) {
          const fp = footprints[i]; fp.life -= 0.009;
          if (fp.life <= 0) { footprints.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(80,104,148,${fp.life * 0.5})`;
          ctx.fillRect(Math.round(fp.x - 4), Math.round(fp.y - 2), 3, 2);
          ctx.fillRect(Math.round(fp.x + 2), Math.round(fp.y - 1), 3, 2);
        }

        // Lamp posts
        LAMPS.forEach(([lx, ly]) => {
          ctx.fillStyle = INK; ctx.fillRect(lx - 3, ly - 38, 6, 38);
          ctx.fillStyle = "#2b3654"; ctx.fillRect(lx - 2, ly - 37, 4, 36);
          glow(lx, ly - 40, 32, "#ffe070", 0.25);
          ctx.fillStyle = "#ffe87a"; ctx.fillRect(lx - 5, ly - 44, 10, 8);
          ctx.fillStyle = "#fff8cc"; ctx.fillRect(lx - 3, ly - 42, 6, 4);
          ctx.fillStyle = INK; ctx.fillRect(lx - 6, ly - 46, 12, 2);
        });

        const nowMsAll = Date.now();
        // Auto-collect glowing mandarins when walking close!
        mandarins.forEach(m => {
          if (!m.active && nowMsAll >= m.respawnAt) m.active = true;
          if (m.active && Math.hypot(m.x - myX, m.y - myY) < 28) {
            m.active = false; m.respawnAt = nowMsAll + 18000;
            myOranges++; safeSet(STORE_ORANGES, String(myOranges)); updateOrangeUI();
            if (window.NYEngine && window.NYEngine.state) { window.NYEngine.state.coins += 1; window.NYEngine.saveState(); }
            if (A && A.sfx && A.sfx.coin) A.sfx.coin();
            burst(m.x, m.y - 4, "#ff9933", 10);
            OS.toast("🍊 +1 мандарин!", `Всего в кармане: ${myOranges}`, "ok");
          }
        });

        // Step flying snowballs (local + online peers!)
        for (let i = snowballs.length - 1; i >= 0; i--) {
          const b = snowballs[i];
          b.x += b.vx; b.y += b.vy; b.life -= 0.025;
          let hit = false;
          if (hitsAny(b.x, b.y + 10)) hit = true;
          if (!hit) {
            for (const n of npcs) {
              if (Math.hypot(n.x - b.x, (n.y - 18) - b.y) < 18) {
                hit = true;
                n.msg = HIT_REACTIONS[Math.floor(Math.random() * HIT_REACTIONS.length)];
                n.msgUntil = Date.now() + 3000;
                break;
              }
            }
          }
          if (hit || b.life <= 0) {
            burst(b.x, b.y, "#ffffff", 8);
            snowballs.splice(i, 1);
          }
        }

        if (myZ > 0 || myVZ > 0) {
          myZ += myVZ;
          myVZ -= 0.36;
          if (myZ <= 0) {
            myZ = 0; myVZ = 0;
            burst(myX, myY, "#eef6ff", 4);
          }
        }
        const chars = [
          ...npcs,
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, z: myZ, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ];
        // Draw pickable glowing mandarins on the ground
        mandarins.forEach(m => {
          if (!m.active) return;
          const bob = Math.sin(t * 4 + m.id) * 2;
          glow(m.x, m.y - 4 + bob, 16, "#ff9c38", 0.3);
          ctx.fillStyle = "rgba(16,22,43,0.3)"; ctx.fillRect(m.x - 5, m.y, 10, 3);
          ctx.fillStyle = INK; ctx.fillRect(m.x - 6, m.y - 10 + bob, 12, 11);
          ctx.fillStyle = "#ff8c24"; ctx.fillRect(m.x - 5, m.y - 9 + bob, 10, 9);
          ctx.fillStyle = "#ffd180"; ctx.fillRect(m.x - 3, m.y - 8 + bob, 3, 3);
          ctx.fillStyle = "#4ef28f"; ctx.fillRect(m.x - 1, m.y - 12 + bob, 3, 3);
        });

        drawWorldObjects(t, chars);

        // Prompt [E] above nearest NPC or interactive world object!
        const closeNpc = nearestNpc(90);
        const closeObj = !closeNpc ? nearestInteract(90) : null;
        if (closeNpc && !activeDlgNpc) {
          ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
          const lbl = `[E] ${closeNpc.nick}`;
          const tw = ctx.measureText(lbl).width + 10;
          ctx.fillStyle = "rgba(242,196,100,0.95)"; ctx.fillRect(Math.round(closeNpc.x - tw / 2), closeNpc.y - 80, tw, 14);
          ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(Math.round(closeNpc.x - tw / 2), closeNpc.y - 80, tw, 14);
          ctx.fillStyle = "#0d1328"; ctx.fillText(lbl, closeNpc.x, closeNpc.y - 70);
        } else if (closeObj && !activeDlgNpc) {
          ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
          const lbl = `[E] ${closeObj.act}`;
          const tw = ctx.measureText(lbl).width + 10;
          const ox = Math.round(closeObj.x), oy = Math.round(closeObj.y - 46);
          ctx.fillStyle = "rgba(114,232,255,0.95)"; ctx.fillRect(Math.round(ox - tw / 2), oy, tw, 14);
          ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(Math.round(ox - tw / 2), oy, tw, 14);
          ctx.fillStyle = "#0d1328"; ctx.fillText(lbl, ox, oy + 10);
        }

        // Draw flying pixel snowballs
        snowballs.forEach(b => {
          ctx.fillStyle = INK; ctx.fillRect(Math.round(b.x - 5), Math.round(b.y - 5), 10, 10);
          ctx.fillStyle = "#f2f8ff"; ctx.fillRect(Math.round(b.x - 4), Math.round(b.y - 4), 8, 8);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(b.x - 3), Math.round(b.y - 3), 3, 3);
        });

        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i]; s.y += s.vy; s.x += Math.sin(t + i) * 0.14; s.s += 0.08; s.life -= 0.015;
          if (s.life <= 0) { smoke.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(225,235,250,${s.life * 0.5})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.s), Math.round(s.s));
        }
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i]; e.y += e.vy; e.x += e.vx; e.life -= 0.024;
          if (e.life <= 0) { embers.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(255,220,90,${e.life})`;
          ctx.fillRect(Math.round(e.x), Math.round(e.y), 3, 3);
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]; sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.03; sp.life -= 0.016;
          if (sp.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = sp.life; ctx.fillStyle = sp.col; ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 4, 4); ctx.globalAlpha = 1;
        }
        ctx.restore();

        // 3-layer parallax snow + gentle vignette
        snow.forEach(s => {
          s.y += s.vy; s.x += s.vx + Math.sin(t + s.p) * 0.22;
          if (s.y > VIEW_H) { s.y = -4; s.x = Math.random() * VIEW_W; }
          if (s.x < 0) s.x = VIEW_W; if (s.x > VIEW_W) s.x = 0;
          ctx.fillStyle = `rgba(255,255,255,${s.a})`; ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        });
        if (ctx.createRadialGradient) {
          const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.66);
          vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,16,36,0.34)");
          ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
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
        window.removeEventListener("blur", onWinBlur);
        document.removeEventListener("visibilitychange", onVisChange);
        window.removeEventListener("pagehide", onLeave);
        window.removeEventListener("beforeunload", onLeave);
        document.removeEventListener("fullscreenchange", onFsChange);
        if (isFS) { isFS = false; }
        publish({ t: "bye", id: myId });
        if (bc) bc.close();
        if (client) { try { client.end(true); } catch {} }
      };
    }
  });
})();
