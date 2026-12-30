/* ============================================================================
   os/apps_remix.js — Новогодний Ремиксер Треков (Web Audio API)
   Загрузи свой MP3/WAV/OGG и преврати его в новогодний трек!
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const A = window.NYAudio;

  OS.regApp({
    id: "remix",
    name: "Ремиксер 2027",
    icon: "remix",
    category: "Музыка",
    desc: "Загрузи свой трек (MP3/WAV) и сделай из него новогодний ремикс!",
    w: 620,
    h: 520,
    render(body) {
      body.innerHTML = `
        <div class="app-pad" style="gap:10px">
          <div class="card-info" style="font-size:13px;border-color:var(--accent)">
            <b>Как пользоваться (3 простых шага):</b><br>
            1. Нажми <b>«Выбрать трек»</b> и загрузи любой свой MP3 / WAV / OGG.<br>
            2. Нажми пресет ниже (например, <b>«Снежный Lo-Fi»</b> или <b>«Клубный 2027»</b>).<br>
            3. Жми <b>«▶ Играть»</b> и подсыпай бубенцы, камин или салют прямо на ходу!
          </div>

          <div class="app-toolbar" style="border:2px solid var(--line-soft)">
            <label class="px-btn accent" style="cursor:pointer">
              📂 Выбрать трек (MP3/WAV)
              <input id="rmFile" type="file" accept="audio/*" style="display:none" />
            </label>
            <button type="button" class="px-btn" id="rmPlay">▶ Играть</button>
            <button type="button" class="px-btn" id="rmStop">■ Стоп</button>
            <span id="rmName" class="game-stat" style="font-size:12px">Файл не выбран</span>
          </div>

          <canvas id="rmCv" width="560" height="84" class="game-canvas-sm" style="width:100%"></canvas>

          <div class="mixer-row">
            <button type="button" class="px-btn" data-pre="cozy">❄ Зимний уют</button>
            <button type="button" class="px-btn" data-pre="lofi">☕ Снежный Lo-Fi</button>
            <button type="button" class="px-btn" data-pre="party">🎉 Клубный 2027</button>
            <button type="button" class="px-btn" data-pre="reset">↺ Оригинал</button>
          </div>

          <div class="card-info" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <label class="px-label">Темп: <b id="rmRateV">1.00×</b>
              <input id="rmRate" type="range" min="0.7" max="1.35" step="0.01" value="1" />
            </label>
            <label class="px-label">Тепло/фильтр: <b id="rmFiltV">20000 Гц</b>
              <input id="rmFilt" type="range" min="600" max="20000" step="100" value="20000" />
            </label>
            <label class="px-label">Бас-буст: <b id="rmBassV">0 дБ</b>
              <input id="rmBass" type="range" min="0" max="14" step="1" value="0" />
            </label>
            <label class="px-label">Эхо зимы: <b id="rmEchoV">0%</b>
              <input id="rmEcho" type="range" min="0" max="0.65" step="0.05" value="0" />
            </label>
          </div>

          <div class="mixer-row">
            <button type="button" class="px-btn" id="rmBells">🔔 Бубенцы в ритм: ВЫКЛ</button>
            <button type="button" class="px-btn" id="rmFire">🔥 Камин: ВЫКЛ</button>
            <button type="button" class="px-btn" id="rmSfx1">🍾 Пробка</button>
            <button type="button" class="px-btn" id="rmSfx2">🎆 Салют</button>
            <button type="button" class="px-btn" id="rmSfx3">🥂 Бокалы</button>
            <button type="button" class="px-btn" id="rmSfx4">🕰 Куранты</button>
          </div>
        </div>
      `;

      const cv = body.querySelector("#rmCv");
      const ctx2d = cv.getContext("2d");
      const audioEl = new Audio();
      audioEl.loop = true;
      audioEl.crossOrigin = "anonymous";

      let ac = null, srcNode = null, filterNode = null, bassNode = null, delayNode = null, fbNode = null, wetGain = null, analyser = null;
      let bellsOn = false, bellsTimer = null, fireOn = false, raf = null, objUrl = null;

      const ensureGraph = () => {
        if (ac) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        srcNode = ac.createMediaElementSource(audioEl);

        filterNode = ac.createBiquadFilter();
        filterNode.type = "lowpass";
        filterNode.frequency.value = Number(body.querySelector("#rmFilt").value);

        bassNode = ac.createBiquadFilter();
        bassNode.type = "lowshelf";
        bassNode.frequency.value = 120;
        bassNode.gain.value = Number(body.querySelector("#rmBass").value);

        delayNode = ac.createDelay(1.0);
        delayNode.delayTime.value = 0.28;
        fbNode = ac.createGain();
        fbNode.gain.value = 0.35;
        wetGain = ac.createGain();
        wetGain.gain.value = Number(body.querySelector("#rmEcho").value);

        analyser = ac.createAnalyser();
        analyser.fftSize = 64;

        // Dry path
        srcNode.connect(filterNode);
        filterNode.connect(bassNode);
        bassNode.connect(analyser);
        analyser.connect(ac.destination);

        // Echo wet path
        bassNode.connect(delayNode);
        delayNode.connect(fbNode);
        fbNode.connect(delayNode);
        delayNode.connect(wetGain);
        wetGain.connect(ac.destination);
      };

      const applyParams = () => {
        const rate = Number(body.querySelector("#rmRate").value);
        const filt = Number(body.querySelector("#rmFilt").value);
        const bass = Number(body.querySelector("#rmBass").value);
        const echo = Number(body.querySelector("#rmEcho").value);
        audioEl.playbackRate = rate;
        body.querySelector("#rmRateV").textContent = rate.toFixed(2) + "×";
        body.querySelector("#rmFiltV").textContent = filt + " Гц";
        body.querySelector("#rmBassV").textContent = bass + " дБ";
        body.querySelector("#rmEchoV").textContent = Math.round(echo * 100) + "%";
        if (filterNode) filterNode.frequency.value = filt;
        if (bassNode) bassNode.gain.value = bass;
        if (wetGain) wetGain.gain.value = echo;
      };

      const setPreset = (p) => {
        const setVal = (sel, val) => { body.querySelector(sel).value = val; };
        if (p === "cozy") { setVal("#rmRate", 0.94); setVal("#rmFilt", 4800); setVal("#rmBass", 4); setVal("#rmEcho", 0.3); }
        else if (p === "lofi") { setVal("#rmRate", 0.85); setVal("#rmFilt", 2200); setVal("#rmBass", 6); setVal("#rmEcho", 0.45); }
        else if (p === "party") { setVal("#rmRate", 1.12); setVal("#rmFilt", 18000); setVal("#rmBass", 9); setVal("#rmEcho", 0.2); }
        else { setVal("#rmRate", 1); setVal("#rmFilt", 20000); setVal("#rmBass", 0); setVal("#rmEcho", 0); }
        applyParams();
        OS.toast("Пресет применён!", p);
      };

      body.querySelector("#rmFile").onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (objUrl) URL.revokeObjectURL(objUrl);
        objUrl = URL.createObjectURL(file);
        audioEl.src = objUrl;
        body.querySelector("#rmName").textContent = "♪ " + file.name;
        OS.toast("Трек загружен!", "Жми «▶ Играть»");
      };

      body.querySelector("#rmPlay").onclick = () => {
        if (!audioEl.src) {
          OS.toast("Сначала выбери MP3/WAV!", "Или включи бубенцы/камин/куранты ниже", "err");
          return;
        }
        ensureGraph();
        if (ac && ac.state === "suspended") ac.resume();
        applyParams();
        audioEl.play().catch(() => {});
      };

      body.querySelector("#rmStop").onclick = () => {
        audioEl.pause();
        audioEl.currentTime = 0;
      };

      ["#rmRate", "#rmFilt", "#rmBass", "#rmEcho"].forEach(s => {
        body.querySelector(s).addEventListener("input", applyParams);
      });

      body.querySelectorAll("[data-pre]").forEach(b => b.onclick = () => setPreset(b.dataset.pre));

      body.querySelector("#rmBells").onclick = (e) => {
        bellsOn = !bellsOn;
        e.target.textContent = "🔔 Бубенцы в ритм: " + (bellsOn ? "ВКЛ" : "ВЫКЛ");
        e.target.classList.toggle("active", bellsOn);
        clearInterval(bellsTimer);
        if (bellsOn) {
          const hit = () => A.noiseBurst(0.08, 6500, 0.22, 0, "highpass");
          hit();
          bellsTimer = setInterval(hit, 460);
        }
      };

      body.querySelector("#rmFire").onclick = (e) => {
        fireOn = !fireOn;
        e.target.textContent = "🔥 Камин: " + (fireOn ? "ВКЛ" : "ВЫКЛ");
        e.target.classList.toggle("active", fireOn);
        if (fireOn) A.startAmbience("fire");
        else A.stopLoops();
      };

      body.querySelector("#rmSfx1").onclick = () => A.sfx.cork();
      body.querySelector("#rmSfx2").onclick = () => A.sfx.firework();
      body.querySelector("#rmSfx3").onclick = () => A.sfx.clink();
      body.querySelector("#rmSfx4").onclick = () => A.playSong("kuranty");

      const draw = () => {
        ctx2d.fillStyle = "#0b1024";
        ctx2d.fillRect(0, 0, cv.width, cv.height);
        const bars = 28;
        const bw = cv.width / bars;
        let data = null;
        if (analyser && !audioEl.paused) {
          data = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(data);
        }
        for (let i = 0; i < bars; i++) {
          const v = data ? data[i] / 255 : 0.08;
          const bh = Math.max(4, Math.round(v * (cv.height - 10)));
          ctx2d.fillStyle = ["#4ef28f", "#ffd84a", "#72e8ff", "#ff5e6c"][i % 4];
          ctx2d.fillRect(i * bw + 2, cv.height - bh - 4, bw - 4, bh);
        }
        raf = requestAnimationFrame(draw);
      };
      draw();

      return () => {
        cancelAnimationFrame(raf);
        clearInterval(bellsTimer);
        audioEl.pause();
        if (objUrl) URL.revokeObjectURL(objUrl);
        if (ac) ac.close().catch(() => {});
      };
    }
  });
})();
