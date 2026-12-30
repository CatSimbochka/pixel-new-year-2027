/* ============================================================================
   os/pro_text_100.js — 100 Serious Text, Writing, Linguistics & Note Tools
   Includes text analyzers, transformers, extractors & persistent workspaces.
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const copy = (t, title = "Скопировано!") => {
    if (navigator.clipboard) navigator.clipboard.writeText(String(t)).catch(() => {});
    OS.toast(title, String(t).slice(0, 70), "ok");
  };

  const TR = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya" };
  const NATO = { A:"Alpha",B:"Bravo",C:"Charlie",D:"Delta",E:"Echo",F:"Foxtrot",G:"Golf",H:"Hotel",I:"India",J:"Juliett",K:"Kilo",L:"Lima",M:"Mike",N:"November",O:"Oscar",P:"Papa",Q:"Quebec",R:"Romeo",S:"Sierra",T:"Tango",U:"Uniform",V:"Victor",W:"Whiskey",X:"X-ray",Y:"Yankee",Z:"Zulu",0:"Zero",1:"One",2:"Two",3:"Three",4:"Four",5:"Five",6:"Six",7:"Seven",8:"Eight",9:"Nine" };
  const MORSE = { A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",0:"-----",1:".----",2:"..---",3:"...--",4:"....-",5:".....",6:"-....",7:"--...",8:"---..",9:"----."," ":"/" };
  const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

  function makeTextTool(id, name, desc, sample, fn) {
    OS.regApp({
      id: "tx_" + id,
      name,
      icon: "pro_text",
      category: "Текст",
      desc,
      w: 480,
      h: 390,
      render(body) {
        body.innerHTML = `<div class="app-pad" style="height:100%">
          <textarea class="px-textarea" id="txIn" style="min-height:95px">${OS.esc(sample)}</textarea>
          <div class="mixer-row">
            <button type="button" class="px-btn accent" id="txRun">Обработать</button>
            <button type="button" class="px-btn" id="txCopy">Копировать</button>
            <button type="button" class="px-btn" id="txClr">Очистить</button>
          </div>
          <textarea class="px-textarea" id="txOut" readonly style="min-height:110px"></textarea>
        </div>`;
        const inp = body.querySelector("#txIn"), out = body.querySelector("#txOut");
        const run = () => { try { out.value = String(fn(inp.value)); } catch (e) { out.value = "Ошибка: " + e.message; } };
        body.querySelector("#txRun").onclick = run;
        inp.addEventListener("input", run);
        body.querySelector("#txCopy").onclick = () => copy(out.value, name);
        body.querySelector("#txClr").onclick = () => { inp.value = ""; run(); };
        run();
      }
    });
  }

  function makeNoteApp(id, name, desc, template) {
    const KEY = "ny_txnote_" + id;
    OS.regApp({
      id: "tn_" + id,
      name,
      icon: "pro_text",
      category: "Текст",
      desc,
      w: 460,
      h: 400,
      render(body) {
        let val = template;
        try { const saved = localStorage.getItem(KEY); if (saved !== null) val = saved; } catch (e) {}
        body.innerHTML = `<div class="app-pad" style="height:100%">
          <div class="app-toolbar" style="padding:4px 0;background:transparent;border:none">
            <button type="button" class="px-btn" id="tnTpl">Шаблон</button>
            <button type="button" class="px-btn accent" id="tnCopy">Копировать</button>
            <button type="button" class="px-btn" id="tnClr">Очистить</button>
            <span id="tnStat" class="app-hint" style="margin-left:auto">Автосохранение</span>
          </div>
          <textarea class="px-textarea" id="tnArea" style="flex:1">${OS.esc(val)}</textarea>
        </div>`;
        const area = body.querySelector("#tnArea"), st = body.querySelector("#tnStat");
        const save = () => {
          try { localStorage.setItem(KEY, area.value); } catch (e) {}
          st.textContent = `${area.value.length} симв. • сохранено`;
        };
        area.addEventListener("input", save);
        body.querySelector("#tnTpl").onclick = () => { area.value = template; save(); };
        body.querySelector("#tnCopy").onclick = () => copy(area.value, name);
        body.querySelector("#tnClr").onclick = () => { area.value = ""; save(); };
      }
    });
  }

  // 70 Real Text Transformers & Analyzers
  const TEXT_TOOLS = [
    ["stats","Статистика текста","Слова, символы, строки, абзацы","Привет мир!\nЭто Pixel Village OS 2027.",s=>{ const w=s.trim()?s.trim().split(/\s+/).length:0; const l=s?s.split(/\r?\n/).length:0; const p=s.trim()?s.trim().split(/\n\s*\n/).length:0; return `Символы: ${s.length}\nБез пробелов: ${s.replace(/\s/g,"").length}\nСлова: ${w}\nСтроки: ${l}\nАбзацы: ${p}`; }],
    ["readtime","Время чтения","Оценка для статей/речи","Вставьте любой текст, чтобы узнать время чтения вслух и про себя.",s=>{ const w=s.trim()?s.trim().split(/\s+/).length:0; return `Слов: ${w}\nЧтение (200 сл/мин): ${Math.max(1,Math.ceil(w/200))} мин\nВслух (130 сл/мин): ${Math.max(1,Math.ceil(w/130))} мин`; }],
    ["word_freq","Частота слов","Топ-15 повторяющихся","код снег код ёлка снег код 2027",s=>{ const m={}; (s.toLowerCase().match(/[a-zа-яё0-9]+/gi)||[]).forEach(w=>m[w]=(m[w]||0)+1); return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([w,c])=>`${c}× ${w}`).join("\n")||"—"; }],
    ["char_freq","Частота символов","Топ-15 символов","Pixel Village OS 2027",s=>{ const m={}; for(const c of s) if(c.trim()) m[c]=(m[c]||0)+1; return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([c,n])=>`${n}× '${c}'`).join("\n")||"—"; }],
    ["uniq_lines","Убрать дубли строк","Оставить уникальные","яблоко\nгруша\nяблоко\nмандарин",s=>[...new Set(s.split(/\r?\n/))].join("\n")],
    ["dup_only","Показать дубли","Только повторяющиеся","a\nb\na\nc\nb",s=>{ const m={}; s.split(/\r?\n/).forEach(l=>m[l]=(m[l]||0)+1); return Object.entries(m).filter(([,c])=>c>1).map(([l,c])=>`${c}× ${l}`).join("\n")||"Дублей нет ✓"; }],
    ["no_empty","Убрать пустые строки","Схлопнуть пропуски","строка 1\n\n\nстрока 2\n   \nстрока 3",s=>s.split(/\r?\n/).filter(l=>l.trim()).join("\n")],
    ["trim_lines","Trim каждой строки","Убрать пробелы по краям","  привет  \n  мир   ",s=>s.split(/\r?\n/).map(l=>l.trim()).join("\n")],
    ["sort_az","Сортировка А→Я","По алфавиту","яблоко\nарбуз\nгруша",s=>s.split(/\r?\n/).sort((a,b)=>a.localeCompare(b,"ru")).join("\n")],
    ["sort_za","Сортировка Я→А","Обратный порядок","яблоко\nарбуз\nгруша",s=>s.split(/\r?\n/).sort((a,b)=>b.localeCompare(a,"ru")).join("\n")],
    ["sort_len","Сорт по длине","Короткие сверху","длинная строка\nя\nсредняя",s=>s.split(/\r?\n/).sort((a,b)=>a.length-b.length).join("\n")],
    ["sort_len_d","Сорт по длине ↓","Длинные сверху","я\nсредняя\nочень длинная",s=>s.split(/\r?\n/).sort((a,b)=>b.length-a.length).join("\n")],
    ["shuffle_l","Перемешать строки","Случайный порядок","1\n2\n3\n4\n5",s=>{ const a=s.split(/\r?\n/); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a.join("\n"); }],
    ["rev_lines","Реверс строк","Снизу вверх","первая\nвторая\nтретья",s=>s.split(/\r?\n/).reverse().join("\n")],
    ["rev_chars","Реверс символов","Зеркально справа налево","Pixel 2027",s=>Array.from(s).reverse().join("")],
    ["rev_words","Реверс порядка слов","Перевернуть предложение","С Новым 2027 годом",s=>s.trim().split(/\s+/).reverse().join(" ")],
    ["num_lines","Нумерация строк","Добавить 1., 2., 3.","хлеб\nмандарины\nгирлянда",s=>s.split(/\r?\n/).map((l,i)=>`${i+1}. ${l}`).join("\n")],
    ["bullet_l","Маркеры списка","Добавить • к строкам","пункт А\nпункт Б",s=>s.split(/\r?\n/).map(l=>l.trim()?"• "+l:"").join("\n")],
    ["check_l","Чекбоксы MD","Добавить - [ ] к строкам","купить ёлку\nнаписать код",s=>s.split(/\r?\n/).map(l=>l.trim()?"- [ ] "+l:"").join("\n")],
    ["quote_l","Цитаты >","Markdown blockquote","первая строка\nвторая строка",s=>s.split(/\r?\n/).map(l=>"> "+l).join("\n")],
    ["upper","ВЕРХНИЙ РЕГИСТР","ВСЕ БУКВЫ ЗАГЛАВНЫЕ","С Новым 2027!",s=>s.toUpperCase()],
    ["lower","нижний регистр","все буквы строчные","С НОВЫМ 2027!",s=>s.toLowerCase()],
    ["title_case","Title Case","Каждое слово с заглавной","с новым 2027 годом",s=>s.toLowerCase().replace(/(^|\s)([a-zа-яё])/g,(_,a,b)=>a+b.toUpperCase())],
    ["sent_case","Как в предложении","Первая буква заглавная","привет! как дела? отлично.",s=>s.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-zа-яё])/g,(_,a,b)=>a+b.toUpperCase())],
    ["alt_case","ЗаБоРчИк","Чередование регистра","новый год 2027",s=>Array.from(s).map((c,i)=>i%2?c.toLowerCase():c.toUpperCase()).join("")],
    ["inv_case","Инверсия регистра","Поменять верх/низ","ПрИвЕт 2027",s=>Array.from(s).map(c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()).join("")],
    ["norm_ws","Убрать лишние пробелы","Одиночный пробел","много    пробелов   тут",s=>s.replace(/[ \t]+/g," ").trim()],
    ["tab2sp","Tab → 4 пробела","Заменить табы","\tстрока\n\t\tвложенная",s=>s.replace(/\t/g,"    ")],
    ["sp2tab","4 пробела → Tab","Свернуть отступы","    строка\n        вложенная",s=>s.replace(/ {4}/g,"\t")],
    ["join_nl","Строки → 1 строка","Через пробел","один\nдва\nтри",s=>s.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).join(" ")],
    ["join_csv","Строки → через ,","В список CSV","Москва\nКазань\nСочи",s=>s.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).join(", ")],
    ["csv_nl","Через , → строки","Разбить по запятым","Москва, Казань, Сочи",s=>s.split(",").map(x=>x.trim()).filter(Boolean).join("\n")],
    ["wrap_quotes","Обернуть в «...»","Кавычки-ёлочки к строкам","первый\nвторой",s=>s.split(/\r?\n/).map(l=>l.trim()?`«${l.trim()}»`:"").join("\n")],
    ["unwrap_q","Снять кавычки","Убрать \" ' « »","«привет» \"мир\"",s=>s.replace(/["'«»“”]/g,"")],
    ["wrap_40","Перенос 40 симв.","Word wrap","Очень длинная строка для аккуратного переноса текста по сорок символов на строку.",s=>s.replace(/(.{1,40})(\s+|$)/g,"$1\n").trim()],
    ["wrap_80","Перенос 80 симв.","Word wrap для кода","Широкий абзац текста, который удобно перенести по восемьдесят символов в строке для чтения.",s=>s.replace(/(.{1,80})(\s+|$)/g,"$1\n").trim()],
    ["translit","Транслит RU → EN","Латинизация текста","Привет, Новый 2027 год!",s=>Array.from(s).map(c=>{ const lo=c.toLowerCase(); const t=TR[lo]; if(t===undefined) return c; return c===lo?t:(t?t[0].toUpperCase()+t.slice(1):""); }).join("")],
    ["morse_e","Текст → Морзе","Латиница и цифры","SOS 2027",s=>s.toUpperCase().split("").map(c=>MORSE[c]||c).join(" ")],
    ["morse_d","Морзе → Текст","Точки и тире","... --- ... / ..--- ----- ..--- --...",s=>s.trim().split(/\s+/).map(c=>MORSE_REV[c]||"?").join("")],
    ["nato","Алфавит NATO","По буквам","NY27",s=>s.toUpperCase().split("").map(c=>NATO[c]||c).join(" - ")],
    ["ext_email","Извлечь Email","Найти все адреса","Пиши на hi@test.ru или boss@site.org",s=>(s.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)||[]).join("\n")||"Не найдено"],
    ["ext_url","Извлечь URL","Найти все ссылки","См. https://github.com и https://example.com/a",s=>(s.match(/https?:\/\/[^\s"'<>]+/gi)||[]).join("\n")||"Не найдено"],
    ["ext_num","Извлечь числа","Все числа из текста","Цена 1490 ₽, скидка 15%, вес 2.5 кг",s=>(s.match(/-?\d+(?:[.,]\d+)?/g)||[]).join("\n")||"Не найдено"],
    ["ext_hash","Извлечь #хештеги","Собрать теги","Пост про #новыйгод #pixel2027 и #код",s=>(s.match(/#[a-zа-яё0-9_]+/gi)||[]).join("\n")||"Не найдено"],
    ["ext_ment","Извлечь @упоминания","Собрать логины","Спасибо @alex и @maria_27!",s=>(s.match(/@[a-z0-9_]+/gi)||[]).join("\n")||"Не найдено"],
    ["ext_phone","Извлечь телефоны","Поиск номеров","Звони +7 (999) 123-45-67 или 89001112233",s=>(s.match(/(?:\+?\d[\d\s\-()]{8,}\d)/g)||[]).join("\n")||"Не найдено"],
    ["ext_dates","Извлечь даты","ДД.ММ.ГГГГ и ГГГГ-ММ-ДД","Встреча 31.12.2026 и релиз 2027-01-15",s=>(s.match(/\b(?:\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\b/g)||[]).join("\n")||"Не найдено"],
    ["ext_hex","Извлечь HEX-цвета","Все #RRGGBB","Фон #131933, акцент #f2c464",s=>(s.match(/#[0-9a-f]{3,6}\b/gi)||[]).join("\n")||"Не найдено"],
    ["rm_digits","Удалить цифры","Оставить без 0-9","2027 Новый год №1!",s=>s.replace(/\d+/g,"")],
    ["rm_punct","Удалить знаки","Без пунктуации","Привет, мир! Как дела?",s=>s.replace(/[.,!?;:"'()\[\]{}«»—-]/g,"").replace(/\s+/g," ").trim()],
    ["only_digits","Только цифры","Оставить 0-9","+7 (999) 123-45-67",s=>s.replace(/\D+/g,"")],
    ["only_ru","Только кириллица","Фильтр русских букв","Hello Привет 2027 Мир!",s=>(s.match(/[а-яё\s]+/gi)||[]).join(" ").replace(/\s+/g," ").trim()],
    ["only_en","Только латиница","Фильтр EN букв","Hello Привет 2027 World!",s=>(s.match(/[a-z\s]+/gi)||[]).join(" ").replace(/\s+/g," ").trim()],
    ["palindrome","Палиндром?","Проверка фразы","А роза упала на лапу Азора",s=>{ const c=s.toLowerCase().replace(/[^a-zа-яё0-9]/g,""); const r=Array.from(c).reverse().join(""); return c===r?"ДА, палиндром ✓":"НЕТ, не палиндром"; }],
    ["anagram","Анаграмма?","2 строки","клоун\nколун",s=>{ const [a="",b=""]=s.split(/\r?\n/); const norm=x=>Array.from(x.toLowerCase().replace(/[^a-zа-яё0-9]/g,"")).sort().join(""); return norm(a)===norm(b)?"ДА, анаграммы ✓":"НЕТ"; }],
    ["longest_w","Самое длинное слово","Поиск максимума","Зима подарила замечательное настроение",s=>{ const ws=s.match(/[a-zа-яё0-9]+/gi)||[]; const m=ws.sort((a,b)=>b.length-a.length)[0]||""; return `Слово: ${m}\nДлина: ${m.length}`; }],
    ["avg_word","Средняя длина слова","Читаемость текста","Привет всем любителям пиксельных игр",s=>{ const ws=s.match(/[a-zа-яё0-9]+/gi)||[]; const avg=ws.length?ws.reduce((a,w)=>a+w.length,0)/ws.length:0; return `Слов: ${ws.length}\nСредн. длина: ${avg.toFixed(2)} симв.`; }],
    ["uniq_words","Уникальные слова","Словарь текста","снег и лёд и снег и ночь",s=>{ const u=[...new Set((s.toLowerCase().match(/[a-zа-яё0-9]+/gi)||[]))]; return `Уникальных: ${u.length}\n${u.join(", ")}`; }],
    ["lorem_ru","Рыба-текст (N)","Кол-во предложений","3",s=>{ const n=Math.max(1,Math.min(30,parseInt(s,10)||3)); const pool=["Зимний вечер наполняет комнату мягким светом гирлянд.","Пиксельные огни отражаются на поверхности замёрзшего озера.","Новый 2027 год открывает пространство для смелых проектов.","Каждый инструмент работает мгновенно и без лишних зависимостей."]; return Array.from({length:n},(_,i)=>pool[i%pool.length]).join(" "); }],
    ["wide_text","ＶＡＰＯＲＷＡＶＥ","Широкие символы","Pixel 2027",s=>Array.from(s).map(c=>{ const code=c.charCodeAt(0); return code>=33&&code<=126?String.fromCharCode(code+0xfee0):c; }).join("")],
    ["space_out","Р а з р я д к а","Пробел между буквами","НОВЫЙ ГОД",s=>Array.from(s).join(" ")],
    ["prefix_box","Рамка вокруг текста","ASCII-бокс","С Новым 2027!\nВсё получится",s=>{ const ls=s.split(/\r?\n/); const w=Math.max(...ls.map(l=>l.length),1); const top="+"+"-".repeat(w+2)+"+"; return [top,...ls.map(l=>"| "+l.padEnd(w," ")+" |"),top].join("\n"); }],
    ["double_nl","Двойной интервал","Пустая строка между строками","раз\nдва\nтри",s=>s.split(/\r?\n/).join("\n\n")],
    ["single_nl","Убрать лишние \\n","Не больше 1 пустой","a\n\n\n\nb",s=>s.replace(/\n{3,}/g,"\n\n")],
    ["first_col","Первое слово строки","Извлечь 1-ю колонку","2027 Новый год\n2026 Прошлый год",s=>s.split(/\r?\n/).map(l=>l.trim().split(/\s+/)[0]||"").join("\n")],
    ["last_col","Последнее слово","Извлечь посл. слово","купить вкусный мандарин\nсобрать крутой сайт",s=>s.split(/\r?\n/).map(l=>l.trim().split(/\s+/).pop()||"").join("\n")],
    ["mask_secret","Скрыть секрет","Заменить на • кроме 4 посл.","sk-1234567890abcdef",s=>s.length<=4?"••••":"•".repeat(s.length-4)+s.slice(-4)],
    ["mask_email","Маска Email","Замаскировать логин","alexey@example.com",s=>s.replace(/([a-z0-9]{2})[a-z0-9._%+-]*@/gi,"$1***@")],
    ["line_cmp_len","Гистограмма длин","Визуализация строк","короткая\nсредняя строка\nочень-очень длинная строка",s=>s.split(/\r?\n/).map(l=>`${String(l.length).padStart(3)} | ${"█".repeat(Math.min(20,Math.ceil(l.length/2)))}`).join("\n")],
    ["md_link","Ссылки → Markdown","Формат: текст URL","Сайт https://example.com",s=>s.split(/\r?\n/).map(l=>{ const m=l.match(/^(.*?)\s+(https?:\/\/\S+)$/); return m?`[${m[1].trim()}](${m[2]})`:l; }).join("\n")]
  ];

  // 30 Persistent Writing, Planning & Work Templates
  const NOTES = [
    ["daily","План на день","Ежедневник","# План на день\n\n- [ ] Главная задача\n- [ ] Задача #2\n- [ ] Задача #3\n\n## Заметки\n"],
    ["weekly","План на неделю","Обзор недели","# Недельный план\n\nЦели:\n1. \n2. \n3. \n"],
    ["monthly","Цели месяца","Фокус на месяц","# Цели месяца\n\n- Работа:\n- Учёба:\n- Отдых:\n"],
    ["meeting","Конспект встречи","Участники и задачи","# Встреча\nДата:\nУчастники:\n\n## Итоги\n- \n\n## Action Items\n- [ ] \n"],
    ["standup","Дейли-стендап","Вчера / Сегодня / Блокеры","# Standup\n\nВчера:\nСегодня:\nБлокеры:\n"],
    ["retro","Ретроспектива","Start / Stop / Continue","# Retro\n\n+ Что было хорошо:\n- Что улучшить:\n→ Следующие шаги:\n"],
    ["bug","Баг-репорт","Шаги воспроизведения","# Bug Report\n\nОкружение:\nШаги:\n1. \nОжидание:\nРеальность:\n"],
    ["adr","ADR Решение","Архитектурный документ","# ADR: Название\n\nКонтекст:\nРешение:\nПоследствия:\n"],
    ["prd","Спецификация PRD","Описание фичи","# PRD\n\nПроблема:\nЦель:\nMVP:\nМетрики успеха:\n"],
    ["okr","OKR Цели","Objectives & Key Results","# OKR\n\nObjective:\nKR1:\nKR2:\nKR3:\n"],
    ["book","Заметки к книге","Цитаты и выводы","# Книга:\nАвтор:\n\nКлючевые идеи:\n1. \n"],
    ["film","Дневник фильмов","Рейтинг и отзыв","# Просмотрено\n\n- Фильм (Оценка/10):\n"],
    ["habit","Трекер привычек","Отметки за неделю","# Привычки\n\nВода:    [ ][ ][ ][ ][ ][ ][ ]\nСпорт:   [ ][ ][ ][ ][ ][ ][ ]\nКод:     [ ][ ][ ][ ][ ][ ][ ]\n"],
    ["expense","Журнал трат","Быстрый учёт расходов","# Расходы\n\nДата | Статья | Сумма\n"],
    ["grat","Дневник благодарности","3 хороших события","# Благодарность\n\n1. \n2. \n3. \n"],
    ["brain","Брейншторм","Поток идей","# Идеи\n\n• \n• \n"],
    ["flash","Карточки памяти","Вопрос :: Ответ","# Карточки\n\nВопрос :: Ответ\n"],
    ["gloss","Глоссарий терминов","Словарь проекта","# Глоссарий\n\nТермин — определение\n"],
    ["brief","Бриф проекта","Цель, сроки, бюджет","# Бриф\n\nКлиент:\nЗадача:\nСрок:\n"],
    ["travel","Список в поездку","Чек-лист вещей","# Поездка\n\n- [ ] Документы\n- [ ] Зарядка\n- [ ] Одежда\n"],
    ["study","План учёбы","Темы и дедлайны","# Учёба\n\n- [ ] Тема 1\n- [ ] Практика\n"],
    ["workout","Дневник тренировок","Подходы и веса","# Тренировка\n\nУпражнение | Подходы×Повторы | Вес\n"],
    ["shop","Список покупок","Быстрый чек-лист","# Покупки\n\n- [ ] \n"],
    ["gift_l","Идеи подарков","Кому и что подарить","# Подарки\n\nИмя — идея — бюджет\n"],
    ["pwd_hint","Хранилище подсказок","НЕ храни пароли открыто","# Подсказки сервисов\nСервис — логин — подсказка\n"],
    ["pitch","Лифт-питч","30 секунд о проекте","# Питч\n\nМы помогаем [кому] делать [что] за счёт [как].\n"],
    ["prompt_nb","Банк промптов","Любимые ИИ-промпты","# Промпты\n\n1. \n"],
    ["faq_nb","Шаблон FAQ","Вопросы и ответы","# FAQ\n\nВ: \nО: \n"],
    ["changelog","Changelog проекта","Журнал релизов","# Changelog\n\n## v1.0\n- Добавлено:\n- Исправлено:\n"],
    ["decision","Матрица решений","Плюсы и минусы","# Решение:\n\nВариант А:\n+ \n− \n\nВариант Б:\n+ \n− \n"]
  ];

  TEXT_TOOLS.forEach(t => makeTextTool(...t));
  NOTES.forEach(n => makeNoteApp(...n));
})();
