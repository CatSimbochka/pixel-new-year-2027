/* ============================================================================
   os/apps_pixel_world.js — App #103: Пиксель-Мир (Онлайн 2D площадь!)
   • Анимированная зимняя пиксельная площадь (ёлка, домики, пруд, костёр, фонари, снег)
   • Свой ник и выбор цвета/шапки человечка (сохраняется в localStorage)
   • Движение: WASD / стрелки, клик/тап по карте, плюс экранные кнопки на телефоне
   • Живой онлайн-чат: пузыри речи прямо над головой + эмоции + счётчик онлайна
   • Транспорт: WebSocket MQTT (pixel-ny-2027/pixel-world/v1) + BroadcastChannel фоллбэк
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const STORE_NICK = "pixel_ny_world_nick_v1";
  const STORE_COL = "pixel_ny_world_col_v1";
  const STORE_HAT = "pixel_ny_world_hat_v1";
  const STORE_CHAT = "pixel_ny_world_chat_v1";
  const TOPIC = "pixel-ny-2027/pixel-world/v1";

  const COLORS = ["#ff5e6c", "#4ef28f", "#72e8ff", "#ffd84a", "#ea80fc", "#f29435", "#6aa8ff", "#ffadc6"];
  const HATS = [
    { id: "santa", label: "Санта" },
    { id: "elf", label: "Эльф" },
    { id: "crown", label: "Корона" },
    { id: "beanie", label: "Шапка" },
    { id: "none", label: "Без" }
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

  OS.regApp({
    id: "pixelworld",
    name: "Пиксель-Мир",
    icon: "pixelworld",
    category: "Праздник",
    desc: "Онлайн пиксельная площадь: ходи человечком, встречай других игроков и общайся пузырями речи!",
    w: 740,
    h: 540,
    render(body) {
      const myId = "p_" + Math.random().toString(36).slice(2, 9);
      let myNick = safeGet(STORE_NICK, "Гость_" + Math.floor(10 + Math.random() * 89));
      let myCol = safeGet(STORE_COL, COLORS[Math.floor(Math.random() * COLORS.length)]);
      let myHat = safeGet(STORE_HAT, "santa");

      const W = 640, H = 360;
      let myX = 240 + Math.round(Math.random() * 160);
      let myY = 230 + Math.round(Math.random() * 70);
      let targetX = null, targetY = null;
      let myMsg = "", myMsgUntil = 0;
      let myEmote = "", myEmoteUntil = 0;
      let myFacing = 1;
      let myWalk = 0;
      let alive = true;

      // Remote players map: id -> { id, nick, col, hat, x, y, tx, ty, msg, msgUntil, emote, emoteUntil, facing, seen }
      const peers = new Map();
      let chatFeed = [];
      try { chatFeed = JSON.parse(safeGet(STORE_CHAT, "[]")) || []; } catch { chatFeed = []; }

      // Ambient friendly NPC Santa standing by the tree
      const npc = { x: 280, y: 196, nick: "Дед Мороз", col: "#d94350", hat: "santa", msg: "", msgUntil: 0 };
      const NPC_PHRASES = [
        "С Новым 2027 годом! ✨",
        "Напиши «привет» в чат!",
        "Кликай по карте, чтобы ходить!",
        "Кто сегодня за мандаринами? 🍊",
        "Ёлка горит для всех онлайн! 🎄"
      ];

      body.innerHTML = `
        <div class="app-toolbar" style="justify-content:space-between;gap:6px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <input id="pwNick" class="px-input" style="max-width:130px" maxlength="16" placeholder="Твой ник" value="${OS.esc(myNick)}" />
            <select id="pwHat" class="px-select" style="max-width:96px">${HATS.map(h => `<option value="${h.id}" ${h.id === myHat ? "selected" : ""}>${h.label}</option>`).join("")}</select>
            <div id="pwCols" style="display:flex;gap:3px">${COLORS.map(c => `<button type="button" data-c="${c}" style="width:18px;height:18px;background:${c};border:2px solid ${c === myCol ? "#fff" : "#070a17"};cursor:pointer;padding:0"></button>`).join("")}</div>
          </div>
          <span id="pwStatus" class="fg-e" style="font-size:12px">● Онлайн: 1</span>
        </div>

        <div style="position:relative;flex:1;background:#0d1328;display:flex;align-items:center;justify-content:center;overflow:hidden;min-height:220px">
          <canvas id="pwCanvas" width="${W}" height="${H}" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;cursor:pointer;touch-action:none"></canvas>
          <div id="pwPad" style="position:absolute;left:10px;bottom:10px;display:grid;grid-template-columns:repeat(3,30px);gap:3px;opacity:0.78">
            <span></span><button type="button" class="px-btn-sm" data-d="up">▲</button><span></span>
            <button type="button" class="px-btn-sm" data-d="left">◀</button><button type="button" class="px-btn-sm" data-d="down">▼</button><button type="button" class="px-btn-sm" data-d="right">▶</button>
          </div>
        </div>

        <div class="mixer-row" style="padding:4px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px);align-items:center">
          ${["👋","🎉","❤️","❄️","🔥","🍊","🎄","⭐"].map(em => `<button type="button" class="px-btn-sm pw-em">${em}</button>`).join("")}
          <span id="pwLastChat" style="margin-left:auto;font-size:12px;color:var(--txt-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:55%"></span>
        </div>

        <div id="pwChatLog" style="max-height:76px;overflow-y:auto;padding:4px 8px;background:#0d1328;border-top:2px solid var(--shadow-px);font-size:12px;line-height:1.35"></div>

        <div class="app-form-row" style="background:var(--bg-elev)">
          <input id="pwInput" class="px-input" placeholder="Сказать всем (появится пузырь над головой)..." maxlength="120" />
          <button type="button" class="px-btn accent" id="pwSend">Сказать ►</button>
        </div>
      `;

      const cv = body.querySelector("#pwCanvas");
      const ctx = cv.getContext("2d");
      const statusEl = body.querySelector("#pwStatus");
      const lastChatEl = body.querySelector("#pwLastChat");
      const chatLogEl = body.querySelector("#pwChatLog");
      const inputEl = body.querySelector("#pwInput");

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
        const last = chatFeed[chatFeed.length - 1];
        if (last && lastChatEl) lastChatEl.textContent = `${last.who}: ${last.msg}`;
      }
      renderChatLog();

      // Snow particles
      const snow = Array.from({ length: 65 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        s: Math.random() > 0.65 ? 3 : 2,
        vy: 0.45 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.4
      }));

      // Transport: BroadcastChannel (instant across tabs) + MQTT (global online)
      const bc = ("BroadcastChannel" in window) ? new BroadcastChannel("pixel_ny_pixel_world_v1") : null;
      let client = null;
      let onlineMode = "локально";

      function updateStatus() {
        const count = 1 + peers.size;
        statusEl.textContent = `● ${onlineMode} • Онлайн: ${count}`;
      }

      function publish(payload) {
        const raw = JSON.stringify(payload);
        if (bc) { try { bc.postMessage(payload); } catch {} }
        if (client && client.connected) {
          try { client.publish(TOPIC, raw); } catch {}
        }
      }

      function sendState(extra = {}) {
        publish({
          t: "state",
          id: myId,
          nick: myNick,
          col: myCol,
          hat: myHat,
          x: Math.round(myX),
          y: Math.round(myY),
          facing: myFacing,
          ...extra
        });
      }

      function handleMsg(data) {
        if (!data || !data.id || data.id === myId) return;
        const now = Date.now();
        if (data.t === "bye") {
          peers.delete(data.id);
          updateStatus();
          return;
        }
        let p = peers.get(data.id);
        if (!p) {
          p = { id: data.id, nick: data.nick || "Игрок", col: data.col || "#72e8ff", hat: data.hat || "santa", x: data.x || 320, y: data.y || 240, tx: data.x || 320, ty: data.y || 240, facing: 1, msg: "", msgUntil: 0, emote: "", emoteUntil: 0, seen: now };
          peers.set(data.id, p);
        }
        if (data.nick) p.nick = String(data.nick).slice(0, 16);
        if (data.col) p.col = data.col;
        if (data.hat) p.hat = data.hat;
        if (typeof data.x === "number") p.tx = Math.max(24, Math.min(W - 24, data.x));
        if (typeof data.y === "number") p.ty = Math.max(120, Math.min(H - 22, data.y));
        if (data.facing) p.facing = data.facing;
        p.seen = now;
        if (data.t === "chat" && data.msg) {
          p.msg = String(data.msg).slice(0, 120);
          p.msgUntil = now + 6000;
          pushFeed(p.nick, p.msg);
        }
        if (data.t === "emote" && data.emote) {
          p.emote = String(data.emote).slice(0, 4);
          p.emoteUntil = now + 3000;
        }
        updateStatus();
      }

      function pushFeed(who, txt) {
        const ts = new Date().toTimeString().slice(0, 5);
        chatFeed.push({ who, msg: txt, ts });
        if (chatFeed.length > 100) chatFeed.shift();
        safeSet(STORE_CHAT, JSON.stringify(chatFeed));
        renderChatLog();
      }

      if (bc) {
        bc.onmessage = (e) => handleMsg(e.data);
      }

      loadMqtt().then((ok) => {
        if (!alive || !ok || !window.mqtt) { updateStatus(); return; }
        try {
          client = window.mqtt.connect("wss://broker.emqx.io:8084/mqtt", {
            clientId: "pw27_" + myId + "_" + Math.floor(Math.random() * 9999),
            clean: true,
            reconnectPeriod: 4000
          });
          client.on("connect", () => {
            if (!alive) return;
            onlineMode = "онлайн";
            client.subscribe(TOPIC);
            sendState();
            updateStatus();
          });
          client.on("message", (_, buf) => {
            if (!alive) return;
            try { handleMsg(JSON.parse(buf.toString())); } catch {}
          });
          client.on("error", () => { onlineMode = "локально"; updateStatus(); });
          client.on("offline", () => { onlineMode = "офлайн"; updateStatus(); });
        } catch {
          onlineMode = "локально";
          updateStatus();
        }
      });

      // Controls: Keyboard (WASD/Arrows), Click/Tap, Mobile D-Pad
      const keys = new Set();
      const onKeyDown = (e) => {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const k = e.key.toLowerCase();
        if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)) {
          keys.add(k);
          targetX = null; targetY = null;
        }
      };
      const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      cv.addEventListener("click", (e) => {
        const r = cv.getBoundingClientRect();
        targetX = Math.max(24, Math.min(W - 24, ((e.clientX - r.left) / r.width) * W));
        targetY = Math.max(125, Math.min(H - 22, ((e.clientY - r.top) / r.height) * H));
      });

      body.querySelectorAll("#pwPad button[data-d]").forEach(btn => {
        const d = btn.dataset.d;
        const map = { up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright" };
        const start = (e) => { e.preventDefault(); keys.add(map[d]); targetX = null; targetY = null; };
        const stop = () => keys.delete(map[d]);
        btn.addEventListener("mousedown", start);
        btn.addEventListener("touchstart", start, { passive: false });
        btn.addEventListener("mouseup", stop);
        btn.addEventListener("mouseleave", stop);
        btn.addEventListener("touchend", stop);
      });

      // Nick / hat / color controls
      body.querySelector("#pwNick").addEventListener("input", (e) => {
        myNick = e.target.value.trim().slice(0, 16) || "Игрок";
        safeSet(STORE_NICK, myNick);
      });
      body.querySelector("#pwHat").addEventListener("change", (e) => {
        myHat = e.target.value;
        safeSet(STORE_HAT, myHat);
        sendState();
      });
      body.querySelectorAll("#pwCols button[data-c]").forEach(btn => {
        btn.onclick = () => {
          myCol = btn.dataset.c;
          safeSet(STORE_COL, myCol);
          body.querySelectorAll("#pwCols button[data-c]").forEach(b => { b.style.borderColor = b.dataset.c === myCol ? "#fff" : "#070a17"; });
          sendState();
        };
      });

      // Chat & Emotes
      const say = () => {
        const txt = inputEl.value.trim().slice(0, 120);
        if (!txt) return;
        inputEl.value = "";
        myMsg = txt;
        myMsgUntil = Date.now() + 6000;
        pushFeed(myNick, txt);
        publish({ t: "chat", id: myId, nick: myNick, col: myCol, hat: myHat, x: Math.round(myX), y: Math.round(myY), facing: myFacing, msg: txt });
        if (A && A.sfx && A.sfx.tick) A.sfx.tick();
        if (/привет|hi|hello|2027/i.test(txt)) {
          npc.msg = "Привет, " + myNick + "! С 2027! 🎄";
          npc.msgUntil = Date.now() + 4500;
        }
      };
      body.querySelector("#pwSend").onclick = say;
      inputEl.addEventListener("keydown", (e) => { if (e.key === "Enter") say(); });
      body.querySelectorAll(".pw-em").forEach(btn => {
        btn.onclick = () => {
          myEmote = btn.textContent;
          myEmoteUntil = Date.now() + 3000;
          publish({ t: "emote", id: myId, nick: myNick, col: myCol, hat: myHat, x: Math.round(myX), y: Math.round(myY), facing: myFacing, emote: myEmote });
          if (A && A.sfx && A.sfx.coin) A.sfx.coin();
        };
      });

      // Periodic heartbeat & stale peer cleanup
      const hb = setInterval(() => {
        if (!alive) return;
        sendState();
        const now = Date.now();
        let changed = false;
        peers.forEach((p, id) => { if (now - p.seen > 22000) { peers.delete(id); changed = true; } });
        if (changed) updateStatus();
      }, 3000);

      const npcTimer = setInterval(() => {
        if (!alive) return;
        if (Math.random() < 0.55) {
          npc.msg = NPC_PHRASES[Math.floor(Math.random() * NPC_PHRASES.length)];
          npc.msgUntil = Date.now() + 4500;
        }
      }, 7500);

      // Drawing helpers
      function drawHouse(x, y, roofCol) {
        ctx.fillStyle = "#5c3b28"; ctx.fillRect(x, y + 18, 66, 40);
        ctx.fillStyle = "#3d261a"; ctx.fillRect(x + 26, y + 36, 14, 22);
        // Warm glowing windows
        ctx.fillStyle = "#ffd866"; ctx.fillRect(x + 8, y + 28, 12, 12); ctx.fillRect(x + 46, y + 28, 12, 12);
        ctx.fillStyle = "#5c3b28"; ctx.fillRect(x + 13, y + 28, 2, 12); ctx.fillRect(x + 51, y + 28, 2, 12);
        // Snowy roof
        ctx.fillStyle = roofCol; ctx.fillRect(x - 6, y + 10, 78, 10); ctx.fillRect(x + 4, y + 2, 58, 9);
        ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 6, y + 8, 78, 4); ctx.fillRect(x + 4, y, 58, 4);
      }

      function drawTree(cx, cy, t) {
        ctx.fillStyle = "#5e3a22"; ctx.fillRect(cx - 8, cy - 6, 16, 18);
        ctx.fillStyle = "#1f6b49";
        ctx.fillRect(cx - 38, cy - 28, 76, 22);
        ctx.fillRect(cx - 28, cy - 48, 56, 22);
        ctx.fillRect(cx - 18, cy - 66, 36, 20);
        ctx.fillStyle = "#2b8a5e";
        ctx.fillRect(cx - 30, cy - 28, 60, 14);
        ctx.fillRect(cx - 20, cy - 48, 40, 14);
        ctx.fillRect(cx - 10, cy - 64, 20, 12);
        // Blinking pixel garland bulbs
        const bulbs = [[-22,-20],[0,-16],[22,-22],[-14,-38],[12,-40],[-6,-54],[6,-54]];
        const bCols = ["#ff5e6c","#ffd84a","#72e8ff","#ea80fc","#4ef28f"];
        bulbs.forEach(([bx, by], i) => {
          ctx.fillStyle = bCols[(i + Math.floor(t * 2)) % bCols.length];
          ctx.fillRect(cx + bx - 2, cy + by - 2, 5, 5);
        });
        // Top star
        ctx.fillStyle = "#ffe866"; ctx.fillRect(cx - 4, cy - 76, 8, 8);
        ctx.fillStyle = "#fff"; ctx.fillRect(cx - 2, cy - 74, 4, 4);
      }

      function drawCharacter(p, t, isMe) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const bob = p.moving ? Math.sin(t * 14) * 2.5 : Math.sin(t * 3 + x) * 0.6;
        // Ground shadow
        ctx.fillStyle = "rgba(8,14,32,0.35)";
        ctx.fillRect(x - 10, y - 2, 20, 5);
        // Legs
        const step = p.moving ? Math.round(Math.sin(t * 14) * 3) : 0;
        ctx.fillStyle = "#1f2947";
        ctx.fillRect(x - 6, y - 8 + step, 4, 7);
        ctx.fillRect(x + 2, y - 8 - step, 4, 7);
        // Body (coat)
        ctx.fillStyle = p.col;
        ctx.fillRect(x - 8, y - 22 + bob, 16, 15);
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(x - 1, y - 22 + bob, 2, 15);
        // Scarf
        ctx.fillStyle = "#ffd84a";
        ctx.fillRect(x - 8, y - 23 + bob, 16, 3);
        // Head
        ctx.fillStyle = "#ffdfb8";
        ctx.fillRect(x - 7, y - 35 + bob, 14, 13);
        // Eyes
        const eo = p.facing >= 0 ? 1 : -1;
        ctx.fillStyle = "#141a33";
        ctx.fillRect(x - 4 + eo, y - 30 + bob, 2, 3);
        ctx.fillRect(x + 2 + eo, y - 30 + bob, 2, 3);
        // Hat
        if (p.hat === "santa") {
          ctx.fillStyle = "#d94350"; ctx.fillRect(x - 8, y - 40 + bob, 16, 6); ctx.fillRect(x - 4, y - 45 + bob, 8, 5);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 9, y - 36 + bob, 18, 3); ctx.fillRect(x + 3, y - 45 + bob, 4, 4);
        } else if (p.hat === "elf") {
          ctx.fillStyle = "#28a863"; ctx.fillRect(x - 8, y - 40 + bob, 16, 5); ctx.fillRect(x - 3, y - 46 + bob, 6, 6);
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 8, y - 36 + bob, 16, 2);
        } else if (p.hat === "crown") {
          ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 7, y - 40 + bob, 14, 5);
          ctx.fillRect(x - 7, y - 43 + bob, 3, 3); ctx.fillRect(x - 1, y - 44 + bob, 3, 4); ctx.fillRect(x + 4, y - 43 + bob, 3, 3);
        } else if (p.hat === "beanie") {
          ctx.fillStyle = "#58a6ff"; ctx.fillRect(x - 8, y - 40 + bob, 16, 6);
          ctx.fillStyle = "#eef6ff"; ctx.fillRect(x - 2, y - 43 + bob, 4, 4);
        }

        // Nickname tag
        ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        const nw = ctx.measureText(p.nick).width + 8;
        ctx.fillStyle = isMe ? "rgba(242,196,100,0.9)" : "rgba(12,18,38,0.78)";
        ctx.fillRect(Math.round(x - nw / 2), y - 58 + bob, nw, 13);
        ctx.fillStyle = isMe ? "#0d1328" : "#f2f6ff";
        ctx.fillText(p.nick, x, y - 48 + bob);

        // Emote pop
        if (p.emote && Date.now() < p.emoteUntil) {
          ctx.font = "18px 'Segoe UI Emoji', sans-serif";
          ctx.fillText(p.emote, x, y - 66 + bob);
        }
        // Speech bubble
        if (p.msg && Date.now() < p.msgUntil) {
          ctx.font = "bold 11px 'Segoe UI', Arial, sans-serif";
          const tw = Math.min(200, ctx.measureText(p.msg).width + 14);
          const bx = Math.max(4, Math.min(W - tw - 4, Math.round(x - tw / 2)));
          const by = y - 82 + bob;
          ctx.fillStyle = "#ffffff"; ctx.fillRect(bx, by, tw, 19);
          ctx.strokeStyle = "#070a17"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, tw, 19);
          ctx.fillStyle = "#101833";
          ctx.fillText(p.msg.length > 28 ? p.msg.slice(0, 28) + "…" : p.msg, bx + tw / 2, by + 13);
        }
      }

      let raf = 0;
      const loop = (nowMs) => {
        if (!alive) return;
        const t = nowMs * 0.001;
        const spd = 2.6;
        let moving = false;

        let dx = 0, dy = 0;
        if (keys.has("w") || keys.has("arrowup")) dy -= 1;
        if (keys.has("s") || keys.has("arrowdown")) dy += 1;
        if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
        if (keys.has("d") || keys.has("arrowright")) dx += 1;
        if (dx || dy) {
          const len = Math.hypot(dx, dy);
          myX += (dx / len) * spd;
          myY += (dy / len) * spd;
          if (dx !== 0) myFacing = dx > 0 ? 1 : -1;
          moving = true;
        } else if (targetX !== null && targetY !== null) {
          const tx = targetX - myX, ty = targetY - myY;
          const dist = Math.hypot(tx, ty);
          if (dist > 4) {
            myX += (tx / dist) * spd;
            myY += (ty / dist) * spd;
            if (Math.abs(tx) > 1) myFacing = tx > 0 ? 1 : -1;
            moving = true;
          } else {
            targetX = null; targetY = null;
          }
        }
        myX = Math.max(24, Math.min(W - 24, myX));
        myY = Math.max(125, Math.min(H - 22, myY));

        if (moving && (nowMs - myWalk > 90)) {
          myWalk = nowMs;
          sendState();
        }

        // Smooth remote players
        peers.forEach(p => {
          const px = p.tx - p.x, py = p.ty - p.y;
          p.moving = Math.hypot(px, py) > 2;
          p.x += px * 0.22;
          p.y += py * 0.22;
        });

        // Draw sky & winter square
        ctx.fillStyle = "#101a38"; ctx.fillRect(0, 0, W, 122);
        // Stars
        for (let i = 0; i < 24; i++) {
          ctx.fillStyle = Math.sin(t * 2 + i) > 0 ? "#fff6cc" : "#7b93c9";
          ctx.fillRect((i * 73) % W, (i * 31) % 92, 2, 2);
        }
        // Moon
        ctx.fillStyle = "#fff4bd"; ctx.fillRect(540, 22, 26, 26);
        ctx.fillStyle = "#101a38"; ctx.fillRect(536, 18, 12, 12);

        // Snow ground
        ctx.fillStyle = "#dce9fb"; ctx.fillRect(0, 120, W, H - 120);
        ctx.fillStyle = "#c8dbf5"; ctx.fillRect(0, 120, W, 8);
        // Frozen pond on right
        ctx.fillStyle = "#76b8eb"; ctx.fillRect(450, 240, 150, 68);
        ctx.fillStyle = "#b5e0ff"; ctx.fillRect(466, 254, 48, 8); ctx.fillRect(530, 280, 42, 6);
        // Cobble square path
        ctx.fillStyle = "#95a8c9";
        ctx.fillRect(210, 195, 220, 40);
        ctx.fillStyle = "#b0c1de";
        ctx.fillRect(220, 201, 200, 28);

        // Houses
        drawHouse(48, 96, "#8c2d3a");
        drawHouse(492, 92, "#2d5d8c");

        // Campfire
        const fx = 152, fy = 260;
        ctx.fillStyle = "#5c3b28"; ctx.fillRect(fx - 12, fy, 24, 6);
        const fh = 12 + Math.round(Math.sin(t * 14) * 3);
        ctx.fillStyle = "#ff7828"; ctx.fillRect(fx - 7, fy - fh, 14, fh);
        ctx.fillStyle = "#ffe866"; ctx.fillRect(fx - 4, fy - fh + 4, 8, fh - 4);

        // Central Christmas tree
        drawTree(320, 198, t);

        // Depth-sorted characters
        const all = [
          { ...npc, moving: false, facing: 1 },
          ...Array.from(peers.values()),
          { id: myId, nick: myNick, col: myCol, hat: myHat, x: myX, y: myY, facing: myFacing, moving, msg: myMsg, msgUntil: myMsgUntil, emote: myEmote, emoteUntil: myEmoteUntil, isMe: true }
        ].sort((a, b) => a.y - b.y);
        all.forEach(p => drawCharacter(p, t, !!p.isMe));

        // Gentle snow
        snow.forEach(s => {
          s.y += s.vy; s.x += s.vx;
          if (s.y > H) { s.y = -4; s.x = Math.random() * W; }
          if (s.x < 0) s.x = W; if (s.x > W) s.x = 0;
          ctx.fillStyle = "rgba(255,255,255,0.82)";
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        });

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      sendState();
      updateStatus();

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        clearInterval(hb);
        clearInterval(npcTimer);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        publish({ t: "bye", id: myId });
        if (bc) bc.close();
        if (client) { try { client.end(true); } catch {} }
      };
    }
  });
})();
