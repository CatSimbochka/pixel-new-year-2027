/* ============================================================================
   vfs.js — Virtual Festive Windows Filesystem for cmd.exe (dir, cd, type, tree)
   ============================================================================ */
(function () {
  const FS = {
    type: "dir",
    children: {
      "C:": {
        type: "dir",
        children: {
          "Users": {
            type: "dir",
            children: {
              "DedMoroz": {
                type: "dir",
                children: {
                  "readme.txt": {
                    type: "file",
                    size: 412,
                    content:
                      "Добро пожаловать в Новогодний Терминал 2027!\n" +
                      "==========================================\n" +
                      "В системе установлено ровно 1000 разных новогодних команд.\n" +
                      "Попробуй:\n" +
                      "  snow      — включить снегопад\n" +
                      "  salute    — запустить салют\n" +
                      "  tree      — нарядить ёлку в ASCII\n" +
                      "  snake     — сыграть в новогоднюю змейку\n" +
                      "  kuranty   — послушать куранты\n" +
                      "  list      — посмотреть каталог всех 1000 команд\n" +
                      "  surprise  — случайный праздничный эффект!\n"
                  },
                  "plan_2027.log": {
                    type: "file",
                    size: 620,
                    content:
                      "[2026-12-30 13:50] Инициализация новогоднего настроения... OK\n" +
                      "[2026-12-30 14:00] Закупка мандаринов (минимум 5 кг)... WAIT\n" +
                      "[2026-12-31 18:00] Запуск протокола OLIVIER.EXE... READY\n" +
                      "[2026-12-31 23:55] Подключение к серверу Курантов (192.168.20.27)... OK\n" +
                      "[2027-01-01 00:00] С НОВЫМ 2027 ГОДОМ!\n" +
                      "[2027-01-01 11:30] Поиск рассола... CRITICAL\n"
                  },
                  "secret.txt": {
                    type: "file",
                    size: 188,
                    content:
                      "Секретный файл найден! +50 XP (шутка, введи 'secret' или 'iddqd').\n" +
                      "Подсказка: попробуй команды bsod, nyan, sfx, vibe, konami, 42, grandfinale!"
                  },
                  "Desktop": {
                    type: "dir",
                    children: {
                      "2027.bat": { type: "file", size: 95, content: "@echo off\ncolor 0a\nsnow\ngarland\ntree\necho С Новым 2027 годом!\n" },
                      "wishlist.txt": { type: "file", size: 224, content: "1. Выспаться\n2. Побольше здоровья и спокойствия\n3. Классный пет-проект\n4. Билеты в отпуск\n5. Ведро мандаринов\n" }
                    }
                  },
                  "Documents": {
                    type: "dir",
                    children: {
                      "olivier_formula.md": {
                        type: "file",
                        size: 380,
                        content:
                          "# Секретная формула Оливье v2027.1\n" +
                          "- Картофель: 4 шт.\n- Морковь: 2 шт.\n- Яйца: 4 шт.\n" +
                          "- Огурцы солёные: 3 шт.\n- Колбаса/курица: 300 г\n" +
                          "- Горошек зелёный: 1 банка\n- Майонез: по зову сердца\n"
                      },
                      "letter_to_santa.txt": {
                        type: "file",
                        size: 278,
                        content:
                          "Дорогой Дед Мороз!\nВ этом году я хорошо себя вёл (ну, почти).\n" +
                          "Пофикси баги на проде, добавь часов в сутки и пусть 2027 будет добрым!\n"
                      },
                      "toasts.txt": {
                        type: "file",
                        size: 245,
                        content:
                          "1. Пусть 2027-й будет без ошибок 500!\n" +
                          "2. За здоровье, тепло и смелые идеи!\n" +
                          "3. Чтобы всё задуманное компилировалось с первого раза!\n"
                      }
                    }
                  },
                  "Gifts": {
                    type: "dir",
                    children: {
                      "box_red.dat": { type: "file", size: 1024, content: "[ЗАШИФРОВАНО] Открой командой 'unwrap' или 'open'!" },
                      "box_gold.dat": { type: "file", size: 2048, content: "[VIP ПОДАРОК] Внутри +1000 к удаче в 2027 году." },
                      "mandarins.bag": { type: "file", size: 5000, content: "🍊🍊🍊🍊🍊🍊🍊🍊🍊🍊 (запас бесконечный)" }
                    }
                  }
                }
              }
            }
          },
          "Windows": {
            type: "dir",
            children: {
              "System32": {
                type: "dir",
                children: {
                  "cmd.exe": { type: "file", size: 289792, content: "[Бинарный файл Windows Command Processor — праздничная сборка 2027]" },
                  "santa.cfg": { type: "file", size: 142, content: "HOST=lapland.north\nPORT=2027\nREINDEER_COUNT=9\nMODE=TURBO\nSLEIGH_FUEL=GINGERBREAD\n" },
                  "drivers": {
                    type: "dir",
                    children: {
                      "snow.sys": { type: "file", size: 8192, content: "Snow Engine Driver v2.7 — Loaded OK" },
                      "mood.sys": { type: "file", size: 4096, content: "Holiday Mood Accelerator — Turbo Mode" }
                    }
                  }
                }
              }
            }
          },
          "NewYear2027": {
            type: "dir",
            children: {
              "countdown.ini": { type: "file", size: 64, content: "TARGET=2027-01-01T00:00:00\nAUTO_FIREWORKS=true\n" },
              "music.m3u": { type: "file", size: 112, content: "jingle\nwewish\nyolochka\nsilentnight\nkuranty\nnutcracker\n" }
            }
          }
        }
      }
    }
  };

  let cwd = ["C:", "Users", "DedMoroz"];

  function normalizeParts(pathStr) {
    if (!pathStr) return cwd.slice();
    let s = pathStr.replace(/\//g, "\\").trim();
    if (s === "\\") return ["C:"];
    let parts;
    if (/^[A-Za-z]:/i.test(s)) {
      parts = s.split("\\").filter(Boolean);
      parts[0] = parts[0].toUpperCase();
      if (parts[0] !== "C:") parts[0] = "C:";
    } else {
      parts = cwd.concat(s.split("\\").filter(Boolean));
    }
    const out = [];
    for (const p of parts) {
      if (p === ".") continue;
      if (p === "..") {
        if (out.length > 1) out.pop();
      } else {
        out.push(p);
      }
    }
    return out.length ? out : ["C:"];
  }

  function getNode(parts) {
    let cur = FS;
    for (const p of parts) {
      if (!cur || cur.type !== "dir") return null;
      const key = Object.keys(cur.children).find(k => k.toLowerCase() === p.toLowerCase());
      if (!key) return null;
      cur = cur.children[key];
    }
    return cur;
  }

  function getRealPath(parts) {
    let cur = FS;
    const out = [];
    for (const p of parts) {
      const key = Object.keys(cur.children).find(k => k.toLowerCase() === p.toLowerCase());
      if (!key) return parts.join("\\");
      out.push(key);
      cur = cur.children[key];
    }
    return out.join("\\");
  }

  window.NYVFS = {
    getCwd: () => cwd.join("\\"),
    getCwdParts: () => cwd.slice(),
    cd: (pathStr) => {
      if (!pathStr || pathStr === ".") return { ok: true, path: cwd.join("\\") };
      const next = normalizeParts(pathStr);
      const node = getNode(next);
      if (!node || node.type !== "dir") {
        return { ok: false, error: `Системе не удаётся найти указанный путь: ${pathStr}` };
      }
      cwd = normalizeParts(getRealPath(next));
      return { ok: true, path: cwd.join("\\") };
    },
    list: (pathStr) => {
      const target = pathStr ? normalizeParts(pathStr) : cwd;
      const node = getNode(target);
      if (!node) return null;
      if (node.type === "file") {
        return [{ name: target[target.length - 1], type: "file", size: node.size || node.content.length }];
      }
      return Object.entries(node.children).map(([name, val]) => ({
        name,
        type: val.type,
        size: val.type === "file" ? (val.size || (val.content || "").length) : 0
      }));
    },
    read: (pathStr) => {
      const target = normalizeParts(pathStr);
      const node = getNode(target);
      if (!node) return { ok: false, error: `Не удаётся найти указанный файл: ${pathStr}` };
      if (node.type === "dir") return { ok: false, error: `Отказано в доступе: это каталог.` };
      return { ok: true, content: node.content, name: target[target.length - 1] };
    },
    write: (pathStr, content) => {
      const target = normalizeParts(pathStr);
      if (target.length < 2) return { ok: false, error: "Недопустимое имя файла." };
      const name = target.pop();
      const dir = getNode(target);
      if (!dir || dir.type !== "dir") return { ok: false, error: "Каталог не найден." };
      dir.children[name] = { type: "file", size: content.length, content };
      return { ok: true };
    },
    mkdir: (pathStr) => {
      const target = normalizeParts(pathStr);
      if (target.length < 2) return { ok: false, error: "Недопустимое имя." };
      const name = target.pop();
      const dir = getNode(target);
      if (!dir || dir.type !== "dir") return { ok: false, error: "Родительский каталог не найден." };
      if (dir.children[name]) return { ok: false, error: `Подкаталог или файл ${name} уже существует.` };
      dir.children[name] = { type: "dir", children: {} };
      return { ok: true };
    },
    remove: (pathStr) => {
      const target = normalizeParts(pathStr);
      if (target.length < 2) return { ok: false, error: "Отказано в доступе." };
      const name = target.pop();
      const dir = getNode(target);
      if (!dir || dir.type !== "dir") return { ok: false, error: "Путь не найден." };
      const key = Object.keys(dir.children).find(k => k.toLowerCase() === name.toLowerCase());
      if (!key) return { ok: false, error: `Не удаётся найти ${name}` };
      delete dir.children[key];
      return { ok: true, name: key };
    },
    treeLines: (pathStr, maxDepth = 4) => {
      const target = pathStr ? normalizeParts(pathStr) : cwd;
      const node = getNode(target);
      if (!node || node.type !== "dir") return null;
      const lines = [getRealPath(target)];
      function walk(dir, prefix, depth) {
        if (depth > maxDepth) return;
        const entries = Object.entries(dir.children);
        entries.forEach(([name, val], idx) => {
          const last = idx === entries.length - 1;
          const branch = last ? "└───" : "├───";
          lines.push(prefix + branch + name + (val.type === "dir" ? "" : ""));
          if (val.type === "dir") {
            walk(val, prefix + (last ? "    " : "│   "), depth + 1);
          }
        });
      }
      walk(node, "", 0);
      return lines;
    },
    autocompleteNames: (prefix) => {
      const list = window.NYVFS.list();
      if (!list) return [];
      const p = (prefix || "").toLowerCase();
      return list.map(i => i.name).filter(n => n.toLowerCase().startsWith(p));
    }
  };
})();
