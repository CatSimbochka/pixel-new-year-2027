/* ============================================================================
   os/apps_remix.js — Upgraded Новогодний Ремиксер 2027
   NEW: 3-band EQ, 10 presets, built-in DEMO synth beat (works without MP3!),
   Seek timeline bar, Recording/Export remix to .webm, 8 live SFX pads!
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;

  OS.regApp({
    id: "remix",
    name: "Ремиксер 2027",
    icon: "remix",
    category: "Музыка",
    desc: "Загрузи MP3/WAV (или демо-бит!), выбери стиль и скачай новогодний ремикс!",
    w: 660,
    h: 575,
    render(body) {
      body.innerHTML = `
        <div class="app-pad" style="gap:9px">
          <div class="card-info" style="font-size:13px;border-color:var(--accent)">
            <b>3 шага:</b> 1. Выбери свой MP3/WAV (или нажми <b>«Демо-бит»</b>) → 2. Выбери стиль → 3. Жми <b>«▶ Играть»</b>!
          </div>

          <div class="app-toolbar" style="border:2px solid var(--line-soft)">
            <label class="px-btn accent" style="cursor:pointer">
              📂 Выбрать трек
              <input id="rmFile" type="file" accept="audio/*" style="display:none" />
            </label>
            <button type="button" class="px-btn" id="rmDemo">♫ Демо-бит</button>
            <button type="button" class="px-btn" id="rmPlay">▶ Играть</button>
            <button type="button" class="px-btn" id="rmPause">❚❚</button>
            <button type="button" class="px-btn" id="rmStop">■</button>
            <button type="button" class="px-btn" id="rmRec" title="Записать и скачать микс">● Запись</button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;font-size:12px">
            <span id="rmName" class="game-stat" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Файл не выбран</span>
            <span id="rmTime" class="fg-b">0:00 / 0:00</span>
          </div>
          <input id="rmSeek" type="range" min="0" max="100" value="0" style="width:100%" />

          <canvas id="rmCv" width="600" height="86" class="game-canvas-sm" style="width:100%"></canvas>

          <div class="mixer-row">
            <button type="button" class="px-btn" data-pre="cozy">❄ Уют</button>
            <button type="button" class="px-btn" data-pre="lofi">☕ Lo-Fi</button>
            <button type="button" class="px-btn" data-pre="party">🎉 Клуб 2027</button>
            <button type="button" class="px-btn" data-pre="night">🎆 Салют</button>
            <button type="button" class="px-btn" data-pre="retro">📼 Кассета</button>
            <button type="button" class="px-btn" data-pre="ice">🧊 Эмбиент</button>
            <button type="button" class="px-btn" data-pre="rave">⚡ Рейв</button>
            <button type="button" class="px-btn" data-pre="reset">↺ Оригинал</button>
          </div>

          <div class="card-info" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <label class="px-label">Темп: <b id="rmRateV">1.00×</b><input id="rmRate" type="range" min="0.7" max="1.35" step="0.01" value="1" /></label>
            <label class="px-label">Фильтр: <b id="rmFiltV">20000 Гц</b><input id="rmFilt" type="range" min="600" max="20000" step="100" value="20000" /></label>
            <label class="px-label">Низ (Bass): <b id="rmBassV">0 дБ</b><input id="rmBass" type="range" min="-6" max="14" step="1" value="0" /></label>
            <label class="px-label">Верх (Air): <b id="rmTrebV">0 дБ</b><input id="rmTreb" type="range" min="-8" max="10" step="1" value="0" /></label>
            <label class="px-label">Эхо зимы: <b id="rmEchoV">0%</b><input id="rmEcho" type="range" min="0" max="0.65" step="0.05" value="0" /></label>
            <label class="px-label">Громкость: <b id="rmVolV">100%</b><input id="rmVol" type="range" min="0" max="1" step="0.05" value="1" /></label>
          </div>

          <div class="mixer-row">
            <button type="button" class="px-btn" id="rmBells">🔔 Бубенцы: ВЫКЛ</button>
            <button type="button" class="px-btn" id="rmFire">🔥 Камин: ВЫКЛ</button>
            <button type="button" class="px-btn" id="rmSfx1">🍾 Пробка</button>
            <button type="button" class="px-btn" id="rmSfx2">🎆 Салют</button>
            <button type="button" class="px-btn" id="rmSfx3">🥂 Бокалы</button>
            <button type="button" class="px-btn" id="rmSfx4">🕰 Куранты</button>
            <button type="button" class="px-btn" id="rmSfx5">🎅 Хо-хо-хо</button>
          </div>
        </div>`;

      const cv = body.querySelector("#rmCv"), ctx2d = cv.getContext("2d");
      const audioEl = new Audio();
      audioEl.loop = true; audioEl.crossOrigin = "anonymous";
      let ac = null, srcNode = null, filterNode = null, bassNode = null, trebNode = null, delayNode = null, fbNode = null, wetGain = null, gainNode = null, analyser = null, destNode = null;
      let bellsOn = false, bellsTimer = null, fireOn = false, demoOn = false, demoTimer = null, raf = null, objUrl = null;
      let recorder = null, recChunks = [];

      const fmt = (s) => { if (!isFinite(s)) return "0:00"; const m = Math.floor(s / 60), sec = Math.floor(s % 60); return `${m}:${String(sec).padStart(2, "0")}`; };

      const ensureGraph = () => {
        if (ac) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        srcNode = ac.createMediaElementSource(audioEl);
        filterNode = ac.createBiquadFilter(); filterNode.type = "lowpass";
        bassNode = ac.createBiquadFilter(); bassNode.type = "lowshelf"; bassNode.frequency.value = 120;
        trebNode = ac.createBiquadFilter(); trebNode.type = "highshelf"; trebNode.frequency.value = 4200;
        delayNode = ac.createDelay(1.0); delayNode.delayTime.value = 0.28;
        fbNode = ac.createGain(); fbNode.gain.value = 0.35;
        wetGain = ac.createGain(); wetGain.gain.value = 0;
        gainNode = ac.createGain(); gainNode.gain.value = 1;
        analyser = ac.createAnalyser(); analyser.fftSize = 64;
        destNode = ac.createMediaStreamDestination ? ac.createMediaStreamDestination() : null;

        srcNode.connect(filterNode); filterNode.connect(bassNode); bassNode.connect(trebNode);
        trebNode.connect(gainNode); gainNode.connect(analyser); analyser.connect(ac.destination);
        if (destNode) gainNode.connect(destNode);
        trebNode.connect(delayNode); delayNode.connect(fbNode); fbNode.connect(delayNode); delayNode.connect(wetGain); wetGain.connect(gainNode);
        applyParams();
      };

      const applyParams = () => {
        const rate = Number(body.querySelector("#rmRate").value);
        const filt = Number(body.querySelector("#rmFilt").value);
        const bass = Number(body.querySelector("#rmBass").value);
        const treb = Number(body.querySelector("#rmTreb").value);
        const echo = Number(body.querySelector("#rmEcho").value);
        const vol = Number(body.querySelector("#rmVol").value);
        audioEl.playbackRate = rate;
        body.querySelector("#rmRateV").textContent = rate.toFixed(2) + "×";
        body.querySelector("#rmFiltV").textContent = filt + " Гц";
        body.querySelector("#rmBassV").textContent = (bass >= 0 ? "+" : "") + bass + " дБ";
        body.querySelector("#rmTrebV").textContent = (treb >= 0 ? "+" : "") + treb + " дБ";
        body.querySelector("#rmEchoV").textContent = Math.round(echo * 100) + "%";
        body.querySelector("#rmVolV").textContent = Math.round(vol * 100) + "%";
        if (filterNode) filterNode.frequency.value = filt;
        if (bassNode) bassNode.gain.value = bass;
        if (trebNode) trebNode.gain.value = treb;
        if (wetGain) wetGain.gain.value = echo;
        if (gainNode) gainNode.gain.value = vol;
      };

      const setPreset = (p) => {
        const s = (id, v) => { body.querySelector(id).value = v; };
        const map = {
          cozy:  [0.94, 4800, 4, 2, 0.3],
          lofi:  [0.85, 2200, 6, -3, 0.45],
          party: [1.12, 18000, 9, 4, 0.18],
          night: [0.96, 8200, 5, 5, 0.5],
          retro: [0.92, 3400, 3, -2, 0.25],
          ice:   [0.8, 6000, 2, 6, 0.6],
          rave:  [1.24, 20000, 12, 6, 0.15],
          reset: [1, 20000, 0, 0, 0]
        };
        const v = map[p] || map.reset;
        s("#rmRate", v[0]); s("#rmFilt", v[1]); s("#rmBass", v[2]); s("#rmTreb", v[3]); s("#rmEcho", v[4]);
        applyParams();
        OS.toast("Пресет применён", p, "ok");
      };

      body.querySelector("#rmFile").onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith("audio/")) { OS.toast("Нужен аудиофайл!", "MP3, WAV, OGG или M4A", "err"); return; }
        demoOn = false; clearInterval(demoTimer);
        if (objUrl) URL.revokeObjectURL(objUrl);
        objUrl = URL.createObjectURL(file);
        audioEl.src = objUrl;
        body.querySelector("#rmName").textContent = "♪ " + file.name;
        OS.toast("Трек загружен!", "Жми «▶ Играть»");
      };

      body.querySelector("#rmDemo").onclick = () => {
        demoOn = !demoOn;
        clearInterval(demoTimer);
        body.querySelector("#rmDemo").classList.toggle("active", demoOn);
        if (demoOn) {
          body.querySelector("#rmName").textContent = "♫ Встроенный демо-бит 2027";
          let step = 0;
          const seq = [261, 329, 392, 523, 392, 329, 293, 392];
          const hit = () => {
            const r = Number(body.querySelector("#rmRate").value);
            if (step % 2 === 0) A.tone(85, 0.14, "sine", 0.7);
            if (step % 4 === 2) A.noiseBurst(0.07, 2200, 0.3, 0, "bandpass");
            A.tone(seq[step % seq.length] * (0.9 + r * 0.1), 0.18, "triangle", 0.35);
            step++;
          };
          hit();
          demoTimer = setInterval(hit, 280);
        }
      };

      body.querySelector("#rmPlay").onclick = () => {
        if (!audioEl.src) { OS.toast("Выбери MP3 или нажми «Демо-бит»!", "", "err"); return; }
        ensureGraph(); if (ac && ac.state === "suspended") ac.resume(); applyParams(); audioEl.play().catch(() => {});
      };
      body.querySelector("#rmPause").onclick = () => audioEl.pause();
      body.querySelector("#rmStop").onclick = () => { audioEl.pause(); audioEl.currentTime = 0; demoOn = false; clearInterval(demoTimer); };
      body.querySelector("#rmSeek").oninput = (e) => { if (audioEl.duration) audioEl.currentTime = (Number(e.target.value) / 100) * audioEl.duration; };
      body.querySelector("#rmRec").onclick = (e) => {
        if (recorder && recorder.state === "recording") { recorder.stop(); e.target.textContent = "● Запись"; e.target.classList.remove("accent"); return; }
        if (!audioEl.src) { OS.toast("Загрузи трек для записи!", "", "err"); return; }
        ensureGraph();
        if (!destNode || !window.MediaRecorder) { OS.toast("Браузер не поддерживает запись", "", "err"); return; }
        recChunks = [];
        recorder = new MediaRecorder(destNode.stream);
        recorder.ondataavailable = (ev) => { if (ev.data.size) recChunks.push(ev.data); };
        recorder.onstop = () => {
          const blob = new Blob(recChunks, { type: "audio/webm" });
          const a = document.createElement("a"); a.download = "newyear-remix-2027.webm";
          a.href = URL.createObjectURL(blob); a.click();
          OS.toast("Ремикс скачан!", "newyear-remix-2027.webm", "ok");
        };
        recorder.start();
        e.target.textContent = "■ Стоп/Скачать"; e.target.classList.add("accent");
      };

      ["#rmRate","#rmFilt","#rmBass","#rmTreb","#rmEcho","#rmVol"].forEach(s => body.querySelector(s).addEventListener("input", applyParams));
      body.querySelectorAll("[data-pre]").forEach(b => b.onclick = () => setPreset(b.dataset.pre));
      body.querySelector("#rmBells").onclick = (e) => {
        bellsOn = !bellsOn; e.target.textContent = "🔔 Бубенцы: " + (bellsOn ? "ВКЛ" : "ВЫКЛ"); e.target.classList.toggle("active", bellsOn);
        clearInterval(bellsTimer);
        if (bellsOn) { const hit = () => A.noiseBurst(0.08, 6500, 0.22, 0, "highpass"); hit(); bellsTimer = setInterval(hit, 460); }
      };
      body.querySelector("#rmFire").onclick = (e) => {
        fireOn = !fireOn; e.target.textContent = "🔥 Камин: " + (fireOn ? "ВКЛ" : "ВЫКЛ"); e.target.classList.toggle("active", fireOn);
        if (fireOn) A.startAmbience("fire"); else A.stopLoops();
      };
      body.querySelector("#rmSfx1").onclick = () => A.sfx.cork();
      body.querySelector("#rmSfx2").onclick = () => A.sfx.firework();
      body.querySelector("#rmSfx3").onclick = () => A.sfx.clink();
      body.querySelector("#rmSfx4").onclick = () => A.playSong("kuranty");
      body.querySelector("#rmSfx5").onclick = () => { [220, 196, 174].forEach((f, i) => A.tone(f, 0.18, "sawtooth", 0.3, i * 0.22)); };

      const draw = () => {
        if (audioEl.duration) {
          body.querySelector("#rmSeek").value = Math.round((audioEl.currentTime / audioEl.duration) * 100);
          body.querySelector("#rmTime").textContent = `${fmt(audioEl.currentTime)} / ${fmt(audioEl.duration)}`;
        }
        ctx2d.fillStyle = "#0b1024"; ctx2d.fillRect(0, 0, cv.width, cv.height);
        const bars = 30, bw = cv.width / bars;
        let data = null;
        if (analyser && !audioEl.paused) { data = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(data); }
        for (let i = 0; i < bars; i++) {
          const v = data ? data[i] / 255 : demoOn ? Math.abs(Math.sin(Date.now() * 0.008 + i * 0.5)) * 0.7 : 0.06;
          const bh = Math.max(4, Math.round(v * (cv.height - 10)));
          ctx2d.fillStyle = ["#4ef28f", "#ffd84a", "#72e8ff", "#ff5e6c"][i % 4];
          ctx2d.fillRect(i * bw + 2, cv.height - bh - 4, bw - 4, bh);
        }
        raf = requestAnimationFrame(draw);
      };
      draw();

      return () => {
        cancelAnimationFrame(raf); clearInterval(bellsTimer); clearInterval(demoTimer);
        if (recorder && recorder.state === "recording") recorder.stop();
        audioEl.pause();
        if (objUrl) URL.revokeObjectURL(objUrl);
        if (ac) ac.close().catch(() => {});
      };
    }
  });
})();
