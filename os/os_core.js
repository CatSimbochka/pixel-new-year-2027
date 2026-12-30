/* ============================================================================
   os/os_core.js — Pixel Village OS 2027 Multi-Window Manager, Start Menu,
   Spotlight (Ctrl+K), Context Menu, Widgets, Toasts, Alt+Tab & Shared State
   ============================================================================ */
(function () {
  const OS_STORE = "pixel_ny_os_2027_v1";

  const defaultOS = {
    theme: "twilight",
    fontMode: "clean",
    scene: "village",
    iconSize: "md", // sm | md | lg
    iconFilter: "all",
    iconSort: "default", // default | name | cat
    showGarland: true,
    showCRT: true,
    showWidgets: true,
    showSnow: true,
    showAurora: true,
    showSleigh: true,
    reduceMotion: false,
    windowOpacity: 97,
    taskbarPos: "bottom",
    pinned: ["cmd", "paint", "tree", "snake", "fire", "features"],
    openedApps: [],
    usedFeatures: [],
    stickyNotes: [
      { id: "n1", text: "✨ План на 31.12:\n• Нарядить ёлку\n• Собрать оливье\n• Открыть 50 приложений!", color: "#f7dc72", x: 18, y: 18 }
    ],
    todos: [
      { text: "Купить мандарины", done: false },
      { text: "Загадать желание на 2027", done: false },
      { text: "Запустить салют в терминале", done: false }
    ],
    wishlist: [
      { title: "Тёплый свитер с оленями", price: "3500 ₽", done: false },
      { title: "Новый пет-проект мечты", price: "бесценно", done: false }
    ],
    giftsBudget: { limit: 15000, items: [{ who: "Мама", gift: "Шарф + свечи", cost: 3500 }, { who: "Друг", gift: "Настольная игра", cost: 2800 }] },
    adventOpened: [],
    bingoChecked: [],
    clickerCount: 0,
    clickerMult: 1,
    clickerAuto: 0,
    notepadText: "С Новым 2027 годом!\n\nЗдесь можно писать любые заметки, тосты и списки — всё сохраняется автоматически.",
    desktopNote: "★ Двойной клик или клик открывает любое из 50 приложений!"
  };

  let osState = loadOS();
  const apps = new Map();
  const appOrder = [];
  const features = new Map();
  const featureOrder = [];
  const openWindows = new Map(); // appId -> { el, app, z, minimized, maximized, shaded, savedRect }
  let zCounter = 100;
  let activeWinId = null;
  let cascadeOffset = 0;

  // DOM refs
  let iconGrid, winLayer, taskbarApps, startMenu, startSearch, startList, startCats;
  let spotlight, spotInput, spotResults, ctxMenu, toastStack, widgetDock;

  function loadOS() {
    try {
      const raw = localStorage.getItem(OS_STORE);
      if (!raw) return JSON.parse(JSON.stringify(defaultOS));
      return Object.assign(JSON.parse(JSON.stringify(defaultOS)), JSON.parse(raw));
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultOS));
    }
  }

  function saveOS() {
    try { localStorage.setItem(OS_STORE, JSON.stringify(osState)); } catch (e) {}
  }

  function regApp(def) {
    if (apps.has(def.id)) {
      console.warn("[NYOS] Duplicate app:", def.id);
      return;
    }
    apps.set(def.id, def);
    appOrder.push(def.id);
  }

  function regFeature(def) {
    if (features.has(def.id)) {
      console.warn("[NYOS] Duplicate feature:", def.id);
      return;
    }
    features.set(def.id, def);
    featureOrder.push(def.id);
  }

  /* ---- Toast Notifications ---- */
  function toast(title, msg = "", kind = "info") {
    if (!toastStack) return;
    const el = document.createElement("div");
    el.className = `os-toast toast-${kind}`;
    el.innerHTML = `<div class="toast-title">${esc(title)}</div>${msg ? `<div class="toast-msg">${esc(msg)}</div>` : ""}`;
    toastStack.appendChild(el);
    setTimeout(() => el.classList.add("show"), 10);
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 220);
    }, 3200);
    while (toastStack.children.length > 4) toastStack.firstChild.remove();
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---- Desktop Icon Grid ---- */
  function getSortedFilteredApps() {
    let list = appOrder.map(id => apps.get(id));
    if (osState.iconFilter && osState.iconFilter !== "all") {
      list = list.filter(a => a.category === osState.iconFilter);
    }
    if (osState.iconSort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    else if (osState.iconSort === "cat") list.sort((a, b) => a.category.localeCompare(b.category, "ru") || a.name.localeCompare(b.name, "ru"));
    return list;
  }

  function renderDesktopIcons() {
    if (!iconGrid) return;
    iconGrid.className = `desktop-grid size-${osState.iconSize}`;
    iconGrid.innerHTML = "";
    const list = getSortedFilteredApps();
    const pxSz = osState.iconSize === "sm" ? 32 : osState.iconSize === "lg" ? 48 : 40;
    const frag = document.createDocumentFragment();
    for (const app of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "os-desk-icon";
      btn.dataset.app = app.id;
      btn.title = `${app.name} — ${app.desc}`;
      const iconCanvas = window.NYPixelArt.renderIcon(app.icon || app.id, pxSz);
      const lbl = document.createElement("span");
      lbl.className = "os-desk-label";
      lbl.textContent = app.name;
      btn.appendChild(iconCanvas);
      btn.appendChild(lbl);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelectorAll(".os-desk-icon.selected").forEach(x => x.classList.remove("selected"));
        btn.classList.add("selected");
        openApp(app.id);
      });
      frag.appendChild(btn);
    }
    iconGrid.appendChild(frag);
  }

  /* ---- Multi-Window Manager ---- */
  function openApp(id) {
    const app = apps.get(id);
    if (!app) { toast("Приложение не найдено", id, "err"); return; }
    closeStartMenu();

    // Already open? Restore & focus!
    if (openWindows.has(id)) {
      const w = openWindows.get(id);
      w.minimized = false;
      w.el.classList.remove("minimized");
      focusWindow(id);
      if (id === "cmd" && window.NYEngine) window.NYEngine.focusInput();
      return;
    }

    // Track discovery
    if (!osState.openedApps.includes(id)) {
      osState.openedApps.push(id);
      if (window.NYEngine) window.NYEngine.grantXP(15);
      saveOS();
    }

    const win = document.createElement("section");
    win.className = "os-window";
    win.dataset.app = id;
    win.setAttribute("role", "dialog");
    win.setAttribute("aria-label", app.name);

    const vw = window.innerWidth, vh = window.innerHeight - 48;
    const isMobile = vw <= 720;
    const defW = Math.min(app.w || 680, vw - 30);
    const defH = Math.min(app.h || 460, vh - 30);
    cascadeOffset = (cascadeOffset + 26) % 156;
    const left = Math.max(12, Math.min(vw - defW - 12, Math.round((vw - defW) / 2) - 60 + cascadeOffset));
    const top = Math.max(12, Math.min(vh - defH - 12, 26 + cascadeOffset * 0.6));

    win.style.width = defW + "px";
    win.style.height = defH + "px";
    win.style.left = left + "px";
    win.style.top = top + "px";
    win.style.setProperty("--win-opacity", String((osState.windowOpacity || 97) / 100));

    // Titlebar
    const header = document.createElement("header");
    header.className = "os-win-title";
    const ic = window.NYPixelArt.renderIcon(app.icon || app.id, 18);
    header.innerHTML = `
      <div class="os-win-tl"></div>
      <div class="os-win-name">${esc(app.name)}</div>
      <div class="os-win-btns">
        <button type="button" class="ow-btn" data-act="shade" title="Свернуть в полоску">_</button>
        <button type="button" class="ow-btn" data-act="min" title="Свернуть">—</button>
        <button type="button" class="ow-btn" data-act="max" title="Развернуть">□</button>
        <button type="button" class="ow-btn ow-close" data-act="close" title="Закрыть">×</button>
      </div>`;
    header.querySelector(".os-win-tl").appendChild(ic);

    // Body
    const body = document.createElement("div");
    body.className = "os-win-body";

    // Resize corner
    const resizer = document.createElement("div");
    resizer.className = "os-win-resizer";

    win.appendChild(header);
    win.appendChild(body);
    win.appendChild(resizer);
    winLayer.appendChild(win);

    const record = { el: win, body, app, minimized: false, maximized: !!app.startMax || isMobile, shaded: false, savedRect: { left, top, width: defW, height: defH }, onClose: null };
    openWindows.set(id, record);

    if (record.maximized) {
      win.classList.add("maximized");
    }

    // Populate app UI
    try {
      const cleanup = app.render(body, {
        os: window.NYOS,
        close: () => closeWindow(id),
        setTitle: (t) => { header.querySelector(".os-win-name").textContent = t; },
        win: record
      });
      if (typeof cleanup === "function") record.onClose = cleanup;
    } catch (err) {
      console.error(err);
      body.innerHTML = `<div class="app-pad"><p>Ошибка запуска: ${esc(err.message)}</p></div>`;
    }

    // Events
    win.addEventListener("mousedown", () => focusWindow(id));
    header.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      toggleMaxWindow(id);
    });
    header.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "close") closeWindow(id);
      else if (act === "min") minWindow(id);
      else if (act === "max") toggleMaxWindow(id);
      else if (act === "shade") {
        record.shaded = !record.shaded;
        win.classList.toggle("shaded", record.shaded);
      }
    });

    // Drag
    let drag = false, dx = 0, dy = 0;
    header.addEventListener("mousedown", (e) => {
      if (record.maximized || e.target.closest("button")) return;
      drag = true;
      const r = win.getBoundingClientRect();
      dx = e.clientX - r.left; dy = e.clientY - r.top;
      e.preventDefault();
    });
    const onMove = (e) => {
      if (!drag) return;
      const nl = Math.max(-60, Math.min(window.innerWidth - 80, e.clientX - dx));
      const nt = Math.max(0, Math.min(window.innerHeight - 60, e.clientY - dy));
      win.style.left = nl + "px";
      win.style.top = nt + "px";
      record.savedRect.left = nl;
      record.savedRect.top = nt;
    };
    const onUp = () => { drag = false; rz = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);

    // Resize
    let rz = false;
    resizer.addEventListener("mousedown", (e) => {
      if (record.maximized) return;
      rz = true; e.preventDefault(); e.stopPropagation();
    });
    const onResizeMove = (e) => {
      if (!rz) return;
      const r = win.getBoundingClientRect();
      const nw = Math.max(260, e.clientX - r.left);
      const nh = Math.max(180, e.clientY - r.top);
      win.style.width = nw + "px";
      win.style.height = nh + "px";
      record.savedRect.width = nw;
      record.savedRect.height = nh;
      if (id === "cmd" && window.NYFX) window.NYFX.resize();
    };
    window.addEventListener("mousemove", onResizeMove);
    record.cleanupListeners = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousemove", onResizeMove);
      window.removeEventListener("mouseup", onUp);
    };

    focusWindow(id);
    renderTaskbar();
    if (window.NYAudio && !window.NYAudio.isMuted()) window.NYAudio.sfx.tick();
  }

  function focusWindow(id) {
    activeWinId = id;
    openWindows.forEach((w, wid) => {
      w.el.classList.toggle("focused", wid === id);
    });
    const w = openWindows.get(id);
    if (w) {
      w.el.style.zIndex = ++zCounter;
      if (id === "cmd" && window.NYFX) setTimeout(() => window.NYFX.resize(), 30);
    }
    renderTaskbar();
  }

  function minWindow(id) {
    const w = openWindows.get(id);
    if (!w) return;
    w.minimized = true;
    w.el.classList.add("minimized");
    if (activeWinId === id) activeWinId = null;
    renderTaskbar();
  }

  function toggleMaxWindow(id) {
    const w = openWindows.get(id);
    if (!w) return;
    w.maximized = !w.maximized;
    w.el.classList.toggle("maximized", w.maximized);
    if (!w.maximized) {
      w.el.style.left = w.savedRect.left + "px";
      w.el.style.top = w.savedRect.top + "px";
      w.el.style.width = w.savedRect.width + "px";
      w.el.style.height = w.savedRect.height + "px";
    }
    focusWindow(id);
    if (id === "cmd" && window.NYFX) setTimeout(() => window.NYFX.resize(), 40);
  }

  function closeWindow(id) {
    const w = openWindows.get(id);
    if (!w) return;
    if (w.onClose) { try { w.onClose(); } catch (e) {} }
    if (w.cleanupListeners) w.cleanupListeners();
    w.el.remove();
    openWindows.delete(id);
    if (activeWinId === id) {
      const last = Array.from(openWindows.keys()).pop() || null;
      activeWinId = last;
      if (last) focusWindow(last);
    }
    renderTaskbar();
  }

  function tileWindows() {
    const ids = Array.from(openWindows.keys()).filter(id => !openWindows.get(id).minimized);
    if (!ids.length) return;
    const cols = Math.ceil(Math.sqrt(ids.length));
    const rows = Math.ceil(ids.length / cols);
    const vw = window.innerWidth, vh = window.innerHeight - 48;
    const cw = Math.floor(vw / cols), ch = Math.floor(vh / rows);
    ids.forEach((id, idx) => {
      const w = openWindows.get(id);
      w.maximized = false; w.el.classList.remove("maximized");
      w.el.style.left = ((idx % cols) * cw + 4) + "px";
      w.el.style.top = (Math.floor(idx / cols) * ch + 4) + "px";
      w.el.style.width = (cw - 8) + "px";
      w.el.style.height = (ch - 8) + "px";
    });
    toast("Окна разложены плиткой", `${ids.length} шт.`);
  }

  function cascadeWindows() {
    const ids = Array.from(openWindows.keys());
    ids.forEach((id, i) => {
      const w = openWindows.get(id);
      w.minimized = false; w.maximized = false;
      w.el.classList.remove("minimized", "maximized");
      w.el.style.left = (28 + i * 28) + "px";
      w.el.style.top = (28 + i * 28) + "px";
      w.el.style.zIndex = ++zCounter;
    });
    toast("Окна выстроены каскадом");
  }

  function minimizeAll() {
    openWindows.forEach((w) => { w.minimized = true; w.el.classList.add("minimized"); });
    activeWinId = null;
    renderTaskbar();
  }

  function closeAll() {
    Array.from(openWindows.keys()).forEach(closeWindow);
  }

  function renderTaskbar() {
    if (!taskbarApps) return;
    taskbarApps.innerHTML = "";
    openWindows.forEach((w, id) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tb-app" + (id === activeWinId && !w.minimized ? " active" : "") + (w.minimized ? " minimized" : "");
      btn.appendChild(window.NYPixelArt.renderIcon(w.app.icon || id, 16));
      const sp = document.createElement("span");
      sp.textContent = w.app.name;
      btn.appendChild(sp);
      btn.addEventListener("click", () => {
        if (w.minimized) { w.minimized = false; w.el.classList.remove("minimized"); focusWindow(id); }
        else if (activeWinId === id) minWindow(id);
        else focusWindow(id);
      });
      taskbarApps.appendChild(btn);
    });
  }

  /* ---- Start Menu ---- */
  function toggleStartMenu() {
    const isHidden = startMenu.classList.toggle("hidden");
    if (!isHidden) {
      renderStartMenu("");
      startSearch.value = "";
      startSearch.focus();
    }
  }

  function closeStartMenu() {
    if (startMenu) startMenu.classList.add("hidden");
  }

  function renderStartMenu(query = "", cat = "all") {
    if (!startList) return;
    const q = query.trim().toLowerCase();
    const cats = ["all", ...new Set(appOrder.map(id => apps.get(id).category))];
    if (startCats) {
      startCats.innerHTML = "";
      cats.forEach(c => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "sm-cat" + (c === cat ? " active" : "");
        b.textContent = c === "all" ? `Все (${appOrder.length})` : c;
        b.onclick = () => renderStartMenu(startSearch.value, c);
        startCats.appendChild(b);
      });
    }
    startList.innerHTML = "";
    const filtered = appOrder.map(id => apps.get(id)).filter(a => {
      if (cat !== "all" && a.category !== cat) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.id.includes(q);
    });
    filtered.forEach(a => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sm-item";
      btn.appendChild(window.NYPixelArt.renderIcon(a.icon || a.id, 26));
      const txt = document.createElement("div");
      txt.innerHTML = `<div class="sm-name">${esc(a.name)}</div><div class="sm-desc">${esc(a.desc)}</div>`;
      btn.appendChild(txt);
      btn.onclick = () => openApp(a.id);
      startList.appendChild(btn);
    });
    const prof = document.getElementById("smProfileStats");
    if (prof && window.NYEngine) {
      prof.textContent = `Ур. ${window.NYEngine.getLevel()} • ${osState.openedApps.length}/${appOrder.length} прил. • ${osState.usedFeatures.length}/${featureOrder.length} функц. • ${window.NYEngine.state.coins} 🍊`;
    }
  }

  /* ---- Spotlight Quick Launcher (Ctrl+K): searches 50 Apps + 100 Features + 1000 CMD ---- */
  function openSpotlight() {
    spotlight.classList.remove("hidden");
    spotInput.value = "";
    renderSpotlight("");
    spotInput.focus();
  }

  function closeSpotlight() {
    spotlight.classList.add("hidden");
  }

  function renderSpotlight(query) {
    const q = query.trim().toLowerCase();
    spotResults.innerHTML = "";
    const hits = [];
    appOrder.forEach(id => {
      const a = apps.get(id);
      if (!q || a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || id.includes(q)) {
        hits.push({ kind: "ПРИЛОЖЕНИЕ", title: a.name, desc: a.desc, run: () => openApp(id) });
      }
    });
    featureOrder.forEach(id => {
      const f = features.get(id);
      if (!q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)) {
        hits.push({ kind: "ФУНКЦИЯ", title: f.name, desc: f.desc, run: () => runFeature(id) });
      }
    });
    if (window.NYEngine && q.length >= 2) {
      window.NYEngine.cmdOrder.forEach(k => {
        const c = window.NYEngine.commands.get(k);
        if (k.includes(q) || c.desc.toLowerCase().includes(q)) {
          hits.push({ kind: "CMD", title: k, desc: c.desc, run: () => { openApp("cmd"); setTimeout(() => window.NYEngine.execute(k), 60); } });
        }
      });
    }
    hits.slice(0, 40).forEach(h => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "spot-row";
      row.innerHTML = `<span class="spot-kind spot-${h.kind}">${h.kind}</span><span class="spot-title">${esc(h.title)}</span><span class="spot-desc">${esc(h.desc)}</span>`;
      row.onclick = () => { closeSpotlight(); h.run(); };
      spotResults.appendChild(row);
    });
    if (!hits.length) spotResults.innerHTML = `<div class="spot-empty">Ничего не найдено по «${esc(query)}»</div>`;
  }

  function runFeature(id) {
    const f = features.get(id);
    if (!f) return;
    try {
      f.run(window.NYOS);
      if (!osState.usedFeatures.includes(id)) {
        osState.usedFeatures.push(id);
        if (window.NYEngine) window.NYEngine.grantXP(5);
        saveOS();
      }
      toast(f.name, f.desc, "ok");
    } catch (e) {
      console.error(e);
      toast("Ошибка функции", e.message, "err");
    }
  }

  /* ---- Live Desktop Widgets ---- */
  function renderWidgets() {
    if (!widgetDock) return;
    widgetDock.classList.toggle("hidden", !osState.showWidgets);
    const cd = document.getElementById("wCountdown");
    if (cd && window.NYEngine) cd.textContent = window.NYEngine.timeTo2027();
    const stats = document.getElementById("wStats");
    if (stats && window.NYEngine) {
      stats.textContent = `${osState.openedApps.length}/${appOrder.length} прил. • ${osState.usedFeatures.length}/${featureOrder.length} ф. • ${window.NYEngine.state.coins} 🍊`;
    }
  }

  let stickyCleanups = [];
  function renderStickyNotes() {
    stickyCleanups.forEach(fn => fn());
    stickyCleanups = [];
    document.querySelectorAll(".os-sticky").forEach(el => el.remove());
    osState.stickyNotes.forEach(note => {
      const el = document.createElement("div");
      el.className = "os-sticky";
      el.style.background = note.color || "#f7dc72";
      if (note.left !== undefined) el.style.left = note.left + "px";
      else el.style.right = (note.right || 260) + "px";
      el.style.top = (note.y || 24) + "px";
      el.innerHTML = `<div class="sticky-head"><span>СТИКЕР</span><button type="button" class="sticky-del">×</button></div><textarea>${esc(note.text)}</textarea>`;
      el.querySelector("textarea").addEventListener("input", (e) => {
        note.text = e.target.value; saveOS();
      });
      let dg = false, dx = 0, dy = 0;
      const getPt = (e) => (e.touches && e.touches[0]) ? e.touches[0] : e;
      const onDown = (e) => {
        if (e.target.closest("button")) return;
        const p = getPt(e);
        dg = true; const r = el.getBoundingClientRect(); dx = p.clientX - r.left; dy = p.clientY - r.top;
      };
      const onMove = (e) => {
        if (!dg) return;
        const p = getPt(e);
        if (e.cancelable) e.preventDefault();
        note.left = Math.max(0, Math.min(window.innerWidth - 120, p.clientX - dx));
        note.y = Math.max(0, Math.min(window.innerHeight - 90, p.clientY - dy));
        el.style.right = "auto";
        el.style.left = note.left + "px";
        el.style.top = note.y + "px";
      };
      const onUp = () => { if (dg) { dg = false; saveOS(); } };
      const head = el.querySelector(".sticky-head");
      head.addEventListener("mousedown", onDown);
      head.addEventListener("touchstart", onDown, { passive: true });
      window.addEventListener("mousemove", onMove);
      window.addEventListener("touchmove", onMove, { passive: false });
      window.addEventListener("mouseup", onUp);
      window.addEventListener("touchend", onUp);
      const cleanup = () => {
        head.removeEventListener("mousedown", onDown);
        head.removeEventListener("touchstart", onDown);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("touchmove", onMove);
        window.removeEventListener("mouseup", onUp);
        window.removeEventListener("touchend", onUp);
      };
      stickyCleanups.push(cleanup);
      el.querySelector(".sticky-del").onclick = () => {
        cleanup();
        osState.stickyNotes = osState.stickyNotes.filter(n => n.id !== note.id);
        saveOS(); el.remove();
      };
      document.getElementById("desktop").appendChild(el);
    });
  }

  function spawnSticky(text = "Новая заметка к 2027 ✨", color = "#f7dc72") {
    osState.stickyNotes.push({ id: "n" + Date.now(), text, color, y: 40 + (osState.stickyNotes.length * 24) % 180, right: 270 });
    saveOS();
    renderStickyNotes();
  }

  /* ---- Theme & Visual Application ---- */
  function applyOSPreferences() {
    document.body.dataset.theme = osState.theme;
    document.body.dataset.font = osState.fontMode || "clean";
    document.body.classList.toggle("reduce-motion", !!osState.reduceMotion);
    document.body.classList.toggle("taskbar-top", osState.taskbarPos === "top");
    const gar = document.getElementById("osGarland");
    if (gar) gar.classList.toggle("hidden", !osState.showGarland);
    const crt = document.getElementById("osCrt");
    if (crt) crt.classList.toggle("hidden", !osState.showCRT);
    if (window.NYPixelArt) {
      window.NYPixelArt.setScene(osState.scene);
      window.NYPixelArt.setShowSnow(osState.showSnow);
      window.NYPixelArt.setShowAurora(osState.showAurora);
      window.NYPixelArt.setShowSleigh(osState.showSleigh);
    }
    document.querySelectorAll(".os-window").forEach(w => {
      w.style.setProperty("--win-opacity", String((osState.windowOpacity || 97) / 100));
    });
    renderWidgets();
    renderDesktopIcons();
  }

  function buildOSGarland(mode = "classic") {
    const el = document.getElementById("osGarland");
    if (!el) return;
    el.innerHTML = "";
    const pals = {
      classic: ["#ff6b7a", "#ffd84a", "#5bf299", "#72e8ff"],
      warm: ["#ffe082", "#ffb74d", "#ff8a65", "#fff3e0"],
      ice: ["#b3e5fc", "#4fc3f7", "#81d4fa", "#e1f5fe"],
      neon: ["#ff5e99", "#00f5d4", "#fee440", "#b388ff"]
    };
    const pal = pals[mode] || pals.classic;
    const count = Math.max(18, Math.floor(window.innerWidth / 38));
    for (let i = 0; i < count; i++) {
      const b = document.createElement("span");
      b.className = "os-bulb";
      const c = pal[i % pal.length];
      b.style.background = c;
      b.style.color = c;
      b.style.animationDelay = `${(i * 0.16) % 1.4}s`;
      el.appendChild(b);
    }
  }

  /* ---- Context Menu ---- */
  function setupContextMenu() {
    const desktop = document.getElementById("desktop");
    desktop.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".os-window")) return;
      e.preventDefault();
      ctxMenu.style.left = Math.min(window.innerWidth - 220, e.clientX) + "px";
      ctxMenu.style.top = Math.min(window.innerHeight - 280, e.clientY) + "px";
      ctxMenu.classList.remove("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!ctxMenu.contains(e.target)) ctxMenu.classList.add("hidden");
      if (!startMenu.contains(e.target) && !e.target.closest("#tbStartBtn")) closeStartMenu();
    });
    ctxMenu.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-ctx]");
      if (!b) return;
      ctxMenu.classList.add("hidden");
      const a = b.dataset.ctx;
      if (a === "nextScene") {
        const scs = window.NYPixelArt.SCENES;
        const idx = scs.findIndex(s => s.id === osState.scene);
        osState.scene = scs[(idx + 1) % scs.length].id; saveOS(); applyOSPreferences();
        toast("Новые обои", scs[(idx + 1) % scs.length].name);
      } else if (a === "sortName") { osState.iconSort = "name"; saveOS(); renderDesktopIcons(); }
      else if (a === "sortCat") { osState.iconSort = "cat"; saveOS(); renderDesktopIcons(); }
      else if (a === "sizeToggle") { osState.iconSize = osState.iconSize === "sm" ? "md" : osState.iconSize === "md" ? "lg" : "sm"; saveOS(); renderDesktopIcons(); }
      else if (a === "newSticky") spawnSticky();
      else if (a === "tile") tileWindows();
      else if (a === "cascade") cascadeWindows();
      else if (a === "widgets") { osState.showWidgets = !osState.showWidgets; saveOS(); applyOSPreferences(); }
      else if (a === "features") openApp("features");
      else if (a === "settings") openApp("settings");
      else if (a === "cmd") openApp("cmd");
      else if (a === "salute") { openApp("salute"); }
    });
  }

  /* ---- Init OS ---- */
  function initOS() {
    iconGrid = document.getElementById("desktopGrid");
    winLayer = document.getElementById("windowLayer");
    taskbarApps = document.getElementById("taskbarApps");
    startMenu = document.getElementById("startMenu");
    startSearch = document.getElementById("startSearch");
    startList = document.getElementById("startList");
    startCats = document.getElementById("startCats");
    spotlight = document.getElementById("spotlight");
    spotInput = document.getElementById("spotInput");
    spotResults = document.getElementById("spotResults");
    ctxMenu = document.getElementById("ctxMenu");
    toastStack = document.getElementById("toastStack");
    widgetDock = document.getElementById("widgetDock");

    window.NYPixelArt.initWallpaper();
    buildOSGarland("classic");
    applyOSPreferences();
    renderStickyNotes();
    setupContextMenu();

    document.getElementById("tbStartBtn").addEventListener("click", (e) => { e.stopPropagation(); toggleStartMenu(); });
    document.getElementById("tbSearchBtn").addEventListener("click", openSpotlight);
    document.getElementById("tbDesktopBtn").addEventListener("click", minimizeAll);
    document.getElementById("tbSoundIcon").addEventListener("click", () => {
      const m = window.NYAudio.toggleMute();
      document.getElementById("tbSoundIcon").textContent = m ? "✕" : "♪";
      toast(m ? "Звук выключен" : "Звук включён");
    });
    startSearch.addEventListener("input", () => renderStartMenu(startSearch.value));
    spotInput.addEventListener("input", () => renderSpotlight(spotInput.value));
    document.getElementById("spotClose").addEventListener("click", closeSpotlight);
    spotlight.addEventListener("click", (e) => { if (e.target === spotlight) closeSpotlight(); });

    // Widget quick buttons
    document.getElementById("wBtnCmd").onclick = () => openApp("cmd");
    document.getElementById("wBtnSalute").onclick = () => openApp("salute");
    document.getElementById("wBtnFeat").onclick = () => openApp("features");
    document.getElementById("wBtnRadio").onclick = () => openApp("radio");

    // Global OS shortcuts
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); openSpotlight();
      } else if (e.key === "Escape") {
        if (!spotlight.classList.contains("hidden")) closeSpotlight();
        closeStartMenu();
        ctxMenu.classList.add("hidden");
      }
    });

    // Live clock & widget updates
    function tickClock() {
      const now = new Date();
      const tEl = document.getElementById("tbTime");
      const dEl = document.getElementById("tbDate");
      if (tEl) tEl.textContent = now.toTimeString().slice(0, 5);
      if (dEl) dEl.textContent = now.toLocaleDateString("ru-RU");
      renderWidgets();
    }
    tickClock();
    setInterval(tickClock, 1000);

    // Filter tabs on desktop header bar
    document.querySelectorAll(".desk-filter-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".desk-filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        osState.iconFilter = btn.dataset.cat;
        renderDesktopIcons();
      });
    });

    window.addEventListener("resize", () => buildOSGarland("classic"));
  }

  window.NYOS = {
    state: osState,
    save: saveOS,
    apps,
    appOrder,
    features,
    featureOrder,
    regApp,
    regFeature,
    init: initOS,
    openApp,
    closeWindow,
    minWindow,
    toggleMaxWindow,
    focusWindow,
    tileWindows,
    cascadeWindows,
    minimizeAll,
    closeAll,
    openSpotlight,
    closeSpotlight,
    runFeature,
    spawnSticky,
    applyPreferences: applyOSPreferences,
    renderDesktopIcons,
    renderWidgets,
    renderStickyNotes,
    buildGarland: buildOSGarland,
    toast,
    esc,
    resetOS: () => {
      osState = JSON.parse(JSON.stringify(defaultOS));
      window.NYOS.state = osState;
      document.querySelectorAll(".desk-filter-btn").forEach(b => b.classList.toggle("active", b.dataset.cat === "all"));
      saveOS();
      applyOSPreferences();
      renderStickyNotes();
      toast("ОС сброшена", "Начинаем с чистого листа 2027!");
    }
  };
})();
