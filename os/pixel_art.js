/* ============================================================================
   os/pixel_art.js — High-Craft 16-Bit Winter Village Wallpaper Engine (8 Scenes)
   & Shaded 16x16 Pixel-Art Icon Generator (50 distinct handcrafted icons!)
   Internal pixel grid 480x270 scaled crisply -> zero "MS Paint" ugliness!
   ============================================================================ */
(function () {
  // -------- Coherent Curated Indie Pixel Palettes (Stardew / Celeste vibe) --------
  const SCENES = [
    { id: "village",   name: "Заснеженная деревня", sky: ["#0c1024", "#151d3b", "#222e59", "#374475", "#5a5078", "#94657d"] },
    { id: "aurora",    name: "Северное сияние",     sky: ["#050914", "#0a162b", "#102840", "#163f52", "#1c5460", "#28666a"] },
    { id: "hearth",    name: "Камин и вечер",       sky: ["#1a0e14", "#2e161b", "#4a221f", "#6b3124", "#94492d", "#bf6d37"] },
    { id: "cosmos",    name: "Космический Санта",   sky: ["#05040d", "#0b0920", "#141038", "#221854", "#38226e", "#5b2d82"] },
    { id: "icecastle", name: "Ледяной замок",       sky: ["#0a1529", "#13294a", "#1e4270", "#2f6196", "#4f86b8", "#84b6db"] },
    { id: "fair",      name: "Зимняя ярмарка",      sky: ["#110f24", "#221b3d", "#3a2957", "#5e3866", "#8c4a66", "#ba6b63"] },
    { id: "lapland",   name: "Лапландский лес",     sky: ["#070f1d", "#0e2036", "#173452", "#264e6e", "#3f6c8a", "#6e91a8"] },
    { id: "fireworks", name: "Салют над городом",   sky: ["#070814", "#111229", "#1c1a40", "#2b2459", "#422c69", "#69386b"] }
  ];

  // Bayer 4x4 ordered dithering matrix for velvety pixel-art sky gradients
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  let wpCanvas = null, wpCtx = null;
  let W = 480, H = 270;
  let currentScene = "village";
  let wpPaused = false;
  let wpShowSnow = true;
  let wpShowAurora = true;
  let wpShowSleigh = true;
  let wpSnowDensity = 1;
  let t = 0;

  const stars = Array.from({ length: 95 }, (_, i) => ({
    x: (i * 53 + (i % 7) * 19) % W,
    y: (i * 29 + (i % 5) * 13) % 135,
    s: i % 11 === 0 ? 2 : 1,
    p: i * 0.7
  }));

  const flakes = Array.from({ length: 140 }, (_, i) => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.25 - 0.12,
    vy: 0.25 + Math.random() * 0.55,
    z: Math.random() > 0.72 ? 2 : 1,
    p: Math.random() * Math.PI * 2
  }));

  const smoke = [];
  const bgBursts = [];
  let sleighX = -80;

  function px(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function drawDitheredSky(ctx, palette) {
    const bands = palette.length - 1;
    const skyH = 190;
    const bandH = skyH / bands;
    for (let y = 0; y < skyH; y++) {
      const f = y / bandH;
      const idx = Math.min(bands - 1, Math.floor(f));
      const frac = f - idx;
      const cA = palette[idx], cB = palette[idx + 1];
      if (frac < 0.25) {
        px(ctx, 0, y, W, 1, cA);
      } else if (frac > 0.8) {
        px(ctx, 0, y, W, 1, cB);
      } else {
        for (let x = 0; x < W; x++) {
          const thr = (BAYER[y & 3][x & 3] + 0.5) / 16;
          ctx.fillStyle = frac > thr ? cB : cA;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    px(ctx, 0, skyH, W, H - skyH, palette[bands]);
  }

  function drawPixelMoon(ctx, mx, my) {
    const r = 16;
    // Soft stepped halo
    for (let dy = -r - 12; dy <= r + 12; dy++) {
      for (let dx = -r - 12; dx <= r + 12; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r && d < r + 10 && ((dx + dy) & 1) === 0) {
          ctx.fillStyle = d < r + 5 ? "rgba(255,244,196,0.22)" : "rgba(255,244,196,0.09)";
          ctx.fillRect(mx + dx, my + dy, 1, 1);
        }
      }
    }
    // Shaded crescent moon
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          const shade = dx > 4 || dy > 6 ? "#e8d294" : dx < -5 && dy < -5 ? "#fffdf0" : "#f7eaaf";
          ctx.fillStyle = shade;
          ctx.fillRect(mx + dx, my + dy, 1, 1);
        }
      }
    }
    // Subtle craters
    px(ctx, mx - 6, my - 2, 4, 3, "#e0c882");
    px(ctx, mx + 2, my + 4, 3, 2, "#e0c882");
    px(ctx, mx + 5, my - 5, 2, 2, "#e0c882");
  }

  function drawAurora(ctx) {
    if (!wpShowAurora && currentScene !== "aurora") return;
    const strength = currentScene === "aurora" ? 0.34 : 0.16;
    for (let band = 0; band < 2; band++) {
      for (let x = 0; x < W; x += 2) {
        const wave = Math.sin(x * 0.02 + t * (0.45 + band * 0.25) + band * 2) * 14 +
                     Math.cos(x * 0.045 - t * 0.3) * 6;
        const baseY = 38 + band * 26 + Math.round(wave);
        const h = 24 + Math.round(Math.sin(x * 0.03 + t) * 8);
        for (let dy = 0; dy < h; dy += 2) {
          const fade = 1 - dy / h;
          const col = band === 0
            ? `rgba(88, 240, 178, ${(strength * fade).toFixed(2)})`
            : `rgba(116, 204, 255, ${(strength * 0.85 * fade).toFixed(2)})`;
          ctx.fillStyle = col;
          ctx.fillRect(x, baseY - dy, 2, 2);
        }
      }
    }
  }

  function drawMountains(ctx, yBase, colMain, colLight, colShadow) {
    for (let x = 0; x < W; x++) {
      const peak1 = Math.max(0, 56 - Math.abs(x - 110) * 0.55);
      const peak2 = Math.max(0, 74 - Math.abs(x - 245) * 0.62);
      const peak3 = Math.max(0, 62 - Math.abs(x - 390) * 0.58);
      const ridge = Math.round(Math.max(peak1, peak2, peak3) + Math.sin(x * 0.12) * 2);
      const yTop = yBase - ridge;
      const isLeftFace = (x < 110 && peak1 >= peak2) || (x >= 160 && x < 245 && peak2 >= peak1) || (x >= 320 && x < 390 && peak3 >= peak2);
      px(ctx, x, yTop, 1, H - yTop, isLeftFace ? colMain : colShadow);
      if (ridge > 28) {
        const capH = Math.min(18, Math.round((ridge - 26) * 0.6));
        px(ctx, x, yTop, 1, capH, isLeftFace ? colLight : "#a7bfd9");
      }
    }
  }

  function drawPine(ctx, x, y, scale = 1, lights = false) {
    const s = scale;
    px(ctx, x - 2 * s, y, 4 * s, 6 * s, "#4b2e22");
    const layers = 4;
    for (let i = 0; i < layers; i++) {
      const lw = Math.round((18 - i * 3.8) * s);
      const ly = Math.round(y - (i * 7 + 4) * s);
      const lh = Math.round(8 * s);
      // Shaded pine greens (light left, deep right)
      px(ctx, x - lw / 2, ly, lw, lh, "#163b36");
      px(ctx, x - lw / 2, ly, Math.ceil(lw * 0.55), lh, i % 2 === 0 ? "#1f5949" : "#256953");
      // Crisp snow cap on branches
      px(ctx, x - lw / 2 + 1, ly, Math.ceil(lw * 0.6), Math.max(2, Math.round(2 * s)), "#e9f2ff");
      px(ctx, x - lw / 2 + 1, ly + 1, lw - 2, 1, "#b4cbe6");
      if (lights && i < 3) {
        const cols = ["#ffd84a", "#ff6670", "#7be0ff", "#6df29c"];
        const c = cols[(i + Math.floor(t * 2 + x)) % cols.length];
        px(ctx, x - lw / 3, ly + Math.round(3 * s), 2, 2, c);
        px(ctx, x + lw / 4, ly + Math.round(4 * s), 2, 2, cols[(i + 2 + Math.floor(t * 2 + x)) % cols.length]);
      }
    }
    if (lights) {
      px(ctx, x - 1, y - Math.round((layers * 7 + 5) * s), 3, 3, "#ffe47a");
      px(ctx, x, y - Math.round((layers * 7 + 6) * s), 1, 5, "#fff8d6");
    }
  }

  function drawCabin(ctx, x, y, w = 58, h = 28) {
    // Ground shadow
    px(ctx, x - 4, y + h, w + 10, 4, "#8ba4c4");
    // Logs body
    px(ctx, x, y, w, h, "#593524");
    for (let ly = 0; ly < h; ly += 4) {
      px(ctx, x, y + ly, w, 1, "#452719");
      px(ctx, x, y + ly + 1, w - 4, 1, "#70442f");
    }
    // Stone chimney
    px(ctx, x + w - 16, y - 22, 10, 18, "#4c5369");
    px(ctx, x + w - 16, y - 22, 4, 18, "#67718c");
    px(ctx, x + w - 17, y - 23, 12, 3, "#e9f2ff");
    // Stepped snow-covered roof
    for (let i = 0; i < 16; i++) {
      const rw = w + 14 - i * 3;
      const rx = x - 7 + Math.round(i * 1.5);
      const ry = y - i;
      px(ctx, rx, ry, rw, 2, i > 11 ? "#ffffff" : "#dce8fa");
      if (i < 2) px(ctx, rx, ry + 2, rw, 2, "#8ca6c7");
    }
    // Hanging warm fairy lights under eaves
    const fCols = ["#ffd84a", "#ff6b7a", "#6be6ff", "#5cf29b"];
    for (let lx = x - 3; lx < x + w + 3; lx += 7) {
      const c = fCols[(Math.floor(lx / 7) + Math.floor(t * 2.5)) % fCols.length];
      px(ctx, lx, y + 2, 2, 2, c);
    }
    // Warm flickering glowing windows
    const glow = Math.sin(t * 4.2 + x) > 0.2 ? "#ffd86b" : "#ffbd4a";
    [x + 8, x + w - 22].forEach((wx) => {
      px(ctx, wx - 1, y + 9, 14, 12, "#2f1b12");
      px(ctx, wx, y + 10, 12, 10, glow);
      px(ctx, wx + 2, y + 11, 8, 4, "#fff2bd");
      px(ctx, wx + 5, y + 10, 2, 10, "#452719");
      px(ctx, wx, y + 14, 12, 2, "#452719");
      // Soft window snow reflection on ground
      px(ctx, wx - 2, y + h + 1, 16, 2, "rgba(255,216,107,0.28)");
    });
    // Door
    px(ctx, x + w / 2 - 5, y + h - 16, 10, 16, "#3b2216");
    px(ctx, x + w / 2 - 4, y + h - 15, 8, 15, "#6b3e28");
    px(ctx, x + w / 2 + 2, y + h - 8, 2, 2, "#ffd84a");
    // Tiny wreath on door
    px(ctx, x + w / 2 - 2, y + h - 13, 4, 4, "#287556");
    px(ctx, x + w / 2 - 1, y + h - 12, 2, 2, "#d94350");
  }

  function drawSnowman(ctx, x, y) {
    px(ctx, x - 6, y + 12, 14, 2, "#9bb3cf");
    px(ctx, x - 5, y + 4, 10, 9, "#e8f1ff");
    px(ctx, x - 4, y + 3, 8, 2, "#ffffff");
    px(ctx, x - 4, y - 4, 8, 8, "#eef5ff");
    // Scarf
    px(ctx, x - 4, y + 3, 8, 2, "#d94350");
    px(ctx, x + 2, y + 5, 2, 5, "#d94350");
    // Eyes & carrot
    px(ctx, x - 2, y - 2, 1, 1, "#182038");
    px(ctx, x + 1, y - 2, 1, 1, "#182038");
    px(ctx, x, y - 1, 4, 1, "#f29435");
    // Top hat
    px(ctx, x - 5, y - 5, 10, 1, "#262b40");
    px(ctx, x - 3, y - 9, 6, 4, "#262b40");
    px(ctx, x - 3, y - 6, 6, 1, "#d94350");
  }

  function drawLampPost(ctx, x, y) {
    px(ctx, x, y - 28, 2, 28, "#283047");
    px(ctx, x - 2, y - 29, 6, 2, "#283047");
    px(ctx, x - 1, y - 33, 4, 4, "#ffe47a");
    // Warm glow halo
    ctx.fillStyle = "rgba(255,216,107,0.16)";
    ctx.fillRect(x - 10, y - 40, 22, 18);
    ctx.fillStyle = "rgba(255,216,107,0.09)";
    ctx.fillRect(x - 15, y - 44, 32, 26);
  }

  function drawBigVillageTree(ctx, x, y) {
    drawPine(ctx, x, y, 1.95, true);
    // Pixel gifts underneath
    px(ctx, x - 16, y + 2, 8, 6, "#d94350"); px(ctx, x - 13, y + 2, 2, 6, "#ffd84a");
    px(ctx, x + 9, y + 1, 9, 7, "#3a7bd5"); px(ctx, x + 13, y + 1, 2, 7, "#fff2bd");
    px(ctx, x - 4, y + 4, 7, 5, "#2b9e63"); px(ctx, x - 1, y + 4, 1, 5, "#ff6b7a");
  }

  function drawFrozenPond(ctx, yStart) {
    for (let y = yStart; y < H; y++) {
      const shimmer = Math.sin(t * 2 + y * 0.4) > 0.35;
      px(ctx, 0, y, W, 1, y % 2 === 0 ? "#1f3559" : "#25406b");
      if (shimmer && y < yStart + 28) {
        const rx = 310 + Math.round(Math.sin(t + y) * 18);
        px(ctx, rx, y, 22 + (y - yStart), 1, "rgba(255,236,168,0.22)");
      }
      if (currentScene === "aurora" || wpShowAurora) {
        const ax = 80 + Math.round(Math.cos(t * 0.8 + y * 0.25) * 40);
        px(ctx, ax, y, 60, 1, "rgba(88,240,178,0.09)");
      }
    }
    // Ice shoreline lip
    px(ctx, 0, yStart - 2, W, 3, "#e9f2ff");
    px(ctx, 0, yStart + 1, W, 2, "#8db4de");
  }

  function tickWallpaper() {
    if (!wpCtx) return;
    if (document.hidden) { requestAnimationFrame(tickWallpaper); return; }
    if (!wpPaused) t += 0.025;
    const sc = SCENES.find(s => s.id === currentScene) || SCENES[0];
    const ctx = wpCtx;

    // 1. Dithered sky
    drawDitheredSky(ctx, sc.sky);

    // 2. Twinkling pixel stars
    stars.forEach(s => {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + s.p));
      ctx.fillStyle = `rgba(255,248,220,${a.toFixed(2)})`;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });

    // 3. Moon & Aurora
    drawAurora(ctx);
    drawPixelMoon(ctx, 375, 48);

    // 4. Santa sleigh across the night sky
    if (wpShowSleigh) {
      sleighX += wpPaused ? 0 : 0.28;
      if (sleighX > W + 70) sleighX = -90;
      const sy = 56 + Math.round(Math.sin(t * 1.8) * 4);
      // Reindeer + sleigh tiny silhouette
      px(ctx, sleighX, sy + 2, 10, 4, "#291815");
      px(ctx, sleighX + 2, sy - 1, 6, 3, "#b52432");
      px(ctx, sleighX + 1, sy + 6, 10, 1, "#ffd84a");
      px(ctx, sleighX + 10, sy + 3, 14, 1, "#ffd84a");
      px(ctx, sleighX + 18, sy + 1, 5, 3, "#3b2216");
      px(ctx, sleighX + 26, sy + 1, 5, 3, "#3b2216");
      px(ctx, sleighX + 31, sy + 1, 1, 1, "#ff4d5a"); // Rudolph nose!
      // Sparkle trail
      for (let i = 1; i <= 5; i++) {
        ctx.fillStyle = `rgba(255,220,110,${(0.7 - i * 0.12).toFixed(2)})`;
        ctx.fillRect(Math.floor(sleighX - i * 5), sy + 2 + ((i + Math.floor(t * 5)) % 3), 2, 1);
      }
    }

    // 5. Distant mountains & village silhouettes
    if (currentScene === "icecastle") {
      drawMountains(ctx, 185, "#2b5280", "#e6f5ff", "#1a3457");
      // Ice castle spires in center
      px(ctx, 210, 118, 60, 68, "#4c80b3");
      px(ctx, 224, 96, 32, 90, "#6fa2d4");
      px(ctx, 236, 74, 8, 22, "#a8d6ff");
      px(ctx, 206, 98, 10, 88, "#5d90c4");
      px(ctx, 264, 98, 10, 88, "#5d90c4");
      px(ctx, 235, 130, 10, 14, "#ffe89e");
    } else {
      drawMountains(ctx, 188, "#223154", "#cfe0f5", "#16203a");
    }

    // 6. Soft rolling snowfield ground
    px(ctx, 0, 186, W, 84, "#c8daf2");
    px(ctx, 0, 186, W, 4, "#eef5ff");
    px(ctx, 0, 198, W, 72, "#d8e6f8");
    // Snow hills
    for (let x = 0; x < W; x++) {
      const hill = Math.round(Math.sin(x * 0.015) * 4 + Math.cos(x * 0.032) * 2);
      px(ctx, x, 184 + hill, 1, 6, "#f4f8ff");
    }

    // 7. Distant pine treeline
    [20, 48, 76, 162, 190, 294, 326, 405, 438, 464].forEach((tx, idx) => {
      drawPine(ctx, tx, 188 + (idx % 3) * 3, 0.8 + (idx % 2) * 0.22, idx % 4 === 0);
    });

    // 8. Cozy village buildings & square tree
    drawCabin(ctx, 64, 178, 56, 26);
    drawCabin(ctx, 356, 174, 62, 28);
    drawBigVillageTree(ctx, 240, 196);
    drawSnowman(ctx, 174, 200);
    drawLampPost(ctx, 142, 208);
    drawLampPost(ctx, 316, 206);

    // Rising chimney smoke puffs
    if (!wpPaused && Math.random() < 0.08) {
      smoke.push({ x: 64 + 44, y: 154, life: 1 });
      smoke.push({ x: 356 + 50, y: 148, life: 1 });
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      if (!wpPaused) { s.y -= 0.22; s.x += 0.14; s.life -= 0.008; }
      if (s.life <= 0) { smoke.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(220,232,248,${(s.life * 0.45).toFixed(2)})`;
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.life < 0.5 ? 6 : 4, 4);
    }

    // 9. Frozen pond reflecting moon & aurora
    drawFrozenPond(ctx, 224);

    // 10. Optional background fireworks (fireworks scene or festival)
    if (currentScene === "fireworks" && !wpPaused && Math.random() < 0.025) {
      const fx = 60 + Math.random() * 360, fy = 26 + Math.random() * 70;
      const col = ["#ffd84a", "#ff5e6c", "#72e8ff", "#6df29c", "#ea80fc"][Math.floor(Math.random() * 5)];
      for (let i = 0; i < 18; i++) {
        const a = (Math.PI * 2 * i) / 18;
        const spd = 0.8 + Math.random() * 1.1;
        bgBursts.push({ x: fx, y: fy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, col, life: 1 });
      }
    }
    for (let i = bgBursts.length - 1; i >= 0; i--) {
      const b = bgBursts[i];
      b.x += b.vx; b.y += b.vy; b.vy += 0.02; b.life -= 0.018;
      if (b.life <= 0) { bgBursts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, b.life);
      px(ctx, b.x, b.y, 2, 2, b.col);
      ctx.globalAlpha = 1;
    }

    // 11. Foreground falling parallax pixel snow
    if (wpShowSnow) {
      const limit = Math.min(flakes.length, Math.round(flakes.length * wpSnowDensity));
      for (let i = 0; i < limit; i++) {
        const f = flakes[i];
        if (!wpPaused) {
          f.x += f.vx + Math.sin(t * 0.9 + f.p) * 0.08;
          f.y += f.vy * f.z * 0.7;
          if (f.y > H) { f.y = -2; f.x = Math.random() * W; }
          if (f.x < 0) f.x = W;
          if (f.x > W) f.x = 0;
        }
        ctx.fillStyle = f.z === 2 ? "rgba(255,255,255,0.9)" : "rgba(210,228,255,0.65)";
        ctx.fillRect(Math.floor(f.x), Math.floor(f.y), f.z, f.z);
      }
    }

    requestAnimationFrame(tickWallpaper);
  }

  function initWallpaper() {
    wpCanvas = document.getElementById("wpCanvas");
    if (!wpCanvas) return;
    wpCanvas.width = W;
    wpCanvas.height = H;
    wpCtx = wpCanvas.getContext("2d");
    wpCtx.imageSmoothingEnabled = false;
    tickWallpaper();
  }

  // -------- Handcrafted Multi-Tone 16x16 Pixel-Art Icon Sprites (50 icons!) --------
  // Draws crisp shaded 16x16 icons on real canvas with dark outlines & specular dots.
  function renderIcon(id, size = 40) {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 16;
    c.style.width = size + "px";
    c.style.height = size + "px";
    c.className = "px-icon-canvas";
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const d = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

    // Rich shaded base badge frame (cozy indie RPG icon tile)
    const drawFrame = (bg1, bg2, rim) => {
      d(1, 1, 14, 14, "#0d1224");
      d(2, 2, 12, 12, bg1);
      d(2, 8, 12, 6, bg2);
      d(2, 2, 12, 1, rim);
      d(2, 2, 1, 12, rim);
    };

    const MAP = {
      cmd: () => {
        drawFrame("#151c33", "#0b0f1f", "#5e74b5");
        d(1, 1, 14, 4, "#c73440"); d(2, 2, 12, 1, "#ff7882");
        d(3, 7, 2, 1, "#5bf299"); d(5, 8, 2, 1, "#5bf299"); d(3, 9, 2, 1, "#5bf299");
        d(8, 10, 5, 2, "#ffd866");
        d(11, 0, 3, 2, "#e84a5f"); d(14, 0, 2, 2, "#ffffff");
      },
      paint: () => {
        drawFrame("#f4efe6", "#d9cdb8", "#ffffff");
        d(4, 3, 9, 8, "#3e2723"); d(5, 4, 7, 6, "#87ceeb");
        d(6, 5, 2, 2, "#ffd866"); d(8, 7, 3, 3, "#e84a5f");
        d(3, 10, 4, 3, "#5bf299"); d(2, 12, 2, 2, "#f29435");
      },
      tree: () => {
        drawFrame("#162942", "#0f1c30", "#4d78ab");
        d(7, 1, 2, 2, "#ffd866"); d(6, 3, 4, 2, "#4cd97d");
        d(4, 5, 8, 3, "#2eb863"); d(3, 8, 10, 4, "#1e8c4b");
        d(5, 6, 1, 1, "#ff5e6c"); d(10, 7, 1, 1, "#72e8ff");
        d(4, 10, 1, 1, "#ffd866"); d(11, 10, 1, 1, "#ff5e6c");
        d(6, 12, 4, 3, "#6e4228");
      },
      card: () => {
        drawFrame("#b5283a", "#851828", "#ff8a96");
        d(2, 4, 12, 8, "#fff4e0"); d(3, 5, 10, 6, "#f7e3c3");
        d(2, 4, 6, 4, "#d93d4e"); d(8, 4, 6, 4, "#c43141");
        d(7, 6, 2, 2, "#ffd866");
      },
      fire: () => {
        drawFrame("#261214", "#170a0b", "#7d3830");
        d(3, 12, 10, 2, "#6e4228"); d(5, 7, 6, 5, "#ff7722");
        d(6, 4, 4, 6, "#ffb833"); d(7, 7, 2, 4, "#fff29e");
        d(4, 9, 2, 3, "#e84a33"); d(10, 9, 2, 3, "#e84a33");
      },
      salute: () => {
        drawFrame("#10142e", "#080b1c", "#475499");
        d(7, 5, 2, 2, "#ffffff"); d(4, 2, 2, 2, "#ffd866");
        d(10, 2, 2, 2, "#ff6b7a"); d(2, 6, 2, 2, "#72e8ff");
        d(12, 6, 2, 2, "#5bf299"); d(4, 10, 2, 2, "#ea80fc");
        d(10, 10, 2, 2, "#ffd866");
      },
      globe: () => {
        drawFrame("#18324d", "#102136", "#6498c9");
        d(4, 3, 8, 8, "#4ba6e8"); d(5, 2, 6, 10, "#68bef7");
        d(6, 5, 4, 4, "#2eb863"); d(7, 3, 2, 2, "#ffd866");
        d(5, 4, 1, 1, "#ffffff"); d(10, 7, 1, 1, "#ffffff");
        d(3, 11, 10, 3, "#6e4228"); d(4, 12, 8, 1, "#ffd866");
      },
      piano: () => {
        drawFrame("#2a223b", "#191326", "#78649e");
        d(2, 4, 12, 8, "#ffffff");
        d(5, 4, 2, 5, "#1a1a2e"); d(9, 4, 2, 5, "#1a1a2e");
        d(4, 9, 1, 3, "#b0b8cc"); d(8, 9, 1, 3, "#b0b8cc"); d(11, 9, 1, 3, "#b0b8cc");
      },
      drums: () => {
        drawFrame("#2b1c26", "#1a1017", "#8c567a");
        d(3, 4, 10, 8, "#e84a5f"); d(3, 4, 10, 2, "#fff4d4");
        d(3, 10, 10, 2, "#ffd866");
        d(5, 6, 2, 4, "#ffd866"); d(9, 6, 2, 4, "#ffd866");
      },
      radio: () => {
        drawFrame("#262038", "#171224", "#70629c");
        d(2, 5, 12, 8, "#405273"); d(3, 6, 10, 6, "#587099");
        d(4, 7, 4, 4, "#161d2e"); d(5, 8, 2, 2, "#72e8ff");
        d(10, 7, 2, 2, "#ffd866"); d(9, 10, 4, 1, "#5bf299");
        d(4, 2, 1, 3, "#cfd8e8"); d(4, 2, 7, 1, "#cfd8e8");
      },
      advent: () => {
        drawFrame("#9c2734", "#6b1822", "#eb6a79");
        d(3, 3, 10, 10, "#f5ead6");
        d(3, 3, 10, 3, "#d93d4e");
        d(5, 8, 2, 2, "#243052"); d(9, 8, 2, 2, "#243052");
        d(7, 10, 2, 2, "#d93d4e");
      },
      snake: () => {
        drawFrame("#132920", "#0b1a14", "#409e70");
        d(3, 4, 7, 2, "#4ef28f"); d(8, 6, 2, 5, "#2eb863");
        d(4, 9, 6, 2, "#4ef28f"); d(4, 5, 1, 1, "#0b1a14");
        d(11, 4, 2, 2, "#ff9933");
      },
      catch: () => {
        drawFrame("#182840", "#0d1726", "#5882b8");
        d(6, 2, 4, 4, "#ff9933"); d(7, 1, 2, 1, "#4ef28f");
        d(3, 10, 10, 4, "#b5283a"); d(2, 9, 12, 2, "#ffd866");
      },
      flappy: () => {
        drawFrame("#1a325c", "#0f203d", "#6ea0e8");
        d(10, 8, 4, 6, "#b5283a"); d(9, 7, 6, 2, "#ffffff");
        d(3, 5, 5, 4, "#ff5e6c"); d(3, 4, 4, 2, "#ffd866");
        d(7, 6, 2, 1, "#ffffff");
      },
      pong: () => {
        drawFrame("#10172b", "#090d1a", "#4e64a3");
        d(2, 4, 2, 7, "#72e8ff"); d(12, 6, 2, 7, "#ff5e6c");
        d(7, 7, 2, 2, "#ffffff");
      },
      breakout: () => {
        drawFrame("#141a33", "#0b0e1f", "#5463ab");
        d(2, 3, 3, 2, "#ff5e6c"); d(6, 3, 4, 2, "#ffd866"); d(11, 3, 3, 2, "#5bf299");
        d(2, 6, 4, 2, "#72e8ff"); d(7, 6, 3, 2, "#ea80fc"); d(11, 6, 3, 2, "#ff9933");
        d(5, 12, 6, 2, "#ffffff"); d(8, 9, 2, 2, "#ffffff");
      },
      shooter: () => {
        drawFrame("#131d36", "#0a1021", "#4d67a6");
        d(5, 3, 6, 4, "#4ef28f"); d(6, 4, 1, 1, "#000"); d(9, 4, 1, 1, "#000");
        d(7, 8, 2, 2, "#ffffff"); d(6, 11, 4, 3, "#e84a5f");
      },
      xo: () => {
        drawFrame("#1a223d", "#101529", "#5c6da3");
        d(7, 2, 1, 12, "#8ca0d4"); d(2, 7, 12, 1, "#8ca0d4");
        d(3, 3, 3, 3, "#ff5e6c"); d(4, 4, 1, 1, "#1a223d");
        d(9, 9, 3, 3, "#72e8ff"); d(10, 10, 1, 1, "#1a223d");
      },
      mines: () => {
        drawFrame("#2a2f42", "#1a1e2b", "#7a84a6");
        d(4, 4, 8, 8, "#3e4661");
        d(6, 6, 4, 4, "#11131c"); d(7, 4, 2, 8, "#11131c");
        d(4, 7, 8, 2, "#11131c"); d(6, 6, 2, 2, "#ff5e6c");
      },
      memory: () => {
        drawFrame("#2a1f47", "#19112e", "#876ac9");
        d(3, 3, 5, 10, "#ffd866"); d(4, 4, 3, 8, "#fff4c2");
        d(9, 3, 4, 10, "#e84a5f"); d(10, 6, 2, 2, "#ffd866");
      },
      g2048: () => {
        drawFrame("#f2b144", "#cc8925", "#ffe08c");
        d(3, 4, 4, 3, "#fff4d4"); d(9, 4, 4, 3, "#fff4d4");
        d(3, 9, 10, 4, "#543818"); d(5, 10, 6, 2, "#ffd866");
      },
      slots: () => {
        drawFrame("#3d1c2e", "#240e1a", "#a34e79");
        d(2, 4, 12, 8, "#ffd866"); d(3, 5, 10, 6, "#ffffff");
        d(4, 6, 2, 4, "#ff4d5a"); d(7, 6, 2, 4, "#2eb863"); d(10, 6, 2, 4, "#ffd866");
      },
      wheel: () => {
        drawFrame("#18213d", "#0e1426", "#5870b3");
        d(4, 3, 4, 5, "#ff5e6c"); d(8, 3, 4, 5, "#ffd866");
        d(4, 8, 4, 5, "#4ef28f"); d(8, 8, 4, 5, "#72e8ff");
        d(7, 7, 2, 2, "#ffffff");
      },
      clicker: () => {
        drawFrame("#382311", "#211408", "#a86d36");
        d(4, 4, 8, 8, "#ff9933"); d(5, 3, 6, 10, "#ffa94d");
        d(6, 5, 2, 2, "#ffd866"); d(7, 2, 2, 2, "#4ef28f");
      },
      quiz: () => {
        drawFrame("#1c2e54", "#101c36", "#6489d9");
        d(5, 3, 6, 2, "#ffd866"); d(9, 5, 2, 2, "#ffd866");
        d(7, 7, 2, 2, "#ffd866"); d(7, 11, 2, 2, "#ffffff");
      },
      blackjack: () => {
        drawFrame("#133b28", "#0a2417", "#48ad7d");
        d(3, 3, 7, 10, "#ffffff"); d(6, 4, 7, 9, "#e8f0ff");
        d(8, 6, 3, 4, "#d93d4e");
      },
      simon: () => {
        drawFrame("#181c2b", "#0d0f18", "#505a80");
        d(2, 2, 5, 5, "#ff5e6c"); d(9, 2, 5, 5, "#4ef28f");
        d(2, 9, 5, 5, "#ffd866"); d(9, 9, 5, 5, "#58a6ff");
      },
      explorer: () => {
        drawFrame("#1a243d", "#101729", "#5c75b3");
        d(2, 4, 5, 2, "#ffd866"); d(2, 5, 12, 8, "#f0b942");
        d(3, 6, 10, 6, "#ffd866");
      },
      notepad: () => {
        drawFrame("#1c2a3d", "#111b29", "#5d87bd");
        d(3, 2, 10, 12, "#fff9ed"); d(3, 2, 10, 2, "#6ea0e8");
        d(5, 6, 6, 1, "#5c6d8c"); d(5, 8, 6, 1, "#5c6d8c"); d(5, 10, 4, 1, "#5c6d8c");
      },
      sticky: () => {
        drawFrame("#f2cc4b", "#d9a926", "#fff09e");
        d(4, 5, 8, 1, "#594312"); d(4, 8, 6, 1, "#594312");
        d(11, 11, 3, 3, "#d9a926");
      },
      todo: () => {
        drawFrame("#1c3329", "#101f19", "#52a380");
        d(3, 4, 3, 3, "#4ef28f"); d(7, 5, 6, 1, "#e6f5ff");
        d(3, 9, 3, 3, "#4ef28f"); d(7, 10, 6, 1, "#e6f5ff");
      },
      calc: () => {
        drawFrame("#2c3447", "#1b202e", "#7988ab");
        d(3, 3, 10, 3, "#8ee8b6");
        d(3, 7, 2, 2, "#d8e2f7"); d(6, 7, 2, 2, "#d8e2f7"); d(9, 7, 4, 2, "#ff9933");
        d(3, 10, 2, 2, "#d8e2f7"); d(6, 10, 2, 2, "#d8e2f7"); d(9, 10, 4, 2, "#e84a5f");
      },
      olivier: () => {
        drawFrame("#1a2b20", "#0e1a12", "#4f9c6d");
        d(2, 7, 12, 5, "#dce9ff"); d(3, 5, 10, 4, "#fff2c2");
        d(4, 6, 2, 2, "#4ef28f"); d(8, 6, 2, 2, "#ff9933"); d(6, 7, 2, 1, "#e84a5f");
      },
      secretsanta: () => {
        drawFrame("#a82233", "#701320", "#eb6a7a");
        d(4, 5, 8, 8, "#ffdcc2"); d(4, 9, 8, 4, "#ffffff");
        d(3, 3, 10, 3, "#d93d4e"); d(12, 2, 2, 2, "#ffffff");
      },
      clock: () => {
        drawFrame("#1b2542", "#0f1629", "#5c75b3");
        d(3, 3, 10, 10, "#fff8eb"); d(4, 4, 8, 8, "#e6f0ff");
        d(7, 4, 2, 5, "#1b2542"); d(8, 7, 3, 2, "#d93d4e");
      },
      chat: () => {
        drawFrame("#1e365c", "#11213b", "#6496e0");
        d(2, 3, 12, 8, "#fff8eb"); d(4, 11, 3, 2, "#fff8eb");
        d(4, 6, 2, 2, "#e84a5f"); d(7, 6, 2, 2, "#ffd866"); d(10, 6, 2, 2, "#4ef28f");
      },
      wishlist: () => {
        drawFrame("#3d1c36", "#240e20", "#ad539a");
        d(3, 4, 10, 9, "#ffd866"); d(4, 5, 8, 7, "#ff5e6c");
        d(6, 6, 4, 4, "#fff2bd");
      },
      capsule: () => {
        drawFrame("#1c2e42", "#0f1c29", "#5f93cc");
        d(3, 5, 10, 6, "#6ec6ff"); d(5, 6, 6, 4, "#ffd866");
        d(2, 6, 2, 4, "#cfd8e8"); d(12, 6, 2, 4, "#cfd8e8");
      },
      bingo: () => {
        drawFrame("#1e2d4d", "#101a30", "#6185cc");
        d(3, 3, 10, 10, "#ffffff");
        d(3, 3, 4, 4, "#ff5e6c"); d(9, 5, 4, 4, "#4ef28f"); d(5, 9, 4, 4, "#ffd866");
      },
      wrapped: () => {
        drawFrame("#3b1e54", "#210e30", "#a66bd6");
        d(3, 9, 2, 4, "#4ef28f"); d(7, 6, 2, 7, "#ffd866"); d(11, 3, 2, 10, "#ff5e6c");
      },
      tarot: () => {
        drawFrame("#2a194a", "#170c2b", "#8a62d1");
        d(4, 2, 8, 12, "#ffd866"); d(5, 3, 6, 10, "#3b226b");
        d(7, 6, 2, 2, "#fff2bd"); d(6, 8, 4, 1, "#72e8ff");
      },
      oracle: () => {
        drawFrame("#10142e", "#060814", "#4d599e");
        d(3, 3, 10, 10, "#242c4d"); d(5, 5, 6, 6, "#ffffff");
        d(7, 6, 2, 4, "#10142e");
      },
      recipes: () => {
        drawFrame("#5c2824", "#3b1714", "#c96f67");
        d(3, 2, 10, 12, "#f5ead6"); d(3, 2, 2, 12, "#d93d4e");
        d(6, 5, 5, 1, "#6e4228"); d(6, 8, 5, 1, "#6e4228");
      },
      cinema: () => {
        drawFrame("#1b192e", "#0d0c1a", "#635ea3");
        d(2, 3, 12, 10, "#2c2f47"); d(4, 5, 8, 6, "#72e8ff");
        d(7, 6, 3, 4, "#ffd866");
      },
      world: () => {
        drawFrame("#102940", "#081826", "#4689bd");
        d(4, 3, 8, 10, "#3d8ee0"); d(5, 5, 3, 4, "#4ef28f"); d(9, 7, 3, 3, "#4ef28f");
      },
      weather: () => {
        drawFrame("#1c3c5c", "#10253b", "#6eaee6");
        d(4, 4, 7, 4, "#eef5ff"); d(3, 6, 10, 3, "#ffffff");
        d(5, 11, 2, 2, "#72e8ff"); d(10, 10, 2, 2, "#ffffff");
      },
      budget: () => {
        drawFrame("#183825", "#0c2115", "#4eb578");
        d(3, 4, 10, 8, "#ffd866"); d(4, 5, 8, 6, "#2eb863");
        d(7, 6, 2, 4, "#ffd866");
      },
      shop: () => {
        drawFrame("#592234", "#36111d", "#cc6283");
        d(3, 6, 10, 7, "#ffd866"); d(2, 3, 12, 3, "#ff5e6c");
        d(5, 3, 2, 3, "#ffffff"); d(9, 3, 2, 3, "#ffffff");
      },
      features: () => {
        drawFrame("#211f4a", "#11102b", "#7c75d4");
        d(3, 3, 4, 4, "#ffd866"); d(9, 3, 4, 4, "#4ef28f");
        d(3, 9, 4, 4, "#72e8ff"); d(9, 9, 4, 4, "#ff5e6c");
      },
      settings: () => {
        drawFrame("#2b344a", "#181f2e", "#7c8eb8");
        d(5, 5, 6, 6, "#cfd8eb"); d(7, 3, 2, 10, "#cfd8eb");
        d(3, 7, 10, 2, "#cfd8eb"); d(6, 6, 4, 4, "#2b344a");
      },
      remix: () => {
        drawFrame("#2d1847", "#180b29", "#9b6ee0");
        d(2, 4, 12, 8, "#1e284d");
        d(4, 6, 4, 4, "#72e8ff"); d(5, 7, 2, 2, "#0d1328");
        d(9, 6, 4, 4, "#ff5e6c"); d(10, 7, 2, 2, "#0d1328");
        d(7, 2, 2, 3, "#ffd84a");
        d(3, 12, 10, 2, "#4ef28f");
      },
      globalchat: () => {
        drawFrame("#122e42", "#0a1c29", "#64b5e8");
        d(2, 3, 9, 6, "#eef6ff"); d(4, 9, 2, 2, "#eef6ff");
        d(6, 7, 8, 5, "#4ef28f"); d(11, 12, 2, 2, "#4ef28f");
        d(4, 5, 5, 1, "#122e42"); d(8, 9, 4, 1, "#0a1c29");
      },
      museum: () => {
        drawFrame("#2a1f3d", "#181026", "#9a7bd6");
        d(3, 4, 10, 9, "#e6d8b8"); d(4, 5, 8, 7, "#f7eed6");
        d(6, 6, 4, 5, "#72e8ff"); d(7, 7, 2, 2, "#ffffff");
        d(2, 3, 12, 2, "#ffd84a");
      },
      stories: () => {
        drawFrame("#47261c", "#2b1610", "#c47458");
        d(2, 3, 12, 10, "#f7ecd5"); d(7, 3, 2, 10, "#8c4b32");
        d(4, 5, 2, 1, "#5c3424"); d(10, 5, 2, 1, "#5c3424");
        d(4, 8, 2, 1, "#5c3424"); d(10, 8, 2, 1, "#5c3424");
      },
      encyclopedia: () => {
        drawFrame("#19384a", "#0d202b", "#59a8cf");
        d(3, 2, 10, 12, "#2f749c"); d(3, 2, 2, 12, "#ffd84a");
        d(7, 5, 3, 2, "#72e8ff"); d(7, 8, 3, 3, "#ffffff");
      },
      challenges: () => {
        drawFrame("#1f3b26", "#102114", "#5bc475");
        d(4, 3, 8, 5, "#ffd84a"); d(6, 8, 4, 3, "#ffd84a");
        d(5, 11, 6, 2, "#f29435"); d(6, 4, 2, 2, "#fff8d6");
      },
      ideaslab: () => {
        drawFrame("#3b2e14", "#21190a", "#d9aa43");
        d(5, 3, 6, 6, "#ffd84a"); d(6, 4, 2, 2, "#ffffff");
        d(6, 9, 4, 2, "#9db0d4"); d(7, 11, 2, 2, "#6d7fa3");
      },
      foodlab: () => {
        drawFrame("#3b1c1f", "#240e11", "#cf636e");
        d(3, 8, 10, 4, "#eef4ff"); d(4, 5, 8, 4, "#f29435");
        d(6, 4, 4, 2, "#4ef28f"); d(10, 6, 2, 2, "#ffd84a");
      },
      riddles: () => {
        drawFrame("#261a42", "#140c26", "#9a75e0");
        d(5, 3, 6, 2, "#ffd84a"); d(9, 5, 2, 3, "#ffd84a");
        d(7, 7, 2, 2, "#ffd84a"); d(7, 11, 2, 2, "#72e8ff");
      },
      boost: () => {
        drawFrame("#3b1830", "#240c1d", "#e36ca8");
        d(4, 4, 3, 3, "#ff5e6c"); d(9, 4, 3, 3, "#ff5e6c");
        d(3, 6, 10, 3, "#ff5e6c"); d(5, 9, 6, 2, "#ff5e6c"); d(7, 11, 2, 2, "#ff5e6c");
      },
      avatars: () => {
        drawFrame("#182c42", "#0c1926", "#64a5e8");
        d(4, 3, 8, 7, "#ffd84a"); d(6, 5, 1, 2, "#0d1328"); d(9, 5, 1, 2, "#0d1328");
        d(3, 11, 10, 3, "#4ef28f");
      },
      dreams: () => {
        drawFrame("#1a2b47", "#0d182b", "#648fe0");
        d(7, 2, 2, 12, "#ffd84a"); d(2, 7, 12, 2, "#ffd84a");
        d(5, 5, 6, 6, "#fff8d6");
      },
      prompts500: () => { drawFrame("#241b45", "#140e29", "#9d7ae8"); d(4, 5, 8, 6, "#ffd84a"); d(6, 7, 4, 2, "#0d1328"); },
      tips500:    () => { drawFrame("#142e3b", "#0b1a21", "#57b2d4"); d(4, 4, 8, 2, "#4ef28f"); d(4, 7, 6, 2, "#eef6ff"); d(4, 10, 8, 2, "#72e8ff"); },
      toasts500:  () => { drawFrame("#3b2612", "#211408", "#e09f4a"); d(4, 4, 3, 5, "#ffd84a"); d(9, 4, 3, 5, "#ffd84a"); d(5, 9, 1, 3, "#fff"); d(10, 9, 1, 3, "#fff"); },
      nicks500:   () => { drawFrame("#1b2847", "#0e1529", "#7294e8"); d(3, 5, 10, 6, "#72e8ff"); d(5, 7, 6, 2, "#0d1328"); },
      palettes500:() => { drawFrame("#18182e", "#0c0c1a", "#7878ba"); d(3, 4, 2, 8, "#ff5e6c"); d(5, 4, 2, 8, "#ffd84a"); d(7, 4, 2, 8, "#4ef28f"); d(9, 4, 2, 8, "#72e8ff"); d(11, 4, 2, 8, "#ea80fc"); },
      chords500:  () => { drawFrame("#2d183b", "#180b21", "#b06bd6"); d(4, 4, 2, 7, "#ffd84a"); d(10, 3, 2, 8, "#72e8ff"); d(4, 4, 8, 2, "#4ef28f"); },
      gifts500:   () => { drawFrame("#451822", "#260b11", "#e8647e"); d(3, 6, 10, 7, "#ff5e6c"); d(7, 4, 2, 9, "#ffd84a"); d(3, 9, 10, 2, "#ffd84a"); },
      quests500:  () => { drawFrame("#1c3329", "#0e1c16", "#58bf8d"); d(4, 3, 8, 10, "#f7e8c3"); d(6, 5, 4, 2, "#d94350"); d(6, 9, 4, 2, "#287556"); },
      plans500:   () => { drawFrame("#192c40", "#0c1824", "#66a3e0"); d(3, 4, 3, 3, "#4ef28f"); d(7, 5, 6, 2, "#fff"); d(3, 9, 3, 3, "#ffd84a"); d(7, 10, 6, 2, "#fff"); },
      wiki500:    () => { drawFrame("#2b2618", "#17140b", "#c9b366"); d(3, 3, 10, 10, "#e6eefc"); d(5, 5, 6, 1, "#2b2618"); d(5, 7, 6, 1, "#2b2618"); d(5, 9, 4, 1, "#2b2618"); },
      omni100k:   () => { drawFrame("#2d1138", "#17071f", "#e879f9"); d(3, 3, 4, 4, "#ffd84a"); d(9, 3, 4, 4, "#72e8ff"); d(3, 9, 4, 4, "#4ef28f"); d(9, 9, 4, 4, "#ff5e6c"); d(6, 6, 4, 4, "#fff"); },
      grandlib:   () => { drawFrame("#1c2b1f", "#0d170f", "#73d98c"); d(3, 3, 3, 10, "#ff5e6c"); d(7, 4, 2, 9, "#ffd84a"); d(10, 3, 3, 10, "#72e8ff"); },
      tetris:     () => { drawFrame("#141a33", "#0b0e1f", "#6482d6"); d(3, 4, 6, 3, "#72e8ff"); d(7, 7, 6, 3, "#ff5e6c"); d(3, 10, 6, 3, "#ffd84a"); d(9, 10, 4, 3, "#4ef28f"); },
      runner:     () => { drawFrame("#12243d", "#091321", "#5a91cf"); d(2, 11, 12, 3, "#eef6ff"); d(4, 6, 4, 5, "#d94350"); d(10, 5, 3, 6, "#287556"); },
      hockey:     () => { drawFrame("#102742", "#081424", "#64a5e8"); d(7, 2, 2, 12, "#ffffff"); d(3, 6, 3, 3, "#72e8ff"); d(10, 7, 3, 3, "#ff5e6c"); d(7, 7, 2, 2, "#ffd84a"); },
      sleighrace: () => { drawFrame("#1b2540", "#0e1526", "#6f8fd6"); d(6, 5, 4, 7, "#d94350"); d(3, 9, 2, 3, "#287556"); d(11, 4, 2, 3, "#ffd84a"); },
      animator:   () => { drawFrame("#2d1a40", "#170c24", "#a870e0"); d(3, 4, 5, 8, "#72e8ff"); d(6, 4, 5, 8, "#ffd84a"); d(9, 4, 4, 8, "#ff5e6c"); },
      ascii_studio: () => { drawFrame("#162426", "#0b1414", "#59b5ad"); d(3, 3, 10, 10, "#0d1328"); d(4, 4, 8, 1, "#ffd84a"); d(4, 11, 8, 1, "#ffd84a"); d(5, 7, 6, 2, "#4ef28f"); },
      kanban:     () => { drawFrame("#1a243d", "#0e1424", "#6d88cf"); d(3, 4, 3, 8, "#ff5e6c"); d(7, 4, 2, 6, "#ffd84a"); d(10, 4, 3, 9, "#4ef28f"); },
      taskmgr:    () => { drawFrame("#11211b", "#08120e", "#4ef28f"); d(3, 10, 2, 3, "#4ef28f"); d(6, 7, 2, 6, "#ffd84a"); d(9, 4, 2, 9, "#72e8ff"); d(12, 6, 1, 7, "#ff5e6c"); },
      notifcenter:() => { drawFrame("#2c2214", "#171108", "#e0b14a"); d(5, 3, 6, 7, "#ffd84a"); d(4, 9, 8, 2, "#ffd84a"); d(7, 11, 2, 2, "#fff"); d(10, 2, 3, 3, "#ff5e6c"); },
      screensaver:() => { drawFrame("#0d1026", "#060814", "#8478e0"); d(4, 5, 8, 6, "#72e8ff"); d(6, 7, 4, 2, "#ffd84a"); d(3, 3, 2, 2, "#fff"); d(11, 11, 2, 2, "#ff5e6c"); },
      codepad:    () => { drawFrame("#111b2e", "#080e1a", "#5ca3e8"); d(3, 5, 2, 2, "#4ef28f"); d(5, 7, 2, 2, "#4ef28f"); d(3, 9, 2, 2, "#4ef28f"); d(8, 5, 5, 2, "#ffd84a"); d(8, 9, 4, 2, "#ff5e6c"); },
      pomodoro:   () => { drawFrame("#38151b", "#210a0f", "#eb6a7a"); d(4, 5, 8, 7, "#ff5e6c"); d(6, 3, 4, 2, "#4ef28f"); d(7, 7, 2, 3, "#fff"); },
      platformer: () => { drawFrame("#142642", "#0b1629", "#5c95d4"); d(2, 11, 12, 3, "#287556"); d(2, 10, 12, 2, "#eef6ff"); d(4, 6, 4, 4, "#d94350"); d(10, 5, 3, 3, "#ffd84a"); },
      passgen:    () => { drawFrame("#1c2638", "#0e141f", "#7f94bd"); d(5, 3, 6, 4, "#ffd84a"); d(6, 4, 4, 3, "#1c2638"); d(4, 7, 8, 6, "#ffd84a"); d(7, 9, 2, 2, "#0d1328"); },
      converter:  () => { drawFrame("#1a2b33", "#0e181c", "#64b5bd"); d(3, 5, 10, 2, "#72e8ff"); d(10, 3, 3, 4, "#72e8ff"); d(3, 9, 10, 2, "#ffd84a"); d(3, 9, 3, 4, "#ffd84a"); },
      moodtrack:  () => { drawFrame("#2b1c36", "#180f21", "#b87ee0"); d(4, 4, 8, 8, "#ffd84a"); d(6, 6, 1, 2, "#0d1328"); d(9, 6, 1, 2, "#0d1328"); d(6, 9, 4, 1, "#d94350"); },
      reaction:   () => { drawFrame("#1c2e22", "#0d1a11", "#4ef28f"); d(6, 2, 4, 6, "#ffd84a"); d(4, 7, 6, 3, "#ffd84a"); d(6, 10, 4, 4, "#ffd84a"); },
      cps:        () => { drawFrame("#3b1a1f", "#210b0e", "#ff5e6c"); d(4, 4, 8, 8, "#ffd84a"); d(7, 6, 2, 4, "#0d1328"); d(6, 7, 4, 2, "#0d1328"); },
      typing:     () => { drawFrame("#1c2438", "#0e1320", "#7294e8"); d(2, 5, 12, 7, "#dce9ff"); d(4, 7, 2, 1, "#0d1328"); d(7, 7, 2, 1, "#0d1328"); d(10, 7, 2, 1, "#0d1328"); d(5, 10, 6, 1, "#0d1328"); },
      breathe:    () => { drawFrame("#102936", "#081720", "#72e8ff"); d(4, 4, 8, 8, "#72e8ff"); d(6, 6, 4, 4, "#eef8ff"); },
      decider:    () => { drawFrame("#2b1c40", "#170e24", "#ea80fc"); d(4, 4, 8, 8, "#fff"); d(6, 6, 1, 1, "#0d1328"); d(9, 6, 1, 1, "#0d1328"); d(7, 9, 2, 1, "#d94350"); },
      mathtrain:  () => { drawFrame("#1c3329", "#0e1c16", "#5bc475"); d(4, 7, 8, 2, "#ffd84a"); d(7, 4, 2, 8, "#ffd84a"); },
      barcode_gen:() => { drawFrame("#181e2b", "#0b0e14", "#b8c9ea"); d(3, 3, 10, 10, "#fff"); d(4, 4, 2, 8, "#0d1328"); d(7, 4, 1, 8, "#0d1328"); d(9, 4, 3, 8, "#0d1328"); },
      metronome:  () => { drawFrame("#332314", "#1c130b", "#e09f4a"); d(5, 4, 6, 9, "#c87b3d"); d(7, 2, 2, 9, "#ffd84a"); d(6, 11, 4, 2, "#0d1328"); },
      morse_app:  () => { drawFrame("#14263b", "#0a1521", "#64a5e8"); d(3, 7, 2, 2, "#ffd84a"); d(6, 7, 4, 2, "#4ef28f"); d(11, 7, 2, 2, "#ffd84a"); },
      halloffame: () => { drawFrame("#3b2c0d", "#211705", "#ffd84a"); d(4, 3, 8, 5, "#ffd84a"); d(6, 8, 4, 3, "#f29435"); d(4, 11, 8, 2, "#ffd84a"); d(6, 4, 4, 2, "#fff"); },
      universe1m: () => { drawFrame("#120f33", "#07051a", "#a78bfa"); d(3, 3, 10, 10, "#1e1b4b"); d(4, 4, 2, 2, "#ffd84a"); d(10, 4, 2, 2, "#72e8ff"); d(6, 6, 4, 4, "#e879f9"); d(4, 10, 2, 2, "#4ef28f"); d(10, 10, 2, 2, "#ff5e6c"); d(7, 7, 2, 2, "#fff"); },
      qa2m:       () => { drawFrame("#0f2b22", "#071712", "#4ef28f"); d(3, 3, 10, 10, "#133b2e"); d(4, 8, 2, 2, "#4ef28f"); d(6, 10, 2, 2, "#4ef28f"); d(8, 8, 2, 2, "#4ef28f"); d(10, 6, 2, 2, "#4ef28f"); d(10, 4, 2, 2, "#ffd84a"); },
      pro_calc:   () => { drawFrame("#13263d", "#091321", "#64a5e8"); d(4, 3, 8, 3, "#4ef28f"); d(4, 7, 2, 2, "#dce9ff"); d(7, 7, 2, 2, "#dce9ff"); d(10, 7, 2, 2, "#ffd84a"); d(4, 10, 2, 2, "#dce9ff"); d(7, 10, 2, 2, "#dce9ff"); d(10, 10, 2, 2, "#ff5e6c"); },
      pro_conv:   () => { drawFrame("#122e36", "#08181c", "#58d1c9"); d(3, 5, 10, 2, "#72e8ff"); d(10, 3, 3, 3, "#72e8ff"); d(3, 9, 10, 2, "#ffd84a"); d(3, 9, 3, 3, "#ffd84a"); },
      pro_dev:    () => { drawFrame("#181a38", "#0a0c1f", "#9d7ae8"); d(3, 6, 2, 2, "#4ef28f"); d(5, 4, 1, 2, "#4ef28f"); d(5, 8, 1, 2, "#4ef28f"); d(7, 9, 3, 1, "#ffd84a"); d(11, 6, 2, 2, "#72e8ff"); d(10, 4, 1, 2, "#72e8ff"); d(10, 8, 1, 2, "#72e8ff"); },
      pro_text:   () => { drawFrame("#2b2316", "#171108", "#e0b14a"); d(3, 3, 10, 2, "#ffd84a"); d(7, 3, 2, 10, "#ffd84a"); d(5, 12, 6, 1, "#fff6dc"); },
      pro_fin:    () => { drawFrame("#132e22", "#091811", "#4ef28f"); d(3, 10, 2, 3, "#ff5e6c"); d(6, 8, 2, 5, "#ffd84a"); d(9, 5, 2, 8, "#72e8ff"); d(12, 3, 1, 10, "#4ef28f"); }
    };

    (MAP[id] || MAP.settings)();
    return c;
  }

  window.NYPixelArt = {
    SCENES,
    initWallpaper,
    setScene: (id) => { if (SCENES.some(s => s.id === id)) currentScene = id; },
    getScene: () => currentScene,
    setPaused: (v) => { wpPaused = !!v; },
    isPaused: () => wpPaused,
    setShowSnow: (v) => { wpShowSnow = !!v; },
    setSnowDensity: (v) => { wpSnowDensity = Math.max(0.2, Math.min(3, v)); },
    setShowAurora: (v) => { wpShowAurora = !!v; },
    setShowSleigh: (v) => { wpShowSleigh = !!v; },
    renderIcon
  };
})();
