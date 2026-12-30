/* ============================================================================
   os/apps_ny_browser.js — App #105: Новогодний Браузер
   Каждый сайт/домен получает СВОЁ уникальное новогоднее оформление:
   палитра гирлянд, значок угла, стиль рамки, интенсивность снега и пожелание!
   Встроены быстрые локальные страницы ny://home, ny://news, ny://music, ny://recipes.
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;

  const THEMES = [
    { name: "Классика 🎄", border: "#ffd84a", bg: "#14243e", bulbs: ["#ff5e6c","#ffd84a","#4ef28f","#72e8ff"], badge: "🎄", wish: "Пусть этот сайт принесёт только хорошие новости в 2027!", snow: 28 },
    { name: "Ледяной ❄",  border: "#72e8ff", bg: "#0f233b", bulbs: ["#72e8ff","#d9f4ff","#58a6ff","#ffffff"], badge: "❄", wish: "Кристальной чистоты кода и морозного вдохновения!", snow: 40 },
    { name: "Неон 🎆",     border: "#ea80fc", bg: "#211238", bulbs: ["#ea80fc","#72e8ff","#ff5e6c","#ffd84a"], badge: "🎆", wish: "Ярких идей и громких салютов в 2027 году!", snow: 22 },
    { name: "Карамель 🍬", border: "#ff6e82", bg: "#331420", bulbs: ["#ff5e6c","#ffffff","#ffadc6","#ffd84a"], badge: "🍬", wish: "Сладких праздников, уюта и тёплых встреч!", snow: 30 },
    { name: "Хвоя 🎁",     border: "#4ef28f", bg: "#102b21", bulbs: ["#4ef28f","#ffd84a","#ff5e6c","#ffe8a6"], badge: "🎁", wish: "Щедрых подарков и лёгких побед весь 2027 год!", snow: 32 },
    { name: "Золото ⭐",   border: "#f2c464", bg: "#2b2010", bulbs: ["#ffd84a","#fff4c2","#f29435","#ffffff"], badge: "⭐", wish: "Звёздного успеха каждому открытию и проекту!", snow: 24 }
  ];

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }

  function themeForUrl(url) {
    let host = url;
    try { host = new URL(url).hostname || url; } catch {}
    return THEMES[hashStr(host.toLowerCase()) % THEMES.length];
  }

  const BUILTIN = {
    "ny://home": {
      title: "Портал 2027",
      html: `<div style="text-align:center;padding:24px 14px">
        <h2 style="margin:0 0 8px">★ Новогодний Браузер 2027 ★</h2>
        <p style="opacity:.88">Введи любой адрес сверху — браузер <b>автоматически украсит каждый сайт по-своему</b> (своя гирлянда, снег, цвет рамки и пожелание)!</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px">
          <button data-nav="ny://news" class="px-btn">📰 Новости 2027</button>
          <button data-nav="ny://music" class="px-btn">🎵 Плейлист</button>
          <button data-nav="ny://recipes" class="px-btn">🍊 Рецепты</button>
          <button data-nav="https://example.com" class="px-btn accent">🌐 example.com</button>
          <button data-nav="https://ru.wikipedia.org/wiki/Новый_год" class="px-btn">📚 Википедия</button>
        </div>
      </div>`
    },
    "ny://news": {
      title: "Новости 2027",
      html: `<div style="padding:16px">
        <h3>📰 Сводка зимней деревни</h3>
        <ul>
          <li><b>Погода:</b> лёгкий снег, в Лапландии −18°C, северное сияние 9/10.</li>
          <li><b>Главная площадь:</b> 5-ярусная ёлка светится, Simbach и Дед Мороз раздают задания.</li>
          <li><b>Каток:</b> открыт у Ледяного замка, скорость катания ×1.35!</li>
          <li><b>Технологии:</b> Pixel Village OS 2027 получила командный режим <code>cmdmode</code> / <code>desktopmode</code>.</li>
        </ul>
      </div>`
    },
    "ny://music": {
      title: "Зимний Плейлист",
      html: `<div style="padding:16px">
        <h3>🎵 Хит-парад 2027 (нажми, чтобы сыграть!)</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
          <button class="px-btn" data-song="jingle">Jingle Bells</button>
          <button class="px-btn" data-song="yolochka">Ёлочка</button>
          <button class="px-btn" data-song="wewish">We Wish You</button>
          <button class="px-btn" data-song="kuranty">Куранты</button>
          <button class="px-btn" data-song="nutcracker">Щелкунчик</button>
          <button class="px-btn" data-song="silentnight">Тихая ночь</button>
        </div>
      </div>`
    },
    "ny://recipes": {
      title: "Праздничный стол",
      html: `<div style="padding:16px">
        <h3>🍊 Топ-3 рецепта на 31 декабря</h3>
        <p><b>1. Классический Оливье:</b> картофель, морковь, яйца, солёные огурцы, горошек, колбаса/курица и майонез.</p>
        <p><b>2. Мандариновый глинтвейн (б/а):</b> сок мандарина + апельсин + корица + бадьян + мёд.</p>
        <p><b>3. Горячий какао:</b> молоко, какао, щепотка соли и маршмеллоу сверху!</p>
      </div>`
    }
  };

  OS.regApp({
    id: "nybrowser",
    name: "Новый Браузер",
    icon: "nybrowser",
    category: "Праздник",
    desc: "Новогодний браузер — каждый сайт получает уникальные гирлянды, снег и оформление!",
    w: 780,
    h: 560,
    render(body) {
      let hist = ["ny://home"];
      let hIdx = 0;
      let decoOn = true;
      let manualTheme = -1; // -1 = auto unique per site

      body.innerHTML = `
        <div class="app-toolbar" style="gap:4px">
          <button type="button" class="px-btn-sm" id="nbBack" title="Назад">◀</button>
          <button type="button" class="px-btn-sm" id="nbFwd" title="Вперёд">▶</button>
          <button type="button" class="px-btn-sm" id="nbRel" title="Обновить">↻</button>
          <button type="button" class="px-btn-sm" id="nbHome" title="Домой">🏠</button>
          <input id="nbUrl" class="px-input" value="ny://home" placeholder="Введи URL (https://...) или ny://home" />
          <button type="button" class="px-btn accent" id="nbGo">Go</button>
          <button type="button" class="px-btn-sm" id="nbDeco" title="Вкл/выкл новогодний декор">🎄</button>
          <button type="button" class="px-btn-sm" id="nbTheme" title="Сменить стиль украшения">🎨</button>
          <a id="nbExt" class="px-btn-sm" href="https://example.com" target="_blank" rel="noopener noreferrer" style="text-decoration:none" title="Открыть в новой вкладке">↗</a>
        </div>
        <div class="mixer-row" style="padding:3px 8px;background:#101830;border-bottom:2px solid var(--shadow-px)">
          <button type="button" class="px-btn-sm nb-bm" data-u="ny://home">🎄 Главная</button>
          <button type="button" class="px-btn-sm nb-bm" data-u="ny://news">📰 Новости</button>
          <button type="button" class="px-btn-sm nb-bm" data-u="ny://music">🎵 Музыка</button>
          <button type="button" class="px-btn-sm nb-bm" data-u="ny://recipes">🍊 Рецепты</button>
          <button type="button" class="px-btn-sm nb-bm" data-u="https://example.com">🌐 example.com</button>
          <button type="button" class="px-btn-sm nb-bm" data-u="https://catsimbochka.github.io/pixel-new-year-2027/">⭐ Этот сайт</button>
        </div>
        <div id="nbFrameWrap" style="position:relative;flex:1;display:flex;flex-direction:column;overflow:hidden;border:4px solid #ffd84a;background:#14243e">
          <div id="nbGarland" style="display:flex;justify-content:space-around;padding:3px 6px;background:rgba(8,12,26,0.75);border-bottom:2px solid rgba(255,255,255,0.12);z-index:4"></div>
          <div id="nbWish" style="text-align:center;font-size:11px;padding:3px 8px;background:rgba(0,0,0,0.4);color:#ffe8a6;z-index:4"></div>
          <div style="position:relative;flex:1;overflow:auto">
            <div id="nbBuiltin" style="width:100%;height:100%;overflow:auto"></div>
            <iframe id="nbFrame" class="hidden" style="width:100%;height:100%;border:none;background:#fff" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>
            <canvas id="nbSnow" width="760" height="420" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5"></canvas>
          </div>
          <div id="nbBadge" style="position:absolute;right:10px;bottom:8px;font-size:26px;pointer-events:none;z-index:6;text-shadow:0 0 10px rgba(0,0,0,0.7)">🎄</div>
        </div>
      `;

      const urlEl = body.querySelector("#nbUrl");
      const extEl = body.querySelector("#nbExt");
      const wrap = body.querySelector("#nbFrameWrap");
      const gar = body.querySelector("#nbGarland");
      const wish = body.querySelector("#nbWish");
      const badge = body.querySelector("#nbBadge");
      const builtinEl = body.querySelector("#nbBuiltin");
      const frame = body.querySelector("#nbFrame");
      const snowCv = body.querySelector("#nbSnow");
      const sctx = snowCv.getContext("2d");

      let curTheme = THEMES[0];
      let flakes = Array.from({ length: 30 }, () => ({ x: Math.random() * 760, y: Math.random() * 420, vy: 0.6 + Math.random() * 1.1, s: Math.random() > 0.6 ? 3 : 2 }));
      let raf = 0, alive = true;

      const applyDecor = (url) => {
        curTheme = manualTheme >= 0 ? THEMES[manualTheme % THEMES.length] : themeForUrl(url);
        wrap.style.borderColor = decoOn ? curTheme.border : "var(--line-soft)";
        wrap.style.background = curTheme.bg;
        gar.style.display = decoOn ? "flex" : "none";
        wish.style.display = decoOn ? "block" : "none";
        badge.style.display = decoOn ? "block" : "none";
        snowCv.style.display = decoOn ? "block" : "none";
        if (decoOn) {
          gar.innerHTML = Array.from({ length: 18 }, (_, i) => {
            const c = curTheme.bulbs[i % curTheme.bulbs.length];
            return `<span style="width:7px;height:9px;background:${c};box-shadow:0 0 7px ${c};display:inline-block"></span>`;
          }).join("");
          wish.textContent = `${curTheme.badge} ${curTheme.name}: ${curTheme.wish}`;
          badge.textContent = curTheme.badge;
          flakes = Array.from({ length: curTheme.snow }, () => ({ x: Math.random() * 760, y: Math.random() * 420, vy: 0.5 + Math.random() * 1.1, s: Math.random() > 0.65 ? 3 : 2 }));
        }
      };

      const normalizeUrl = (raw) => {
        const s = String(raw || "").trim();
        if (!s) return "ny://home";
        if (s.startsWith("ny://") || s.startsWith("http://") || s.startsWith("https://")) return s;
        if (s.includes(".") && !s.includes(" ")) return "https://" + s;
        return "https://ru.wikipedia.org/wiki/" + encodeURIComponent(s);
      };

      const navigate = (raw, push = true) => {
        const url = normalizeUrl(raw);
        urlEl.value = url;
        extEl.href = url.startsWith("ny://") ? "https://example.com" : url;
        if (push) {
          hist = hist.slice(0, hIdx + 1);
          hist.push(url);
          hIdx = hist.length - 1;
        }
        applyDecor(url);
        if (BUILTIN[url]) {
          frame.classList.add("hidden");
          builtinEl.classList.remove("hidden");
          builtinEl.innerHTML = BUILTIN[url].html;
          builtinEl.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => navigate(b.dataset.nav));
          builtinEl.querySelectorAll("[data-song]").forEach(b => b.onclick = () => A && A.playSong && A.playSong(b.dataset.song));
        } else {
          builtinEl.classList.add("hidden");
          frame.classList.remove("hidden");
          frame.src = url;
        }
      };

      body.querySelector("#nbGo").onclick = () => navigate(urlEl.value);
      urlEl.onkeydown = (e) => { if (e.key === "Enter") navigate(urlEl.value); };
      body.querySelector("#nbBack").onclick = () => { if (hIdx > 0) { hIdx--; navigate(hist[hIdx], false); } };
      body.querySelector("#nbFwd").onclick = () => { if (hIdx < hist.length - 1) { hIdx++; navigate(hist[hIdx], false); } };
      body.querySelector("#nbRel").onclick = () => navigate(hist[hIdx], false);
      body.querySelector("#nbHome").onclick = () => navigate("ny://home");
      body.querySelector("#nbDeco").onclick = () => { decoOn = !decoOn; applyDecor(hist[hIdx]); };
      body.querySelector("#nbTheme").onclick = () => {
        manualTheme = (manualTheme + 1 >= THEMES.length) ? -1 : manualTheme + 1;
        applyDecor(hist[hIdx]);
        OS.toast("Декор браузера", manualTheme === -1 ? "Авто (уникально для сайта)" : THEMES[manualTheme].name);
      };
      body.querySelectorAll(".nb-bm").forEach(b => b.onclick = () => navigate(b.dataset.u));

      const loop = () => {
        if (!alive) return;
        if (decoOn && sctx && sctx.clearRect) {
          sctx.clearRect(0, 0, 760, 420);
          sctx.fillStyle = "rgba(255,255,255,0.75)";
          flakes.forEach(f => {
            f.y += f.vy;
            if (f.y > 420) { f.y = -4; f.x = Math.random() * 760; }
            sctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
          });
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      navigate("ny://home", false);
      return () => { alive = false; cancelAnimationFrame(raf); };
    }
  });
})();
