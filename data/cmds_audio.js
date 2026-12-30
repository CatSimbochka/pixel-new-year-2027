/* ============================================================================
   data/cmds_audio.js — 80 Web Audio API Melodies, Chimes, SFX & Synth Studio
   ============================================================================ */
(function () {
  const E = window.NYEngine;
  const A = window.NYAudio;
  const FX = window.NYFX;
  const C = "Звук и Музыка";
  const r = (name, desc, fn) => E.reg(name, C, desc, fn);

  // Full Songs (10)
  r("jingle", "Сыграть Jingle Bells на синтезаторе", () => { A.playSong("jingle"); E.print("♪ Jingle Bells, Jingle Bells... ♪", "fg-e"); });
  r("jinglebells", "Полная мелодия Jingle Bells + снег", () => { A.playSong("jingle"); FX.toggleSnow("gentle"); E.print("♫ Играет Jingle Bells!", "fg-e"); });
  r("wewish", "We Wish You a Merry Christmas", () => { A.playSong("wewish"); E.print("♪ We wish you a Merry Christmas... ♪", "fg-a"); });
  r("yolochka", "В лесу родилась ёлочка!", () => { A.playSong("yolochka"); FX.showGarland("classic"); E.print("♪ В лесу родилась ёлочка, в лесу она росла... ♪", "fg-a"); });
  r("silentnight", "Тихая ночь (Silent Night)", () => { A.playSong("silentnight"); FX.setStars(true); E.print("♪ Тихая ночь, дивная ночь... ♪", "fg-b"); });
  r("deckthehalls", "Deck the Halls (8-бит)", () => { A.playSong("deck"); E.print("♪ Fa-la-la-la-la, la-la-la-la! ♪", "fg-d"); });
  r("joy", "Joy to the World", () => { A.playSong("joy"); E.print("♪ Радость миру! ♪", "fg-e"); });
  r("kuranty", "Бой кремлёвских курантов!", () => { A.playSong("kuranty"); FX.launchFirework(); E.print("🕰 БОМ... БОМ... БОМ... С НОВЫМ 2027 ГОДОМ!", "fg-e bold"); });
  r("nutcrackermusic", "Вальс из «Щелкунчика»", () => { A.playSong("nutcracker"); FX.toggleSnow("gentle"); E.print("♪ Звучит Чайковский — Щелкунчик ♪", "fg-d"); });
  r("fanfare", "Победные новогодние фанфары", () => { A.playSong("fanfare"); FX.spawnConfetti(60); E.print("🎺 ТА-ДААААМ!", "fg-e bold"); });

  // SFX (26)
  const sfxList = [
    ["chimes", "Перезвон колокольчиков", () => A.sfx.chime()],
    ["bellring", "Звон колокола", () => A.sfx.chime()],
    ["sleighbells", "Звон бубенцов упряжки", () => { A.sfx.sleighBells(); FX.startSleigh(); }],
    ["gong", "Большой новогодний гонг", () => { A.sfx.gong(); FX.addScreenClass("fx-shake", 500); }],
    ["cork", "Выстрел пробки шампанского!", () => { A.sfx.cork(); FX.setBubbles(true); }],
    ["pop", "Хлопок пробки", () => A.sfx.cork()],
    ["fizz", "Шипение пузырьков", () => A.noiseBurst(1.1, 4500, 0.35, 0, "highpass")],
    ["clink", "Чокнуться бокалами!", () => { A.sfx.clink(); FX.spawnEmojiRain("🥂", 14); }],
    ["applause", "Аплодисменты зала", () => A.sfx.applause()],
    ["drumroll", "Барабанная дробь...", () => { for (let i = 0; i < 12; i++) A.noiseBurst(0.04, 800, 0.35, i * 0.09, "bandpass"); }],
    ["cymbal", "Удар по тарелкам", () => A.noiseBurst(0.8, 5200, 0.4, 0, "highpass")],
    ["airhorn", "Праздничный гудок!", () => { A.tone(440, 0.35, "sawtooth", 0.5); A.tone(554, 0.35, "sawtooth", 0.4); }],
    ["boomfx", "Звук взрыва салюта", () => A.sfx.boom()],
    ["whistle", "Свист взлетающей ракеты", () => { A.sfx.firework(); FX.launchFirework(); }],
    ["laserfx", "Звук космического лазера", () => A.sfx.laser()],
    ["beep", "Классический писк спикера ПК", () => A.sfx.beep()],
    ["boop", "Короткий звук буп", () => A.tone(520, 0.08, "sine", 0.5)],
    ["blip", "Пиксельный звук блип", () => A.tone(940, 0.05, "square", 0.3)],
    ["coin2", "Звук монетки (как в Марио)", () => A.sfx.coin()],
    ["levelup", "Звук повышения уровня", () => A.sfx.levelup()],
    ["victory", "Мелодия победы!", () => A.playSong("fanfare")],
    ["gameover", "Звук проигрыша (8-бит)", () => A.sfx.gameover()],
    ["trombone", "Грустный тромбон (wah-wah)", () => A.sfx.trombone()],
    ["tick", "Тиканье часов", () => A.sfx.tick()],
    ["tock", "Токанье часов", () => A.sfx.tock()],
    ["heartbeat", "Стук сердца перед полуночью", () => A.sfx.heartbeat()]
  ];
  sfxList.forEach(([n, d, f]) => r(n, d, () => { f(); E.print(`🔊 ${d}`, "fg-b"); }));

  // Musical notes & chords (20)
  const notes = [
    ["note_c", "Нота До (C4)", "C4"], ["note_d", "Нота Ре (D4)", "D4"], ["note_e", "Нота Ми (E4)", "E4"],
    ["note_f", "Нота Фа (F4)", "F4"], ["note_g", "Нота Соль (G4)", "G4"], ["note_a", "Нота Ля (A4)", "A4"],
    ["note_b", "Нота Си (B4)", "B4"], ["note_c5", "Нота До5 (C5)", "C5"]
  ];
  notes.forEach(([n, d, note]) => r(n, d, () => { A.tone(A.NOTE_MAP[note], 0.45, "triangle", 0.8); E.print(`♪ ${note}`, "fg-b"); }));

  r("chord", "Мажорный праздничный аккорд", () => { ["C4", "E4", "G4", "C5"].forEach(n => A.tone(A.NOTE_MAP[n], 0.9, "sine", 0.4)); E.print("♪ C Major Chord!", "fg-e"); });
  r("minorchord", "Минорный зимний аккорд", () => { ["A3", "C4", "E4"].forEach(n => A.tone(A.NOTE_MAP[n], 0.9, "triangle", 0.4)); E.print("♪ A Minor Chord", "fg-b"); });
  r("arpeggio", "Волшебное арпеджио вверх", () => { A.sfx.magic(); E.print("♪ Арпеджио вверх!", "fg-d"); });
  r("scale", "Гамма До-мажор", () => { A.playMelody([["C4",0.4],["D4",0.4],["E4",0.4],["F4",0.4],["G4",0.4],["A4",0.4],["B4",0.4],["C5",0.8]], { bpm: 180 }); E.print("♪ До-Ре-Ми-Фа-Соль-Ля-Си-До!", "fg-a"); });
  r("play", "Сыграть ноты (пример: play C5 E5 G5)", ({ args }) => {
    const seq = (args.length ? args : ["E5", "G5", "C5", "D5", "E5"]).map(n => [n, 0.5]);
    A.playMelody(seq, { bpm: 160, bell: true });
    E.print(`♪ Играю: ${seq.map(s => s[0]).join(" ")}`, "fg-b");
  });
  r("piano", "Звук мягкого пианино", () => { A.playMelody([["C4",0.5],["G4",0.5],["E4",0.5],["C5",1]], { wave: "triangle", bpm: 140 }); E.print("🎹 Пиано-аккорд!"); });
  r("synth", "Ретро-синт 80-х", () => { A.playMelody([["C4",0.3],["Eb4",0.3],["G4",0.3],["Bb4",0.6]], { wave: "sawtooth", bpm: 150 }); E.print("🎹 Synthwave vibe!"); });
  r("organ", "Торжественный орган", () => { ["C3", "G3", "C4", "E4"].forEach(n => A.tone(A.NOTE_MAP[n], 1.1, "sawtooth", 0.25)); E.print("🎼 Звучит орган!"); });
  r("musicbox", "Музыкальная шкатулка", () => { A.playMelody([["G5",0.5],["E5",0.5],["C5",0.5],["E5",0.5],["G5",1]], { wave: "sine", bell: true, bpm: 130 }); E.print("✨ Нежная музыкальная шкатулка..."); });
  r("theremin", "Космический терменвокс", () => { A.tone(660, 0.3, "sine", 0.5, 0); A.tone(740, 0.3, "sine", 0.5, 0.25); A.tone(590, 0.4, "sine", 0.5, 0.5); E.print("👽 Уиии-уууу-аууу!"); });
  r("metronome", "Метроном (8 щелчков)", () => { for (let i = 0; i < 8; i++) setTimeout(() => i % 2 === 0 ? A.sfx.tick() : A.sfx.tock(), i * 450); E.print("⏱ Тик-так метроном..."); });
  r("morse", "Азбука Морзе: 2027", () => {
    const seq = [200,200,600,600,600, 600,600,600,600,600, 200,200,600,600,600, 600,600,200,200,200];
    let t = 0;
    seq.forEach(d => { A.tone(700, d / 1000 * 0.45, "sine", 0.35, t); t += d / 1000 * 0.55; });
    E.print("..--- ----- ..--- --...  (2027!)", "fg-a");
  });

  // Ambience & Fun Audio (24)
  r("windsound", "Фоновый шум зимнего ветра", () => { A.startAmbience("wind"); E.print("🌬 Шум ветра включён (stopaudio — стоп)."); });
  r("blizzardsound", "Фоновый рёв метели", () => { A.startAmbience("blizzard"); E.print("💨 Звук метели включён."); });
  r("firesound", "Треск дров в камине", () => { A.startAmbience("fire"); E.print("🔥 Треск камина включён."); });
  r("whitenoise", "Белый шум для концентрации", () => { A.startAmbience("white"); E.print("Белый шум включён (stopaudio — стоп)."); });
  r("pinknoise", "Розовый шум для отдыха", () => { A.startAmbience("pink"); E.print("Розовый шум включён."); });
  r("stopaudio", "Остановить все звуки и музыку", () => { A.stopAll(); E.print("🔇 Все звуки остановлены."); });
  r("dialup", "Ностальгия: звук модема 1999 года!", () => {
    [1200, 1800, 900, 2100, 1500].forEach((f, i) => A.tone(f, 0.14, "square", 0.25, i * 0.15));
    A.noiseBurst(0.6, 2600, 0.2, 0.78, "bandpass");
    E.print("Подключение к Интернету 2027 (56 кбит/с)... ОК!", "fg-a");
  });
  r("modem", "Симулятор старого модема", () => E.execute("dialup", { silent: true, noHistory: true }));
  r("dtmf", "Звук нажатия кнопок телефона", () => { [697, 770, 852, 941].forEach((f, i) => A.tone(f + 500, 0.12, "sine", 0.3, i * 0.18)); E.print("☎ Набираем 20-27..."); });
  r("alarm2", "Будильник 1 января (жестоко!)", () => { for (let i = 0; i < 6; i++) A.tone(920, 0.1, "square", 0.4, i * 0.2); E.print("⏰ ДЗИНЬ-ДЗИНЬ! Вставай, салаты стынут!"); });
  r("siren", "Праздничная сирена!", () => { for (let i = 0; i < 4; i++) { A.tone(600, 0.2, "sawtooth", 0.3, i * 0.4); A.tone(900, 0.2, "sawtooth", 0.3, i * 0.4 + 0.2); } E.print("🚨 ВНИМАНИЕ: МАКСИМАЛЬНЫЙ УРОВЕНЬ ПРАЗДНИКА!"); });
  r("zap", "Короткий электро-зап", () => A.sfx.laser());
  r("powerup", "Звук бонуса в аркаде", () => A.sfx.levelup());
  r("horn", "Пароходный гудок Нового года", () => { A.tone(130, 0.9, "sawtooth", 0.35); A.tone(165, 0.9, "sawtooth", 0.25); E.print("🚢 ТУУУУУУ!"); });
  r("gongbig", "Двойной удар в гонг", () => { A.sfx.gong(); setTimeout(() => A.sfx.gong(), 700); E.print("ГОНГ! ГОНГ!"); });
  r("drumhit", "Одиночный барабанный удар", () => { A.tone(95, 0.18, "sine", 0.9); E.print("🥁 БУМ!"); });
  r("bass", "Глубокий бас-дроп 2027", () => { A.tone(55, 0.8, "sawtooth", 0.65); FX.addScreenClass("fx-shake", 400); E.print("🔊 БАС!"); });
  r("lofi", "Уютный lofi-перебор", () => { A.playMelody([["F4",1],["A4",1],["C5",1],["E5",1],["D4",1],["F4",1],["A4",1],["C5",1]], { bpm: 84, wave: "sine" }); FX.setEmbers(true); E.print("☕ Lo-fi winter beat..."); });
  r("ambient", "Зимний эмбиент (снег + сияние + звук)", () => { A.startAmbience("wind"); FX.setAurora(true); FX.toggleSnow("gentle"); E.print("🌌 Зимняя атмосфера включена."); });
  r("radio", "Новогоднее радио «Север FM»", () => { A.playSong("jingle"); E.print("📻 Север FM 102.7 — Только новогодние хиты!", "fg-e"); });
  r("songlist", "Список всех встроенных мелодий", () => {
    const s = ["jingle", "wewish", "yolochka", "silentnight", "deckthehalls", "joy", "kuranty", "nutcrackermusic", "fanfare", "lofi"];
    E.printHtml(s.map(c => E.printCmdLink(c, c, "fg-b")).join("  "));
  });
  r("hohoho", "Звуковой смех Санты", () => { [220, 196, 174].forEach((f, i) => A.tone(f, 0.18, "sawtooth", 0.3, i * 0.22)); E.print("🎅 ХО-ХО-ХО!", "fg-c bold"); });
  r("wow", "Звук восхищения!", () => { A.sfx.magic(); E.print("🤩 ВААААУ!", "fg-e"); });
  r("crickets", "Тишина и сверчки (после плохой шутки)", () => { for (let i = 0; i < 6; i++) A.tone(4200, 0.04, "sine", 0.1, i * 0.25); E.print("...сверчки стрекочут...", "fg-8"); });
})();
