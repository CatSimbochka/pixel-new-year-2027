/* ============================================================================
   boot.js — Boots Pixel Village OS 2027 (50 Apps + 100 Features + 1000 CMD)
   ============================================================================ */
(function () {
  window.addEventListener("DOMContentLoaded", () => {
    const E = window.NYEngine;
    const OS = window.NYOS;

    // 1. Initialize CMD engine (1000 commands preserved inside its OS window!)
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

    const total = E.cmdOrder.length;
    E.printHtml(`<div class="pixel-banner">★ PIXEL NEW YEAR CMD 2027 ★</div>`);
    E.print("Microsoft Windows [Pixel Village OS 2027]", "fg-b");
    E.printAscii([
      "   ★    ╔══════════════════════════════════════════════╗",
      "  /.\\   ║  ПОДКЛЮЧЕНО КОМАНД: " + String(total).padEnd(4) + " / 1000 [OK]         ║",
      " /o..\\  ║  ДО 2027 ГОДА: " + E.timeTo2027().slice(0, 28).padEnd(28) + "  ║",
      "/*..o.\\ ╚══════════════════════════════════════════════╝"
    ], "fg-e");
    E.printHtml(`<span class="fg-7">Попробуй: </span>` + ["help", "list", "salute", "tree", "snake", "kuranty", "aurora", "sleigh", "bsod", "surprise"].map(c => E.printCmdLink(c, c, "fg-a")).join("  "));

    // 2. Boot full Pixel Village OS Desktop (50 Apps + 100 New Features!)
    OS.init();
    OS.toast(
      "★ С наступающим 2027!",
      `Готово: ${OS.appOrder.length} приложений • ${OS.featureOrder.length} функций • ${total} команд cmd`,
      "ok"
    );
  });
})();
