/* ============================================================================
   os/pro_dev_100.js — 100 Serious Developer, Crypto, Web, CSS & Network Tools
   Every single tool performs real local transformations/calculations with Copy.
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const copy = (t, title = "Скопировано!") => {
    if (navigator.clipboard) navigator.clipboard.writeText(String(t)).catch(() => {});
    OS.toast(title, String(t).slice(0, 70), "ok");
  };
  const b64e = (s) => btoa(unescape(encodeURIComponent(s)));
  const b64d = (s) => decodeURIComponent(escape(atob(s.trim())));
  const fnv1a = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
  const djb2 = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(16).padStart(8, "0"); };
  const crc32 = (s) => {
    let c = -1;
    for (let i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i);
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return ((c ^ -1) >>> 0).toString(16).padStart(8, "0");
  };
  const uuid4 = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(1))[0] : Math.random() * 256) & 15;
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
  const rndStr = (len, chars) => {
    let out = "";
    const arr = new Uint32Array(len);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 0xffffffff);
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  };
  const hexToRgb = (h) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const relLum = (r, g, b) => {
    const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const translitMap = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya" };
  const slugify = (s) => s.toLowerCase().split("").map(ch => translitMap[ch] !== undefined ? translitMap[ch] : ch).join("").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const rot13 = (s) => s.replace(/[a-zA-Z]/g, c => String.fromCharCode((c <= "Z" ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26));
  const atbash = (s) => s.replace(/[a-zA-Z]/g, c => { const b = c <= "Z" ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); });
  const caesar = (s, sh) => s.replace(/[a-zA-Z]/g, c => { const b = c <= "Z" ? 65 : 97; return String.fromCharCode(b + (c.charCodeAt(0) - b + sh + 260) % 26); });

  const HTTP_CODES = { 200:"OK",201:"Created",204:"No Content",301:"Moved Permanently",302:"Found",304:"Not Modified",400:"Bad Request",401:"Unauthorized",403:"Forbidden",404:"Not Found",405:"Method Not Allowed",408:"Request Timeout",409:"Conflict",418:"I'm a teapot",422:"Unprocessable Entity",429:"Too Many Requests",500:"Internal Server Error",502:"Bad Gateway",503:"Service Unavailable",504:"Gateway Timeout" };
  const MIME_MAP = { html:"text/html",css:"text/css",js:"application/javascript",json:"application/json",xml:"application/xml",svg:"image/svg+xml",png:"image/png",jpg:"image/jpeg",webp:"image/webp",gif:"image/gif",mp3:"audio/mpeg",wav:"audio/wav",mp4:"video/mp4",pdf:"application/pdf",txt:"text/plain",csv:"text/csv",zip:"application/zip",wasm:"application/wasm",woff2:"font/woff2",ico:"image/x-icon" };

  function makeTool(id, name, desc, sample, fn, btnLabel = "Выполнить") {
    OS.regApp({
      id: "dv_" + id,
      name,
      icon: "pro_dev",
      category: "Разработка",
      desc,
      w: 500,
      h: 400,
      render(body) {
        body.innerHTML = `<div class="app-pad" style="height:100%">
          <textarea class="px-textarea" id="dvIn" style="min-height:95px" placeholder="Вход...">${OS.esc(sample)}</textarea>
          <div class="mixer-row">
            <button type="button" class="px-btn accent" id="dvRun">${OS.esc(btnLabel)}</button>
            <button type="button" class="px-btn" id="dvCopy">Копировать вывод</button>
            <button type="button" class="px-btn" id="dvClr">Очистить</button>
          </div>
          <textarea class="px-textarea" id="dvOut" readonly style="min-height:110px" placeholder="Результат..."></textarea>
        </div>`;
        const inp = body.querySelector("#dvIn"), out = body.querySelector("#dvOut");
        const run = () => {
          try {
            const res = fn(inp.value);
            if (res && typeof res.then === "function") res.then(v => { out.value = v; }).catch(e => { out.value = "Ошибка: " + e.message; });
            else out.value = String(res);
          } catch (e) { out.value = "Ошибка: " + e.message; }
        };
        body.querySelector("#dvRun").onclick = run;
        body.querySelector("#dvCopy").onclick = () => copy(out.value, name);
        body.querySelector("#dvClr").onclick = () => { inp.value = ""; out.value = ""; };
        run();
      }
    });
  }

  // EXACTLY 100 real dev tools!
  const TOOLS = [
    ["json_fmt","JSON Форматтер","Красиво отформатировать JSON",'{"year":2027,"ok":true,"tags":["pixel","os"]}',s=>JSON.stringify(JSON.parse(s),null,2)],
    ["json_min","JSON Минификатор","Сжать JSON в 1 строку",'{\n  "a": 1,\n  "b": [2, 3]\n}',s=>JSON.stringify(JSON.parse(s))],
    ["json_val","JSON Валидатор","Проверить синтаксис JSON",'{"valid":true}',s=>{ const v=JSON.parse(s); return `OK ✓ Тип: ${Array.isArray(v)?"Array ("+v.length+")":typeof v}\nКлючи: ${v&&typeof v==="object"?Object.keys(v).join(", "):"—"}`; }],
    ["json_keys","JSON Ключи","Извлечь ключи верхнего уровня",'{"name":"Alex","age":25,"city":"MSK"}',s=>Object.keys(JSON.parse(s)).join("\n")],
    ["json_csv","JSON → CSV","Конвертировать массив объектов",'[{"name":"Ann","score":95},{"name":"Bob","score":88}]',s=>{ const a=JSON.parse(s); const ks=Object.keys(a[0]); return [ks.join(","),...a.map(r=>ks.map(k=>JSON.stringify(r[k]??"")).join(","))].join("\n"); }],
    ["csv_json","CSV → JSON","Конвертировать CSV в JSON","name,score\nAnn,95\nBob,88",s=>{ const lines=s.trim().split(/\r?\n/); const ks=lines[0].split(","); return JSON.stringify(lines.slice(1).map(l=>{ const vs=l.split(","); const o={}; ks.forEach((k,i)=>o[k.trim()]=vs[i]?.trim()??""); return o; }),null,2); }],
    ["json_sort","JSON Сорт ключей","Отсортировать ключи по алфавиту",'{"z":1,"a":2,"m":3}',s=>{ const o=JSON.parse(s); const r={}; Object.keys(o).sort().forEach(k=>r[k]=o[k]); return JSON.stringify(r,null,2); }],
    ["json_esc","JSON Escape","Экранировать строку для JSON",'Привет "2027"\nНовая строка',s=>JSON.stringify(s)],
    ["json_unesc","JSON Unescape","Разэкранировать JSON-строку",'"Привет \\"2027\\"\\nНовая строка"',s=>JSON.parse(s)],
    ["yaml_mini","Key:Val → JSON","Простой парсер конфига","host: localhost\nport: 8080\ndebug: true",s=>{ const o={}; s.split(/\r?\n/).forEach(l=>{ const m=l.match(/^([^:#]+):\s*(.*)$/); if(m) o[m[1].trim()]=m[2].trim(); }); return JSON.stringify(o,null,2); }],

    ["b64_enc","Base64 Encode","Кодировать UTF-8 в Base64","Pixel Village OS 2027!",b64e],
    ["b64_dec","Base64 Decode","Декодировать Base64 в UTF-8","UGl4ZWwgVmlsbGFnZSBPUyAyMDI3IQ==",b64d],
    ["url_enc","URL Encode","Кодировать URI компонент","https://example.com/?q=новый год 2027",encodeURIComponent],
    ["url_dec","URL Decode","Декодировать URI компонент","https%3A%2F%2Fexample.com%2F%3Fq%3D2027",decodeURIComponent],
    ["html_esc","HTML Escape","Защитить HTML от XSS",'<div class="x">2027 & > <</div>',s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")],
    ["html_unesc","HTML Unescape","Вернуть спецсимволы HTML","&lt;div&gt;2027 &amp; OK&lt;/div&gt;",s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&")],
    ["hex_enc","Текст → HEX","Байты UTF-8 в hex","2027",s=>Array.from(new TextEncoder().encode(s)).map(b=>b.toString(16).padStart(2,"0")).join(" ")],
    ["hex_dec","HEX → Текст","Hex-байты в UTF-8","32 30 32 37",s=>new TextDecoder().decode(new Uint8Array(s.trim().split(/\s+/).map(x=>parseInt(x,16))))],
    ["bin_enc","Текст → Binary","В двоичный код","NY",s=>Array.from(s).map(c=>c.charCodeAt(0).toString(2).padStart(8,"0")).join(" ")],
    ["bin_dec","Binary → Текст","Из двоичного кода","01001110 01011001",s=>s.trim().split(/\s+/).map(b=>String.fromCharCode(parseInt(b,2))).join("")],

    ["ascii_tbl","ASCII коды строки","Десятичный/Hex код символов","Pixel 2027",s=>Array.from(s).map(c=>`${c} -> dec:${c.charCodeAt(0)} hex:0x${c.charCodeAt(0).toString(16)}`).join("\n")],
    ["rot13","Шифр ROT13","Кодировать/раскодировать","Hello Pixel 2027",rot13],
    ["atbash","Шифр Атбаш","Зеркало латинского алфавита","Hello World",atbash],
    ["caesar_p3","Шифр Цезаря (+3)","Сдвиг латиницы +3","Attack at dawn",s=>caesar(s,3)],
    ["caesar_m3","Дешифр Цезаря (−3)","Сдвиг латиницы −3","Dwwdfn dw gdzq",s=>caesar(s,-3)],
    ["fnv1a","Хеш FNV-1a (32b)","Быстрый некрипто-хеш","pixel-ny-2027",fnv1a],
    ["djb2","Хеш DJB2 (32b)","Классический строковый хеш","pixel-ny-2027",djb2],
    ["crc32","Контр. сумма CRC32","Проверка целостности","pixel-ny-2027",crc32],
    ["sha256","SHA-256 (Web Crypto)","Криптографический хеш","pixel-ny-2027",async s=>{ if(!crypto||!crypto.subtle) return "Нужен HTTPS/localhost для subtle crypto"; const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)); return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join(""); }],
    ["jwt_dec","JWT Payload Decoder","Декодировать payload локально","eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiUGl4ZWwiLCJ5ZWFyIjoyMDI3fQ.sig",s=>{ const p=s.trim().split(".")[1]; if(!p) throw new Error("Не JWT"); return JSON.stringify(JSON.parse(b64d(p.replace(/-/g,"+").replace(/_/g,"/"))),null,2); }],

    ["uuid_1","UUID v4 (1 шт)","Сгенерировать UUID v4","",uuid4,"Сгенерировать"],
    ["uuid_10","UUID v4 (10 шт)","Пакет из 10 UUID v4","",()=>Array.from({length:10},uuid4).join("\n"),"Сгенерировать"],
    ["nanoid","NanoID (21 симв)","5 случайных NanoID","",()=>Array.from({length:5},()=>rndStr(21,"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-")).join("\n"),"Сгенерировать"],
    ["token32","API Token 32B Hex","Случайный hex-токен","",()=>rndStr(64,"0123456789abcdef"),"Сгенерировать"],
    ["pin6","PIN-коды (10 шт)","6-значные коды","",()=>Array.from({length:10},()=>rndStr(6,"0123456789")).join("\n"),"Сгенерировать"],
    ["mac_gen","MAC-адреса (5 шт)","Случайные локальные MAC","",()=>Array.from({length:5},()=>Array.from({length:6},(_,i)=>rndStr(2,"0123456789abcdef")).join(":")).join("\n"),"Сгенерировать"],
    ["ipv4_gen","Случайные IPv4","5 частных IP-адресов","",()=>Array.from({length:5},()=>`192.168.${Math.floor(Math.random()*255)}.${1+Math.floor(Math.random()*253)}`).join("\n"),"Сгенерировать"],
    ["port_gen","Случайный порт","Свободный порт 1024..65535","",()=>String(1024+Math.floor(Math.random()*64511)),"Сгенерировать"],
    ["pass_str","Сила пароля","Оценка энтропии (бит)","P!xel_2027#NY",s=>{ let cs=0; if(/[a-z]/.test(s)) cs+=26; if(/[A-Z]/.test(s)) cs+=26; if(/\d/.test(s)) cs+=10; if(/[^a-zA-Z0-9]/.test(s)) cs+=32; const bits=s.length*(cs?Math.log2(cs):0); return `Длина: ${s.length}\nАлфавит: ${cs}\nЭнтропия: ${bits.toFixed(1)} бит\nОценка: ${bits<40?"Слабый":bits<65?"Средний":bits<90?"Сильный":"Отличный ✓"}`; }],
    ["color_rnd","Случайный цвет","5 случайных HEX-цветов","",()=>Array.from({length:5},()=>"#"+rndStr(6,"0123456789abcdef")).join("\n"),"Сгенерировать"],

    ["slug_ru","Slug-генератор","URL-слаг с транслитом","Новый год 2027: Пиксель ОС!",slugify],
    ["camel","camelCase","Перевести в camelCase","pixel village os 2027",s=>s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w,i)=>i?w[0].toUpperCase()+w.slice(1):w).join("")],
    ["pascal","PascalCase","Перевести в PascalCase","pixel village os 2027",s=>s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join("")],
    ["snake","snake_case","Перевести в snake_case","Pixel Village OS 2027",s=>s.trim().replace(/([a-z])([A-Z])/g,"$1_$2").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"")],
    ["kebab","kebab-case","Перевести в kebab-case","Pixel Village OS 2027",s=>s.trim().replace(/([a-z])([A-Z])/g,"$1-$2").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")],
    ["scream","SCREAMING_SNAKE","Константа UPPER_SNAKE","pixel village os 2027",s=>s.trim().toUpperCase().replace(/[^A-Z0-9]+/g,"_").replace(/^_|_$/g,"")],
    ["query_parse","Query → JSON","Разобрать URL-параметры","?utm_source=tg&page=2&lang=ru",s=>{ const q=s.includes("?")?s.slice(s.indexOf("?")+1):s; const o={}; new URLSearchParams(q).forEach((v,k)=>o[k]=v); return JSON.stringify(o,null,2); }],
    ["json_query","JSON → Query","Собрать query-строку",'{"page":"2","sort":"asc"}',s=>new URLSearchParams(JSON.parse(s)).toString()],
    ["url_parse","URL Парсер","Разобрать протокол/хост/путь","https://catsimbochka.github.io/pixel-new-year-2027/?v=2#top",s=>{ const u=new URL(s.trim()); return `protocol: ${u.protocol}\nhost: ${u.host}\npathname: ${u.pathname}\nsearch: ${u.search}\nhash: ${u.hash}`; }],
    ["ua_info","User-Agent info","Разобрать текущий браузер","",()=>navigator.userAgent,"Показать"],

    ["hex_rgb","HEX → RGB","Конвертировать цвет","#f2c464",s=>{ const c=hexToRgb(s); return c?`rgb(${c.join(", ")})`:"Нужен формат #RRGGBB"; }],
    ["rgb_hex","RGB → HEX","Формат: r,g,b","242, 196, 100",s=>{ const ns=s.split(/[,\s]+/).map(Number).slice(0,3); return ns.length===3&&ns.every(n=>n>=0&&n<=255)?"#"+ns.map(n=>Math.round(n).toString(16).padStart(2,"0")).join(""):"Формат: 255, 128, 0"; }],
    ["hex_hsl","HEX → HSL","Оттенок/насыщ./яркость","#f2c464",s=>{ const c=hexToRgb(s); if(!c) return "Нужен #RRGGBB"; let [r,g,b]=c.map(v=>v/255); const mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn; let h=0, l=(mx+mn)/2, sat=d?d/(1-Math.abs(2*l-1)):0; if(d){ h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h=Math.round((h*60+360)%360); } return `hsl(${h}, ${Math.round(sat*100)}%, ${Math.round(l*100)}%)`; }],
    ["hex_cmyk","HEX → CMYK","Цвета для печати","#d94350",s=>{ const c=hexToRgb(s); if(!c) return "Нужен #RRGGBB"; const [r,g,b]=c.map(v=>v/255), k=1-Math.max(r,g,b); if(k===1) return "cmyk(0%,0%,0%,100%)"; return `cmyk(${Math.round((1-r-k)/(1-k)*100)}%, ${Math.round((1-g-k)/(1-k)*100)}%, ${Math.round((1-b-k)/(1-k)*100)}%, ${Math.round(k*100)}%)`; }],
    ["wcag_chk","WCAG Контраст","Формат: #fg #bg","#ffffff #131933",s=>{ const ps=s.trim().split(/\s+/); const a=hexToRgb(ps[0]||""), b=hexToRgb(ps[1]||""); if(!a||!b) return "Введи: #ffffff #131933"; const l1=relLum(...a), l2=relLum(...b), cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); return `Контраст: ${cr.toFixed(2)}:1\nAA (текст): ${cr>=4.5?"PASS ✓":"FAIL"}\nAAA (текст): ${cr>=7?"PASS ✓":"FAIL"}`; }],
    ["css_grad","CSS Gradient","2 цвета через пробел","#131933 #d94350",s=>{ const [a,b]=s.trim().split(/\s+/); return `background: linear-gradient(135deg, ${a||"#131933"}, ${b||"#d94350"});`; }],
    ["css_shadow","CSS Box-Shadow","x y blur color","4 4 0 #070a17",s=>{ const [x,y,b,c]=s.trim().split(/\s+/); return `box-shadow: ${x||0}px ${y||0}px ${b||0}px ${c||"#000"};`; }],
    ["css_clamp","CSS clamp()","minPx maxPx (360..1440)","16 32",s=>{ const [a,b]=s.trim().split(/\s+/).map(Number); if(!a||!b) return "Пример: 16 32"; const sl=(b-a)/(1440-360); const y=a-sl*360; return `font-size: clamp(${a}px, ${y.toFixed(2)}px + ${(sl*100).toFixed(3)}vw, ${b}px);`; }],
    ["css_px2rem","CSS px → rem","Заменить все px в CSS","padding: 16px 24px;\nfont-size: 14px;",s=>s.replace(/(\d+(?:\.\d+)?)px/g,(_,n)=>+(Number(n)/16).toFixed(4)+"rem")],
    ["css_min","CSS Минификатор","Сжать CSS код",".a {\n  color: #fff;\n  /* hi */\n  margin: 0;\n}",s=>s.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").replace(/\s*([{}:;,])\s*/g,"$1").trim()],

    ["http_code","HTTP Коды","Справка по коду ответа","404",s=>{ const k=s.trim(); return HTTP_CODES[k]?`${k} ${HTTP_CODES[k]}`:Object.entries(HTTP_CODES).map(([c,m])=>`${c}: ${m}`).join("\n"); }],
    ["mime_type","MIME-тип","По расширению файла","png",s=>{ const k=s.trim().replace(/^\./,"").toLowerCase(); return MIME_MAP[k]||Object.entries(MIME_MAP).map(([e,m])=>`.${e} -> ${m}`).join("\n"); }],
    ["chmod","chmod 755 ↔ rwx","Права доступа Linux","755",s=>{ const t=s.trim(); if(/^[0-7]{3}$/.test(t)){ const p=d=>((d&4)?"r":"-")+((d&2)?"w":"-")+((d&1)?"x":"-"); return `u:${p(+t[0])} g:${p(+t[1])} o:${p(+t[2])} (${p(+t[0])+p(+t[1])+p(+t[2])})`; } return "Введи 3 восьмеричные цифры, напр. 755 или 644"; }],
    ["cidr","IPv4 CIDR Подсеть","IP/маска → хосты","192.168.1.10/24",s=>{ const [ip,p]=s.trim().split("/"); const b=Number(p); if(!ip||isNaN(b)||b<0||b>32) return "Пример: 192.168.1.0/24"; const hosts=b===32?1:b===31?2:Math.pow(2,32-b)-2; const mask=(0xffffffff<<(32-b))>>>0; const mStr=[24,16,8,0].map(sh=>(mask>>>sh)&255).join("."); return `Маска: ${mStr}\nВсего адресов: ${Math.pow(2,32-b)}\nРабочих хостов: ${hosts}`; }],
    ["cron_exp","Cron Пояснение","Разобрать 5 полей cron","*/15 9-18 * * 1-5",s=>{ const p=s.trim().split(/\s+/); return p.length!==5?"Нужно 5 полей: мин час день мес дн.нед":`Мин: ${p[0]}\nЧас: ${p[1]}\nДень месяца: ${p[2]}\nМесяц: ${p[3]}\nДень недели: ${p[4]}`; }],
    ["unix_date","Unix → Дата","Timestamp (сек/мс)","1798603200",s=>{ const n=Number(s.trim()); const ms=String(Math.floor(n)).length>11?n:n*1000; const d=new Date(ms); return `UTC: ${d.toISOString()}\nLocal: ${d.toLocaleString("ru")}`; }],
    ["date_unix","Дата → Unix","ISO/дата → timestamp","2027-01-01T00:00:00Z",s=>{ const d=new Date(s.trim()); return isNaN(d)?"Неверный формат даты":`Seconds: ${Math.floor(d.getTime()/1000)}\nMillis: ${d.getTime()}`; }],
    ["bytes_fmt","Байты → Читаемо","Формат B/KB/MB/GB","1234567890",s=>{ let b=Number(s); if(isNaN(b)) return "Введи число"; const u=["B","KB","MB","GB","TB"]; let i=0; while(b>=1024&&i<u.length-1){ b/=1024; i++; } return `${b.toFixed(2)} ${u[i]} (${Math.round(Number(s)).toLocaleString("ru")} байт)`; }],
    ["base_conv","Системы счисления","2 / 8 / 10 / 16 / 36","2027",s=>{ const n=parseInt(s.trim(),10); return isNaN(n)?"Введи целое число":`DEC: ${n}\nBIN: ${n.toString(2)}\nOCT: ${n.toString(8)}\nHEX: ${n.toString(16).toUpperCase()}\nB36: ${n.toString(36).toUpperCase()}`; }],
    ["hex_to_dec","HEX → DEC","Из 16-ричной системы","7EB",s=>{ const n=parseInt(s.trim().replace(/^0x/i,""),16); return isNaN(n)?"Неверный HEX":`DEC: ${n}\nBIN: ${n.toString(2)}`; }],

    ["bin_to_dec","BIN → DEC","Из двоичной системы","11111101011",s=>{ const n=parseInt(s.trim(),2); return isNaN(n)?"Только 0 и 1":`DEC: ${n}\nHEX: ${n.toString(16).toUpperCase()}`; }],
    ["regex_test","Regex Тестер","1-я строка /pattern/flags","/^\\d{4}$/\n2027\nabcd\n2026",s=>{ const ls=s.split(/\r?\n/); const m=ls[0].match(/^\/(.+)\/([gimsuy]*)$/); if(!m) return "1-я строка: /pattern/flags"; const re=new RegExp(m[1],m[2]); return ls.slice(1).map(l=>`${re.test(l)?"MATCH":"  no "} | ${l}`).join("\n"); }],
    ["html_strip","Удалить HTML-теги","Оставить чистый текст","<h1>Привет</h1><p>2027 <b>год</b>!</p>",s=>s.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()],
    ["sql_fmt","SQL Форматтер","Переносы перед ключевыми словами","select id, name from users where active=1 order by id desc limit 10",s=>s.replace(/\s+/g," ").replace(/\b(SELECT|FROM|WHERE|JOIN|LEFT JOIN|RIGHT JOIN|GROUP BY|ORDER BY|HAVING|LIMIT|UPDATE|SET|DELETE)\b/gi,m=>"\n"+m.toUpperCase()).trim()],
    ["md_preview","Markdown → HTML","Лёгкий конвертер MD","# Заголовок\n**жирный** и *курсив*\n- пункт 1\n- пункт 2",s=>s.replace(/^### (.*)$/gm,"<h3>$1</h3>").replace(/^## (.*)$/gm,"<h2>$1</h2>").replace(/^# (.*)$/gm,"<h1>$1</h1>").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\*(.+?)\*/g,"<i>$1</i>").replace(/^- (.*)$/gm,"<li>$1</li>")],
    ["diff_lines","Сравнить 2 блока","Разделитель: ---","строка 1\nстрока 2\n---\nстрока 1\nстрока 3",s=>{ const [a="",b=""]=s.split(/\r?\n---\r?\n/); const la=a.split(/\r?\n/), lb=b.split(/\r?\n/); const max=Math.max(la.length,lb.length); const out=[]; for(let i=0;i<max;i++){ if(la[i]!==lb[i]) out.push(`#${i+1}\n  - ${la[i]??"∅"}\n  + ${lb[i]??"∅"}`); } return out.length?out.join("\n"):"Одинаково ✓"; }],
    ["svg_min","SVG/XML Минификатор","Убрать лишние пробелы","<svg>\n  <rect  width='10'  height='10' />\n</svg>",s=>s.replace(/>\s+</g,"><").replace(/\s{2,}/g," ").trim()],
    ["csv_tsv","CSV → TSV","Запятые в табуляцию","a,b,c\n1,2,3",s=>s.split(/\r?\n/).map(l=>l.split(",").join("\t")).join("\n")],
    ["tsv_csv","TSV → CSV","Табуляцию в запятые","a\tb\tc\n1\t2\t3",s=>s.split(/\r?\n/).map(l=>l.split("\t").join(",")).join("\n")],
    ["curl_fetch","cURL → fetch()","Превратить GET в JS",'curl "https://api.example.com/data"',s=>{ const m=s.match(/https?:\/\/[^\s"']+/); return m?`fetch("${m[0]}")\n  .then(r => r.json())\n  .then(console.log);`:"Не найден URL"; }],

    ["json_ts","JSON → TS interface","Сгенерировать типы TS",'{"id":1,"name":"Pixel","ok":true}',s=>{ const o=JSON.parse(s); return "interface Root {\n"+Object.entries(o).map(([k,v])=>`  ${k}: ${Array.isArray(v)?"any[]":typeof v};`).join("\n")+"\n}"; }],
    ["env_json",".env → JSON","Переменные окружения","API_URL=https://a.com\nPORT=3000",s=>{ const o={}; s.split(/\r?\n/).forEach(l=>{ const i=l.indexOf("="); if(i>0&&!l.startsWith("#")) o[l.slice(0,i).trim()]=l.slice(i+1).trim(); }); return JSON.stringify(o,null,2); }],
    ["json_env","JSON → .env","Экспорт переменных",'{"PORT":"3000","MODE":"prod"}',s=>Object.entries(JSON.parse(s)).map(([k,v])=>`${k}=${v}`).join("\n")],
    ["ini_json","INI → JSON","Разобрать секции","[app]\nname=Pixel\n[db]\nport=5432",s=>{ const out={}; let sec="root"; s.split(/\r?\n/).forEach(l=>{ l=l.trim(); if(!l||l[0]===";") return; const sm=l.match(/^\[(.+)\]$/); if(sm){ sec=sm[1]; out[sec]={}; } else { const i=l.indexOf("="); if(i>0){ out[sec]=out[sec]||{}; out[sec][l.slice(0,i).trim()]=l.slice(i+1).trim(); } } }); return JSON.stringify(out,null,2); }],
    ["js_arrow","var → const/let","Обновить старый синтаксис","var a = 1;\nvar b = 2;",s=>s.replace(/\bvar\s+/g,"const ")],
    ["quotes_s2d","'...' → \"...\"","Одинарные кавычки в двойные","'hello', 'world'",s=>s.replace(/'([^']*)'/g,'"$1"')],
    ["quotes_d2s","\"...\" → '...'","Двойные кавычки в одинарные",'"hello", "world"',s=>s.replace(/"([^"]*)"/g,"'$1'")],
    ["strip_cmnt","Удалить // и /* */","Очистить комментарии JS","const a = 1; // hi\n/* block */\nconst b = 2;",s=>s.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\/\/.*$/gm,"").trim()],
    ["line_hash","SHA/FNV построчно","Хешировать каждую строку","alpha\nbeta\ngamma",s=>s.split(/\r?\n/).map(l=>`${fnv1a(l)} | ${l}`).join("\n")],
    ["dedup_json","Дедуп массива","Убрать повторы из JSON","[1,2,2,3,1,4]",s=>JSON.stringify([...new Set(JSON.parse(s))])],

    ["array_sum","Сумма чисел массива","Посчитать сумму/среднее","10, 20, 30, 40, 50",s=>{ const ns=s.match(/-?\d+(?:\.\d+)?/g)?.map(Number)||[]; const sum=ns.reduce((a,b)=>a+b,0); return `Кол-во: ${ns.length}\nСумма: ${sum}\nСреднее: ${ns.length?(sum/ns.length).toFixed(4):0}`; }],
    ["array_sort","Сорт чисел","По возрастанию","42, 7, 100, 3, 19",s=>(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number).sort((a,b)=>a-b).join(", ")],
    ["array_uniq","Уникальные значения","Через запятую","a, b, a, c, b, d",s=>[...new Set(s.split(/[,\n]+/).map(x=>x.trim()).filter(Boolean))].join(", ")],
    ["ip_int","IPv4 ↔ uint32","Перевод IP в целое число","192.168.1.1",s=>{ const t=s.trim(); if(/^\d+\.\d+\.\d+\.\d+$/.test(t)){ const p=t.split(".").map(Number); return String(((p[0]<<24)|(p[1]<<16)|(p[2]<<8)|p[3])>>>0); } const n=Number(t)>>>0; return [24,16,8,0].map(sh=>(n>>>sh)&255).join("."); }],
    ["bit_flags","Битовая маска","Разложить число на биты","42",s=>{ const n=parseInt(s,10); if(isNaN(n)) return "Число"; const bits=[]; for(let i=0;i<32;i++) if((n>>>i)&1) bits.push(`2^${i}=${1<<i}`); return bits.join("\n")||"0"; }],
    ["unicode_esc","Unicode \\uXXXX","Экранировать символы","Привет",s=>Array.from(s).map(c=>c.charCodeAt(0)>127?"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"):c).join("")],
    ["unicode_unesc","\\uXXXX → Текст","Декодировать \\u-коды","\\u041f\\u0440\\u0438\\u0432\\u0435\\u0442",s=>s.replace(/\\u([0-9a-fA-F]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16)))],
    ["csv_stats","CSV Сводка","Число строк и колонок","a,b,c\n1,2,3\n4,5,6",s=>{ const ls=s.trim().split(/\r?\n/); return `Строк: ${ls.length}\nКолонок: ${ls[0]?ls[0].split(",").length:0}\nЗаголовок: ${ls[0]||"—"}`; }],
    ["html_table","CSV → HTML таблица","Быстрая таблица","Имя,Балл\nАнна,99\nИван,87",s=>{ const ls=s.trim().split(/\r?\n/); return "<table>\n"+ls.map((l,i)=>`  <tr>${l.split(",").map(c=>i?`<td>${c.trim()}</td>`:`<th>${c.trim()}</th>`).join("")}</tr>`).join("\n")+"\n</table>"; }],
    ["gen_gitignore",".gitignore Базовый","Шаблон Node + OS","",()=>"node_modules/\ndist/\n.env\n.env.local\n.DS_Store\nThumbs.db\n*.log\n.vercel/\n","Сгенерировать"]
  ];

  TOOLS.forEach(t => makeTool(...t));
})();
