/* ============================================================================
   os/pro_calc_100.js — 100 Serious Math, Geometry, Physics & Engineering Apps
   Every single app has real inputs, live formula evaluation, Copy & Reset.
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const PI = Math.PI;
  const G = 9.80665;
  const R_GAS = 8.314462618;
  const fmt = (v, d = 4) => (Number.isFinite(v) ? Number(v.toFixed(d)).toString() : "—");
  const gcd = (a, b) => { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { [a, b] = [b, a % b]; } return a; };
  const fact = (n) => { n = Math.min(170, Math.max(0, Math.floor(n))); let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const isPrime = (n) => { n = Math.floor(n); if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const factorize = (n) => {
    n = Math.floor(Math.abs(n)); if (n < 2) return String(n);
    const out = []; let d = 2;
    while (d * d <= n && out.length < 40) { while (n % d === 0) { out.push(d); n /= d; } d++; }
    if (n > 1) out.push(n); return out.join(" × ");
  };

  function makeCalcApp(spec) {
    OS.regApp({
      id: "pc_" + spec.id,
      name: spec.name,
      icon: "pro_calc",
      category: "Калькуляторы",
      desc: spec.formula + " — " + spec.desc,
      w: 440,
      h: 360,
      render(body) {
        const fieldsHtml = spec.fields.map((f, i) => `
          <label class="px-label" style="justify-content:space-between;gap:10px">
            <span style="min-width:140px">${OS.esc(f[0])}</span>
            <input class="px-input" type="number" step="any" data-fi="${i}" value="${f[1]}" />
          </label>`).join("");
        body.innerHTML = `<div class="app-pad">
          <div class="card-info" style="font-size:12px;color:var(--accent)"><b>Формула:</b> ${OS.esc(spec.formula)}</div>
          ${fieldsHtml}
          <div class="card-info" id="pcOut" style="font-size:15px;min-height:60px;white-space:pre-line"></div>
          <div class="mixer-row">
            <button type="button" class="px-btn accent" id="pcCopy">Копировать результат</button>
            <button type="button" class="px-btn" id="pcReset">Сброс</button>
          </div>
        </div>`;
        const inputs = Array.from(body.querySelectorAll("input[data-fi]"));
        const out = body.querySelector("#pcOut");
        const recalc = () => {
          const vals = inputs.map(inp => Number(inp.value));
          try { out.textContent = spec.calc(...vals); } catch (e) { out.textContent = "Ошибка ввода"; }
        };
        inputs.forEach(inp => inp.addEventListener("input", recalc));
        body.querySelector("#pcReset").onclick = () => {
          inputs.forEach((inp, i) => { inp.value = spec.fields[i][1]; });
          recalc();
        };
        body.querySelector("#pcCopy").onclick = () => {
          if (navigator.clipboard) navigator.clipboard.writeText(out.textContent).catch(() => {});
          OS.toast("Скопировано!", spec.name, "ok");
        };
        recalc();
      }
    });
  }

  // EXACTLY 100 real calculators
  const SPECS = [
    // Геометрия 2D (20)
    { id:"sq_area", name:"Площадь квадрата", desc:"по стороне", formula:"S = a², P = 4a", fields:[["Сторона a",5]], calc:a=>`Площадь: ${fmt(a*a)}\nПериметр: ${fmt(4*a)}\nДиагональ: ${fmt(a*Math.SQRT2)}` },
    { id:"rect_area", name:"Площадь прямоугольника", desc:"и диагональ", formula:"S = a·b", fields:[["Ширина a",8],["Высота b",5]], calc:(a,b)=>`Площадь: ${fmt(a*b)}\nПериметр: ${fmt(2*(a+b))}\nДиагональ: ${fmt(Math.hypot(a,b))}` },
    { id:"tri_bh", name:"Площадь треугольника", desc:"основание и высота", formula:"S = a·h / 2", fields:[["Основание a",10],["Высота h",6]], calc:(a,h)=>`Площадь: ${fmt(a*h/2)}` },
    { id:"tri_heron", name:"Формула Герона", desc:"площадь по 3 сторонам", formula:"S = √(p(p-a)(p-b)(p-c))", fields:[["a",3],["b",4],["c",5]], calc:(a,b,c)=>{ const p=(a+b+c)/2; const v=p*(p-a)*(p-b)*(p-c); return v<0?"Несуществующий треугольник":`Полупериметр: ${fmt(p)}\nПлощадь: ${fmt(Math.sqrt(v))}`; } },
    { id:"circle_area", name:"Площадь круга", desc:"и длина окружности", formula:"S = πr², C = 2πr", fields:[["Радиус r",7]], calc:r=>`Площадь: ${fmt(PI*r*r)}\nДлина: ${fmt(2*PI*r)}\nДиаметр: ${fmt(2*r)}` },
    { id:"circle_diam", name:"Круг по диаметру", desc:"площадь и длина", formula:"S = πd² / 4", fields:[["Диаметр d",12]], calc:d=>`Площадь: ${fmt(PI*d*d/4)}\nДлина: ${fmt(PI*d)}\nРадиус: ${fmt(d/2)}` },
    { id:"ring_area", name:"Площадь кольца", desc:"внешний/внутр. радиус", formula:"S = π(R² − r²)", fields:[["R внешний",10],["r внутренний",6]], calc:(R,r)=>`Площадь кольца: ${fmt(PI*(R*R-r*r))}` },
    { id:"sector_area", name:"Сектор круга", desc:"площадь и дуга", formula:"S = πr²·α/360", fields:[["Радиус r",8],["Угол α (°)",90]], calc:(r,a)=>`Площадь сектора: ${fmt(PI*r*r*a/360)}\nДлина дуги: ${fmt(2*PI*r*a/360)}` },
    { id:"ellipse_area", name:"Площадь эллипса", desc:"полуоси a и b", formula:"S = π·a·b", fields:[["Полуось a",6],["Полуось b",4]], calc:(a,b)=>`Площадь: ${fmt(PI*a*b)}\nПериметр ≈ ${fmt(PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b))))}` },
    { id:"trapezoid", name:"Площадь трапеции", desc:"основания и высота", formula:"S = (a+b)·h / 2", fields:[["a",6],["b",10],["h",4]], calc:(a,b,h)=>`Площадь: ${fmt((a+b)*h/2)}\nСредняя линия: ${fmt((a+b)/2)}` },
    { id:"parallelogram", name:"Параллелограмм", desc:"площадь по высоте", formula:"S = a·h", fields:[["Основание a",9],["Высота h",5]], calc:(a,h)=>`Площадь: ${fmt(a*h)}` },
    { id:"rhombus", name:"Площадь ромба", desc:"по двум диагоналям", formula:"S = d₁·d₂ / 2", fields:[["d₁",8],["d₂",6]], calc:(d1,d2)=>`Площадь: ${fmt(d1*d2/2)}\nСторона: ${fmt(Math.hypot(d1/2,d2/2))}` },
    { id:"reg_poly", name:"Правильный n-угольник", desc:"площадь и углы", formula:"S = n·a²/(4·tan(π/n))", fields:[["Число сторон n",6],["Сторона a",4]], calc:(n,a)=>n<3?"n должно быть ≥ 3":`Площадь: ${fmt(n*a*a/(4*Math.tan(PI/n)))}\nПериметр: ${fmt(n*a)}\nВнутр. угол: ${fmt((n-2)*180/n)}°` },
    { id:"pythag", name:"Теорема Пифагора", desc:"гипотенуза по катетам", formula:"c = √(a² + b²)", fields:[["Катет a",3],["Катет b",4]], calc:(a,b)=>`Гипотенуза c: ${fmt(Math.hypot(a,b))}\nПлощадь: ${fmt(a*b/2)}` },
    { id:"pythag_leg", name:"Катет по гипотенузе", desc:"обратный Пифагор", formula:"b = √(c² − a²)", fields:[["Гипотенуза c",10],["Катет a",6]], calc:(c,a)=>c<a?"c должно быть ≥ a":`Катет b: ${fmt(Math.sqrt(c*c-a*a))}` },
    { id:"dist_2d", name:"Расстояние 2D", desc:"между точками A и B", formula:"d = √((x₂-x₁)²+(y₂-y₁)²)", fields:[["x₁",0],["y₁",0],["x₂",3],["y₂",4]], calc:(x1,y1,x2,y2)=>`Расстояние: ${fmt(Math.hypot(x2-x1,y2-y1))}\nСередина: (${fmt((x1+x2)/2)}, ${fmt((y1+y2)/2)})` },
    { id:"slope_2d", name:"Наклон прямой", desc:"уравнение y = kx + b", formula:"k = (y₂-y₁)/(x₂-x₁)", fields:[["x₁",1],["y₁",2],["x₂",5],["y₂",10]], calc:(x1,y1,x2,y2)=>x2===x1?"Вертикальная прямая x = "+x1:`k = ${fmt((y2-y1)/(x2-x1))}\nb = ${fmt(y1-((y2-y1)/(x2-x1))*x1)}\nУгол: ${fmt(Math.atan2(y2-y1,x2-x1)*180/PI)}°` },
    { id:"arc_chord", name:"Длина хорды", desc:"по радиусу и углу", formula:"L = 2r·sin(α/2)", fields:[["Радиус r",10],["Угол (°)",60]], calc:(r,a)=>`Хорда: ${fmt(2*r*Math.sin(a*PI/360))}\nДуга: ${fmt(2*PI*r*a/360)}` },
    { id:"tri_sas", name:"Треугольник SAS", desc:"2 стороны и угол", formula:"S = ½·a·b·sin(C)", fields:[["a",7],["b",9],["Угол C (°)",60]], calc:(a,b,C)=>{ const rad=C*PI/180; const c=Math.sqrt(a*a+b*b-2*a*b*Math.cos(rad)); return `Площадь: ${fmt(0.5*a*b*Math.sin(rad))}\nТретья сторона c: ${fmt(c)}`; } },
    { id:"heron_angle", name:"Косинус угла", desc:"по 3 сторонам", formula:"cos C = (a²+b²-c²)/(2ab)", fields:[["a",5],["b",6],["c",7]], calc:(a,b,c)=>{ const v=(a*a+b*b-c*c)/(2*a*b); return Math.abs(v)>1?"Треугольник не существует":`Угол C: ${fmt(Math.acos(v)*180/PI)}°`; } },

    // Геометрия 3D (12)
    { id:"cube_vol", name:"Объём куба", desc:"и площадь граней", formula:"V = a³, S = 6a²", fields:[["Ребро a",4]], calc:a=>`Объём: ${fmt(a*a*a)}\nПлощадь пов.: ${fmt(6*a*a)}\nДиагональ: ${fmt(a*Math.sqrt(3))}` },
    { id:"box_vol", name:"Параллелепипед", desc:"объём и поверхность", formula:"V = a·b·c", fields:[["a",5],["b",4],["c",3]], calc:(a,b,c)=>`Объём: ${fmt(a*b*c)}\nПоверхность: ${fmt(2*(a*b+b*c+a*c))}\nДиагональ: ${fmt(Math.sqrt(a*a+b*b+c*c))}` },
    { id:"sphere_vol", name:"Объём сферы", desc:"и площадь шара", formula:"V = 4/3·πr³", fields:[["Радиус r",5]], calc:r=>`Объём: ${fmt(4/3*PI*r*r*r)}\nПлощадь пов.: ${fmt(4*PI*r*r)}` },
    { id:"cyl_vol", name:"Объём цилиндра", desc:"и боковая поверхность", formula:"V = πr²h", fields:[["Радиус r",3],["Высота h",10]], calc:(r,h)=>`Объём: ${fmt(PI*r*r*h)}\nБоковая S: ${fmt(2*PI*r*h)}\nПолная S: ${fmt(2*PI*r*(r+h))}` },
    { id:"cone_vol", name:"Объём конуса", desc:"и образующая", formula:"V = 1/3·πr²h", fields:[["Радиус r",4],["Высота h",9]], calc:(r,h)=>{ const l=Math.hypot(r,h); return `Объём: ${fmt(PI*r*r*h/3)}\nОбразующая: ${fmt(l)}\nПолная S: ${fmt(PI*r*(r+l))}`; } },
    { id:"pyr_vol", name:"Объём пирамиды", desc:"основание и высота", formula:"V = 1/3·Sосн·h", fields:[["Площадь осн.",25],["Высота h",9]], calc:(s,h)=>`Объём: ${fmt(s*h/3)}` },
    { id:"torus_vol", name:"Объём тора", desc:"бублик R и r", formula:"V = 2π²Rr²", fields:[["R большой",10],["r трубки",2]], calc:(R,r)=>`Объём: ${fmt(2*PI*PI*R*r*r)}\nПоверхность: ${fmt(4*PI*PI*R*r)}` },
    { id:"prism_vol", name:"Призма объём", desc:"по площади основания", formula:"V = Sосн·h", fields:[["S основания",18],["Высота h",7]], calc:(s,h)=>`Объём: ${fmt(s*h)}` },
    { id:"dist_3d", name:"Расстояние 3D", desc:"между 2 точками", formula:"d = √(Δx²+Δy²+Δz²)", fields:[["x₁",0],["y₁",0],["z₁",0],["x₂",3],["y₂",4],["z₂",12]], calc:(x1,y1,z1,x2,y2,z2)=>`Расстояние: ${fmt(Math.sqrt((x2-x1)**2+(y2-y1)**2+(z2-z1)**2))}` },
    { id:"cap_vol", name:"Шаровой сегмент", desc:"объём купола", formula:"V = πh²(3R−h)/3", fields:[["Радиус R",10],["Высота h",3]], calc:(R,h)=>`Объём: ${fmt(PI*h*h*(3*R-h)/3)}` },
    { id:"ellipsoid", name:"Объём эллипсоида", desc:"три полуоси", formula:"V = 4/3·πabc", fields:[["a",3],["b",4],["c",5]], calc:(a,b,c)=>`Объём: ${fmt(4/3*PI*a*b*c)}` },
    { id:"pipe_vol", name:"Объём трубы", desc:"в литрах", formula:"V = πr²L·1000", fields:[["Внутр. диаметр (см)",5],["Длина (м)",10]], calc:(d,l)=>{ const r=(d/100)/2; return `Объём: ${fmt(PI*r*r*l*1000)} л\nВ м³: ${fmt(PI*r*r*l)}`; } },

    // Алгебра и числа (20)
    { id:"quad", name:"Квадратное уравнение", desc:"корни и дискриминант", formula:"ax² + bx + c = 0", fields:[["a",1],["b",-5],["c",6]], calc:(a,b,c)=>{ if(!a) return b?`Линейное: x = ${fmt(-c/b)}`:"Нет уравнения"; const D=b*b-4*a*c; if(D<0) return `D = ${fmt(D)} (комплексные корни)`; if(D===0) return `D = 0\nx = ${fmt(-b/(2*a))}`; return `D = ${fmt(D)}\nx₁ = ${fmt((-b+Math.sqrt(D))/(2*a))}\nx₂ = ${fmt((-b-Math.sqrt(D))/(2*a))}`; } },
    { id:"linear", name:"Линейное уравнение", desc:"ax + b = c", formula:"x = (c − b) / a", fields:[["a",3],["b",4],["c",19]], calc:(a,b,c)=>!a?"a не может быть 0":`x = ${fmt((c-b)/a)}` },
    { id:"pct_of", name:"Процент от числа", desc:"сколько составит P%", formula:"Y = X · P / 100", fields:[["Процент P (%)",15],["Число X",2000]], calc:(p,x)=>`Результат: ${fmt(x*p/100)}` },
    { id:"pct_what", name:"Какой это процент", desc:"X от Y в %", formula:"P = X / Y · 100", fields:[["Часть X",45],["Целое Y",180]], calc:(x,y)=>!y?"Y ≠ 0":`Доля: ${fmt(x/y*100)}%` },
    { id:"pct_chg", name:"Изменение в %", desc:"рост или падение", formula:"Δ% = (B−A)/A · 100", fields:[["Было A",120],["Стало B",150]], calc:(a,b)=>!a?"A ≠ 0":`Изменение: ${fmt((b-a)/a*100)}%\nРазница: ${fmt(b-a)}` },
    { id:"pct_add", name:"Прибавить процент", desc:"X + P%", formula:"Y = X·(1 + P/100)", fields:[["Число X",1000],["+ %",20]], calc:(x,p)=>`Итог: ${fmt(x*(1+p/100))}\nНадбавка: ${fmt(x*p/100)}` },
    { id:"pct_sub", name:"Вычесть процент", desc:"X − P%", formula:"Y = X·(1 − P/100)", fields:[["Число X",1000],["− %",15]], calc:(x,p)=>`Итог: ${fmt(x*(1-p/100))}\nСкидка: ${fmt(x*p/100)}` },
    { id:"ratio_3", name:"Пропорция A:B = C:x", desc:"правило креста", formula:"x = B·C / A", fields:[["A",4],["B",10],["C",18]], calc:(a,b,c)=>!a?"A ≠ 0":`x = ${fmt(b*c/a)}` },
    { id:"gcd_lcm", name:"НОД и НОК", desc:"двух целых чисел", formula:"НОК = |a·b| / НОД", fields:[["a",24],["b",36]], calc:(a,b)=>{ const g=gcd(a,b); return `НОД: ${g}\nНОК: ${g?Math.abs(Math.round(a)*Math.round(b))/g:0}`; } },
    { id:"prime_chk", name:"Проверка простоты", desc:"и разложение на множители", formula:"n = p₁·p₂·...", fields:[["Число n",2027]], calc:n=>`Простое: ${isPrime(n)?"ДА ✓":"НЕТ"}\nМножители: ${factorize(n)}` },
    { id:"factorial", name:"Факториал n!", desc:"комбинаторная величина", formula:"n! = 1·2·...·n", fields:[["n (0..170)",10]], calc:n=>`n! = ${fact(n)}` },
    { id:"comb", name:"Сочетания C(n,k)", desc:"выбор без порядка", formula:"n! / (k!(n−k)!)", fields:[["n",10],["k",3]], calc:(n,k)=>k>n||k<0?"0 ≤ k ≤ n":`C(${n},${k}) = ${fmt(fact(n)/(fact(k)*fact(n-k)),0)}` },
    { id:"perm", name:"Размещения A(n,k)", desc:"выбор с порядком", formula:"n! / (n−k)!", fields:[["n",10],["k",3]], calc:(n,k)=>k>n||k<0?"0 ≤ k ≤ n":`A(${n},${k}) = ${fmt(fact(n)/fact(n-k),0)}` },
    { id:"log_base", name:"Логарифм logₐ(b)", desc:"по любому основанию", formula:"ln(b) / ln(a)", fields:[["Основание a",2],["Число b",1024]], calc:(a,b)=>a<=0||a===1||b<=0?"Недопустимые значения":`log_${a}(${b}) = ${fmt(Math.log(b)/Math.log(a),6)}` },
    { id:"power_xy", name:"Степень xʸ", desc:"и обратный корень", formula:"y = x^p, r = x^(1/p)", fields:[["Число x",2],["Степень p",10]], calc:(x,p)=>`x^p = ${fmt(Math.pow(x,p),6)}\nx^(1/p) = ${fmt(Math.pow(x,1/p),6)}` },
    { id:"arith_prog", name:"Арифм. прогрессия", desc:"n-й член и сумма", formula:"Sₙ = (a₁+aₙ)·n / 2", fields:[["Первый a₁",2],["Шаг d",3],["n",10]], calc:(a1,d,n)=>{ const an=a1+(n-1)*d; return `aₙ = ${fmt(an)}\nСумма Sₙ = ${fmt((a1+an)*n/2)}`; } },
    { id:"geom_prog", name:"Геом. прогрессия", desc:"n-й член и сумма", formula:"Sₙ = a₁(qⁿ−1)/(q−1)", fields:[["Первый a₁",1],["Множитель q",2],["n",10]], calc:(a1,q,n)=>{ const an=a1*Math.pow(q,n-1); const s=q===1?a1*n:a1*(Math.pow(q,n)-1)/(q-1); return `aₙ = ${fmt(an)}\nСумма Sₙ = ${fmt(s)}`; } },
    { id:"fib_n", name:"Число Фибоначчи", desc:"до F(70)", formula:"Fₙ = Fₙ₋₁ + Fₙ₋₂", fields:[["n (0..70)",20]], calc:n=>{ n=Math.max(0,Math.min(70,Math.floor(n))); let a=0,b=1; for(let i=0;i<n;i++) [a,b]=[b,a+b]; return `F(${n}) = ${a}`; } },
    { id:"mod_calc", name:"Остаток (Modulo)", desc:"деление с остатком", formula:"a = q·b + r", fields:[["Делимое a",2027],["Делитель b",12]], calc:(a,b)=>!b?"Деление на 0":`Целое q = ${Math.floor(a/b)}\nОстаток r = ${((a%b)+b)%b}` },
    { id:"root_n", name:"Корень n-й степени", desc:"квадратный, кубический...", formula:"r = x^(1/n)", fields:[["Число x",27],["Степень n",3]], calc:(x,n)=>!n?"n ≠ 0":`Корень: ${fmt(Math.pow(x,1/n),6)}` },

    // Физика и электрика (28)
    { id:"ohm_v", name:"Закон Ома (U)", desc:"напряжение", formula:"U = I · R", fields:[["Ток I (А)",2],["Сопр. R (Ом)",10]], calc:(i,r)=>`Напряжение U: ${fmt(i*r)} В\nМощность P: ${fmt(i*i*r)} Вт` },
    { id:"ohm_i", name:"Закон Ома (I)", desc:"сила тока", formula:"I = U / R", fields:[["Напр. U (В)",220],["Сопр. R (Ом)",100]], calc:(u,r)=>!r?"R ≠ 0":`Ток I: ${fmt(u/r)} А\nМощность P: ${fmt(u*u/r)} Вт` },
    { id:"ohm_r", name:"Закон Ома (R)", desc:"сопротивление", formula:"R = U / I", fields:[["Напр. U (В)",12],["Ток I (А)",1.5]], calc:(u,i)=>!i?"I ≠ 0":`Сопротивление R: ${fmt(u/i)} Ом` },
    { id:"pwr_el", name:"Мощность тока", desc:"ватты и амперы", formula:"P = U · I", fields:[["U (В)",220],["I (А)",5]], calc:(u,i)=>`Мощность: ${fmt(u*i)} Вт (${fmt(u*i/1000)} кВт)` },
    { id:"kwh_cost", name:"Стоимость электричества", desc:"расчёт по тарифу", formula:"₽ = кВт · ч · тариф", fields:[["Мощность (Вт)",1500],["Часов в день",3],["Дней",30],["Тариф (₽/кВт·ч)",6]], calc:(w,h,d,p)=>{ const kwh=w/1000*h*d; return `Расход: ${fmt(kwh,2)} кВт·ч\nСумма: ${fmt(kwh*p,2)} ₽`; } },
    { id:"res_ser", name:"Резисторы послед.", desc:"R1 + R2 + R3", formula:"Rобщ = R₁+R₂+R₃", fields:[["R₁",100],["R₂",220],["R₃",330]], calc:(a,b,c)=>`Rобщ: ${fmt(a+b+c)} Ом` },
    { id:"res_par", name:"Резисторы паралл.", desc:"2 ветви", formula:"1/R = 1/R₁ + 1/R₂", fields:[["R₁",100],["R₂",100]], calc:(a,b)=>`Rобщ: ${fmt((a*b)/(a+b))} Ом` },
    { id:"v_div", name:"Делитель напряжения", desc:"выходное Uout", formula:"Uout = Uin·R₂/(R₁+R₂)", fields:[["Uin (В)",5],["R₁ (Ом)",1000],["R₂ (Ом)",2000]], calc:(u,r1,r2)=>`Uout: ${fmt(u*r2/(r1+r2))} В` },
    { id:"led_res", name:"Резистор для LED", desc:"ограничение тока", formula:"R = (Usrc − Uled) / I", fields:[["U источника (В)",5],["U LED (В)",2],["Ток I (мА)",20]], calc:(us,ul,ma)=>{ const r=(us-ul)/(ma/1000); return `Резистор: ${fmt(r,1)} Ом\nМощность на R: ${fmt((us-ul)*(ma/1000),3)} Вт`; } },
    { id:"kin_e", name:"Кинетическая энергия", desc:"движущегося тела", formula:"Ek = m·v² / 2", fields:[["Масса m (кг)",10],["Скорость v (м/с)",5]], calc:(m,v)=>`Ek: ${fmt(m*v*v/2)} Дж` },
    { id:"pot_e", name:"Потенциальная энергия", desc:"высота h", formula:"Ep = m·g·h", fields:[["Масса m (кг)",10],["Высота h (м)",12]], calc:(m,h)=>`Ep: ${fmt(m*G*h)} Дж` },
    { id:"newton", name:"Второй закон Ньютона", desc:"сила F = m·a", formula:"F = m · a", fields:[["Масса m (кг)",50],["Ускор. a (м/с²)",2]], calc:(m,a)=>`Сила F: ${fmt(m*a)} Н` },
    { id:"speed_d", name:"Скорость / время / путь", desc:"v = s / t", formula:"v = s / t", fields:[["Путь s (км)",120],["Время t (ч)",1.5]], calc:(s,t)=>!t?"t ≠ 0":`Скорость: ${fmt(s/t)} км/ч (${fmt(s/t/3.6)} м/с)` },
    { id:"accel", name:"Ускорение", desc:"изменение скорости", formula:"a = (v₂ − v₁) / t", fields:[["v₁ (м/с)",0],["v₂ (м/с)",27.8],["t (с)",6]], calc:(v1,v2,t)=>!t?"t ≠ 0":`Ускорение: ${fmt((v2-v1)/t)} м/с²\nПерегрузка: ${fmt((v2-v1)/t/G)} g` },
    { id:"density", name:"Плотность", desc:"масса к объёму", formula:"ρ = m / V", fields:[["Масса (кг)",10],["Объём (л)",5]], calc:(m,v)=>!v?"V ≠ 0":`Плотность: ${fmt(m/(v/1000))} кг/м³ (${fmt(m/v)} г/см³)` },
    { id:"pressure", name:"Давление", desc:"сила на площадь", formula:"P = F / S", fields:[["Сила F (Н)",1000],["Площадь S (м²)",2]], calc:(f,s)=>!s?"S ≠ 0":`Давление: ${fmt(f/s)} Па (${fmt(f/s/1000)} кПа)` },
    { id:"momentum", name:"Импульс тела", desc:"p = m · v", formula:"p = m · v", fields:[["Масса (кг)",70],["Скорость (м/с)",4]], calc:(m,v)=>`Импульс p: ${fmt(m*v)} кг·м/с` },
    { id:"work_p", name:"Работа и мощность", desc:"A = F·s, P = A/t", formula:"A = F·s, P = A/t", fields:[["Сила (Н)",200],["Путь (м)",15],["Время (с)",5]], calc:(f,s,t)=>`Работа: ${fmt(f*s)} Дж\nМощность: ${fmt(f*s/t)} Вт` },
    { id:"hooke", name:"Закон Гука", desc:"сила пружины", formula:"F = k · Δx", fields:[["Жёсткость k (Н/м)",500],["Сжатие Δx (м)",0.1]], calc:(k,x)=>`Сила: ${fmt(k*x)} Н\nЭнергия: ${fmt(0.5*k*x*x)} Дж` },
    { id:"free_fall", name:"Свободное падение", desc:"время и скорость", formula:"t = √(2h/g), v = g·t", fields:[["Высота h (м)",20]], calc:h=>{ const t=Math.sqrt(2*h/G); return `Время: ${fmt(t)} с\nСкорость у земли: ${fmt(G*t)} м/с (${fmt(G*t*3.6)} км/ч)`; } },
    { id:"wave_lf", name:"Длина волны λ", desc:"скорость / частота", formula:"λ = c / f", fields:[["Скорость (м/с)",343],["Частота (Гц)",440]], calc:(c,f)=>!f?"f ≠ 0":`Длина волны λ: ${fmt(c/f,4)} м` },
    { id:"heat_q", name:"Количество теплоты", desc:"нагрев вещества", formula:"Q = c·m·ΔT", fields:[["Теплоёмкость c",4184],["Масса (кг)",2],["ΔT (°C)",80]], calc:(c,m,dt)=>`Q = ${fmt(c*m*dt/1000)} кДж (${fmt(c*m*dt/3600000,4)} кВт·ч)` },
    { id:"ideal_gas", name:"Идеальный газ", desc:"PV = nRT", formula:"P = nRT / V", fields:[["Моли n",1],["Темп. T (K)",300],["Объём V (м³)",0.025]], calc:(n,t,v)=>!v?"V ≠ 0":`Давление P: ${fmt(n*R_GAS*t/v/1000)} кПа` },
    { id:"torque", name:"Крутящий момент", desc:"рычаг и сила", formula:"M = F · r", fields:[["Сила (Н)",100],["Плечо r (м)",0.5]], calc:(f,r)=>`Момент M: ${fmt(f*r)} Н·м` },
    { id:"pendulum", name:"Период маятника", desc:"матем. маятник", formula:"T = 2π·√(L/g)", fields:[["Длина L (м)",1]], calc:l=>`Период T: ${fmt(2*PI*Math.sqrt(l/G))} с\nЧастота: ${fmt(1/(2*PI*Math.sqrt(l/G)))} Гц` },
    { id:"buoy", name:"Сила Архимеда", desc:"выталкивание", formula:"F = ρ·g·V", fields:[["Плотность ρ (кг/м³)",1000],["Объём V (л)",10]], calc:(r,v)=>`Сила: ${fmt(r*G*(v/1000))} Н` },
    { id:"batt_life", name:"Время работы батареи", desc:"мАч и нагрузка", formula:"t = mAh / mA · 0.85", fields:[["Ёмкость (мАч)",5000],["Ток (мА)",400]], calc:(c,i)=>!i?"I ≠ 0":`Теорет.: ${fmt(c/i)} ч\nС учётом потерь: ${fmt(c/i*0.85)} ч` },
    { id:"cap_energy", name:"Энергия конденсатора", desc:"джоули", formula:"E = C·U² / 2", fields:[["Ёмкость C (мкФ)",1000],["Напр. U (В)",16]], calc:(c,u)=>`Энергия: ${fmt(0.5*(c/1e6)*u*u,4)} Дж` },

    // Здоровье, дом, ремонт (20)
    { id:"bmi", name:"Индекс массы тела", desc:"расчёт ИМТ", formula:"BMI = вес / рост²", fields:[["Вес (кг)",70],["Рост (см)",175]], calc:(w,h)=>{ const m=h/100; const b=w/(m*m); return `ИМТ: ${fmt(b,1)} (${b<18.5?"Дефицит":b<25?"Норма":b<30?"Избыток":"Ожирение"})`; } },
    { id:"bmr", name:"Базовый метаболизм", desc:"Миффлина-Сан Жеора", formula:"10m + 6.25h − 5a + 5", fields:[["Вес (кг)",70],["Рост (см)",175],["Возраст",25]], calc:(w,h,a)=>`Мужской BMR: ${fmt(10*w+6.25*h-5*a+5,0)} ккал\nЖенский BMR: ${fmt(10*w+6.25*h-5*a-161,0)} ккал` },
    { id:"water_day", name:"Норма воды в день", desc:"по весу", formula:"V = вес · 30 мл", fields:[["Вес (кг)",70],["Спорт (часов)",1]], calc:(w,s)=>`Базовая норма: ${fmt(w*0.03,2)} л\nСо спортом: ${fmt(w*0.03+s*0.5,2)} л` },
    { id:"hr_zone", name:"Пульсовые зоны", desc:"от возраста", formula:"Max = 220 − возраст", fields:[["Возраст",25]], calc:a=>{ const m=220-a; return `Макс. пульс: ${m}\nЖиросжиг. (60–70%): ${Math.round(m*0.6)}–${Math.round(m*0.7)}\nКардио (70–80%): ${Math.round(m*0.7)}–${Math.round(m*0.8)}`; } },
    { id:"sleep_cyc", name:"Циклы сна", desc:"по 90 мин", formula:"t = n · 90 мин", fields:[["Час подъёма (0-23)",7],["Минуты",30]], calc:(h,m)=>{ const wake=h*60+m; return [6,5,4].map(c=>{ const bed=(wake-c*90-15+1440)%1440; return `${c} циклов (${c*1.5}ч): ${String(Math.floor(bed/60)).padStart(2,"0")}:${String(bed%60).padStart(2,"0")}`; }).join("\n"); } },
    { id:"paint_need", name:"Расход краски", desc:"на площадь стен", formula:"Литры = S·слои / расход", fields:[["Площадь (м²)",40],["Слои",2],["м² с 1 л",10]], calc:(s,l,r)=>`Нужно краски: ${fmt(s*l/r,2)} л` },
    { id:"tile_need", name:"Расчёт плитки", desc:"с запасом 10%", formula:"N = (Sкомнаты/Sплитки)·1.1", fields:[["Площадь (м²)",12],["Ширина плитки (см)",30],["Длина плитки (см)",60]], calc:(s,w,l)=>{ const one=(w/100)*(l/100); return `Без запаса: ${Math.ceil(s/one)} шт\nС запасом 10%: ${Math.ceil(s/one*1.1)} шт`; } },
    { id:"wall_roll", name:"Расчёт обоев", desc:"рулонов на комнату", formula:"Рулоны = ⌈P/ш · h / L⌉", fields:[["Периметр стен (м)",16],["Высота (м)",2.7],["Ширина рулона (м)",1.06],["Длина рулона (м)",10]], calc:(p,h,rw,rl)=>{ const strips=Math.ceil(p/rw); const perRoll=Math.max(1,Math.floor(rl/h)); return `Полос: ${strips}\nРулонов: ${Math.ceil(strips/perRoll)} шт`; } },
    { id:"laminate", name:"Расчёт ламината", desc:"пачки с запасом", formula:"Пачки = ⌈S·(1+запас)/Sпач⌉", fields:[["Площадь (м²)",20],["м² в пачке",2.13],["Запас (%)",10]], calc:(s,p,z)=>`С запасом: ${fmt(s*(1+z/100),2)} м²\nПачек: ${Math.ceil(s*(1+z/100)/p)} шт` },
    { id:"concrete", name:"Объём бетона", desc:"плита / фундамент", formula:"V = дл · шир · толщ", fields:[["Длина (м)",6],["Ширина (м)",4],["Толщина (м)",0.15]], calc:(a,b,c)=>`Объём: ${fmt(a*b*c,2)} м³\nС запасом 7%: ${fmt(a*b*c*1.07,2)} м³` },
    { id:"brick_cnt", name:"Расход кирпича", desc:"стена (в полкирпича)", formula:"S / 0.017", fields:[["Площадь стены (м²)",20]], calc:s=>`Одинарный (~51 шт/м²): ${Math.ceil(s*51)} шт\nПолуторный (~39 шт/м²): ${Math.ceil(s*39)} шт` },
    { id:"ac_btu", name:"Мощность кондиционера", desc:"BTU и кВт по площади", formula:"kW ≈ S · 0.1", fields:[["Площадь (м²)",24]], calc:s=>`Охлаждение: ~${fmt(s*0.1,1)} кВт (~${Math.round(s*341)} BTU)` },
    { id:"lamp_lum", name:"Освещённость (люмены)", desc:"для комнаты", formula:"Лм = S · норма лк", fields:[["Площадь (м²)",18],["Норма лк (150-300)",200]], calc:(s,lx)=>`Световой поток: ${Math.round(s*lx)} лм\nЛамп LED 10Вт (~850лм): ${Math.ceil(s*lx/850)} шт` },
    { id:"aquarium", name:"Объём аквариума", desc:"чистые литры", formula:"V = дл·шир·выс / 1000", fields:[["Длина (см)",80],["Ширина (см)",35],["Высота (см)",45]], calc:(a,b,c)=>`Полный: ${fmt(a*b*c/1000,1)} л\nРабочий (~88%): ${fmt(a*b*c/1000*0.88,1)} л` },
    { id:"screen_ppi", name:"PPI монитора", desc:"плотность пикселей", formula:"PPI = √(W²+H²) / diag", fields:[["Ширина px",2560],["Высота px",1440],["Диагональ (″)",27]], calc:(w,h,d)=>`PPI: ${fmt(Math.hypot(w,h)/d,1)}\nШаг точки: ${fmt(25.4/(Math.hypot(w,h)/d),3)} мм` },
    { id:"tv_dist", name:"Расстояние до ТВ", desc:"оптимальная посадка", formula:"D ≈ diag × 1.5–2.2", fields:[["Диагональ (″)",55]], calc:d=>`4K (1.5×): ${fmt(d*0.0254*1.5,2)} м\nFullHD (2.2×): ${fmt(d*0.0254*2.2,2)} м` },
    { id:"aspect_wh", name:"Пропорция экрана", desc:"подогнать высоту", formula:"H₂ = W₂ · H₁ / W₁", fields:[["Исх. W₁",16],["Исх. H₁",9],["Нужн. W₂",1920]], calc:(w1,h1,w2)=>`Высота H₂: ${fmt(w2*h1/w1,1)} px` },
    { id:"cook_scale", name:"Масштаб рецепта", desc:"пересчёт порций", formula:"x = кол-во · (новые/исх.)", fields:[["Исх. порций",4],["Нужно порций",6],["Граммы ингредиента",250]], calc:(a,b,g)=>`Нужно: ${fmt(g*b/a,1)} г (коэфф. ${fmt(b/a,2)}×)` },
    { id:"pizza_cmp", name:"Сравнение пицц", desc:"выгоднее 1 большая или 2 малых?", formula:"S/цена = πr² / ₽", fields:[["d₁ (см)",30],["Цена₁ (₽)",600],["d₂ (см)",40],["Цена₂ (₽)",900]], calc:(d1,p1,d2,p2)=>{ const s1=PI*(d1/2)**2, s2=PI*(d2/2)**2; return `Пицца 1: ${fmt(s1,0)} см² (${fmt(p1/s1,2)} ₽/см²)\nПицца 2: ${fmt(s2,0)} см² (${fmt(p2/s2,2)} ₽/см²)\nВыгоднее: ${(p1/s1)<(p2/s2)?"Пицца 1":"Пицца 2"}!`; } },
    { id:"coffee_rat", name:"Пропорция кофе", desc:"воронка / френч-пресс", formula:"вода = кофе × ratio", fields:[["Кофе (г)",18],["Ratio (1:X)",16]], calc:(c,r)=>`Нужно воды: ${fmt(c*r,0)} мл` }
  ];

  SPECS.forEach(makeCalcApp);
})();
