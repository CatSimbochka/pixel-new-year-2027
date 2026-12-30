/* ============================================================================
   os/apps_global_chat.js — Общий Чат со всеми пользователями сайта
   • Свой ник (сохраняется в localStorage)
   • Онлайн-синхронизация между всеми пользователями через WebSocket (MQTT)
   • Мгновенный фоллбэк: BroadcastChannel (другие вкладки) + локальная история
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;
  const STORE_NICK = "pixel_ny_chat_nick_v1";
  const STORE_HIST = "pixel_ny_chat_hist_v1";
  const TOPIC = "pixel-ny-2027/global-chat/v1";

  let mqttLoaded = false;
  let mqttClient = null;
  let mqttPromise = null;

  const MQTT_BROKERS = [
    { name: "InstaBox",  url: "wss://8090-agricreggysn6ms2wes3iy7ize.instabox.tech/mqtt" },
    { name: "EMQX-CN",   url: "wss://broker-cn.emqx.io:8084/mqtt" },
    { name: "EMQX",      url: "wss://broker.emqx.io:8084/mqtt" },
    { name: "Mosquitto", url: "wss://test.mosquitto.org:8081/mqtt" },
    { name: "HiveMQ",    url: "wss://broker.hivemq.com:8884/mqtt" },
    { name: "Dashboard", url: "wss://broker.mqttdashboard.com:8884/mqtt" }
  ];

  const MQTT_CDNS = [
    "https://cdn.jsdelivr.net/npm/mqtt@5/dist/mqtt.min.js",
    "https://unpkg.com/mqtt/dist/mqtt.min.js"
  ];
  function loadMqttScript() {
    if (mqttLoaded && window.mqtt) return Promise.resolve(true);
    if (mqttPromise) return mqttPromise;
    mqttPromise = new Promise((resolve) => {
      const tryIdx = (i) => {
        if (i >= MQTT_CDNS.length) { resolve(false); return; }
        const s = document.createElement("script");
        s.src = MQTT_CDNS[i];
        s.async = true;
        s.onload = () => { if (window.mqtt) { mqttLoaded = true; resolve(true); } else tryIdx(i + 1); };
        s.onerror = () => tryIdx(i + 1);
        document.head.appendChild(s);
      };
      tryIdx(0);
    });
    return mqttPromise;
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(STORE_HIST) || "[]"); } catch { return []; }
  }
  function saveHistory(arr) {
    try { localStorage.setItem(STORE_HIST, JSON.stringify(arr.slice(-120))); } catch {}
  }

  OS.regApp({
    id: "globalchat",
    name: "Общий Чат",
    icon: "globalchat",
    category: "Праздник",
    desc: "Введи свой ник и общайся со всеми пользователями сайта в реальном времени!",
    w: 540,
    h: 490,
    render(body) {
      let nick = "";
      try { nick = localStorage.getItem(STORE_NICK) || ""; } catch {}
      let msgs = loadHistory();
      const seenIds = new Set(msgs.map(m => m.id));
      const bc = ("BroadcastChannel" in window) ? new BroadcastChannel("pixel_ny_global_chat") : null;
      let alive = true;

      body.innerHTML = `
        <div class="app-toolbar" style="justify-content:space-between">
          <div style="display:flex;align-items:center;gap:6px;flex:1">
            <input id="gcNick" class="px-input" style="max-width:160px" placeholder="Твой ник..." value="${OS.esc(nick)}" maxlength="20" />
            <button type="button" class="px-btn" id="gcSaveNick">Сохранить ник</button>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span id="gcStatus" class="fg-e" style="font-size:12px">● Подключение...</span>
            <button type="button" class="px-btn-sm" id="gcReconn" title="Переподключить онлайн">↻</button>
          </div>
        </div>

        <div id="gcLog" class="chat-box" style="padding:10px;gap:6px"></div>

        <div class="mixer-row" style="padding:4px 8px;background:var(--bg-elev);border-top:2px solid var(--shadow-px)">
          ${["🎄","🍊","🎁","🎆","🥂","❄","✨","🔥","😂","♥"].map(em => `<button type="button" class="px-btn-sm gc-em">${em}</button>`).join("")}
          <button type="button" class="px-btn-sm" id="gcClear" style="margin-left:auto" title="Очистить локальную историю">Очистить</button>
        </div>

        <div class="app-form-row" style="background:var(--bg-elev)">
          <input id="gcInput" class="px-input" placeholder="Напиши сообщение..." maxlength="300" />
          <button type="button" class="px-btn accent" id="gcSend">Отправить ►</button>
        </div>
      `;

      const logEl = body.querySelector("#gcLog");
      const statusEl = body.querySelector("#gcStatus");
      const nickEl = body.querySelector("#gcNick");
      const inputEl = body.querySelector("#gcInput");

      const setStatus = (text, cls) => {
        if (!alive || !statusEl) return;
        statusEl.textContent = text;
        statusEl.className = cls;
      };

      const renderMsgs = () => {
        if (!alive || !logEl) return;
        if (!msgs.length) {
          logEl.innerHTML = `<div class="app-hint">Пока сообщений нет! Введи ник и напиши первое поздравление 🎄</div>`;
          return;
        }
        logEl.innerHTML = msgs.map(m => {
          const mine = nick && m.nick === nick;
          const time = m.ts ? new Date(m.ts).toTimeString().slice(0, 5) : "";
          return `<div class="ch-msg ${mine ? "me" : "bot"}" style="max-width:86%">
            <div style="font-size:11px;opacity:0.8;margin-bottom:2px"><b>${OS.esc(m.nick || "Гость")}</b> · ${time}</div>
            <div>${OS.esc(m.text)}</div>
          </div>`;
        }).join("");
        logEl.scrollTop = logEl.scrollHeight;
      };

      const pushMsg = (m) => {
        if (!m || !m.id || !m.text || seenIds.has(m.id)) return;
        seenIds.add(m.id);
        msgs.push(m);
        if (msgs.length > 120) msgs = msgs.slice(-120);
        saveHistory(msgs);
        renderMsgs();
        if (!nick || m.nick !== nick) A.sfx.tick();
      };

      const saveNick = () => {
        const val = nickEl.value.trim().slice(0, 20);
        if (!val) { OS.toast("Введи ник!", "Минимум 1 символ", "err"); return; }
        nick = val;
        try { localStorage.setItem(STORE_NICK, nick); } catch {}
        OS.toast("Ник сохранён!", nick, "ok");
        renderMsgs();
      };

      const send = () => {
        if (!nick) {
          const auto = nickEl.value.trim();
          if (auto) saveNick();
          else { OS.toast("Сначала введи свой ник!", "", "err"); nickEl.focus(); return; }
        }
        const text = inputEl.value.trim();
        if (!text) return;
        const msg = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 7), nick, text, ts: Date.now() };
        inputEl.value = "";
        pushMsg(msg);
        if (bc) { try { bc.postMessage(msg); } catch {} }
        if (mqttClient && mqttClient.connected) {
          try { mqttClient.publish(TOPIC, JSON.stringify(msg)); } catch {}
        }
      };

      body.querySelector("#gcSaveNick").onclick = saveNick;
      nickEl.onkeydown = (e) => { if (e.key === "Enter") saveNick(); };
      body.querySelector("#gcSend").onclick = send;
      inputEl.onkeydown = (e) => { if (e.key === "Enter") send(); };
      body.querySelectorAll(".gc-em").forEach(b => b.onclick = () => { inputEl.value += b.textContent; inputEl.focus(); });
      body.querySelector("#gcClear").onclick = () => { msgs = []; seenIds.clear(); saveHistory(msgs); renderMsgs(); };

      if (bc) bc.onmessage = (ev) => pushMsg(ev.data);

      // Connect to public WebSocket MQTT broker with multi-broker failover
      let brokerIdx = 0;
      const connectMqtt = (startIdx = 0) => {
        if (mqttClient) { try { mqttClient.end(true); } catch {} mqttClient = null; }
        brokerIdx = startIdx;
        setStatus("● Подключение...", "fg-e");
        loadMqttScript().then((ok) => {
          if (!alive) return;
          if (!ok || !window.mqtt) {
            setStatus("● Локально (вкладки)", "fg-8");
            return;
          }
          const br = MQTT_BROKERS[brokerIdx % MQTT_BROKERS.length];
          let opened = false;
          const fallbackTimer = setTimeout(() => {
            if (!opened && alive && brokerIdx + 1 < MQTT_BROKERS.length) {
              connectMqtt(brokerIdx + 1);
            }
          }, 4500);
          try {
            const c = window.mqtt.connect(br.url, {
              protocolVersion: 4,
              connectTimeout: 4500,
              reconnectPeriod: 5000,
              keepalive: 25
            });
            mqttClient = c;
            c.on("connect", () => {
              if (!alive || mqttClient !== c) return;
              opened = true;
              clearTimeout(fallbackTimer);
              c.subscribe(TOPIC, { qos: 0 }, () => {
                if (alive && mqttClient === c) setStatus(`● Онлайн (${br.name})`, "fg-a");
              });
            });
            c.on("message", (topic, payload) => {
              if (!alive || mqttClient !== c || topic !== TOPIC) return;
              try { pushMsg(JSON.parse(payload.toString())); } catch {}
            });
            c.on("error", () => {
              if (!alive || mqttClient !== c) return;
              if (!opened && brokerIdx + 1 < MQTT_BROKERS.length) {
                clearTimeout(fallbackTimer);
                connectMqtt(brokerIdx + 1);
              } else {
                setStatus("● Локально (вкладки)", "fg-8");
              }
            });
            c.on("offline", () => {
              if (alive && mqttClient === c) setStatus("● Оффлайн / вкладки", "fg-e");
            });
          } catch {
            clearTimeout(fallbackTimer);
            setStatus("● Локально (вкладки)", "fg-8");
          }
        });
      };
      connectMqtt(0);
      body.querySelector("#gcReconn").onclick = () => { connectMqtt(0); OS.toast("Общий Чат", "Переподключение к онлайн-серверу..."); };

      renderMsgs();

      return () => {
        alive = false;
        if (bc) bc.close();
        if (mqttClient) { try { mqttClient.end(true); } catch {} mqttClient = null; }
      };
    }
  });
})();
