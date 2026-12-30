/* ============================================================================
   os/apps_utility.js — Apps 27..50 (CMD 1000, Explorer, Notepad, Utilities,
   Social, Lifestyle, Weather, World, Shop, 100 Features Center & Settings)
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const PA = window.NYPixelArt;
  const reg = (def) => OS.regApp(def);

  // 27. FLAGSHIP: cmd.exe (1000 unique commands preserved intact!)
  reg({
    id: "cmd", name: "cmd.exe (1000)", icon: "cmd", category: "Система",
    desc: "Полноценная консоль Windows cmd с 1000 уникальными новогодними командами!",
    w: 840, h: 520,
    render(body) {
      const mount = document.getElementById("cmdShellMount");
      if (mount) {
        mount.classList.remove("hidden");
        body.appendChild(mount);
        body.classList.add("cmd-host-body");
        if (window.NYEngine) {
          setTimeout(() => { window.NYFX && window.NYFX.resize(); window.NYEngine.focusInput(); }, 40);
        }
      }
      return () => {
        const park = document.getElementById("cmdParking");
        if (mount && park) {
          mount.classList.add("hidden");
          park.appendChild(mount);
        }
      };
    }
  });

  // 28. Проводник Файлов (Windows-стиль!)
  reg({
    id: "explorer", name: "Проводник", icon: "explorer", category: "Система",
    desc: "Полноценный проводник как в Windows: боковая панель, поиск, создание/удаление/редактирование файлов и скачивание!", w: 720, h: 480,
    render(body) {
      const V = window.NYVFS;
      let hist = [V.getCwd()];
      let hIdx = 0;
      let selected = null;
      let query = "";

      const goPath = (path, push = true) => {
        const res = V.cd(path);
        if (!res.ok) { OS.toast("Проводник", res.error, "err"); return; }
        selected = null;
        if (push) {
          hist = hist.slice(0, hIdx + 1);
          hist.push(V.getCwd());
          hIdx = hist.length - 1;
        }
        draw();
      };

      const draw = () => {
        const cwd = V.getCwd();
        const rawItems = V.list() || [];
        const items = rawItems
          .filter(it => !query || it.name.toLowerCase().includes(query.toLowerCase()))
          .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, "ru") : a.type === "dir" ? -1 : 1));
        const quick = [
          ["🏠 DedMoroz", "C:\\Users\\DedMoroz"],
          ["🖥 Рабочий стол", "C:\\Users\\DedMoroz\\Desktop"],
          ["📄 Документы", "C:\\Users\\DedMoroz\\Documents"],
          ["🎁 Подарки", "C:\\Users\\DedMoroz\\Gifts"],
          ["🎄 NewYear2027", "C:\\NewYear2027"],
          ["⚙ System32", "C:\\Windows\\System32"],
          ["💾 Диск C:\\", "C:\\"]
        ];
        body.innerHTML = `
          <div class="app-toolbar" style="gap:4px">
            <button class="px-btn-sm" id="exBack" title="Назад">◀</button>
            <button class="px-btn-sm" id="exFwd" title="Вперёд">▶</button>
            <button class="px-btn-sm" id="exUp" title="Вверх">⬆</button>
            <button class="px-btn-sm" id="exRef" title="Обновить">↻</button>
            <input id="exAddr" class="px-input" value="${OS.esc(cwd)}" style="font-family:var(--font-mono);font-size:12px" />
            <input id="exQ" class="px-input" value="${OS.esc(query)}" placeholder="Поиск..." style="max-width:130px" />
          </div>
          <div class="mixer-row" style="padding:4px 8px;background:#111933;border-bottom:2px solid var(--shadow-px)">
            <button class="px-btn-sm" id="exNewFile">+ Файл</button>
            <button class="px-btn-sm" id="exNewDir">+ Папка</button>
            <button class="px-btn-sm" id="exDel">🗑 Удалить</button>
            <button class="px-btn-sm" id="exDl">⬇ Скачать</button>
            <button class="px-btn-sm" id="exNote">📝 В Блокнот</button>
            <button class="px-btn-sm" id="exCmd">▸ Открыть в CMD</button>
          </div>
          <div class="win-ex-grid" style="flex:1;display:grid;grid-template-columns:150px 1fr 220px;overflow:hidden;min-height:0">
            <div style="border-right:2px solid var(--line-soft);background:#0f162e;overflow-y:auto;padding:4px">
              <div style="font-size:10px;color:var(--accent);padding:4px 6px;font-weight:700">БЫСТРЫЙ ДОСТУП</div>
              ${quick.map(([lbl, p]) => `<button type="button" class="ex-item" data-q="${OS.esc(p)}" style="width:100%">${lbl}</button>`).join("")}
            </div>
            <div class="ex-list" id="exList" style="border-right:2px solid var(--line-soft);overflow-y:auto"></div>
            <div style="display:flex;flex-direction:column;padding:6px;gap:6px;background:#0b1124;min-height:0">
              <div id="exMeta" style="font-size:11px;color:var(--accent);font-weight:700">${selected ? OS.esc(selected.name) : "Выбери файл"}</div>
              <textarea id="exEdit" class="px-textarea" style="min-height:80px;font-family:var(--font-mono);font-size:12px" placeholder="Содержимое файла..."></textarea>
              <button type="button" class="px-btn accent" id="exSave" ${selected && selected.type === "file" ? "" : "disabled"}>💾 Сохранить</button>
            </div>
          </div>
          <div style="padding:3px 8px;background:#0e152b;border-top:2px solid var(--shadow-px);font-size:11px;color:var(--txt-dim)">
            Элементов: ${items.length} • Путь: ${OS.esc(cwd)}
          </div>
        `;

        body.querySelector("#exBack").onclick = () => { if (hIdx > 0) { hIdx--; goPath(hist[hIdx], false); } };
        body.querySelector("#exFwd").onclick = () => { if (hIdx < hist.length - 1) { hIdx++; goPath(hist[hIdx], false); } };
        body.querySelector("#exUp").onclick = () => goPath("..");
        body.querySelector("#exRef").onclick = draw;
        body.querySelector("#exAddr").onkeydown = (e) => { if (e.key === "Enter") goPath(e.target.value); };
        body.querySelector("#exQ").oninput = (e) => { query = e.target.value; draw(); };
        body.querySelectorAll("[data-q]").forEach(b => b.onclick = () => goPath(b.dataset.q));

        const listEl = body.querySelector("#exList");
        const editEl = body.querySelector("#exEdit");
        const saveBtn = body.querySelector("#exSave");
        const metaEl = body.querySelector("#exMeta");

        const openSelectedFile = (it) => {
          selected = it;
          if (it.type === "dir") { goPath(it.name); return; }
          const r = V.read(it.name);
          metaEl.textContent = `${it.name} • ${it.size || 0} Б`;
          editEl.value = r.ok ? r.content : r.error;
          saveBtn.disabled = !r.ok;
          listEl.querySelectorAll(".ex-item").forEach(x => x.style.background = x.dataset.n === it.name ? "#22305c" : "");
        };

        items.forEach(it => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "ex-item"; b.dataset.n = it.name;
          b.style.cssText = "display:flex;justify-content:space-between;width:100%;gap:6px";
          if (selected && selected.name === it.name) b.style.background = "#22305c";
          b.innerHTML = `<span>${it.type === "dir" ? "📁" : "📄"} ${OS.esc(it.name)}</span><span style="opacity:.6;font-size:11px">${it.type === "dir" ? "Папка" : (it.size || 0) + " Б"}</span>`;
          b.onclick = () => openSelectedFile(it);
          listEl.appendChild(b);
        });
        if (!items.length) listEl.innerHTML = `<div class="app-hint">Папка пуста</div>`;

        saveBtn.onclick = () => {
          if (!selected || selected.type !== "file") return;
          const r = V.write(selected.name, editEl.value);
          if (r.ok) { OS.toast("Сохранено!", selected.name, "ok"); draw(); }
          else OS.toast("Ошибка", r.error, "err");
        };
        body.querySelector("#exNewFile").onclick = () => {
          const name = prompt("Имя нового файла (например note.txt):", "note.txt");
          if (!name) return;
          const r = V.write(name.trim(), "");
          if (r.ok) { selected = { name: name.trim(), type: "file", size: 0 }; draw(); }
          else OS.toast("Ошибка", r.error, "err");
        };
        body.querySelector("#exNewDir").onclick = () => {
          const name = prompt("Имя новой папки:", "NewFolder");
          if (!name) return;
          const r = V.mkdir(name.trim());
          if (r.ok) draw(); else OS.toast("Ошибка", r.error, "err");
        };
        body.querySelector("#exDel").onclick = () => {
          if (!selected) { OS.toast("Выбери файл или папку"); return; }
          const r = V.remove(selected.name);
          if (r.ok) { OS.toast("Удалено", selected.name); selected = null; draw(); }
          else OS.toast("Ошибка", r.error, "err");
        };
        body.querySelector("#exDl").onclick = () => {
          if (!selected || selected.type !== "file") { OS.toast("Выбери файл для скачивания"); return; }
          const r = V.read(selected.name);
          if (!r.ok) return;
          const a = document.createElement("a"); a.download = selected.name;
          a.href = URL.createObjectURL(new Blob([r.content], { type: "text/plain" })); a.click();
        };
        body.querySelector("#exNote").onclick = () => {
          if (!selected || selected.type !== "file") return;
          const r = V.read(selected.name);
          if (r.ok) { OS.state.notepadText = r.content; OS.save(); OS.openApp("notepad"); }
        };
        body.querySelector("#exCmd").onclick = () => {
          if (window.NYOSMode) window.NYOSMode.enterCmd();
          else OS.openApp("cmd");
          if (window.NYEngine) setTimeout(() => window.NYEngine.execute("dir"), 80);
        };
      };
      draw();
    }
  });

  // 29. Блокнот
  reg({
    id: "notepad", name: "Блокнот", icon: "notepad", category: "Утилиты",
    desc: "Текстовый редактор с автосохранением и скачиванием .txt", w: 520, h: 380,
    render(body) {
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="npDl">Скачать .txt</button><button class="px-btn" id="npClr">Очистить</button></div>
        <textarea id="npTa" class="px-textarea">${OS.esc(OS.state.notepadText)}</textarea>`;
      const ta = body.querySelector("#npTa");
      ta.oninput = () => { OS.state.notepadText = ta.value; OS.save(); };
      body.querySelector("#npClr").onclick = () => { ta.value = ""; OS.state.notepadText = ""; OS.save(); };
      body.querySelector("#npDl").onclick = () => {
        const a = document.createElement("a"); a.download = "newyear-2027.txt";
        a.href = URL.createObjectURL(new Blob([ta.value], { type: "text/plain" })); a.click();
      };
    }
  });

  // 30. Стикеры
  reg({
    id: "sticky", name: "Стикеры", icon: "sticky", category: "Утилиты",
    desc: "Создавай цветные стикеры прямо на рабочем столе!", w: 360, h: 260,
    render(body) {
      body.innerHTML = `<div class="app-pad"><p>Добавь новый стикер прямо на обои рабочего стола:</p>
        <input id="stTx" class="px-input" value="Купить мандарины 🍊" style="width:100%;margin-bottom:8px"/>
        <div class="mixer-row">
          <button class="px-btn" data-c="#f7dc72">Жёлтый</button>
          <button class="px-btn" data-c="#9bf0c2">Мята</button>
          <button class="px-btn" data-c="#ffadc6">Розовый</button>
          <button class="px-btn" data-c="#9bd9ff">Небо</button>
        </div></div>`;
      body.querySelectorAll("[data-c]").forEach(b => b.onclick = () => {
        OS.spawnSticky(body.querySelector("#stTx").value, b.dataset.c); OS.toast("Стикер добавлен на рабочий стол!");
      });
    }
  });

  // 31. Список дел и привычек
  reg({
    id: "todo", name: "Дела и Привычки", icon: "todo", category: "Утилиты",
    desc: "Чек-лист задач и привычек на 2027 год с наградой XP", w: 430, h: 410,
    render(body) {
      const draw = () => {
        body.innerHTML = `<div class="app-pad"><div class="app-form-row"><input id="tdIn" class="px-input" placeholder="Новое дело..."/><button class="px-btn accent" id="tdAdd">+</button></div><div id="tdList" class="col-btns"></div></div>`;
        const l = body.querySelector("#tdList");
        OS.state.todos.forEach((t, i) => {
          const row = document.createElement("div"); row.className = "todo-row" + (t.done ? " done" : "");
          row.innerHTML = `<label><input type="checkbox" ${t.done ? "checked" : ""}> ${OS.esc(t.text)}</label><button class="px-btn-sm">×</button>`;
          row.querySelector("input").onchange = () => { t.done = !t.done; OS.save(); if (t.done && window.NYEngine) window.NYEngine.grantXP(10); draw(); };
          row.querySelector("button").onclick = () => { OS.state.todos.splice(i, 1); OS.save(); draw(); };
          l.appendChild(row);
        });
        body.querySelector("#tdAdd").onclick = () => { const v = body.querySelector("#tdIn").value.trim(); if (v) { OS.state.todos.push({ text: v, done: false }); OS.save(); draw(); } };
      };
      draw();
    }
  });

  // 32. Калькулятор (safe expression evaluation + keyboard!)
  reg({
    id: "calc", name: "Калькулятор", icon: "calc", category: "Утилиты",
    desc: "Пиксельный калькулятор с поддержкой клавиатуры", w: 295, h: 380,
    render(body) {
      let expr = "";
      body.innerHTML = `<div class="app-pad"><div id="clDisp" class="calc-disp">0</div><div class="calc-grid" id="clG"></div></div>`;
      const safeEval = (s) => {
        const clean = String(s || "0").replace(/[^0-9+\-*/.()]/g, "");
        if (!clean) return "0";
        const val = Function(`"use strict";return (${clean})`)();
        if (!isFinite(val)) return "÷ 0!";
        return String(Math.round(val * 1e8) / 1e8);
      };
      const press = (k) => {
        if (k === "C") expr = "";
        else if (k === "⌫") expr = expr.slice(0, -1);
        else if (k === "=") { try { expr = safeEval(expr); } catch { expr = "ERR"; } }
        else expr += k;
        body.querySelector("#clDisp").textContent = expr || "0";
      };
      ["7","8","9","/","4","5","6","*","1","2","3","-","0",".","=","+","C","⌫"].forEach(k => {
        const b = document.createElement("button"); b.className = "px-btn"; b.textContent = k;
        b.onclick = () => press(k);
        body.querySelector("#clG").appendChild(b);
      });
      const kd = (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
        if (/^[0-9+\-*/.]$/.test(e.key)) press(e.key);
        else if (e.key === "Enter") press("=");
        else if (e.key === "Backspace") press("⌫");
      };
      window.addEventListener("keydown", kd);
      return () => window.removeEventListener("keydown", kd);
    }
  });

  // 33. Калькулятор Оливье
  reg({
    id: "olivier", name: "Кальк. Оливье", icon: "olivier", category: "Праздник",
    desc: "Точный расчёт ингредиентов на любое число гостей!", w: 410, h: 360,
    render(body) {
      body.innerHTML = `<div class="app-pad"><label class="px-label">Гостей: <b id="olN">6</b><input id="olR" type="range" min="1" max="30" value="6"/></label><div id="olOut" class="card-info"></div></div>`;
      const upd = () => {
        const g = Number(body.querySelector("#olR").value);
        body.querySelector("#olN").textContent = g;
        body.querySelector("#olOut").innerHTML = `🥔 Картофель: <b>${g} шт.</b><br>🥕 Морковь: <b>${Math.ceil(g*0.5)} шт.</b><br>🥚 Яйца: <b>${g} шт.</b><br>🥒 Огурцы: <b>${Math.ceil(g*0.8)} шт.</b><br>🍖 Колбаса/курица: <b>${g*75} г</b><br>🟢 Горошек: <b>${Math.ceil(g/5)} бан.</b><br>🥄 Майонез: <b>${g*35} г</b>`;
      };
      body.querySelector("#olR").oninput = upd; upd();
    }
  });

  // 34. Тайный Санта
  reg({
    id: "secretsanta", name: "Тайный Санта", icon: "secretsanta", category: "Праздник",
    desc: "Распредели друзей в пары для обмена подарками!", w: 440, h: 380,
    render(body) {
      body.innerHTML = `<div class="app-pad"><p>Имена через запятую:</p><textarea id="ssIn" class="px-textarea" style="height:80px">Аня, Макс, Дима, Катя, Саша</textarea>
        <button class="px-btn accent" id="ssGo" style="margin:8px 0">Распределить пары!</button><div id="ssOut" class="card-info"></div></div>`;
      body.querySelector("#ssGo").onclick = () => {
        const list = body.querySelector("#ssIn").value.split(",").map(s => s.trim()).filter(Boolean);
        if (list.length < 2) return;
        const sh = list.slice().sort(() => Math.random() - 0.5);
        body.querySelector("#ssOut").innerHTML = sh.map((p, i) => `🎁 <b>${OS.esc(p)}</b> → дарит → <b>${OS.esc(sh[(i+1)%sh.length])}</b>`).join("<br>");
        A.sfx.sleighBells();
      };
    }
  });

  // 35. Часы и Таймер 2027
  reg({
    id: "clock", name: "Часы и Таймер", icon: "clock", category: "Утилиты",
    desc: "Цифровые часы, отсчёт до 2027 года и быстрый таймер!", w: 420, h: 310,
    render(body) {
      body.innerHTML = `<div class="app-pad center-col"><div id="ckNow" class="pixel-counter">00:00:00</div><div id="ckCd" class="app-status">До 2027: ...</div>
        <div class="mixer-row"><button class="px-btn" id="ck5">Таймер 5с</button><button class="px-btn" id="ck30">30с</button><button class="px-btn" id="ck60">60с</button></div><div id="ckTm" class="app-status"></div></div>`;
      const iv = setInterval(() => {
        body.querySelector("#ckNow").textContent = new Date().toTimeString().slice(0, 8);
        if (window.NYEngine) body.querySelector("#ckCd").textContent = "До 2027: " + window.NYEngine.timeTo2027();
      }, 500);
      let tiv;
      const run = (s) => { clearInterval(tiv); let l = s; body.querySelector("#ckTm").textContent = `⏱ ${l}с`; tiv = setInterval(() => { l--; body.querySelector("#ckTm").textContent = l > 0 ? `⏱ ${l}с` : "⏰ ГОТОВО!"; if (l <= 0) { clearInterval(tiv); A.sfx.chime(); OS.toast("Таймер завершён!"); } }, 1000); };
      body.querySelector("#ck5").onclick = () => run(5); body.querySelector("#ck30").onclick = () => run(30); body.querySelector("#ck60").onclick = () => run(60);
      return () => { clearInterval(iv); clearInterval(tiv); };
    }
  });

  // 36. Чат с Дедом Морозом (smart replies + 30 jokes & 30 predictions from NYContent!)
  reg({
    id: "chat", name: "Чат с Сантой", icon: "chat", category: "Праздник",
    desc: "Поболтай с Дедом Морозом — шутки, предсказания и советы!", w: 470, h: 420,
    render(body) {
      const base = ["Хо-хо-хо! Отличная мысль! Записал в список хороших ребят!", "Олени одобряют! Передавай привет мандаринам!", "Главное в 2027 — беречь себя и чаще улыбаться!"];
      body.innerHTML = `<div class="chat-box" id="chLog"><div class="ch-msg bot">🎅 Хо-хо-хо! Напиши слово «шутка», «предсказание» или любой вопрос!</div></div>
        <div class="app-form-row"><input id="chIn" class="px-input" placeholder="Напиши сообщение..."/><button class="px-btn accent" id="chSend">►</button></div>`;
      const send = () => {
        const v = body.querySelector("#chIn").value.trim(); if (!v) return;
        const low = v.toLowerCase();
        const log = body.querySelector("#chLog");
        log.innerHTML += `<div class="ch-msg me">${OS.esc(v)}</div>`; body.querySelector("#chIn").value = "";
        let reply = base[Math.floor(Math.random() * base.length)];
        const NC = window.NYContent;
        if (low.includes("шут") || low.includes("анек")) reply = NC.jokes[Math.floor(Math.random() * NC.jokes.length)];
        else if (low.includes("предск") || low.includes("будущ")) reply = NC.predictions[Math.floor(Math.random() * NC.predictions.length)];
        else if (low.includes("подар")) reply = "Идея подарка: " + NC.gifts[Math.floor(Math.random() * NC.gifts.length)].join(" — ");
        else if (low.includes("тост")) reply = NC.toasts[Math.floor(Math.random() * NC.toasts.length)][1];
        setTimeout(() => { log.innerHTML += `<div class="ch-msg bot">🎅 ${OS.esc(reply)}</div>`; log.scrollTop = log.scrollHeight; A.sfx.tick(); }, 350);
      };
      body.querySelector("#chSend").onclick = send;
      body.querySelector("#chIn").onkeydown = (e) => { if (e.key === "Enter") send(); };
    }
  });

  // 37. Вишлист 2027
  reg({
    id: "wishlist", name: "Вишлист 2027", icon: "wishlist", category: "Праздник",
    desc: "Список желаний и подарков на Новый год", w: 450, h: 400,
    render(body) {
      const draw = () => {
        body.innerHTML = `<div class="app-pad"><div class="app-form-row"><input id="wlT" class="px-input" placeholder="Подарок..."/><input id="wlP" class="px-input" style="max-width:100px" placeholder="Цена"/><button class="px-btn accent" id="wlAdd">+</button></div><div id="wlL" class="col-btns"></div></div>`;
        OS.state.wishlist.forEach((w, i) => {
          const r = document.createElement("div"); r.className = "todo-row" + (w.done ? " done" : "");
          r.innerHTML = `<label><input type="checkbox" ${w.done ? "checked" : ""}> ${OS.esc(w.title)} <span class="fg-e">${OS.esc(w.price || "")}</span></label><button class="px-btn-sm">×</button>`;
          r.querySelector("input").onchange = () => { w.done = !w.done; OS.save(); draw(); };
          r.querySelector("button").onclick = () => { OS.state.wishlist.splice(i, 1); OS.save(); draw(); };
          body.querySelector("#wlL").appendChild(r);
        });
        body.querySelector("#wlAdd").onclick = () => { const t = body.querySelector("#wlT").value.trim(); if (t) { OS.state.wishlist.push({ title: t, price: body.querySelector("#wlP").value.trim(), done: false }); OS.save(); draw(); } };
      };
      draw();
    }
  });

  // 38. Капсула времени
  reg({
    id: "capsule", name: "Капсула Времени", icon: "capsule", category: "Праздник",
    desc: "Запечатай письмо самому себе в 2028 год!", w: 460, h: 350,
    render(body) {
      const cap = window.NYEngine && window.NYEngine.state.capsule;
      body.innerHTML = `<div class="app-pad"><p>${cap ? `🔒 Запечатано ${cap.date}: «${OS.esc(cap.text)}»` : "Напиши послание себе будущему:"}</p>
        <textarea id="cpTa" class="px-textarea" style="height:140px" placeholder="Привет, я из конца 2027! Надеюсь..."></textarea>
        <button class="px-btn accent" id="cpSave" style="margin-top:8px">🔒 Запечатать в 2028</button></div>`;
      body.querySelector("#cpSave").onclick = () => {
        const t = body.querySelector("#cpTa").value.trim(); if (!t || !window.NYEngine) return;
        window.NYEngine.state.capsule = { text: t, date: new Date().toLocaleDateString("ru-RU") };
        window.NYEngine.saveState(); OS.toast("Капсула запечатана!", "Откроешь в 2028!"); A.sfx.magic();
      };
    }
  });

  // 39. Бинго 2026-2027
  reg({
    id: "bingo", name: "Бинго 2026", icon: "bingo", category: "Праздник",
    desc: "Отмечай, что ты успел сделать в этом году!", w: 460, h: 420,
    render(body) {
      const cells = ["Сделал проект","Выспался","Купил мандарины","Смеялся до слёз","Помог другу","Встретил снег","Попил какао","Закрыл задачу","Нарядил ёлку","Посмотрел фильм","Помечтал","Послушал музыку","Поел оливье","Вышел погулять","Открыл 10 прил.","Собрал команду"];
      body.innerHTML = `<div class="app-pad"><div id="bgSt" class="app-status">Отмечено: ${OS.state.bingoChecked.length}/16</div><div class="bingo-grid" id="bgG"></div></div>`;
      cells.forEach((txt, i) => {
        const b = document.createElement("button"); b.className = "bingo-cell" + (OS.state.bingoChecked.includes(i) ? " on" : ""); b.textContent = txt;
        b.onclick = () => {
          if (OS.state.bingoChecked.includes(i)) OS.state.bingoChecked = OS.state.bingoChecked.filter(x => x !== i);
          else { OS.state.bingoChecked.push(i); A.sfx.coin(); }
          OS.save(); b.classList.toggle("on");
          body.querySelector("#bgSt").textContent = `Отмечено: ${OS.state.bingoChecked.length}/16`;
        };
        body.querySelector("#bgG").appendChild(b);
      });
    }
  });

  // 40. Wrapped 2026
  reg({
    id: "wrapped", name: "Wrapped 2026", icon: "wrapped", category: "Праздник",
    desc: "Красивые слайды твоих итогов года в стиле Spotify Wrapped!", w: 440, h: 360,
    render(body) {
      const E = window.NYEngine;
      const slides = [
        { bg: "#2e1a47", t: "ТВОЙ 2026", s: "Маленький итог большого года ✨" },
        { bg: "#14382a", t: `${OS.state.openedApps.length} / ${OS.appOrder.length}`, s: "Столько приложений ты уже открыл!" },
        { bg: "#4a1c28", t: `${E ? E.state.discovered.length : 0} / 1000`, s: "Уникальных команд cmd запущено!" },
        { bg: "#172d4d", t: `${OS.state.usedFeatures.length} / ${OS.featureOrder.length}`, s: "Функций ОС протестировано!" },
        { bg: "#4d3812", t: "УРОВЕНЬ " + (E ? E.getLevel() : 1), s: "В 2027 году будет ещё круче! 🚀" }
      ];
      let i = 0;
      const draw = () => {
        const s = slides[i];
        body.innerHTML = `<div class="wrap-slide" style="background:${s.bg}"><div class="wrap-big">${s.t}</div><div class="wrap-sub">${s.s}</div>
          <div class="mixer-row"><button class="px-btn" id="wP">←</button><span class="game-stat">${i+1}/${slides.length}</span><button class="px-btn accent" id="wN">→</button></div></div>`;
        body.querySelector("#wP").onclick = () => { i = (i - 1 + slides.length) % slides.length; draw(); };
        body.querySelector("#wN").onclick = () => { i = (i + 1) % slides.length; draw(); A.sfx.tick(); };
      };
      draw();
    }
  });

  // 41. Гороскоп и Таро 2027
  reg({
    id: "tarot", name: "Таро & Гороскоп", icon: "tarot", category: "Праздник",
    desc: "Вытяни 3 карты Таро и узнай прогноз для своего знака на 2027!", w: 500, h: 380,
    render(body) {
      const cards = [["Звезда","Вдохновение и новые мечты"],["Солнце","Яркий успех и тепло"],["Колесо","Удачные перемены"],["Маг","Всё получится само собой"],["Мир","Гармония и путешествия"]];
      body.innerHTML = `<div class="app-pad center-col"><div class="tarot-row" id="trRow"><button class="tarot-card">?</button><button class="tarot-card">?</button><button class="tarot-card">?</button></div>
        <div id="trMsg" class="app-status">Кликни по карте, чтобы открыть судьбу на 2027!</div></div>`;
      body.querySelectorAll(".tarot-card").forEach(c => c.onclick = () => {
        const p = cards[Math.floor(Math.random() * cards.length)];
        c.classList.add("open"); c.innerHTML = `<b>${p[0]}</b>`; body.querySelector("#trMsg").textContent = `${p[0]}: ${p[1]}`; A.sfx.magic();
      });
    }
  });

  // 42. Шар Судьбы & Печеньки (30 predictions!)
  reg({
    id: "oracle", name: "Шар Судьбы", icon: "oracle", category: "Праздник",
    desc: "Волшебный шар 8 + 30 предсказаний на 2027 год!", w: 430, h: 380,
    render(body) {
      const preds = (window.NYContent && window.NYContent.predictions) || ["Удача уже рядом!"];
      body.innerHTML = `<div class="app-pad center-col"><input id="orIn" class="px-input" style="width:100%" placeholder="Задай вопрос..."/>
        <button class="magic-ball" id="orBall">8</button><div id="orOut" class="app-status" style="text-align:center">Нажми на шар!</div></div>`;
      body.querySelector("#orBall").onclick = () => {
        const r = preds[Math.floor(Math.random() * preds.length)];
        body.querySelector("#orOut").textContent = "🔮 " + r; A.sfx.magic();
      };
    }
  });

  // 43. Книга Рецептов (ALL 40 recipes from NYContent + search!)
  reg({
    id: "recipes", name: "Книга Рецептов (40)", icon: "recipes", category: "Праздник",
    desc: "40 праздничных салатов, закусок, горячего, десертов и напитков!", w: 540, h: 440,
    render(body) {
      const list = (window.NYContent && window.NYContent.recipes) || [["Оливье","Салат","Классический рецепт"]];
      body.innerHTML = `<div class="app-toolbar"><input id="rcQ" class="px-input" placeholder="Поиск среди 40 рецептов..."/></div><div class="app-pad"><div id="rcL" class="col-btns"></div></div>`;
      const draw = () => {
        const q = body.querySelector("#rcQ").value.trim().toLowerCase();
        const box = body.querySelector("#rcL"); box.innerHTML = "";
        list.filter(([t,c,d]) => !q || t.toLowerCase().includes(q) || c.toLowerCase().includes(q) || d.toLowerCase().includes(q)).forEach(([t, c, d]) => {
          const el = document.createElement("div"); el.className = "card-info";
          el.innerHTML = `<b>🍽 ${OS.esc(t)}</b> <span class="fg-e">[${OS.esc(c)}]</span><br>${OS.esc(d)}`;
          box.appendChild(el);
        });
      };
      body.querySelector("#rcQ").oninput = draw; draw();
    }
  });

  // 44. Кинотеатр и Плейлист (ALL 40 movies/cartoons/books/tracks!)
  reg({
    id: "cinema", name: "Кино & Медиа (40)", icon: "cinema", category: "Уют",
    desc: "40 лучших фильмов, мультиков, аниме, книг и треков на зиму!", w: 520, h: 430,
    render(body) {
      const all = (window.NYContent && window.NYContent.media) || [["Один дома (1990)","Фильм","Комедия"]];
      body.innerHTML = `<div class="app-toolbar"><button class="px-btn accent" id="cnRnd">🎲 Случайный</button><input id="cnQ" class="px-input" placeholder="Фильтр..."/></div>
        <div class="app-pad"><div id="cnPick" class="app-status"></div><div id="cnList" class="col-btns"></div></div>`;
      const draw = () => {
        const q = body.querySelector("#cnQ").value.trim().toLowerCase();
        const l = body.querySelector("#cnList"); l.innerHTML = "";
        all.filter(([t,k,g]) => !q || t.toLowerCase().includes(q) || k.toLowerCase().includes(q) || g.toLowerCase().includes(q)).forEach(([t,k,g]) => {
          const row = document.createElement("div"); row.className = "todo-row";
          row.innerHTML = `<span><b>${OS.esc(t)}</b></span><span class="fg-b">${OS.esc(k)} • ${OS.esc(g)}</span>`;
          l.appendChild(row);
        });
      };
      body.querySelector("#cnRnd").onclick = () => { const p = all[Math.floor(Math.random()*all.length)]; body.querySelector("#cnPick").textContent = `🎬 Совет: ${p[0]} (${p[1]})`; A.sfx.tick(); };
      body.querySelector("#cnQ").oninput = draw; draw();
    }
  });

  // 45. Карта Мира (ALL 30 cities!)
  reg({
    id: "world", name: "Мир: 30 городов", icon: "world", category: "Праздник",
    desc: "Живое время Нового года в 30 городах мира!", w: 500, h: 440,
    render(body) {
      const cities = (window.NYContent && window.NYContent.cities) || [["Москва",3]];
      const upd = () => {
        const utc = Date.now() + new Date().getTimezoneOffset() * 60000;
        body.innerHTML = `<div class="app-pad"><div class="col-btns">${cities.map(([c, o]) => {
          const d = new Date(utc + o * 3600000);
          return `<div class="todo-row"><span>🌍 ${OS.esc(c)} (UTC${o>=0?"+"+o:o})</span><b class="fg-e">${d.toTimeString().slice(0,5)}</b></div>`;
        }).join("")}</div></div>`;
      };
      upd(); const iv = setInterval(upd, 15000); return () => clearInterval(iv);
    }
  });

  // 46. Погода (ALL 30 locations!)
  reg({
    id: "weather", name: "Погода (30 мест)", icon: "weather", category: "Уют",
    desc: "Погода в 30 зимних точках мира от Лапландии до Марса!", w: 460, h: 420,
    render(body) {
      const list = (window.NYContent && window.NYContent.weather) || [["Лапландия","-14°C","Снег"]];
      let idx = 0;
      const draw = () => {
        const [city, temp, cond] = list[idx];
        body.innerHTML = `<div class="app-pad center-col"><div style="font-size:44px">🌨</div><div class="pixel-counter">${OS.esc(temp)}</div>
          <div class="app-status">${OS.esc(city)} • ${OS.esc(cond)}</div>
          <div class="mixer-row"><button class="px-btn" id="wtP">←</button><button class="px-btn accent" id="wtR">Случайный</button><button class="px-btn" id="wtN">→</button></div>
          <div class="app-hint">Место ${idx+1} из ${list.length}</div></div>`;
        body.querySelector("#wtP").onclick = () => { idx = (idx - 1 + list.length) % list.length; draw(); };
        body.querySelector("#wtN").onclick = () => { idx = (idx + 1) % list.length; draw(); };
        body.querySelector("#wtR").onclick = () => { idx = Math.floor(Math.random()*list.length); draw(); };
      };
      draw();
    }
  });

  // 47. Бюджет Подарков
  reg({
    id: "budget", name: "Бюджет подарков", icon: "budget", category: "Утилиты",
    desc: "Учёт покупок и лимит трат на новогодние подарки!", w: 460, h: 400,
    render(body) {
      const draw = () => {
        const spent = OS.state.giftsBudget.items.reduce((s, x) => s + Number(x.cost || 0), 0);
        const pct = Math.min(100, Math.round((spent / Math.max(1, OS.state.giftsBudget.limit)) * 100));
        body.innerHTML = `<div class="app-pad"><div class="app-status">Потрачено: ${spent} / ${OS.state.giftsBudget.limit} ₽ (${pct}%)</div>
          <div class="px-bar"><div class="px-bar-fill" style="width:${pct}%"></div></div>
          <div class="app-form-row" style="margin-top:10px"><input id="bgW" class="px-input" placeholder="Кому"/><input id="bgG" class="px-input" placeholder="Подарок"/><input id="bgC" class="px-input" style="max-width:85px" placeholder="₽"/><button class="px-btn accent" id="bgAdd">+</button></div>
          <div id="bgL" class="col-btns"></div></div>`;
        OS.state.giftsBudget.items.forEach((it, i) => {
          const r = document.createElement("div"); r.className = "todo-row";
          r.innerHTML = `<span>${OS.esc(it.who)} — ${OS.esc(it.gift)} (<b>${it.cost} ₽</b>)</span><button class="px-btn-sm">×</button>`;
          r.querySelector("button").onclick = () => { OS.state.giftsBudget.items.splice(i, 1); OS.save(); draw(); };
          body.querySelector("#bgL").appendChild(r);
        });
        body.querySelector("#bgAdd").onclick = () => {
          const w = body.querySelector("#bgW").value.trim(), g = body.querySelector("#bgG").value.trim(), c = parseInt(body.querySelector("#bgC").value, 10) || 0;
          if (w && g) { OS.state.giftsBudget.items.push({ who: w, gift: g, cost: c }); OS.save(); draw(); }
        };
      };
      draw();
    }
  });

  // 48. Магазин Эльфа
  reg({
    id: "shop", name: "Магазин Эльфа", icon: "shop", category: "Праздник",
    desc: "Покупай обои, гирлянды и награды за мандарины 🍊!", w: 460, h: 370,
    render(body) {
      const E = window.NYEngine;
      const items = [
        ["Золотая гирлянда", 30, () => { OS.buildGarland("warm"); OS.toast("Гирлянда обновлена!"); }],
        ["Неоновая гирлянда", 40, () => { OS.buildGarland("neon"); OS.toast("Неон включён!"); }],
        ["Сцена: Салют", 50, () => { OS.state.scene = "fireworks"; OS.save(); OS.applyPreferences(); }],
        ["Сцена: Замок", 60, () => { OS.state.scene = "icecastle"; OS.save(); OS.applyPreferences(); }]
      ];
      body.innerHTML = `<div class="app-pad"><div id="shBal" class="app-status">Баланс: ${E ? E.state.coins : 100} 🍊</div><div id="shL" class="col-btns"></div></div>`;
      items.forEach(([n, p, fn]) => {
        const b = document.createElement("button"); b.className = "px-btn"; b.textContent = `${n} — ${p} 🍊`;
        b.onclick = () => {
          if (E && E.state.coins >= p) { E.state.coins -= p; E.saveState(); fn(); A.sfx.coin(); body.querySelector("#shBal").textContent = `Баланс: ${E.state.coins} 🍊`; }
          else OS.toast("Мало мандаринов!", "Поиграй в игры или введи motherlode в cmd", "err");
        };
        body.querySelector("#shL").appendChild(b);
      });
    }
  });

  // 49. ЦЕНТР 300 ФУНКЦИЙ ОС!
  reg({
    id: "features", name: "300 Функций", icon: "features", category: "Система",
    desc: "Интерактивный каталог всех 300 функций ОС — кликай и включай!", w: 720, h: 500,
    render(body) {
      body.innerHTML = `<div class="app-toolbar"><input id="ftQ" class="px-input" placeholder="Поиск по 300 функциям..."/><select id="ftCat" class="px-select"><option value="all">Все категории (300)</option></select><span id="ftCnt" class="game-stat">0/300</span></div>
        <div class="feat-grid" id="ftGrid"></div>`;
      const cats = [...new Set(OS.featureOrder.map(id => OS.features.get(id).category))];
      const sel = body.querySelector("#ftCat");
      cats.forEach(c => { const o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o); });
      const draw = () => {
        const q = body.querySelector("#ftQ").value.trim().toLowerCase(), ct = sel.value;
        const grid = body.querySelector("#ftGrid"); grid.innerHTML = "";
        body.querySelector("#ftCnt").textContent = `Использовано: ${OS.state.usedFeatures.length}/${OS.featureOrder.length}`;
        OS.featureOrder.map(id => OS.features.get(id)).filter(f => (ct === "all" || f.category === ct) && (!q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q))).forEach(f => {
          const card = document.createElement("button"); card.type = "button";
          card.className = "feat-card" + (OS.state.usedFeatures.includes(f.id) ? " used" : "");
          card.innerHTML = `<div class="feat-cat">${OS.esc(f.category)}</div><div class="feat-name">${OS.esc(f.name)}</div><div class="feat-desc">${OS.esc(f.desc)}</div>`;
          card.onclick = () => { OS.runFeature(f.id); draw(); };
          grid.appendChild(card);
        });
      };
      body.querySelector("#ftQ").oninput = draw; sel.onchange = draw; draw();
    }
  });

  // 50. Настройки & О системе
  reg({
    id: "settings", name: "Настройки", icon: "settings", category: "Система",
    desc: "Обои (8 сцен), темы, размер иконок, эффекты и сброс ОС", w: 540, h: 460,
    render(body) {
      body.innerHTML = `<div class="app-pad">
        <h3>Живые пиксельные обои</h3>
        <div class="mixer-row" id="stScenes"></div>
        <h3>Оформление</h3>
        <div class="mixer-row">
          <button class="px-btn" id="stTh1">Twilight</button>
          <button class="px-btn" id="stTh2">Berry</button>
          <button class="px-btn" id="stTh3">Pine</button>
          <button class="px-btn" id="stTh4">Ice</button>
          <button class="px-btn" id="stGar">Гирлянда</button>
          <button class="px-btn" id="stCrt">CRT</button>
          <button class="px-btn" id="stWid">Виджеты</button>
        </div>
        <h3>Шрифт текста</h3>
        <div class="mixer-row">
          <button class="px-btn" id="stFontClean">Обычный (читаемый)</button>
          <button class="px-btn" id="stFontPixel">Пиксельный</button>
          <button class="px-btn" id="stFontMono">Моно (CMD)</button>
        </div>
        <h3>Иконки и окна</h3>
        <div class="mixer-row">
          <button class="px-btn" id="stSz">Размер иконок: ${OS.state.iconSize}</button>
          <button class="px-btn" id="stTile">Плиткой</button>
          <button class="px-btn" id="stCasc">Каскадом</button>
          <button class="px-btn" id="stPos">Панель верх/низ</button>
        </div>
        <label class="px-label">Прозрачность окон: <input type="range" id="stOp" min="70" max="100" value="${OS.state.windowOpacity}"/></label>
        <div class="mixer-row" style="margin-top:12px"><button class="px-btn" id="stReset">Сбросить настройки ОС</button></div>
      </div>`;
      const scBox = body.querySelector("#stScenes");
      PA.SCENES.forEach(s => {
        const b = document.createElement("button"); b.className = "px-btn" + (OS.state.scene === s.id ? " active" : ""); b.textContent = s.name;
        b.onclick = () => { OS.state.scene = s.id; OS.save(); OS.applyPreferences(); OS.toast("Обои изменены", s.name); };
        scBox.appendChild(b);
      });
      ["twilight","berry","pine","ice"].forEach((th, i) => {
        body.querySelector("#stTh" + (i + 1)).onclick = () => { OS.state.theme = th; OS.save(); OS.applyPreferences(); };
      });
      body.querySelector("#stGar").onclick = () => { OS.state.showGarland = !OS.state.showGarland; OS.save(); OS.applyPreferences(); };
      body.querySelector("#stCrt").onclick = () => { OS.state.showCRT = !OS.state.showCRT; OS.save(); OS.applyPreferences(); };
      body.querySelector("#stWid").onclick = () => { OS.state.showWidgets = !OS.state.showWidgets; OS.save(); OS.applyPreferences(); };
      body.querySelector("#stFontClean").onclick = () => { OS.state.fontMode = "clean"; OS.save(); OS.applyPreferences(); OS.toast("Шрифт: Обычный (читаемый)"); };
      body.querySelector("#stFontPixel").onclick = () => { OS.state.fontMode = "pixel"; OS.save(); OS.applyPreferences(); OS.toast("Шрифт: Пиксельный"); };
      body.querySelector("#stFontMono").onclick = () => { OS.state.fontMode = "mono"; OS.save(); OS.applyPreferences(); OS.toast("Шрифт: Моно (CMD)"); };
      body.querySelector("#stSz").onclick = (e) => { OS.state.iconSize = OS.state.iconSize === "sm" ? "md" : OS.state.iconSize === "md" ? "lg" : "sm"; e.target.textContent = "Размер иконок: " + OS.state.iconSize; OS.save(); OS.applyPreferences(); };
      body.querySelector("#stTile").onclick = OS.tileWindows;
      body.querySelector("#stCasc").onclick = OS.cascadeWindows;
      body.querySelector("#stPos").onclick = () => { OS.state.taskbarPos = OS.state.taskbarPos === "top" ? "bottom" : "top"; OS.save(); OS.applyPreferences(); };
      body.querySelector("#stOp").oninput = (e) => { OS.state.windowOpacity = Number(e.target.value); OS.save(); OS.applyPreferences(); };
      body.querySelector("#stReset").onclick = () => OS.resetOS();
    }
  });
})();
