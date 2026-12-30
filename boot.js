/* ============================================================================
   boot.js — Boots in PURE cmdmode (only letters!)
   Type `desktopmode` to launch Pixel Village OS 2027 Desktop (105 Apps + 300 Features)
   Type `cmdmode` to return to the clean fullscreen cmd.exe console!
   ============================================================================ */
(function () {
  window.addEventListener("DOMContentLoaded", () => {
    const E = window.NYEngine;
    const OS = window.NYOS;
    const desktopEl = document.getElementById("desktop");
    const fsHost = document.getElementById("cmdFullscreenHost");
    const mount = document.getElementById("cmdShellMount");
    const parking = document.getElementById("cmdParking");
    let osInitialized = false;

    function enterCmd() {
      if (desktopEl) desktopEl.classList.add("hidden");
      if (fsHost && mount) {
        fsHost.classList.remove("hidden");
        mount.classList.remove("hidden");
        fsHost.appendChild(mount);
      }
      if (E.focusInput) setTimeout(() => E.focusInput(), 40);
      if (window.NYFX && window.NYFX.resize) setTimeout(() => window.NYFX.resize(), 40);
    }

    function enterDesktop() {
      if (fsHost) fsHost.classList.add("hidden");
      if (parking && mount) {
        parking.appendChild(mount);
        mount.classList.add("hidden");
      }
      if (desktopEl) desktopEl.classList.remove("hidden");
      if (!osInitialized) {
        osInitialized = true;
        OS.init();
      }
      OS.toast(
        "★ Рабочий стол открыт!",
        `Готово: ${OS.appOrder.length} приложений • ${OS.featureOrder.length} функций • ${E.cmdOrder.length} команд cmd`,
        "ok"
      );
    }

    window.NYOSMode = { enterCmd, enterDesktop };

    // 1. Initialize CMD engine (1000 commands preserved!)
    E.init();

    // Helpful aliases (primary command count stays EXACTLY 1000)
    E.alias("?", "help");
    E.alias("dir/w", "list");
    E.alias("commands", "list");
    E.alias("cmds", "list");
    E.alias("снегопад", "snow");
    E.alias("снег", "snow");
    E.alias("салют", "salute");
    E.alias("ёлка", "tree");
    E.alias("елка", "tree");
    E.alias("тост", "toast");
    E.alias("пожелание", "wish");
    E.alias("куранты", "kuranty");
    E.alias("гирлянда", "garland");
    E.alias("оливье", "olivier");
    E.alias("змейка", "snake");
    E.alias("сюрприз", "surprise");
    E.alias("выход", "exit");
    E.alias("помощь", "help");
    E.alias("поиск", "findcmd");
    E.alias("clear", "cls");
    E.alias("progress", "stats");
    E.alias("clearfx", "stopfx");
    E.alias("snowfall", "snow");
    E.alias("champrain", "champagnerain");
    E.alias("xo", "tictactoe");
    E.alias("spinwheel", "wheel");
    E.alias("cat", "catart");
    E.alias("drum", "drumhit");

    // Register mode switchers directly on E.commands so primary cmdOrder stays 1000!
    E.commands.set("desktopmode", {
      name: "desktopmode",
      cat: "Система",
      desc: "Запустить рабочий стол Pixel Village OS 2027",
      fn: () => {
        E.print("Запуск рабочего стола Pixel Village OS 2027...", "fg-7");
        setTimeout(() => enterDesktop(), 120);
      }
    });
    E.commands.set("cmdmode", {
      name: "cmdmode",
      cat: "Система",
      desc: "Вернуться в чистую консоль cmd.exe",
      fn: () => {
        enterCmd();
        E.print("Режим чистой консоли cmd.exe. Введите desktopmode для рабочего стола.", "fg-7");
      }
    });

    // Pure text-only boot banner (NO decorations, NO desktop chrome!)
    E.print("Microsoft Windows [Version 10.0.2027]");
    E.print("(c) Pixel New Year Terminal. Все права защищены.");
    E.print("");
    E.print("Загружено команд: " + E.cmdOrder.length);
    E.print("Введите desktopmode для запуска рабочего стола.");
    E.print("Введите cmdmode внутри ОС, чтобы вернуться обратно.");
    E.print("Введите help для списка команд.");
    E.print("");

    // Boot cleanly into cmdmode ONLY
    enterCmd();
  });
})();
