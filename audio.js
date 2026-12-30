/* ============================================================================
   audio.js — Zero-dependency Web Audio API New Year Synthesizer & SFX Engine
   ============================================================================ */
(function () {
  const NOTE_MAP = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Gb4: 369.99,
    G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Db5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Gb5: 739.99,
    G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
    C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98
  };

  let ctx = null;
  let muted = false;
  let volume = 0.25;
  let activeTimers = [];
  let activeLoopNodes = [];

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur = 0.16, type = "triangle", volScale = 1, delay = 0) {
    const ac = ensureCtx();
    if (!ac || !freq) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const v = Math.max(0.001, volume * volScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(v, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function noiseBurst(dur = 0.2, cutoff = 1200, volScale = 0.8, delay = 0, type = "lowpass") {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(cutoff, now);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume * volScale), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playMelody(seq, opts = {}) {
    stopAll();
    const bpm = opts.bpm || 135;
    const wave = opts.wave || "triangle";
    const beat = 60 / bpm;
    let t = 0;
    for (const [note, len] of seq) {
      const dur = (len || 1) * beat;
      if (note && note !== "_") {
        const freq = typeof note === "number" ? note : NOTE_MAP[note];
        if (freq) {
          tone(freq, dur * 0.9, wave, opts.vol || 0.85, t);
          if (opts.bell) {
            tone(freq * 2, dur * 0.45, "sine", (opts.vol || 0.85) * 0.25, t);
          }
        }
      }
      t += dur;
    }
    return t;
  }

  function startAmbience(kind) {
    stopLoops();
    const ac = ensureCtx();
    if (!ac) return;
    const bufLen = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === "pink" || kind === "wind" || kind === "blizzard") {
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 3.0;
      } else if (kind === "fire") {
        data[i] = (Math.random() > 0.996 ? (Math.random() * 2 - 1) * 1.4 : white * 0.08);
      } else {
        data[i] = white * 0.4;
      }
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = kind === "fire" ? "bandpass" : "lowpass";
    filter.frequency.value = kind === "blizzard" ? 950 : kind === "wind" ? 420 : kind === "fire" ? 1100 : 1800;
    const gain = ac.createGain();
    gain.gain.value = volume * (kind === "fire" ? 0.55 : 0.35);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
    activeLoopNodes.push(src);
  }

  function stopLoops() {
    for (const node of activeLoopNodes) {
      try { node.stop(); } catch (e) {}
    }
    activeLoopNodes = [];
  }

  function stopAll() {
    for (const id of activeTimers) clearTimeout(id);
    activeTimers = [];
    stopLoops();
  }

  const SONGS = {
    jingle: {
      bpm: 160, bell: true, wave: "triangle",
      seq: [
        ["E5",1],["E5",1],["E5",2],["E5",1],["E5",1],["E5",2],
        ["E5",1],["G5",1],["C5",1.5],["D5",0.5],["E5",4],
        ["F5",1],["F5",1],["F5",1.5],["F5",0.5],["F5",1],["E5",1],["E5",1],["E5",0.5],["E5",0.5],
        ["E5",1],["D5",1],["D5",1],["E5",1],["D5",2],["G5",2]
      ]
    },
    wewish: {
      bpm: 145, bell: true, wave: "triangle",
      seq: [
        ["D4",1],["G4",1],["G4",0.5],["A4",0.5],["G4",0.5],["Gb4",0.5],["E4",1],["E4",1],
        ["E4",1],["A4",1],["A4",0.5],["B4",0.5],["A4",0.5],["G4",0.5],["Gb4",1],["D4",1],
        ["D4",1],["B4",1],["B4",0.5],["C5",0.5],["B4",0.5],["A4",0.5],["G4",1],["E4",1],
        ["D4",0.5],["D4",0.5],["E4",1],["A4",1],["Gb4",1],["G4",2]
      ]
    },
    yolochka: {
      bpm: 128, bell: true, wave: "sine",
      seq: [
        ["C4",1],["A4",1],["A4",1],["G4",1],["A4",1],["F4",1],["C4",1],["C4",1],
        ["C4",1],["A4",1],["A4",1],["Bb4",1],["G4",1],["C5",3],
        ["C5",1],["D4",1],["D4",1],["Bb4",1],["Bb4",1],["A4",1],["G4",1],["F4",1],
        ["C4",1],["A4",1],["A4",1],["G4",1],["A4",1],["F4",3]
      ]
    },
    silentnight: {
      bpm: 100, bell: true, wave: "sine",
      seq: [
        ["G4",1.5],["A4",0.5],["G4",1],["E4",3],
        ["G4",1.5],["A4",0.5],["G4",1],["E4",3],
        ["D5",2],["D5",1],["B4",3],
        ["C5",2],["C5",1],["G4",3]
      ]
    },
    deck: {
      bpm: 155, bell: true, wave: "square",
      seq: [
        ["G5",1.5],["F5",0.5],["E5",1],["D5",1],["C5",1],["D5",1],["E5",1],["C5",1],
        ["D5",0.5],["E5",0.5],["F5",0.5],["D5",0.5],["E5",1.5],["D5",0.5],["C5",1],["B4",1],["C5",2]
      ]
    },
    joy: {
      bpm: 132, bell: true, wave: "triangle",
      seq: [
        ["C5",1.5],["B4",0.75],["A4",0.25],["G4",1.5],["F4",0.5],["E4",1],["D4",1],["C4",2],
        ["G4",1],["A4",1.5],["A4",0.5],["B4",1.5],["B4",0.5],["C5",2.5]
      ]
    },
    kuranty: {
      bpm: 95, bell: true, wave: "sine",
      seq: [
        ["E4",1.2],["C4",1.2],["D4",1.2],["G3",2.4],
        ["G3",1.2],["D4",1.2],["E4",1.2],["C4",2.4],
        ["C5",0.8],["_",0.6],["C5",0.8],["_",0.6],["C5",0.8],["_",0.6],["C5",1.6]
      ]
    },
    nutcracker: {
      bpm: 150, bell: true, wave: "sine",
      seq: [
        ["G5",0.5],["E5",0.5],["G5",1],["Gb5",1],["Eb5",1],["E5",1],["D5",0.5],["D5",0.5],["D5",1],
        ["Db5",0.5],["Db5",0.5],["Db5",1],["C5",1],["G4",1],["A4",1],["C5",1]
      ]
    },
    fanfare: {
      bpm: 165, bell: false, wave: "sawtooth",
      seq: [
        ["C4",0.5],["E4",0.5],["G4",0.5],["C5",1.5],["G4",0.5],["C5",3]
      ]
    }
  };

  window.NYAudio = {
    NOTE_MAP,
    SONGS,
    isMuted: () => muted,
    setMuted: (m) => { muted = !!m; if (muted) stopAll(); },
    toggleMute: () => { muted = !muted; if (muted) stopAll(); return muted; },
    setVolume: (v) => { volume = Math.max(0.01, Math.min(1, v)); },
    getVolume: () => Math.round(volume * 100),
    tone,
    noiseBurst,
    playMelody,
    playSong: (name) => {
      const s = SONGS[name] || SONGS.jingle;
      return playMelody(s.seq, s);
    },
    startAmbience,
    stopAll,
    stopLoops,
    sfx: {
      beep: () => tone(800, 0.12, "square", 0.35),
      cmdBell: () => tone(750, 0.08, "sine", 0.25),
      keyTick: () => noiseBurst(0.015, 2800, 0.08, 0, "highpass"),
      error: () => { tone(220, 0.14, "sawtooth", 0.4, 0); tone(165, 0.22, "sawtooth", 0.4, 0.12); },
      ok: () => { tone(523.25, 0.09, "triangle", 0.45, 0); tone(659.25, 0.13, "triangle", 0.45, 0.08); },
      coin: () => { tone(987.77, 0.08, "square", 0.3, 0); tone(1318.51, 0.2, "square", 0.3, 0.07); },
      levelup: () => playMelody([["C5",0.4],["E5",0.4],["G5",0.4],["C6",1.2]], { bpm: 210, bell: true }),
      firework: () => {
        noiseBurst(0.35, 2200, 0.25, 0, "bandpass");
        noiseBurst(0.55, 500, 0.85, 0.3, "lowpass");
        noiseBurst(0.28, 3200, 0.35, 0.42, "highpass");
      },
      cork: () => {
        const ac = ensureCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
        g.gain.setValueAtTime(volume * 0.9, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g); g.connect(ac.destination);
        osc.start(now); osc.stop(now + 0.1);
        noiseBurst(0.8, 4500, 0.35, 0.08, "highpass");
      },
      clink: () => {
        tone(2100, 0.28, "sine", 0.45, 0);
        tone(3150, 0.22, "sine", 0.3, 0.01);
        tone(2450, 0.25, "sine", 0.35, 0.08);
      },
      sleighBells: () => {
        for (let i = 0; i < 6; i++) {
          noiseBurst(0.09, 6500, 0.22, i * 0.14, "highpass");
          tone(2800 + Math.random() * 800, 0.07, "sine", 0.12, i * 0.14);
        }
      },
      gong: () => {
        tone(110, 1.8, "sine", 0.7, 0);
        tone(165, 1.5, "triangle", 0.4, 0);
        tone(247, 1.1, "sine", 0.25, 0);
        noiseBurst(0.9, 600, 0.3, 0, "lowpass");
      },
      chime: () => {
        tone(1046.5, 0.6, "sine", 0.4, 0);
        tone(1567.98, 0.5, "sine", 0.25, 0.05);
      },
      boom: () => noiseBurst(0.7, 260, 1.0, 0, "lowpass"),
      laser: () => {
        const ac = ensureCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(980, now);
        o.frequency.exponentialRampToValueAtTime(110, now + 0.18);
        g.gain.setValueAtTime(volume * 0.5, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.2);
      },
      trombone: () => playMelody([["D4",0.8],["Db4",0.8],["C4",0.8],["B3",2.4]], { bpm: 110, wave: "sawtooth", vol: 0.45 }),
      applause: () => {
        for (let i = 0; i < 16; i++) {
          noiseBurst(0.06, 2200 + Math.random() * 1800, 0.22, i * 0.075 + Math.random() * 0.03, "bandpass");
        }
      },
      tick: () => tone(1200, 0.025, "square", 0.2, 0),
      tock: () => tone(860, 0.025, "square", 0.2, 0),
      heartbeat: () => { tone(75, 0.12, "sine", 0.85, 0); tone(62, 0.14, "sine", 0.65, 0.18); },
      magic: () => playMelody([["C5",0.25],["E5",0.25],["G5",0.25],["B5",0.25],["C6",0.25],["E6",0.5]], { bpm: 220, bell: true, wave: "sine" }),
      gameover: () => playMelody([["E4",0.6],["Eb4",0.6],["D4",0.6],["C4",1.8]], { bpm: 140, wave: "square", vol: 0.4 })
    }
  };
})();
