/* ============================================================================
   os/os_powertools.js — Real OS Core Subsystems:
   • Alt+Q Live Window Switcher overlay
   • Window edge snap zones (left half, right half, maximize)
   • Global OS keyboard shortcuts (Alt+D, Alt+T, Alt+C, Alt+M, Alt+G, Alt+P...)
   • Notification History Log (intercepts NYOS.toast automatically)
   • Fullscreen Pixel Screensaver (bouncing 2027 logo + fireworks + snow)
   • Live FPS telemetry sampler
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const notifLog = [];
  let fps = 60;
  let ssActive = false;

  // 1. Intercept OS.toast to record real notification history
  const origToast = OS.toast;
  OS.toast = function (title, msg = "", kind = "info") {
    notifLog.unshift({ id: Date.now() + "-" + Math.random().toString(36).slice(2, 6), title, msg, kind, ts: new Date().toTimeString().slice(0, 8) });
    if (notifLog.length > 200) notifLog.pop();
    const badge = document.getElementById("tbNotifBadge");
    if (badge) badge.textContent = notifLog.length > 99 ? "99+" : String(notifLog.length);
    return origToast(title, msg, kind);
  };

  // 2. Real FPS telemetry sampler
  let frames = 0, lastT = performance.now();
  const sampleFps = (now) => {
    frames++;
    if (now - lastT >= 1000) {
      fps = Math.round((frames * 1000) / (now - lastT));
      frames = 0; lastT = now;
    }
    requestAnimationFrame(sampleFps);
  };
  requestAnimationFrame(sampleFps);

  // 3. Alt+Q Live Window Switcher Overlay
  let swEl = null, swIdx = 0;
  function showSwitcher() {
    const wins = Array.from(document.querySelectorAll(".os-window"));
    if (!wins.length) { OS.toast("Нет открытых окон", "Открой любое приложение!", "info"); return; }
    if (!swEl) {
      swEl = document.createElement("div");
      swEl.className = "os-switcher";
      document.body.appendChild(swEl);
    }
    swIdx = (swIdx + 1) % wins.length;
    swEl.innerHTML = wins.map((w, i) => {
      const id = w.dataset.app;
      const app = OS.apps.get(id);
      return `<div class="sw-item ${i === swIdx ? "active" : ""}" data-id="${id}">
        <span class="sw-name">${OS.esc(app ? app.name : id)}</span>
      </div>`;
    }).join("");
    swEl.classList.remove("hidden");
    swEl.querySelectorAll(".sw-item").forEach(el => {
      el.onclick = () => { OS.openApp(el.dataset.id); hideSwitcher(); };
    });
  }
  function hideSwitcher() { if (swEl) swEl.classList.add("hidden"); }

  // 4. Fullscreen Pixel Screensaver (Bouncing 2027 + Fireworks + Snow)
  function startScreensaver() {
    if (ssActive) return;
    ssActive = true;
    const ov = document.createElement("div");
    ov.className = "os-screensaver";
    const cv = document.createElement("canvas");
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    ov.appendChild(cv);
    const hint = document.createElement("div");
    hint.className = "ss-hint";
    hint.textContent = "Кликни или нажми любую клавишу для выхода из скринсейвера";
    ov.appendChild(hint);
    document.body.appendChild(ov);

    const ctx = cv.getContext("2d");
    const cols = ["#ffd84a","#ff5e6c","#72e8ff","#4ef28f","#ea80fc","#f29435"];
    let lx = 120, ly = 120, vx = 2.6, vy = 2.1, ci = 0, raf;
    const snow = Array.from({ length: 90 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, s: Math.random() > 0.6 ? 4 : 2, vy: 0.7 + Math.random() * 1.4 }));
    const bursts = [];

    const boom = (x, y) => {
      const col = cols[Math.floor(Math.random() * cols.length)];
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24, spd = 1.4 + Math.random() * 2.8;
        bursts.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, col, life: 1 });
      }
    };

    const tick = () => {
      if (!ssActive) return;
      ctx.fillStyle = "rgba(8, 12, 26, 0.28)";
      ctx.fillRect(0, 0, cv.width, cv.height);
      snow.forEach(s => {
        s.y += s.vy; if (s.y > cv.height) { s.y = -4; s.x = Math.random() * cv.width; }
        ctx.fillStyle = "rgba(235,246,255,0.75)";
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
      });
      if (Math.random() < 0.03) boom(80 + Math.random() * (cv.width - 160), 60 + Math.random() * (cv.height * 0.6));
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]; b.x += b.vx; b.y += b.vy; b.vy += 0.04; b.life -= 0.015;
        if (b.life <= 0) { bursts.splice(i, 1); continue; }
        ctx.globalAlpha = b.life; ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, 4, 4); ctx.globalAlpha = 1;
      }
      lx += vx; ly += vy;
      if (lx < 16 || lx > cv.width - 210) { vx *= -1; ci = (ci + 1) % cols.length; boom(lx + 90, ly); }
      if (ly < 46 || ly > cv.height - 24) { vy *= -1; ci = (ci + 1) % cols.length; boom(lx + 90, ly); }
      ctx.fillStyle = cols[ci];
      ctx.font = "bold 36px 'Press Start 2P', monospace";
      ctx.fillText("2027!", lx, ly);
      raf = requestAnimationFrame(tick);
    };
    const onResize = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
    const exit = () => {
      ssActive = false; cancelAnimationFrame(raf); ov.remove();
      window.removeEventListener("keydown", exit);
      window.removeEventListener("resize", onResize);
      ov.removeEventListener("mousedown", exit);
      ov.removeEventListener("touchstart", exit);
    };
    window.addEventListener("resize", onResize);
    setTimeout(() => {
      window.addEventListener("keydown", exit);
      ov.addEventListener("mousedown", exit);
      ov.addEventListener("touchstart", exit, { passive: true });
    }, 150);
    tick();
  }

  // 5. Window Edge Snap Zones (left half / right half / full)
  let snapGhost = null, snapTarget = null, dragWinEl = null;
  function ensureGhost() {
    if (!snapGhost) {
      snapGhost = document.createElement("div");
      snapGhost.className = "os-snap-ghost hidden";
      document.body.appendChild(snapGhost);
    }
    return snapGhost;
  }
  window.addEventListener("mousemove", (e) => {
    if (e.buttons !== 1) return;
    const focused = document.querySelector(".os-window.focused");
    if (!focused || focused.classList.contains("maximized")) return;
    const g = ensureGhost();
    if (e.clientX <= 6) {
      snapTarget = "left"; dragWinEl = focused;
      g.style.cssText = "left:0;top:0;width:50vw;height:calc(100vh - 46px)";
      g.classList.remove("hidden");
    } else if (e.clientX >= window.innerWidth - 6) {
      snapTarget = "right"; dragWinEl = focused;
      g.style.cssText = "left:50vw;top:0;width:50vw;height:calc(100vh - 46px)";
      g.classList.remove("hidden");
    } else {
      snapTarget = null; dragWinEl = null; g.classList.add("hidden");
    }
  });
  window.addEventListener("mouseup", () => {
    if (snapTarget && dragWinEl) {
      const vw = window.innerWidth, vh = window.innerHeight - 46;
      dragWinEl.style.top = "0px";
      dragWinEl.style.height = vh + "px";
      dragWinEl.style.width = Math.floor(vw / 2) + "px";
      dragWinEl.style.left = snapTarget === "left" ? "0px" : Math.floor(vw / 2) + "px";
      if (snapGhost) snapGhost.classList.add("hidden");
      OS.toast("Окно закреплено", snapTarget === "left" ? "Левая половина" : "Правая половина");
    }
    snapTarget = null; dragWinEl = null;
  });

  // 6. Global OS Keyboard Shortcuts
  window.addEventListener("keydown", (e) => {
    if (!e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "q") { e.preventDefault(); showSwitcher(); }
    else if (k === "d") { e.preventDefault(); OS.minimizeAll(); }
    else if (k === "t") { e.preventDefault(); OS.tileWindows(); }
    else if (k === "c") { e.preventDefault(); OS.cascadeWindows(); }
    else if (k === "m") { e.preventDefault(); const m = A.toggleMute(); OS.toast(m ? "Звук выкл" : "Звук вкл"); }
    else if (k === "g") { e.preventDefault(); OS.state.showGarland = !OS.state.showGarland; OS.save(); OS.applyPreferences(); }
    else if (k === "p") { e.preventDefault(); OS.openApp("paint"); }
    else if (k === "s") { e.preventDefault(); OS.openApp("settings"); }
    else if (k === "enter") { e.preventDefault(); OS.openApp("cmd"); }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "Alt" && swEl && !swEl.classList.contains("hidden")) {
      const act = swEl.querySelector(".sw-item.active");
      if (act) OS.openApp(act.dataset.id);
      hideSwitcher();
    }
  });

  window.NYPower = {
    getNotifs: () => notifLog,
    clearNotifs: () => { notifLog.length = 0; },
    getFps: () => fps,
    startScreensaver,
    showSwitcher
  };
})();
