/* ============================================================================
   fx.js — Full-viewport Visual FX Engine (Snow, Fireworks, Aurora, Matrix,
   Confetti, Santa Sleigh, Sparkler, Lanterns, Rain, Screen Effects, Garland)
   ============================================================================ */
(function () {
  let backCanvas, backCtx, frontCanvas, frontCtx;
  let rafId = null;
  let w = 1, h = 1;
  let active = new Set();
  let particles = [];
  let fireworks = [];
  let sparks = [];
  let matrixCols = [];
  let sleigh = null;
  let ufo = null;
  let mouse = { x: 0, y: 0, inside: false };
  let trailKind = null;
  let snowMode = "gentle"; // gentle, heavy, blizzard, rainbow, gold, yellow
  let rainEmoji = "🍊";
  let lanternList = [];
  let stars = [];
  let shootingStars = [];
  let bubbles = [];
  let embers = [];
  let eqPhase = 0;
  let time = 0;
  let clickFireworks = false;
  let autoFireworkTimer = 0;
  let screenTimers = [];

  const COLORS = ["#ff5e5e", "#ffd84a", "#4cff6b", "#5ed7ff", "#d378ff", "#ff9b42", "#ffffff", "#61d6d6"];
  const MATRIX_CHARS = "01❄★✦✧❅❆*+#2027СНГДЕДМОРОЗЁЛКА";

  function init() {
    backCanvas = document.getElementById("fxBackCanvas");
    frontCanvas = document.getElementById("fxFrontCanvas");
    backCtx = backCanvas.getContext("2d");
    frontCtx = frontCanvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.inside = true;
      if (trailKind || active.has("sparkler")) {
        spawnTrail(e.clientX, e.clientY, active.has("sparkler") ? "sparkler" : trailKind);
      }
    });
    window.addEventListener("click", (e) => {
      if (clickFireworks && e.target.id !== "hiddenInput") {
        launchFirework(e.clientX, e.clientY);
      }
    });
    ensureLoop();
  }

  function resize() {
    w = window.innerWidth || 1024;
    h = window.innerHeight || 768;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (backCanvas) {
      backCanvas.width = w * dpr;
      backCanvas.height = h * dpr;
      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (frontCanvas) {
      const vp = document.getElementById("consoleViewport");
      const rect = vp ? vp.getBoundingClientRect() : { width: w, height: h };
      const fw = Math.max(1, Math.round(rect.width));
      const fh = Math.max(1, Math.round(rect.height));
      frontCanvas.width = fw * dpr;
      frontCanvas.height = fh * dpr;
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    initMatrix();
  }

  function initMatrix() {
    const cols = Math.ceil(w / 16);
    matrixCols = new Array(cols).fill(0).map(() => Math.random() * -50);
  }

  function ensureLoop() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function spawnSnow(count) {
    for (let i = 0; i < count; i++) {
      particles.push({
        kind: "snow",
        x: Math.random() * w,
        y: Math.random() * h - h,
        r: 1.5 + Math.random() * 3.5,
        vy: 0.6 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.8,
        a: 0.4 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function launchFirework(tx, ty, palette) {
    const x = tx !== undefined ? tx : w * (0.15 + Math.random() * 0.7);
    const y = ty !== undefined ? ty : h * (0.12 + Math.random() * 0.42);
    const color = palette || COLORS[Math.floor(Math.random() * COLORS.length)];
    const count = 42 + Math.floor(Math.random() * 36);
    const shapes = ["burst", "ring", "heart", "star"];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    for (let i = 0; i < count; i++) {
      let vx, vy;
      const angle = (Math.PI * 2 * i) / count;
      if (shape === "ring") {
        const spd = 3.2 + Math.random() * 0.5;
        vx = Math.cos(angle) * spd;
        vy = Math.sin(angle) * spd;
      } else if (shape === "heart") {
        const t = angle;
        vx = 16 * Math.pow(Math.sin(t), 3) * 0.22;
        vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.22;
      } else if (shape === "star") {
        const rad = i % 2 === 0 ? 4.4 : 2.1;
        vx = Math.cos(angle) * rad;
        vy = Math.sin(angle) * rad;
      } else {
        const spd = 1.4 + Math.random() * 4.4;
        vx = Math.cos(angle) * spd;
        vy = Math.sin(angle) * spd;
      }
      fireworks.push({
        x, y, vx, vy,
        color: Math.random() > 0.22 ? color : COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 1,
        decay: 0.011 + Math.random() * 0.012,
        r: 1.8 + Math.random() * 2.2
      });
    }
    if (window.NYAudio && Math.random() > 0.35) window.NYAudio.sfx.firework();
  }

  function spawnConfetti(count = 110) {
    for (let i = 0; i < count; i++) {
      particles.push({
        kind: "confetti",
        x: Math.random() * w,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 2 + Math.random() * 3.8,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 1
      });
    }
  }

  function spawnEmojiRain(emoji = "🍊", count = 42) {
    rainEmoji = emoji;
    for (let i = 0; i < count; i++) {
      particles.push({
        kind: "emoji",
        emoji,
        x: Math.random() * w,
        y: -40 - Math.random() * h * 0.7,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 2 + Math.random() * 3.2,
        size: 20 + Math.random() * 18,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.07
      });
    }
  }

  function spawnTrail(x, y, kind) {
    const vp = document.getElementById("consoleViewport");
    const rect = vp ? vp.getBoundingClientRect() : { left: 0, top: 0 };
    const lx = x - rect.left;
    const ly = y - rect.top;
    const count = kind === "sparkler" ? 5 : 2;
    for (let i = 0; i < count; i++) {
      sparks.push({
        x: lx, y: ly,
        vx: (Math.random() - 0.5) * (kind === "sparkler" ? 5.5 : 2.2),
        vy: (Math.random() - 0.5) * (kind === "sparkler" ? 5.5 : 2.2) - (kind === "sparkler" ? 0.8 : 0.4),
        life: 1,
        decay: kind === "sparkler" ? 0.045 : 0.03,
        color: kind === "sparkler" ? (Math.random() > 0.4 ? "#fff3a8" : "#ff9b42") :
               kind === "rainbow" ? COLORS[Math.floor(Math.random() * COLORS.length)] :
               kind === "ice" ? "#9be7ff" : "#f9f1a5",
        r: kind === "sparkler" ? 2.2 : 3,
        char: kind === "snow" ? "❄" : kind === "star" ? "✦" : kind === "mandarin" ? "🍊" : null
      });
    }
  }

  function startSleigh() {
    sleigh = { x: -260, y: 75 + Math.random() * 90, speed: 3.1 };
    active.add("sleigh");
    if (window.NYAudio) window.NYAudio.sfx.sleighBells();
  }

  function startUfo() {
    ufo = { x: -160, y: 120 + Math.random() * 110, speed: 4.2, phase: 0 };
    active.add("ufo");
  }

  function addScreenClass(cls, ms = 0) {
    const win = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount");
    if (!win) return;
    win.classList.remove(cls);
    void win.offsetWidth;
    win.classList.add(cls);
    if (ms > 0) {
      const t = setTimeout(() => win.classList.remove(cls), ms);
      screenTimers.push(t);
    }
  }

  function removeScreenClass(cls) {
    const win = document.getElementById("cmdWindow") || document.getElementById("cmdShellMount");
    if (win) win.classList.remove(cls);
  }

  function showGarland(mode = "classic") {
    const el = document.getElementById("garlandStrip");
    if (!el) return;
    el.classList.remove("hidden", "mode-chase", "mode-fast");
    if (mode === "chase") el.classList.add("mode-chase");
    if (mode === "fast") el.classList.add("mode-fast");
    el.innerHTML = "";
    const count = Math.max(16, Math.floor(window.innerWidth / 34));
    const palettes = {
      classic: ["#ff4b5c", "#ffd93d", "#6bcb77", "#4d96ff"],
      warm: ["#ffe066", "#ffb703", "#fb8500", "#fff3b0"],
      ice: ["#a8dadc", "#48cae4", "#00b4d8", "#caf0f8"],
      neon: ["#ff007f", "#00f5d4", "#fee440", "#9b5de5"],
      rgb: ["#ff0000", "#00ff00", "#0088ff"]
    };
    const pal = palettes[mode] || palettes.classic;
    for (let i = 0; i < count; i++) {
      const b = document.createElement("span");
      b.className = "garland-bulb";
      const c = pal[i % pal.length];
      b.style.color = c;
      b.style.background = c;
      b.style.animationDelay = `${(i * 0.14) % 1.6}s`;
      el.appendChild(b);
    }
    active.add("garland");
  }

  function hideGarland() {
    const el = document.getElementById("garlandStrip");
    if (el) el.classList.add("hidden");
    active.delete("garland");
  }

  function setFrost(on) {
    const el = document.getElementById("frostOverlay");
    if (el) el.classList.toggle("hidden", !on);
    if (on) active.add("frost"); else active.delete("frost");
  }

  function setCRT(on) {
    const el = document.getElementById("crtOverlay");
    if (el) el.classList.toggle("hidden", !on);
    if (on) active.add("crt"); else active.delete("crt");
  }

  function triggerBSOD() {
    const ov = document.getElementById("bsodOverlay");
    const pct = document.getElementById("bsodPct");
    const qr = document.getElementById("bsodQr");
    if (!ov) return;
    if (qr && !qr.children.length) {
      for (let i = 0; i < 64; i++) {
        const d = document.createElement("div");
        d.style.background = Math.random() > 0.45 ? "#0078d7" : "#ffffff";
        qr.appendChild(d);
      }
    }
    ov.classList.remove("hidden");
    let p = 0;
    const iv = setInterval(() => {
      p = Math.min(100, p + Math.floor(Math.random() * 18) + 7);
      if (pct) pct.textContent = String(p);
      if (p >= 100) clearInterval(iv);
    }, 280);
    const close = () => {
      clearInterval(iv);
      ov.classList.add("hidden");
      window.removeEventListener("keydown", close);
      ov.removeEventListener("click", close);
      if (window.NYEngine) window.NYEngine.focusInput();
    };
    setTimeout(() => {
      window.addEventListener("keydown", close);
      ov.addEventListener("click", close);
    }, 250);
  }

  function tick() {
    time += 0.016;
    const fc = frontCtx;
    const vp = document.getElementById("consoleViewport");
    const fw = vp ? vp.clientWidth : w;
    const fh = vp ? vp.clientHeight : h;
    if (frontCanvas && (Math.abs(frontCanvas.width - fw * Math.min(window.devicePixelRatio || 1, 2)) > 4)) {
      resize();
    }
    fc.clearRect(0, 0, fw, fh);
    if (backCtx) backCtx.clearRect(0, 0, w, h);

    // Aurora background ribbons (crisp stepped pixel bands)
    if (active.has("aurora")) {
      fc.save();
      const step = 18;
      for (let band = 0; band < 3; band++) {
        const col = band === 0 ? "rgba(78,242,143,0.16)" : band === 1 ? "rgba(114,232,255,0.14)" : "rgba(234,128,252,0.12)";
        fc.fillStyle = col;
        for (let x = 0; x <= fw; x += step) {
          const y = Math.round((64 + band * 44 + Math.sin(x * 0.009 + time * (0.9 + band * 0.3) + band) * 28) / 6) * 6;
          fc.fillRect(x, 0, step - 2, y);
        }
      }
      fc.restore();
    }

    // Equalizer disco bars
    if (active.has("equalizer")) {
      eqPhase += 0.14;
      const bars = 28;
      const bw = fw / bars;
      fc.save();
      for (let i = 0; i < bars; i++) {
        const amp = (Math.sin(eqPhase + i * 0.55) * 0.5 + 0.5) * (Math.cos(eqPhase * 0.7 + i * 0.25) * 0.4 + 0.6);
        const bh = 16 + amp * 110;
        fc.fillStyle = `hsla(${(i * 14 + time * 90) % 360}, 90%, 60%, 0.26)`;
        fc.fillRect(i * bw + 2, fh - bh, bw - 4, bh);
      }
      fc.restore();
    }

    // Matrix snow rain
    if (active.has("matrix")) {
      fc.save();
      fc.font = "15px Consolas, monospace";
      const cols = Math.min(matrixCols.length, Math.ceil(fw / 16));
      for (let i = 0; i < cols; i++) {
        const y = matrixCols[i] * 16;
        const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
        fc.fillStyle = active.has("snowmatrix") ? "rgba(180,240,255,0.65)" : "rgba(22,220,40,0.62)";
        fc.fillText(ch, i * 16, y);
        fc.fillStyle = "rgba(255,255,255,0.45)";
        fc.fillText(ch, i * 16, y - 16);
        if (y > fh && Math.random() > 0.96) matrixCols[i] = 0;
        else matrixCols[i] += active.has("snowmatrix") ? 0.45 : 0.7;
      }
      fc.restore();
    }

    // Twinkling pixel stars
    if (active.has("stars")) {
      if (!stars.length) {
        for (let i = 0; i < 90; i++) stars.push({ x: Math.random() * fw, y: Math.random() * fh, r: Math.random() > 0.7 ? 4 : 2, p: Math.random() * 6 });
      }
      for (const s of stars) {
        const a = 0.25 + 0.65 * Math.abs(Math.sin(time * 2 + s.p));
        fc.fillStyle = `rgba(255,243,176,${a})`;
        const px = Math.round(s.x / 2) * 2;
        const py = Math.round(s.y / 2) * 2;
        fc.fillRect(px, py, s.r, s.r);
      }
    }

    // Meteors / shooting stars
    if (active.has("meteors")) {
      if (Math.random() < 0.08) {
        shootingStars.push({ x: Math.random() * fw * 0.9, y: -10, vx: 6 + Math.random() * 5, vy: 4 + Math.random() * 3, life: 1 });
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const m = shootingStars[i];
        m.x += m.vx; m.y += m.vy; m.life -= 0.025;
        const grad = fc.createLinearGradient(m.x, m.y, m.x - m.vx * 10, m.y - m.vy * 10);
        grad.addColorStop(0, `rgba(255,255,220,${m.life})`);
        grad.addColorStop(1, "rgba(255,255,220,0)");
        fc.strokeStyle = grad;
        fc.lineWidth = 2.2;
        fc.beginPath();
        fc.moveTo(m.x, m.y);
        fc.lineTo(m.x - m.vx * 10, m.y - m.vy * 10);
        fc.stroke();
        if (m.life <= 0) shootingStars.splice(i, 1);
      }
    }

    // Fireplace embers
    if (active.has("embers")) {
      if (embers.length < 70) {
        embers.push({ x: Math.random() * fw, y: fh + 8, vx: (Math.random() - 0.5) * 1.4, vy: -1.2 - Math.random() * 2.5, r: 1.5 + Math.random() * 3, life: 1 });
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.x += e.vx + Math.sin(time * 3 + i) * 0.4;
        e.y += e.vy;
        e.life -= 0.008;
        fc.fillStyle = `rgba(255,${110 + Math.floor(e.life * 110)},20,${e.life * 0.85})`;
        fc.beginPath();
        fc.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        fc.fill();
        if (e.life <= 0 || e.y < -10) embers.splice(i, 1);
      }
    }

    // Champagne bubbles
    if (active.has("bubbles")) {
      if (bubbles.length < 55) {
        bubbles.push({ x: Math.random() * fw, y: fh + 10, r: 3 + Math.random() * 8, vy: -1.2 - Math.random() * 2.2, p: Math.random() * 6 });
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y += b.vy;
        b.x += Math.sin(time * 2 + b.p) * 0.6;
        fc.strokeStyle = "rgba(249,241,165,0.55)";
        fc.lineWidth = 1.4;
        fc.beginPath();
        fc.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        fc.stroke();
        if (b.y < -20) bubbles.splice(i, 1);
      }
    }

    // Floating lanterns
    if (active.has("lanterns")) {
      if (lanternList.length < 18 && Math.random() < 0.08) {
        lanternList.push({ x: Math.random() * fw, y: fh + 30, vy: -0.7 - Math.random() * 0.9, s: 12 + Math.random() * 12, p: Math.random() * 6 });
      }
      for (let i = lanternList.length - 1; i >= 0; i--) {
        const l = lanternList[i];
        l.y += l.vy;
        l.x += Math.sin(time + l.p) * 0.35;
        const g = fc.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.s * 1.6);
        g.addColorStop(0, "rgba(255,220,120,0.95)");
        g.addColorStop(0.5, "rgba(255,140,30,0.45)");
        g.addColorStop(1, "rgba(255,100,0,0)");
        fc.fillStyle = g;
        fc.beginPath();
        fc.arc(l.x, l.y, l.s * 1.6, 0, Math.PI * 2);
        fc.fill();
        fc.fillStyle = "#ffcf70";
        fc.fillRect(l.x - l.s * 0.35, l.y - l.s * 0.45, l.s * 0.7, l.s * 0.9);
        if (l.y < -60) lanternList.splice(i, 1);
      }
    }

    // Auto fireworks
    if (active.has("fireworks")) {
      autoFireworkTimer -= 1;
      if (autoFireworkTimer <= 0) {
        launchFirework(fw * (0.1 + Math.random() * 0.8), fh * (0.12 + Math.random() * 0.45));
        autoFireworkTimer = active.has("finale") ? 14 : 42;
      }
    }

    // Maintain snow loop
    if (active.has("snow")) {
      const target = snowMode === "blizzard" ? 190 : snowMode === "heavy" ? 130 : 72;
      const curSnow = particles.filter(p => p.kind === "snow").length;
      if (curSnow < target) spawnSnow(Math.min(6, target - curSnow));
    }

    // Particles (snow, confetti, emoji rain)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (p.kind === "snow") {
        const wind = snowMode === "blizzard" ? 4.2 : snowMode === "heavy" ? 1.1 : 0.2;
        p.x += p.vx + wind + Math.sin(time * 1.5 + p.phase) * 0.6;
        p.y += p.vy * (snowMode === "blizzard" ? 2.1 : snowMode === "heavy" ? 1.35 : 1);
        fc.fillStyle = snowMode === "rainbow" ? `hsla(${(p.x + time * 80) % 360},90%,75%,${p.a})` :
                       snowMode === "gold" ? `rgba(255,216,74,${p.a})` :
                       snowMode === "yellow" ? `rgba(249,241,165,${p.a})` :
                       `rgba(235,246,255,${p.a})`;
        const px = Math.round(p.x / 2) * 2;
        const py = Math.round(p.y / 2) * 2;
        const ps = p.r > 3.6 ? 6 : p.r > 2.4 ? 4 : 2;
        if (ps === 6) {
          // Tiny crisp pixel snowflake cross
          fc.fillRect(px + 2, py, 2, 6);
          fc.fillRect(px, py + 2, 6, 2);
        } else {
          fc.fillRect(px, py, ps, ps);
        }
        if (p.y > fh + 12 || p.x > fw + 20) {
          if (active.has("snow")) {
            p.y = -10;
            p.x = Math.random() * fw - (snowMode === "blizzard" ? 120 : 0);
          } else {
            particles.splice(i, 1);
          }
        }
      } else if (p.kind === "confetti") {
        p.x += p.vx + Math.sin(time * 3 + i) * 0.4;
        p.y += p.vy;
        p.rot += p.vrot;
        fc.save();
        fc.translate(p.x, p.y);
        fc.rotate(p.rot);
        fc.fillStyle = p.color;
        fc.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
        fc.restore();
        if (p.y > fh + 25) particles.splice(i, 1);
      } else if (p.kind === "emoji") {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        fc.save();
        fc.translate(p.x, p.y);
        fc.rotate(p.rot);
        fc.font = `${p.size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        fc.textAlign = "center";
        fc.textBaseline = "middle";
        fc.fillText(p.emoji, 0, 0);
        fc.restore();
        if (p.y > fh + 50) particles.splice(i, 1);
      }
    }

    // Crisp 8-bit Pixel Fireworks particles
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.055;
      f.vx *= 0.985;
      f.life -= f.decay;
      if (f.life <= 0) {
        fireworks.splice(i, 1);
        continue;
      }
      fc.globalAlpha = Math.max(0, Math.round(f.life * 4) / 4);
      fc.fillStyle = f.color;
      const fs = f.r > 2.8 ? 6 : 4;
      fc.fillRect(Math.round(f.x / 2) * 2, Math.round(f.y / 2) * 2, fs, fs);
      fc.globalAlpha = 1;
    }

    // Sparkler / cursor trail
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.08;
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      fc.globalAlpha = Math.max(0, s.life);
      if (s.char) {
        fc.fillStyle = s.color;
        fc.font = "14px sans-serif";
        fc.fillText(s.char, s.x, s.y);
      } else {
        fc.fillStyle = s.color;
        fc.beginPath();
        fc.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        fc.fill();
      }
      fc.globalAlpha = 1;
    }

    // Santa sleigh flyby
    if (sleigh) {
      sleigh.x += sleigh.speed;
      const sy = sleigh.y + Math.sin(time * 2.4) * 14;
      fc.save();
      fc.font = "26px 'Segoe UI Emoji', Consolas, sans-serif";
      fc.fillText("🦌🦌🛷🎅", sleigh.x, sy);
      fc.fillStyle = "rgba(249,241,165,0.6)";
      for (let t = 0; t < 8; t++) {
        fc.fillText("✦", sleigh.x - t * 14 - Math.random() * 6, sy + (Math.random() - 0.5) * 18);
      }
      fc.restore();
      if (sleigh.x > fw + 180) {
        sleigh = null;
        active.delete("sleigh");
      }
    }

    // UFO flyby
    if (ufo) {
      ufo.x += ufo.speed;
      const uy = ufo.y + Math.sin(time * 5) * 18;
      fc.save();
      fc.font = "28px 'Segoe UI Emoji', sans-serif";
      fc.fillText("🛸", ufo.x, uy);
      fc.restore();
      if (ufo.x > fw + 100) {
        ufo = null;
        active.delete("ufo");
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function stopAll() {
    active.clear();
    particles = [];
    fireworks = [];
    sparks = [];
    lanternList = [];
    shootingStars = [];
    bubbles = [];
    embers = [];
    stars = [];
    sleigh = null;
    ufo = null;
    trailKind = null;
    clickFireworks = false;
    hideGarland();
    setFrost(false);
    setCRT(false);
    for (const t of screenTimers) clearTimeout(t);
    screenTimers = [];
    const win = document.getElementById("cmdWindow");
    if (win) {
      win.classList.remove(
        "fx-shake", "fx-quake", "fx-bounce", "fx-invert", "fx-upsidedown",
        "fx-mirror", "fx-tilt", "fx-blur", "fx-retro", "fx-hue", "fx-pulse",
        "fx-disco-flash", "fx-glitch", "fx-spin", "fx-zoom", "fx-wave"
      );
    }
  }

  window.NYFX = {
    init,
    resize,
    active,
    toggleSnow: (mode = "gentle") => {
      snowMode = mode;
      active.add("snow");
      spawnSnow(mode === "blizzard" ? 120 : 60);
    },
    stopSnow: () => {
      active.delete("snow");
      particles = particles.filter(p => p.kind !== "snow");
    },
    startFireworks: (finale = false) => {
      active.add("fireworks");
      if (finale) active.add("finale");
      clickFireworks = true;
      launchFirework();
      autoFireworkTimer = finale ? 12 : 30;
    },
    launchFirework,
    spawnConfetti,
    spawnEmojiRain,
    setAurora: (on = true) => on ? active.add("aurora") : active.delete("aurora"),
    setStars: (on = true) => on ? active.add("stars") : active.delete("stars"),
    setMeteors: (on = true) => on ? active.add("meteors") : active.delete("meteors"),
    setEmbers: (on = true) => on ? active.add("embers") : active.delete("embers"),
    setBubbles: (on = true) => on ? active.add("bubbles") : active.delete("bubbles"),
    setLanterns: (on = true) => on ? active.add("lanterns") : active.delete("lanterns"),
    setEqualizer: (on = true) => on ? active.add("equalizer") : active.delete("equalizer"),
    setMatrix: (on = true, snow = false) => {
      if (on) {
        active.add("matrix");
        if (snow) active.add("snowmatrix"); else active.delete("snowmatrix");
        initMatrix();
      } else {
        active.delete("matrix");
        active.delete("snowmatrix");
      }
    },
    setSparkler: (on = true) => on ? active.add("sparkler") : active.delete("sparkler"),
    setTrail: (kind) => { trailKind = kind || null; if (kind) active.add("trail"); else active.delete("trail"); },
    setClickFireworks: (on = true) => { clickFireworks = on; },
    startSleigh,
    startUfo,
    showGarland,
    hideGarland,
    setFrost,
    setCRT,
    addScreenClass,
    removeScreenClass,
    triggerBSOD,
    stopAll,
    getStatus: () => Array.from(active)
  };
})();
