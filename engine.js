/* ============================================================================
   engine.js — Authentic Windows cmd.exe Shell Engine & Command Registry
   ============================================================================ */
(function () {
  const STORE_KEY = "ny2027_cmd_state_v1";

  const commands = new Map();
  const cmdOrder = [];
  const aliases = new Map();

  const defaultState = {
    xp: 0,
    coins: 100, // мандарины
    discovered: [],
    history: [],
    wishes: [],
    habits: [],
    memories: [],
    ornaments: [],
    achievements: [],
    capsule: null,
    promptTemplate: null,
    colorBg: "0",
    colorFg: "7",
    theme: "campbell",
    muted: false,
    fontSize: 15,
    streak: 1,
    lastDaily: null,
    totalRuns: 0,
    env: {
      USER: "DedMoroz",
      HOST: "NORTH-POLE-2027",
      YEAR: "2027",
      MOOD: "ПРАЗДНИЧНЫЙ",
      OS: "Windows_NT",
      LANG: "ru_RU",
      PATH: "C:\\Windows\\System32;C:\\NewYear2027\\Commands"
    }
  };

  let state = loadState();
  let histIdx = state.history.length;
  let draftInput = "";
  let inputHandler = null; // For interactive mini-games / prompts
  let activeTimerIds = [];
  let activeCancelFn = null;
  let tabMatches = [];
  let tabIndex = -1;
  let tabPrefix = "";
  let insertMode = false;
  let f7Selected = 0;

  // DOM refs
  let viewport, outputEl, inputLineEl, promptSpan, beforeCaret, caretEl, afterCaret, hiddenInput, suggestRow;
  let cmdWindow, titleBar, windowTitleEl, sysMenu, f7Popup, f7List, findBar, findInput, findCount;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultState));
      const parsed = JSON.parse(raw);
      return Object.assign(JSON.parse(JSON.stringify(defaultState)), parsed, {
        env: Object.assign({}, defaultState.env, parsed.env || {})
      });
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }

  function saveState() {
    try {
      const copy = Object.assign({}, state);
      if (copy.history.length > 250) copy.history = copy.history.slice(-250);
      localStorage.setItem(STORE_KEY, JSON.stringify(copy));
    } catch (e) {}
  }

  /* ---- Command Registry ---- */
  function reg(name, category, desc, fn, opts = {}) {
    const key = name.toLowerCase();
    if (commands.has(key)) {
      console.warn("[NYCMD] Duplicate command skipped:", key);
      return false;
    }
    const entry = {
      name: key,
      category,
      desc,
      fn,
      hidden: !!opts.hidden,
      xp: opts.xp !== undefined ? opts.xp : 10
    };
    commands.set(key, entry);
    cmdOrder.push(key);
    if (opts.aliases) {
      for (const a of opts.aliases) aliases.set(a.toLowerCase(), key);
    }
    return true;
  }

  function alias(aliasName, targetName) {
    aliases.set(aliasName.toLowerCase(), targetName.toLowerCase());
  }

  /* ---- Output Helpers ---- */
  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function scrollBottom() {
    if (!viewport) return;
    viewport.scrollTop = viewport.scrollHeight;
  }

  function print(text = "", cls = "") {
    const div = document.createElement("div");
    div.className = "line" + (cls ? " " + cls : "");
    div.textContent = text;
    outputEl.appendChild(div);
    trimBuffer();
    scrollBottom();
    return div;
  }

  function printHtml(html, cls = "") {
    const div = document.createElement("div");
    div.className = "line" + (cls ? " " + cls : "");
    div.innerHTML = html;
    outputEl.appendChild(div);
    trimBuffer();
    scrollBottom();
    return div;
  }

  function printAscii(art, cls = "fg-a") {
    const lines = Array.isArray(art) ? art : String(art).split("\n");
    const wrap = document.createElement("div");
    wrap.className = "line ascii " + cls;
    wrap.textContent = lines.join("\n");
    outputEl.appendChild(wrap);
    trimBuffer();
    scrollBottom();
    return wrap;
  }

  function printBox(title, bodyLines, colorCls = "fg-e") {
    const lines = Array.isArray(bodyLines) ? bodyLines : String(bodyLines).split("\n");
    const maxLen = Math.max(title.length + 2, ...lines.map(l => l.length), 36);
    const width = Math.min(maxLen + 2, 78);
    const bar = "═".repeat(width);
    const top = `╔${bar}╗`;
    const head = `║ ${title.padEnd(width - 1)}║`;
    const mid = `╠${bar}╣`;
    const bot = `╚${bar}╝`;
    const out = [top, head, mid];
    for (const raw of lines) {
      const wrapped = wrapText(raw, width - 2);
      for (const wl of wrapped) {
        out.push(`║ ${wl.padEnd(width - 1)}║`);
      }
    }
    out.push(bot);
    return printAscii(out, colorCls);
  }

  function wrapText(text, maxW) {
    if (!text) return [""];
    const words = String(text).split(/\s+/);
    const out = [];
    let cur = "";
    for (const word of words) {
      if ((cur + " " + word).trim().length <= maxW) {
        cur = (cur + " " + word).trim();
      } else {
        if (cur) out.push(cur);
        cur = word.length > maxW ? word.slice(0, maxW) : word;
      }
    }
    if (cur) out.push(cur);
    return out.length ? out : [""];
  }

  function printCmdLink(cmdName, label, cls = "fg-b") {
    return `<span class="cmd-link ${cls}" data-run="${escHtml(cmdName)}">${escHtml(label || cmdName)}</span>`;
  }

  function streamLines(lines, intervalMs = 180, cls = "", onDone = null) {
    let i = 0;
    const step = () => {
      if (i >= lines.length) {
        activeCancelFn = null;
        if (onDone) onDone();
        return;
      }
      const item = lines[i++];
      if (typeof item === "string") print(item, cls);
      else if (item && item.html) printHtml(item.html, item.cls || cls);
      else if (item && item.text !== undefined) print(item.text, item.cls || cls);
      const id = setTimeout(step, (item && item.delay) || intervalMs);
      activeTimerIds.push(id);
    };
    activeCancelFn = () => {
      for (const id of activeTimerIds) clearTimeout(id);
      activeTimerIds = [];
      activeCancelFn = null;
    };
    step();
  }

  function progressBar(label, durationMs = 1600, colorCls = "fg-a", onDone = null) {
    const line = print("", colorCls);
    const width = 28;
    const start = Date.now();
    let stopped = false;
    activeCancelFn = () => { stopped = true; activeCancelFn = null; };
    function frame() {
      if (stopped) return;
      const pct = Math.min(1, (Date.now() - start) / durationMs);
      const filled = Math.round(pct * width);
      const bar = "█".repeat(filled) + "░".repeat(width - filled);
      line.textContent = `${label} [${bar}] ${Math.round(pct * 100)}%`;
      scrollBottom();
      if (pct < 1) {
        const id = setTimeout(frame, 45);
        activeTimerIds.push(id);
      } else {
        activeCancelFn = null;
        if (onDone) onDone();
      }
    }
    frame();
  }

  function trimBuffer() {
    while (outputEl.children.length > 900) {
      outputEl.removeChild(outputEl.firstChild);
    }
  }

  function clear() {
    outputEl.innerHTML = "";
    hideSuggest();
  }

  /* ---- Prompt & Colors ---- */
  function getPrompt() {
    if (state.promptTemplate) {
      return state.promptTemplate
        .replace(/\$P/gi, window.NYVFS.getCwd())
        .replace(/\$G/gi, ">")
        .replace(/\$T/gi, new Date().toTimeString().slice(0, 8))
        .replace(/\$D/gi, new Date().toLocaleDateString("ru-RU"))
        .replace(/\$_/g, " ");
    }
    return window.NYVFS.getCwd() + ">";
  }

  function updatePrompt() {
    if (promptSpan) promptSpan.textContent = getPrompt();
  }

  function applyColors(bgHex, fgHex) {
    const valid = "0123456789abcdef";
    const bg = (bgHex || "0").toLowerCase();
    const fg = (fgHex || "7").toLowerCase();
    if (!valid.includes(bg) || !valid.includes(fg)) return false;
    if (bg === fg) return false;
    state.colorBg = bg;
    state.colorFg = fg;
    const root = document.documentElement;
    root.style.setProperty("--console-bg", `var(--c${bg})`);
    root.style.setProperty("--console-fg", `var(--c${fg})`);
    saveState();
    return true;
  }

  function setTitle(text) {
    if (windowTitleEl) windowTitleEl.textContent = text;
    document.title = text;
  }

  function setTheme(name) {
    state.theme = name === "legacy" ? "legacy" : "campbell";
    document.body.classList.toggle("theme-legacy", state.theme === "legacy");
    saveState();
  }

  function setFontSize(px) {
    const s = Math.max(11, Math.min(26, parseInt(px, 10) || 15));
    state.fontSize = s;
    document.documentElement.style.setProperty("--console-size", s + "px");
    saveState();
  }

  /* ---- Progression & Achievements ---- */
  function grantXP(amount, reason = "") {
    const prevLvl = getLevel();
    state.xp += amount;
    const newLvl = getLevel();
    if (newLvl > prevLvl) {
      print(`★ УРОВЕНЬ ПОВЫШЕН! Теперь ты Уровень ${newLvl} (${getRank()})!`, "fg-e bold");
      if (window.NYAudio) window.NYAudio.sfx.levelup();
      if (window.NYFX) window.NYFX.spawnConfetti(60);
    } else if (reason) {
      print(`[+${amount} XP] ${reason}`, "fg-8");
    }
    saveState();
  }

  function getLevel() {
    return Math.floor(Math.sqrt(state.xp / 50)) + 1;
  }

  function getRank() {
    const lvl = getLevel();
    if (lvl >= 25) return "Верховный Дед Мороз";
    if (lvl >= 18) return "Архимаг Вьюги";
    if (lvl >= 12) return "Повелитель Салютов";
    if (lvl >= 8) return "Старший Эльф";
    if (lvl >= 5) return "Инженер Гирлянд";
    if (lvl >= 3) return "Хранитель Мандаринов";
    return "Снежный Новичок";
  }

  function unlockAchievement(id, title, reward = 50) {
    if (state.achievements.includes(id)) return;
    state.achievements.push(id);
    state.coins += Math.floor(reward / 2);
    printHtml(`<span class="fg-e bold">🏆 ДОСТИЖЕНИЕ:</span> <span class="fg-f">${escHtml(title)}</span> <span class="fg-a">(+${reward} XP, +${Math.floor(reward / 2)} 🍊)</span>`);
    grantXP(reward);
    if (window.NYAudio) window.NYAudio.sfx.coin();
    saveState();
  }

  function trackCommand(name) {
    state.totalRuns++;
    if (!state.discovered.includes(name)) {
      state.discovered.push(name);
      state.xp += 10;
      state.coins += 2;
      const cnt = state.discovered.length;
      if (cnt === 1) unlockAchievement("first", "Первый шаг в Новый год!", 25);
      if (cnt === 10) unlockAchievement("c10", "Разведчик консоли (10 команд)", 50);
      if (cnt === 50) unlockAchievement("c50", "Праздничный хакер (50 команд)", 100);
      if (cnt === 100) unlockAchievement("c100", "Сотня чудес (100 команд)", 200);
      if (cnt === 250) unlockAchievement("c250", "Мастер терминала (250 команд)", 400);
      if (cnt === 500) unlockAchievement("c500", "Половина легенды (500 команд)", 700);
      if (cnt === 1000) unlockAchievement("c1000", "ВЛАСТЕЛИН 1000 КОМАНД!", 2027);
    }
    saveState();
  }

  /* ---- Input Caret Rendering ---- */
  function renderInput() {
    if (!hiddenInput) return;
    const val = hiddenInput.value;
    const pos = hiddenInput.selectionStart || 0;
    const before = val.slice(0, pos);
    const at = val.slice(pos, pos + 1);
    const after = val.slice(pos + 1);
    beforeCaret.textContent = before;
    if (insertMode) {
      caretEl.classList.add("insert-mode");
      caretEl.textContent = at || " ";
      afterCaret.textContent = after;
    } else {
      caretEl.classList.remove("insert-mode");
      caretEl.textContent = "_";
      afterCaret.textContent = val.slice(pos);
    }
    scrollBottom();
  }

  function focusInput() {
    if (!hiddenInput) return;
    if (!document.getElementById("findBar").classList.contains("hidden")) return;
    hiddenInput.focus({ preventScroll: true });
    viewport.classList.remove("unfocused");
    renderInput();
  }

  function setInputValue(val) {
    hiddenInput.value = val;
    hiddenInput.selectionStart = hiddenInput.selectionEnd = val.length;
    renderInput();
  }

  function hideSuggest() {
    suggestRow.classList.add("hidden");
    suggestRow.innerHTML = "";
    tabMatches = [];
    tabIndex = -1;
  }

  function showSuggest(items) {
    suggestRow.innerHTML = "";
    const slice = items.slice(0, 42);
    for (const name of slice) {
      const sp = document.createElement("span");
      sp.className = "suggest-item";
      sp.textContent = name;
      sp.addEventListener("mousedown", (e) => {
        e.preventDefault();
        setInputValue(name);
        hideSuggest();
        focusInput();
      });
      suggestRow.appendChild(sp);
    }
    if (items.length > slice.length) {
      const more = document.createElement("span");
      more.className = "fg-8";
      more.textContent = `...и ещё ${items.length - slice.length}`;
      suggestRow.appendChild(more);
    }
    suggestRow.classList.remove("hidden");
    scrollBottom();
  }

  /* ---- Execution Parser ---- */
  function parseArgs(line) {
    const tokens = [];
    let cur = "";
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if ((ch === '"' || ch === "'") && !quote) {
        quote = ch;
      } else if (ch === quote) {
        quote = null;
      } else if (ch === " " && !quote) {
        if (cur) { tokens.push(cur); cur = ""; }
      } else {
        cur += ch;
      }
    }
    if (cur) tokens.push(cur);
    return tokens;
  }

  function splitChained(line) {
    const parts = [];
    let cur = "";
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if ((ch === '"' || ch === "'") && !quote) quote = ch;
      else if (ch === quote) quote = null;
      if (ch === "&" && !quote) {
        if (line[i + 1] === "&") i++;
        if (cur.trim()) parts.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }

  function findClosest(query) {
    const q = query.toLowerCase();
    const list = cmdOrder;
    let best = [];
    for (const c of list) {
      if (c.includes(q) || q.includes(c)) {
        best.push({ c, d: Math.abs(c.length - q.length) });
      } else if (q.length >= 2) {
        const d = levenshtein(q, c);
        if (d <= 2) best.push({ c, d: d + 3 });
      }
    }
    best.sort((a, b) => a.d - b.d);
    return best.slice(0, 5).map(x => x.c);
  }

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 3) return 99;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  function runSingle(rawLine) {
    const line = rawLine.trim();
    if (!line) return;
    // Handle echo redirection to virtual file: echo text > file.txt
    if (/^echo\s+.+>\s*\S+/i.test(line)) {
      const m = line.match(/^echo\s+([\s\S]+?)>\s*(\S+)$/i);
      if (m) {
        const res = window.NYVFS.write(m[2], m[1].trim());
        if (res.ok) print(`Записано в файл ${m[2]}`, "fg-a");
        else print(res.error, "fg-c");
        return;
      }
    }
    const tokens = parseArgs(line);
    const rawCmd = (tokens[0] || "").toLowerCase();
    const args = tokens.slice(1);
    const rawArgs = line.slice((tokens[0] || "").length).trim();

    let resolved = rawCmd;
    if (!commands.has(resolved) && aliases.has(resolved)) {
      resolved = aliases.get(resolved);
    }
    const entry = commands.get(resolved);
    if (!entry) {
      if (window.NYAudio) window.NYAudio.sfx.error();
      print(`"${rawCmd}" не является внутренней или внешней`);
      print(`командой, исполняемой программой или пакетным файлом.`);
      const near = findClosest(rawCmd);
      if (near.length) {
        printHtml(`<span class="fg-8">Возможно, ты имел в виду: </span>` + near.map(c => printCmdLink(c, c, "fg-e")).join(", "));
      } else {
        printHtml(`<span class="fg-8">Попробуй </span>${printCmdLink("help", "help", "fg-b")}<span class="fg-8"> или </span>${printCmdLink("list", "list", "fg-b")}<span class="fg-8"> — доступно ${commands.size} команд!</span>`);
      }
      return;
    }

    try {
      trackCommand(entry.name);
      entry.fn({ args, raw: rawArgs, line, cmd: entry.name });
    } catch (err) {
      console.error(err);
      print(`ОШИБКА ВЫПОЛНЕНИЯ [${entry.name}]: ${err.message}`, "fg-c");
    }
    updatePrompt();
  }

  function execute(rawLine, opts = {}) {
    const trimmed = (rawLine || "").trim();
    if (!opts.silent) {
      print(getPrompt() + (rawLine || ""), "fg-7");
    }
    hideSuggest();

    // If an interactive mini-game / prompt owns input
    if (inputHandler && !opts.bypassHandler) {
      const fn = inputHandler;
      fn(trimmed);
      return;
    }

    if (!trimmed) return;

    if (!opts.noHistory) {
      if (state.history[state.history.length - 1] !== trimmed) {
        state.history.push(trimmed);
      }
      histIdx = state.history.length;
      saveState();
    }

    const parts = splitChained(trimmed);
    for (const part of parts) {
      runSingle(part);
    }
  }

  function cancelRunning() {
    if (activeCancelFn) activeCancelFn();
    for (const id of activeTimerIds) clearTimeout(id);
    activeTimerIds = [];
    if (inputHandler) {
      inputHandler = null;
      print("^C", "fg-c");
      print("Интерактивный режим прерван.", "fg-8");
    } else {
      print("^C", "fg-c");
    }
    closeGameOverlay();
    if (window.NYAudio) window.NYAudio.stopAll();
    updatePrompt();
    focusInput();
  }

  /* ---- Live Arcade Game Overlay API ---- */
  let gameLoopFn = null;
  let gameKeyDown = null;
  let gameKeyUp = null;
  let gameRaf = null;

  function openGameOverlay(title, hint, startFn) {
    closeGameOverlay();
    const ov = document.getElementById("gameOverlay");
    const tEl = document.getElementById("gameTitle");
    const hEl = document.getElementById("gameHint");
    const sEl = document.getElementById("gameScore");
    const canvas = document.getElementById("gameCanvas");
    if (!ov || !canvas) return;
    tEl.textContent = title;
    hEl.textContent = hint || "ESC / Ctrl+C — выход";
    sEl.textContent = "Счёт: 0";
    ov.classList.remove("hidden");
    const ctx = canvas.getContext("2d");
    const api = {
      canvas,
      ctx,
      w: canvas.width,
      h: canvas.height,
      setScore: (v) => { sEl.textContent = `Счёт: ${v}`; },
      onKeyDown: (fn) => { gameKeyDown = fn; },
      onKeyUp: (fn) => { gameKeyUp = fn; },
      loop: (fn) => {
        gameLoopFn = fn;
        let last = performance.now();
        const step = (now) => {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (!gameLoopFn) return;
          gameLoopFn(dt, now);
          gameRaf = requestAnimationFrame(step);
        };
        gameRaf = requestAnimationFrame(step);
      },
      close: closeGameOverlay
    };
    startFn(api);
    scrollBottom();
  }

  function closeGameOverlay() {
    gameLoopFn = null;
    gameKeyDown = null;
    gameKeyUp = null;
    if (gameRaf) cancelAnimationFrame(gameRaf);
    gameRaf = null;
    const ov = document.getElementById("gameOverlay");
    if (ov) ov.classList.add("hidden");
  }

  /* ---- F7 Popup ---- */
  function openF7() {
    if (!state.history.length) {
      print("История команд пуста.", "fg-8");
      return;
    }
    f7List.innerHTML = "";
    f7Selected = state.history.length - 1;
    state.history.forEach((cmd, idx) => {
      const div = document.createElement("div");
      div.className = "f7-item" + (idx === f7Selected ? " selected" : "");
      div.textContent = `${String(idx + 1).padStart(3, " ")}: ${cmd}`;
      div.addEventListener("click", () => {
        closeF7();
        setInputValue(cmd);
        execute(cmd);
        setInputValue("");
      });
      f7List.appendChild(div);
    });
    f7Popup.classList.remove("hidden");
    const sel = f7List.children[f7Selected];
    if (sel) sel.scrollIntoView({ block: "nearest" });
  }

  function closeF7() {
    f7Popup.classList.add("hidden");
    focusInput();
  }

  function moveF7(delta) {
    const items = f7List.children;
    if (!items.length) return;
    items[f7Selected].classList.remove("selected");
    f7Selected = (f7Selected + delta + items.length) % items.length;
    items[f7Selected].classList.add("selected");
    items[f7Selected].scrollIntoView({ block: "nearest" });
  }

  /* ---- Find Bar (Ctrl+F) ---- */
  function openFind() {
    findBar.classList.remove("hidden");
    findInput.focus();
    findInput.select();
    updateFind();
  }

  function closeFind() {
    findBar.classList.add("hidden");
    focusInput();
  }

  function updateFind() {
    const q = findInput.value.trim().toLowerCase();
    if (!q) { findCount.textContent = `${commands.size} шт.`; return; }
    const hits = cmdOrder.filter(k => {
      const c = commands.get(k);
      return c.name.includes(q) || c.desc.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
    });
    findCount.textContent = `${hits.length} шт.`;
  }

  /* ---- Window Chrome Interactions ---- */
  function setupWindowChrome() {
    const btnMin = document.getElementById("btnMin");
    if (!btnMin) {
      // Embedded inside Pixel Village OS 2027 window manager
      window.NYWindow = {
        maximize: () => window.NYOS && window.NYOS.toggleMaxWindow("cmd"),
        restore: () => window.NYOS && window.NYOS.openApp("cmd"),
        minimize: () => window.NYOS && window.NYOS.minWindow("cmd")
      };
      return;
    }
    const btnMax = document.getElementById("btnMax");
    const btnClose = document.getElementById("btnClose");
    const sysMenuBtn = document.getElementById("sysMenuBtn");
    const maxIcon = document.getElementById("maxIcon");
    const resizeHandle = document.getElementById("resizeHandle");

    let isMax = true;
    let savedRect = { left: 90, top: 60, width: 960, height: 600 };

    function setMaximized(max) {
      isMax = max;
      cmdWindow.classList.toggle("maximized", max);
      document.body.classList.toggle("state-maximized", max);
      resizeHandle.classList.toggle("hidden", max);
      if (max) {
        maxIcon.innerHTML = `<rect x="1.5" y="3.5" width="7" height="7" fill="none" stroke="currentColor" stroke-width="1"/><polyline points="3.5,3.5 3.5,1.5 10.5,1.5 10.5,8.5 8.5,8.5" fill="none" stroke="currentColor" stroke-width="1"/>`;
        btnMax.title = "Восстановить";
      } else {
        cmdWindow.style.left = savedRect.left + "px";
        cmdWindow.style.top = savedRect.top + "px";
        cmdWindow.style.width = savedRect.width + "px";
        cmdWindow.style.height = savedRect.height + "px";
        positionResize();
        maxIcon.innerHTML = `<rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1"/>`;
        btnMax.title = "Развернуть";
      }
      setTimeout(() => window.NYFX && window.NYFX.resize(), 40);
    }

    function positionResize() {
      const r = cmdWindow.getBoundingClientRect();
      resizeHandle.style.left = (r.right - 12) + "px";
      resizeHandle.style.top = (r.bottom - 12) + "px";
    }

    btnMax.addEventListener("click", () => setMaximized(!isMax));
    titleBar.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      setMaximized(!isMax);
    });
    btnMin.addEventListener("click", () => {
      cmdWindow.classList.add("minimized");
      document.body.classList.remove("state-maximized");
    });
    btnClose.addEventListener("click", () => {
      if (confirm("Закрыть новогодний терминал cmd.exe? (Можно открыть снова с рабочего стола!)")) {
        cmdWindow.classList.add("minimized");
        document.body.classList.remove("state-maximized");
      }
    });

    document.getElementById("tbCmdBtn").addEventListener("click", () => {
      cmdWindow.classList.remove("minimized");
      if (isMax) document.body.classList.add("state-maximized");
      focusInput();
    });
    document.getElementById("desktopCmdIcon").addEventListener("click", () => {
      cmdWindow.classList.remove("minimized");
      if (isMax) document.body.classList.add("state-maximized");
      focusInput();
    });
    document.getElementById("desktopTreeIcon").addEventListener("click", () => {
      cmdWindow.classList.remove("minimized");
      if (isMax) document.body.classList.add("state-maximized");
      execute("snow & garland & tree");
      focusInput();
    });
    document.getElementById("desktopGiftIcon").addEventListener("click", () => {
      cmdWindow.classList.remove("minimized");
      if (isMax) document.body.classList.add("state-maximized");
      execute("surprise");
      focusInput();
    });
    document.getElementById("tbSoundIcon").addEventListener("click", () => {
      const m = window.NYAudio.toggleMute();
      state.muted = m;
      document.getElementById("tbSoundIcon").textContent = m ? "🔇" : "🔊";
      saveState();
    });

    // Drag when restored
    let dragging = false, dx = 0, dy = 0;
    titleBar.addEventListener("mousedown", (e) => {
      if (isMax || e.target.closest("button")) return;
      dragging = true;
      const r = cmdWindow.getBoundingClientRect();
      dx = e.clientX - r.left;
      dy = e.clientY - r.top;
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      savedRect.left = Math.max(0, e.clientX - dx);
      savedRect.top = Math.max(0, e.clientY - dy);
      cmdWindow.style.left = savedRect.left + "px";
      cmdWindow.style.top = savedRect.top + "px";
      positionResize();
    });
    window.addEventListener("mouseup", () => { dragging = false; resizing = false; });

    // Resize handle
    let resizing = false;
    resizeHandle.addEventListener("mousedown", (e) => {
      resizing = true;
      e.preventDefault();
    });
    window.addEventListener("mousemove", (e) => {
      if (!resizing || isMax) return;
      const r = cmdWindow.getBoundingClientRect();
      savedRect.width = Math.max(460, e.clientX - r.left);
      savedRect.height = Math.max(280, e.clientY - r.top);
      cmdWindow.style.width = savedRect.width + "px";
      cmdWindow.style.height = savedRect.height + "px";
      positionResize();
      window.NYFX && window.NYFX.resize();
    });

    // System Menu
    sysMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      sysMenu.classList.toggle("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!sysMenu.contains(e.target) && e.target !== sysMenuBtn) sysMenu.classList.add("hidden");
    });
    sysMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      sysMenu.classList.add("hidden");
      const a = btn.dataset.action;
      if (a === "list") execute("list");
      else if (a === "help") execute("help");
      else if (a === "categories") execute("categories");
      else if (a === "find") openFind();
      else if (a === "history") openF7();
      else if (a === "surprise") execute("surprise");
      else if (a === "grandfinale") execute("grandfinale");
      else if (a === "stopfx") execute("stopfx");
      else if (a === "toggleSound") execute("mute");
      else if (a === "themeCampbell") setTheme("campbell");
      else if (a === "themeLegacy") setTheme("legacy");
      else if (a === "toggleCRT") window.NYFX.setCRT(!window.NYFX.active.has("crt"));
      else if (a === "cls") clear();
      else if (a === "restore") setMaximized(!isMax);
      else if (a === "close") execute("exit");
      focusInput();
    });

    // Live taskbar clock
    function updateClock() {
      const now = new Date();
      const tEl = document.getElementById("tbTime");
      const dEl = document.getElementById("tbDate");
      if (tEl) tEl.textContent = now.toTimeString().slice(0, 5);
      if (dEl) dEl.textContent = now.toLocaleDateString("ru-RU");
    }
    updateClock();
    setInterval(updateClock, 15000);

    // Expose toggle max/min for cmd commands
    window.NYWindow = {
      maximize: () => setMaximized(true),
      restore: () => setMaximized(false),
      minimize: () => {
        cmdWindow.classList.add("minimized");
        document.body.classList.remove("state-maximized");
      }
    };
  }

  /* ---- Keyboard & Event Setup ---- */
  function init() {
    viewport = document.getElementById("consoleViewport");
    outputEl = document.getElementById("output");
    inputLineEl = document.getElementById("inputLine");
    promptSpan = document.getElementById("promptSpan");
    beforeCaret = document.getElementById("beforeCaret");
    caretEl = document.getElementById("caret");
    afterCaret = document.getElementById("afterCaret");
    hiddenInput = document.getElementById("hiddenInput");
    suggestRow = document.getElementById("suggestRow");
    cmdWindow = document.getElementById("cmdWindow");
    titleBar = document.getElementById("titleBar");
    windowTitleEl = document.getElementById("windowTitle");
    sysMenu = document.getElementById("sysMenu");
    f7Popup = document.getElementById("f7Popup");
    f7List = document.getElementById("f7List");
    findBar = document.getElementById("findBar");
    findInput = document.getElementById("findInput");
    findCount = document.getElementById("findCount");

    // Apply saved settings
    setTheme(state.theme);
    setFontSize(state.fontSize);
    applyColors(state.colorBg, state.colorFg);
    window.NYAudio.setMuted(state.muted);
    updatePrompt();
    setupWindowChrome();
    window.NYFX.init();

    // Find bar events
    findInput.addEventListener("input", updateFind);
    findInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeFind();
      else if (e.key === "Enter") {
        const q = findInput.value.trim();
        closeFind();
        if (q) execute(`findcmd ${q}`);
      }
    });
    document.getElementById("findRunBtn").addEventListener("click", () => {
      const q = findInput.value.trim();
      closeFind();
      if (q) execute(`findcmd ${q}`);
    });
    document.getElementById("findCloseBtn").addEventListener("click", closeFind);

    // Clickable command links inside output
    outputEl.addEventListener("click", (e) => {
      const link = e.target.closest(".cmd-link");
      if (!link) return;
      const cmd = link.dataset.run;
      if (cmd) {
        execute(cmd);
        focusInput();
      }
    });

    // Focus console without breaking text selection
    viewport.addEventListener("mouseup", () => {
      const sel = window.getSelection();
      if (sel && sel.toString().length > 0) return;
      focusInput();
    });

    hiddenInput.addEventListener("input", () => {
      hideSuggest();
      renderInput();
    });
    hiddenInput.addEventListener("blur", () => {
      viewport.classList.add("unfocused");
    });
    hiddenInput.addEventListener("focus", () => {
      viewport.classList.remove("unfocused");
    });

    // Main keyboard handler
    window.addEventListener("keydown", (e) => {
      // Active arcade game keys take priority
      if (gameLoopFn) {
        if (e.key === "Escape" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
          e.preventDefault();
          cancelRunning();
          return;
        }
        if (gameKeyDown) {
          gameKeyDown(e);
          if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
          return;
        }
      }

      // F7 popup navigation
      if (!f7Popup.classList.contains("hidden")) {
        if (e.key === "Escape") { e.preventDefault(); closeF7(); return; }
        if (e.key === "ArrowUp") { e.preventDefault(); moveF7(-1); return; }
        if (e.key === "ArrowDown") { e.preventDefault(); moveF7(1); return; }
        if (e.key === "Enter") {
          e.preventDefault();
          const cmd = state.history[f7Selected];
          closeF7();
          if (cmd) { execute(cmd); setInputValue(""); }
          return;
        }
        return;
      }

      // Find bar open
      if (!findBar.classList.contains("hidden")) {
        return;
      }

      // Ctrl+F find (only when cmd is visible!)
      if (e.ctrlKey && e.key.toLowerCase() === "f") {
        const cm = document.getElementById("cmdShellMount");
        if (cm && cm.classList.contains("hidden")) return;
        e.preventDefault();
        openFind();
        return;
      }

      // Ctrl+C cancel
      if (e.ctrlKey && e.key.toLowerCase() === "c") {
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0) return; // allow normal copy
        e.preventDefault();
        cancelRunning();
        return;
      }

      // Ctrl+L cls
      if (e.ctrlKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        clear();
        return;
      }

      // F7 history popup
      if (e.key === "F7") {
        e.preventDefault();
        openF7();
        return;
      }

      // F3 repeat last command
      if (e.key === "F3") {
        e.preventDefault();
        if (state.history.length) setInputValue(state.history[state.history.length - 1]);
        return;
      }

      // Focus input for regular typing ONLY when cmd viewport or hiddenInput is active (never steal focus from other OS apps!)
      const activeTag = document.activeElement && document.activeElement.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
        if (document.activeElement !== hiddenInput) return;
      }
      const cmdWin = document.getElementById("cmdShellMount");
      if (cmdWin && cmdWin.classList.contains("hidden")) return;
      if (document.activeElement !== hiddenInput && !e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1) {
        focusInput();
      }

      if (e.key === "Insert") {
        e.preventDefault();
        insertMode = !insertMode;
        renderInput();
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        setInputValue("");
        hideSuggest();
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        const val = hiddenInput.value;
        setInputValue("");
        execute(val);
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!state.history.length) return;
        if (histIdx === state.history.length) draftInput = hiddenInput.value;
        histIdx = Math.max(0, histIdx - 1);
        setInputValue(state.history[histIdx]);
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (histIdx >= state.history.length) return;
        histIdx++;
        setInputValue(histIdx === state.history.length ? draftInput : state.history[histIdx]);
        return;
      }

      if (e.key === "Tab") {
        e.preventDefault();
        const val = hiddenInput.value;
        const parts = val.split(/\s+/);
        if (parts.length <= 1) {
          const cur = (parts[0] || "").toLowerCase();
          if (!tabMatches.length || tabPrefix !== cur) {
            tabPrefix = cur;
            tabMatches = cmdOrder.filter(k => k.startsWith(cur));
            tabIndex = -1;
          }
          if (tabMatches.length === 1) {
            setInputValue(tabMatches[0]);
            hideSuggest();
          } else if (tabMatches.length > 1) {
            tabIndex = (tabIndex + (e.shiftKey ? -1 : 1) + tabMatches.length) % tabMatches.length;
            setInputValue(tabMatches[tabIndex]);
            tabPrefix = tabMatches[tabIndex];
            showSuggest(tabMatches);
          }
        } else {
          const last = parts[parts.length - 1];
          const files = window.NYVFS.autocompleteNames(last);
          if (files.length === 1) {
            parts[parts.length - 1] = files[0];
            setInputValue(parts.join(" "));
            hideSuggest();
          } else if (files.length > 1) {
            showSuggest(files);
          }
        }
        return;
      }

      // Update caret on left/right/home/end/backspace/delete
      if (["ArrowLeft", "ArrowRight", "Home", "End", "Backspace", "Delete"].includes(e.key)) {
        setTimeout(renderInput, 0);
      }
    });

    window.addEventListener("keyup", (e) => {
      if (gameLoopFn && gameKeyUp) gameKeyUp(e);
      if (document.activeElement === hiddenInput) renderInput();
    });

    focusInput();
  }

  function timeTo2027() {
    const target = new Date("2027-01-01T00:00:00");
    const now = new Date();
    const diff = target - now;
    if (diff <= 0) {
      return "🎉 УЖЕ НАСТУПИЛ! С НОВЫМ 2027 ГОДОМ!";
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${d} дн. ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  window.NYEngine = {
    init,
    reg,
    alias,
    commands,
    cmdOrder,
    aliases,
    state,
    saveState,
    resetState: () => {
      state = JSON.parse(JSON.stringify(defaultState));
      saveState();
      applyColors("0", "7");
      setTheme("campbell");
      setFontSize(15);
    },
    print,
    printHtml,
    printAscii,
    printBox,
    printCmdLink,
    streamLines,
    progressBar,
    clear,
    execute,
    focusInput,
    setInputHandler: (fn) => { inputHandler = fn; },
    clearInputHandler: () => { inputHandler = null; },
    applyColors,
    setTitle,
    setTheme,
    setFontSize,
    updatePrompt,
    grantXP,
    getLevel,
    getRank,
    unlockAchievement,
    openGameOverlay,
    closeGameOverlay,
    openF7,
    openFind,
    timeTo2027,
    escHtml,
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)]
  };
})();
