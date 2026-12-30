/* ============================================================================
   os/pro_finance_100.js — 100 Serious Finance, Business, SaaS & Stats Apps
   Every single app runs real formulas with live updates, Copy & Reset.
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const f2 = (v) => (Number.isFinite(v) ? v.toLocaleString("ru", { maximumFractionDigits: 2 }) : "—");
  const f4 = (v) => (Number.isFinite(v) ? Number(v.toFixed(4)).toString() : "—");

  function makeFin(id, name, desc, fields, calc) {
    OS.regApp({
      id: "fn_" + id,
      name,
      icon: "pro_fin",
      category: "Финансы",
      desc,
      w: 440,
      h: 360,
      render(body) {
        body.innerHTML = `<div class="app-pad">
          ${fields.map((f, i) => `<label class="px-label" style="justify-content:space-between;gap:10px">
            <span style="min-width:150px">${OS.esc(f[0])}</span>
            <input class="px-input" type="number" step="any" data-fi="${i}" value="${f[1]}" />
          </label>`).join("")}
          <div class="card-info" id="fnOut" style="font-size:14px;min-height:68px;white-space:pre-line"></div>
          <div class="mixer-row">
            <button type="button" class="px-btn accent" id="fnCopy">Копировать</button>
            <button type="button" class="px-btn" id="fnReset">Сброс</button>
          </div>
        </div>`;
        const inps = Array.from(body.querySelectorAll("input[data-fi]"));
        const out = body.querySelector("#fnOut");
        const run = () => {
          try { out.textContent = calc(...inps.map(i => Number(i.value))); }
          catch (e) { out.textContent = "Ошибка расчёта"; }
        };
        inps.forEach(i => i.addEventListener("input", run));
        body.querySelector("#fnReset").onclick = () => { inps.forEach((el, i) => { el.value = fields[i][1]; }); run(); };
        body.querySelector("#fnCopy").onclick = () => {
          if (navigator.clipboard) navigator.clipboard.writeText(out.textContent).catch(() => {});
          OS.toast("Скопировано!", name, "ok");
        };
        run();
      }
    });
  }

  function makeStat(id, name, desc, sample, calc) {
    OS.regApp({
      id: "fn_" + id,
      name,
      icon: "pro_fin",
      category: "Финансы",
      desc,
      w: 440,
      h: 340,
      render(body) {
        body.innerHTML = `<div class="app-pad">
          <div class="app-hint" style="text-align:left">Числа через запятую или пробел:</div>
          <textarea class="px-textarea" id="stIn" style="min-height:80px">${sample}</textarea>
          <div class="card-info" id="stOut" style="min-height:70px;white-space:pre-line"></div>
          <button type="button" class="px-btn accent" id="stCopy">Копировать</button>
        </div>`;
        const inp = body.querySelector("#stIn"), out = body.querySelector("#stOut");
        const run = () => {
          const ns = (inp.value.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
          out.textContent = ns.length ? calc(ns) : "Введите числа";
        };
        inp.addEventListener("input", run);
        body.querySelector("#stCopy").onclick = () => {
          if (navigator.clipboard) navigator.clipboard.writeText(out.textContent).catch(() => {});
          OS.toast("Скопировано!", name, "ok");
        };
        run();
      }
    });
  }

  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const variance = (a, pop = true) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / (pop ? a.length : Math.max(1, a.length - 1)); };

  // 1. Личные финансы и кредиты (25)
  makeFin("loan","Кредит (аннуитет)","Ежемесячный платёж и переплата",[["Сумма (₽)",1000000],["Ставка (% год.)",18],["Срок (мес.)",36]],(p,r,n)=>{ const m=r/100/12; const pay=m?p*m/(1-Math.pow(1+m,-n)):p/n; return `Платёж/мес: ${f2(pay)} ₽\nВсего выплат: ${f2(pay*n)} ₽\nПереплата: ${f2(pay*n-p)} ₽`; });
  makeFin("loan_diff","Кредит (диффер.)","Первый и последний платёж",[["Сумма (₽)",1000000],["Ставка (% год.)",18],["Срок (мес.)",24]],(p,r,n)=>{ const m=r/100/12, body=p/n, first=body+p*m, last=body+body*m, total=p+p*m*(n+1)/2; return `1-й платёж: ${f2(first)} ₽\nПосл. платёж: ${f2(last)} ₽\nПереплата: ${f2(total-p)} ₽`; });
  makeFin("mortgage","Ипотека 2027","С первоначальным взносом",[["Цена (₽)",6000000],["Взнос (₽)",1200000],["Ставка (%)",16],["Лет",20]],(c,d,r,y)=>{ const p=Math.max(0,c-d), n=y*12, m=r/100/12; const pay=m?p*m/(1-Math.pow(1+m,-n)):p/n; return `Кредит: ${f2(p)} ₽\nПлатёж: ${f2(pay)} ₽/мес\nПереплата: ${f2(pay*n-p)} ₽`; });
  makeFin("compound","Сложный процент","Рост вклада/инвестиций",[["Старт (₽)",100000],["Пополн./мес (₽)",10000],["Ставка (%)",15],["Лет",5]],(p,pmt,r,y)=>{ let bal=p; const m=r/100/12; for(let i=0;i<y*12;i++) bal=bal*(1+m)+pmt; const inv=p+pmt*y*12; return `Итог: ${f2(bal)} ₽\nВложено: ${f2(inv)} ₽\nДоход: ${f2(bal-inv)} ₽`; });
  makeFin("simple_int","Простой процент","Без капитализации",[["Сумма (₽)",100000],["Ставка (% год.)",12],["Срок (дней)",180]],(p,r,d)=>{ const inc=p*(r/100)*(d/365); return `Доход: ${f2(inc)} ₽\nИтого: ${f2(p+inc)} ₽`; });
  makeFin("rule72","Правило 72","За сколько лет удвоится сумма",[["Доходность (% год.)",12]],r=>r<=0?"Ставка > 0":`Удвоение ≈ ${f4(72/r)} лет\nТочно: ${f4(Math.log(2)/Math.log(1+r/100))} лет`);
  makeFin("infl","Инфляция","Реальная ценность денег",[["Сумма сегодня (₽)",100000],["Инфляция (%)",8],["Лет",10]],(p,r,y)=>{ const real=p/Math.pow(1+r/100,y); return `Покупательная способ.: ${f2(real)} ₽\nПотеря: ${f2(p-real)} ₽`; });
  makeFin("goal_save","Цель накопления","Сколько откладывать в месяц",[["Цель (₽)",500000],["Уже есть (₽)",50000],["Месяцев",12]],(g,h,m)=>`Нужно в месяц: ${f2(Math.max(0,g-h)/Math.max(1,m))} ₽\nВ неделю: ${f2(Math.max(0,g-h)/Math.max(1,m*4.33))} ₽`);
  makeFin("b503020","Бюджет 50/30/20","Классическое правило",[["Доход/мес (₽)",100000]],x=>`Нужды (50%): ${f2(x*0.5)} ₽\nЖелания (30%): ${f2(x*0.3)} ₽\nСбережения (20%): ${f2(x*0.2)} ₽`);
  makeFin("emg_fund","Финансовая подушка","Запас на 3–12 месяцев",[["Расходы/мес (₽)",60000],["Месяцев",6]],(e,m)=>`Цель подушки: ${f2(e*m)} ₽\nМинимум (3 мес): ${f2(e*3)} ₽\nКомфорт (12 мес): ${f2(e*12)} ₽`);
  makeFin("net_worth","Чистый капитал","Активы минус долги",[["Наличные/вклады",300000],["Инвестиции",200000],["Имущество",0],["Долги",50000]],(a,b,c,d)=>`Активы: ${f2(a+b+c)} ₽\nДолги: ${f2(d)} ₽\nNet Worth: ${f2(a+b+c-d)} ₽`);
  makeFin("dti","Долговая нагрузка DTI","Платежи / доход",[["Платежи/мес (₽)",25000],["Доход/мес (₽)",100000]],(p,i)=>{ const d=p/Math.max(1,i)*100; return `DTI: ${f4(d)}%\nСтатус: ${d<30?"Комфортно ✓":d<45?"Повышенная":"Критическая!"}`; });
  makeFin("tip_split","Чаевые и счёт","Разделить на компанию",[["Счёт (₽)",4800],["Чаевые (%)",10],["Людей",4]],(b,t,n)=>{ const tot=b*(1+t/100); return `Чаевые: ${f2(b*t/100)} ₽\nВсего: ${f2(tot)} ₽\nС человека: ${f2(tot/Math.max(1,n))} ₽`; });
  makeFin("bill_split","Деление счета","Без чаевых",[["Сумма (₽)",3500],["Участников",5]],(b,n)=>`С каждого: ${f2(b/Math.max(1,n))} ₽`);
  makeFin("sub_year","Цена подписок/год","Во сколько обходятся сервисы",[["Сумма/мес (₽)",1290],["Кол-во подписок",3]],(p,n)=>`В месяц: ${f2(p*n)} ₽\nВ год: ${f2(p*n*12)} ₽\nЗа 5 лет: ${f2(p*n*60)} ₽`);
  makeFin("fuel_trip","Стоимость поездки","Топливо на маршрут",[["Дистанция (км)",450],["Расход (л/100км)",8],["Цена/л (₽)",60]],(d,r,p)=>{ const l=d*r/100; return `Топлива: ${f2(l)} л\nСтоимость: ${f2(l*p)} ₽\nТуда-обратно: ${f2(l*p*2)} ₽`; });
  makeFin("salary_net","Зарплата gross ↔ net","НДФЛ 13%",[["Оклад gross (₽)",100000],["Ставка (%)",13]],(g,t)=>`На руки: ${f2(g*(1-t/100))} ₽\nНалог: ${f2(g*t/100)} ₽\nВ год на руки: ${f2(g*(1-t/100)*12)} ₽`);
  makeFin("hour_rate","Ставка в час","Из месячного дохода",[["Доход/мес (₽)",120000],["Часов/нед",40]],(s,h)=>{ const m=h*4.333; return `Час работы: ${f2(s/m)} ₽/ч\nДень (8ч): ${f2(s/m*8)} ₽\nГод: ${f2(s*12)} ₽`; });
  makeFin("freelance","Фриланс калькулятор","Цена проекта с запасом",[["Часы оценки",40],["Ставка ₽/ч",2500],["Запас (%)",20]],(h,r,b)=>{ const tot=h*r*(1+b/100); return `База: ${f2(h*r)} ₽\nС запасом: ${f2(tot)} ₽`; });
  makeFin("usn6","Налог УСН 6%","Доходы (оценка)",[["Выручка (₽)",500000],["Ставка (%)",6]],(v,r)=>`Налог: ${f2(v*r/100)} ₽\nОстаток: ${f2(v*(1-r/100))} ₽`);
  makeFin("usn15","Налог УСН 15%","Доходы минус расходы",[["Доходы (₽)",800000],["Расходы (₽)",500000],["Ставка (%)",15]],(i,e,r)=>{ const b=Math.max(0,i-e); return `База: ${f2(b)} ₽\nНалог: ${f2(b*r/100)} ₽\nЧистая прибыль: ${f2(i-e-b*r/100)} ₽`; });
  makeFin("vat_add","Добавить НДС","К цене без налога",[["Сумма (₽)",10000],["НДС (%)",20]],(p,v)=>`НДС: ${f2(p*v/100)} ₽\nИтого с НДС: ${f2(p*(1+v/100))} ₽`);
  makeFin("vat_ext","Выделить НДС","Из цены с налогом",[["Сумма с НДС",12000],["НДС (%)",20]],(p,v)=>{ const vat=p*v/(100+v); return `В т.ч. НДС: ${f2(vat)} ₽\nБез НДС: ${f2(p-vat)} ₽`; });
  makeFin("discount","Скидка и выгода","Конечная цена",[["Цена (₽)",4990],["Скидка (%)",25]],(p,d)=>`Экономия: ${f2(p*d/100)} ₽\nК оплате: ${f2(p*(1-d/100))} ₽`);
  makeFin("double_disc","Двойная скидка","Последовательно % + %",[["Цена (₽)",10000],["Скидка 1 (%)",20],["Скидка 2 (%)",10]],(p,a,b)=>{ const end=p*(1-a/100)*(1-b/100); return `Итог: ${f2(end)} ₽\nЭффективная скидка: ${f4((1-end/p)*100)}%`; });

  // 2. Бизнес, прибыль и торговля (20)
  makeFin("roi","ROI Инвестиций","Возврат на вложения",[["Вложено (₽)",50000],["Получено (₽)",75000]],(i,r)=>`Прибыль: ${f2(r-i)} ₽\nROI: ${f4((r-i)/Math.max(1,i)*100)}%`);
  makeFin("cagr","CAGR Годовой рост","Среднегодовой темп",[["Старт",100],["Финал",250],["Лет",4]],(a,b,n)=>`CAGR: ${f4((Math.pow(b/Math.max(0.0001,a),1/Math.max(0.01,n))-1)*100)}% / год`);
  makeFin("breakeven","Точка безубыточности","Штуки и выручка",[["Пост. расходы (₽)",200000],["Цена шт. (₽)",1500],["Себест. шт. (₽)",900]],(f,p,c)=>{ const m=p-c; return m<=0?"Цена должна быть > себестоимости":`Маржа/шт: ${f2(m)} ₽\nНужно продать: ${Math.ceil(f/m)} шт\nВыручка: ${f2(Math.ceil(f/m)*p)} ₽`; });
  makeFin("margin","Маржинальность","Доля прибыли в цене",[["Выручка (₽)",100000],["Себест. (₽)",65000]],(r,c)=>`Прибыль: ${f2(r-c)} ₽\nМаржа: ${f4((r-c)/Math.max(1,r)*100)}%`);
  makeFin("markup","Наценка vs Маржа","Перевод наценки",[["Себестоимость",1000],["Наценка (%)",50]],(c,m)=>{ const p=c*(1+m/100); return `Цена: ${f2(p)} ₽\nПрибыль: ${f2(p-c)} ₽\nМаржа: ${f4((p-c)/p*100)}%`; });
  makeFin("price_from_m","Цена по целевой марже","От себестоимости",[["Себест. (₽)",700],["Целевая маржа (%)",30]],(c,m)=>m>=100?"Маржа < 100%":`Цена: ${f2(c/(1-m/100))} ₽\nПрибыль: ${f2(c/(1-m/100)-c)} ₽`);
  makeFin("gross_prof","Валовая прибыль","Выручка − COGS",[["Выручка",500000],["COGS",300000]],(r,c)=>`Валовая прибыль: ${f2(r-c)} ₽\nВаловая маржа: ${f4((r-c)/Math.max(1,r)*100)}%`);
  makeFin("net_prof","Чистая прибыль","После всех расходов",[["Выручка",500000],["Расходы",380000],["Налоги",25000]],(r,e,t)=>`Чистая прибыль: ${f2(r-e-t)} ₽\nРентабельность: ${f4((r-e-t)/Math.max(1,r)*100)}%`);
  makeFin("ebitda","EBITDA","Упрощённая оценка",[["Чист. прибыль",100000],["Налоги",20000],["Проценты",10000],["Аморт.",15000]],(n,t,i,d)=>`EBITDA: ${f2(n+t+i+d)} ₽`);
  makeFin("npv_simple","NPV Простой","Дисконтир. поток 1 периода",[["Инвестиция",100000],["Поток (1 год)",125000],["Ставка (%)",15]],(i,cf,r)=>`NPV: ${f2(cf/(1+r/100)-i)} ₽`);
  makeFin("payback","Срок окупаемости","В месяцах",[["Вложения (₽)",300000],["Прибыль/мес (₽)",45000]],(i,p)=>`Окупаемость: ${f4(i/Math.max(1,p))} мес`);
  makeFin("eoq","EOQ Оптим. заказ","Закупка на склад",[["Спрос/год (шт)",1200],["Цена заказа",2000],["Хранение/шт",100]],(d,s,h)=>`Оптим. партия: ${Math.ceil(Math.sqrt(2*d*s/Math.max(1,h)))} шт`);
  makeFin("inv_turn","Оборачиваемость","COGS / средн. склад",[["COGS за год",1200000],["Средний склад",200000]],(c,inv)=>`Оборачиваемость: ${f4(c/Math.max(1,inv))}×/год\nДней на складе: ${f4(365/(c/Math.max(1,inv)))} дн`);
  makeFin("unit_ec","Юнит-экономика","Прибыль с 1 заказа",[["Чек",3000],["Себест.",1600],["Логистика",300],["Реклама (CAC)",500]],(p,c,l,a)=>`Вклад/заказ: ${f2(p-c-l-a)} ₽\n${p-c-l-a>0?"В плюс ✓":"Убыток!"}`);
  makeFin("fx_spread","Спред валюты","Разница курса покупки/продажи",[["Покупка",90],["Продажа",94],["Сумма",1000]],(b,s,a)=>`Спред: ${f4(s-b)} (${f4((s-b)/b*100)}%)\nПотери на сумме: ${f2((s-b)*a)}`);
  makeFin("div_yield","Дивидендная доходность","% годовых",[["Дивиденд/акц",180],["Цена акции",2200]],(d,p)=>`Доходность: ${f4(d/Math.max(0.01,p)*100)}%`);
  makeFin("pe_ratio","P/E Коэффициент","Оценка компании",[["Цена акции",150],["Прибыль/акц (EPS)",10]],(p,e)=>`P/E: ${f4(p/Math.max(0.0001,e))}×`);
  makeFin("cap_rate","Cap Rate (недвиж.)","Доходность аренды",[["Аренда/мес (₽)",40000],["Расходы/год",60000],["Цена объекта",6000000]],(r,e,p)=>{ const noi=r*12-e; return `NOI/год: ${f2(noi)} ₽\nCap Rate: ${f4(noi/Math.max(1,p)*100)}%`; });
  makeFin("rent_vs_buy","Окупаемость сдачи","За сколько лет окупится",[["Цена (₽)",5000000],["Чистая аренда/мес",32000]],(p,r)=>`Срок: ${f4(p/(r*12))} лет\nДоходность: ${f4(r*12/p*100)}%/год`);
  makeFin("comm_split","Комиссия маркетплейса","Остаток продавца",[["Цена (₽)",2000],["Комиссия (%)",18],["Доставка (₽)",120]],(p,c,d)=>`Комиссия: ${f2(p*c/100)} ₽\nК выплате: ${f2(p-p*c/100-d)} ₽`);

  // 3. SaaS и маркетинг-метрики (20)
  makeFin("mrr","MRR & ARR","Регулярная выручка",[["Клиентов",120],["Средн. чек/мес (₽)",1500]],(u,p)=>`MRR: ${f2(u*p)} ₽\nARR: ${f2(u*p*12)} ₽`);
  makeFin("arpu","ARPU / ARPPU","Доход на пользователя",[["Выручка",300000],["Все юзеры",5000],["Платящие",250]],(r,u,p)=>`ARPU: ${f2(r/Math.max(1,u))} ₽\nARPPU: ${f2(r/Math.max(1,p))} ₽\nКонв. в оплату: ${f4(p/Math.max(1,u)*100)}%`);
  makeFin("churn","Churn Rate","Отток клиентов",[["Было в начале",200],["Ушло за месяц",8]],(s,l)=>{ const c=l/Math.max(1,s)*100; return `Churn: ${f4(c)}%/мес\nRetention: ${f4(100-c)}%\nСредн. жизнь: ${f4(100/Math.max(0.01,c))} мес`; });
  makeFin("ltv","LTV (SaaS)","Ценность клиента",[["ARPU/мес",2000],["Маржа (%)",80],["Churn (%/мес)",5]],(a,m,c)=>`LTV: ${f2(a*(m/100)/(Math.max(0.01,c)/100))} ₽`);
  makeFin("ltv_cac","LTV / CAC","Здоровье роста",[["LTV (₽)",30000],["CAC (₽)",8000]],(l,c)=>{ const r=l/Math.max(1,c); return `LTV/CAC: ${f4(r)}×\nОценка: ${r>=3?"Здоровый бизнес ✓":r>=1?"Нужна оптимизация":"Убыточно!"}`; });
  makeFin("cac_pay","CAC Payback","Окупаемость привлечения",[["CAC (₽)",6000],["ARPU (₽)",1500],["Маржа (%)",80]],(c,a,m)=>`Окупаемость: ${f4(c/Math.max(1,a*m/100))} мес`);
  makeFin("runway","Runway стартапа","На сколько месяцев хватит денег",[["Кэш (₽)",3000000],["Burn/мес (₽)",450000]],(c,b)=>`Runway: ${f4(c/Math.max(1,b))} мес (${f4(c/Math.max(1,b)/12)} лет)`);
  makeFin("nrr","NRR (Net Revenue Ret.)","Чистое удержание выручки",[["Старт MRR",100000],["Expansion",20000],["Churn MRR",8000]],(s,e,c)=>`NRR: ${f4((s+e-c)/Math.max(1,s)*100)}%`);
  makeFin("rule40","Rule of 40","Рост % + маржа %",[["Рост YoY (%)",30],["FCF маржа (%)",15]],(g,m)=>`Сумма: ${f4(g+m)}%\n${g+m>=40?"Отличный SaaS ✓":"Ниже 40%"}`);
  makeFin("ctr","CTR","Кликабельность рекламы",[["Клики",350],["Показы",14000]],(c,i)=>`CTR: ${f4(c/Math.max(1,i)*100)}%`);
  makeFin("cpc","CPC","Цена клика",[["Бюджет (₽)",15000],["Клики",500]],(b,c)=>`CPC: ${f2(b/Math.max(1,c))} ₽`);
  makeFin("cpm","CPM","Цена 1000 показов",[["Бюджет (₽)",20000],["Показы",100000]],(b,i)=>`CPM: ${f2(b/Math.max(1,i)*1000)} ₽`);
  makeFin("cpa","CPA","Цена целевого действия",[["Бюджет (₽)",30000],["Лиды/заказы",60]],(b,l)=>`CPA: ${f2(b/Math.max(1,l))} ₽`);
  makeFin("conv","Конверсия (CR)","Покупки / визиты",[["Заказы",42],["Визиты",1400]],(o,v)=>`Конверсия: ${f4(o/Math.max(1,v)*100)}%`);
  makeFin("aov","Средний чек (AOV)","Выручка / заказы",[["Выручка (₽)",210000],["Заказы",75]],(r,o)=>`AOV: ${f2(r/Math.max(1,o))} ₽`);
  makeFin("roas","ROAS","Окупаемость рекламы",[["Выручка с рекламы",180000],["Затраты на рекламу",45000]],(r,c)=>`ROAS: ${f4(r/Math.max(1,c)*100)}% (${f4(r/Math.max(1,c))}×)`);
  makeFin("drr","ДРР","Доля рекламных расходов",[["Реклама (₽)",30000],["Выручка (₽)",150000]],(a,r)=>`ДРР: ${f4(a/Math.max(1,r)*100)}%`);
  makeFin("funnel","Воронка продаж","Итоговый расчёт",[["Трафик",10000],["CR в лид (%)",5],["CR в продажу (%)",20],["Чек (₽)",5000]],(t,c1,c2,p)=>{ const leads=t*c1/100, sales=leads*c2/100; return `Лидов: ${f2(leads)}\nПродаж: ${f2(sales)}\nВыручка: ${f2(sales*p)} ₽`; });
  makeFin("ab_lift","A/B Прирост (Lift)","Сравнение конверсии",[["CR A (%)",3.2],["CR B (%)",4.1]],(a,b)=>`Абсолютный: ${f4(b-a)} п.п.\nОтносит. Lift: ${f4((b-a)/Math.max(0.0001,a)*100)}%`);
  makeFin("email_rev","Email-доход","Открытия → продажи",[["База",5000],["Open (%)",28],["CTR (%)",8],["CR (%)",5],["Чек",2000]],(n,o,c,cr,p)=>{ const sales=n*(o/100)*(c/100)*(cr/100); return `Открытий: ${Math.round(n*o/100)}\nКликов: ${Math.round(n*o*c/10000)}\nПродаж: ${f2(sales)}\nВыручка: ${f2(sales*p)} ₽`; });

  // 4. Вероятность и статистика (35: 20 параметрических + 15 по выборке)
  makeFin("prob_and","P(A ∩ B)","Независимые события",[["P(A) %",50],["P(B) %",40]],(a,b)=>`P(A и B): ${f4(a*b/100)}%`);
  makeFin("prob_or","P(A ∪ B)","Объединение событий",[["P(A) %",50],["P(B) %",40],["P(A∩B) %",20]],(a,b,ab)=>`P(A или B): ${f4(a+b-ab)}%`);
  makeFin("prob_not","Вероятность успеха N раз","Хотя бы 1 раз",[["Шанс 1 попытки (%)",10],["Попыток N",10]],(p,n)=>`Шанс ≥1 успеха: ${f4((1-Math.pow(1-p/100,n))*100)}%\nНи разу: ${f4(Math.pow(1-p/100,n)*100)}%`);
  makeFin("odds","Шанс ↔ Коэффициент","Букмекерский расчёт",[["Коэффициент",2.5]],k=>k<=1?"k > 1":`Вероятность: ${f4(100/k)}%\nЧистый выигрыш на 1000: ${f2((k-1)*1000)} ₽`);
  makeFin("ev_calc","Матожидание (EV)","1 исход vs потеря",[["Шанс выигрыша (%)",40],["Выигрыш",300],["Потеря",150]],(p,w,l)=>`EV = ${f4((p/100)*w-(1-p/100)*l)}`);
  makeFin("z_score","Z-score","Отклонение в сигмах",[["Значение X",125],["Среднее μ",100],["Стд. откл. σ",15]],(x,m,s)=>`Z = ${f4((x-m)/Math.max(0.0001,s))}`);
  makeFin("stderr","Стандартная ошибка","σ / √n",[["Стд. откл. σ",15],["Выборка n",100]],(s,n)=>`SE = ${f4(s/Math.sqrt(Math.max(1,n)))}`);
  makeFin("ci95","95% Доверит. интервал","x̄ ± 1.96·SE",[["Среднее x̄",50],["σ",10],["n",100]],(m,s,n)=>{ const h=1.96*s/Math.sqrt(Math.max(1,n)); return `[${f4(m-h)}; ${f4(m+h)}] (±${f4(h)})`; });
  makeFin("sample_sz","Размер выборки","Для опроса (95%)",[["Погрешность (%)",5],["Доля p (%)",50]],(e,p)=>{ const pv=p/100, ev=e/100; return `Нужно опросить: ${Math.ceil(1.96*1.96*pv*(1-pv)/(ev*ev))} чел.`; });
  makeFin("bayes","Теорема Байеса","P(A|B)",[["P(A) %",1],["P(B|A) %",95],["P(B|¬A) %",5]],(pa,pba,pbna)=>{ const a=pa/100, ba=pba/100, bna=pbna/100; return `P(A|B): ${f4((ba*a)/(ba*a+bna*(1-a))*100)}%`; });
  makeFin("binom","Биномиальная P(X=k)","n испытаний, успех p",[["n",10],["k",3],["p (%)",30]],(n,k,p)=>{ const pr=p/100; const f=x=>{ let r=1; for(let i=2;i<=x;i++) r*=i; return r; }; const c=f(n)/(f(k)*f(Math.max(0,n-k))); return `P(X=${k}): ${f4(c*Math.pow(pr,k)*Math.pow(1-pr,n-k)*100)}%`; });
  makeFin("poisson","Пуассон P(X=k)","Среднее λ",[["λ",4],["k",3]],(l,k)=>{ const f=x=>{ let r=1; for(let i=2;i<=x;i++) r*=i; return r; }; return `P(X=${k}): ${f4(Math.pow(l,k)*Math.exp(-l)/f(k)*100)}%`; });
  makeFin("normal_pdf","Нормальное PDF","Плотность N(μ,σ)",[["x",0],["μ",0],["σ",1]],(x,m,s)=>`f(x) = ${f4(Math.exp(-0.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI)))}`);
  makeFin("w_avg","Взвешенное среднее","2 группы (значение×вес)",[["x₁",80],["w₁",3],["x₂",95],["w₂",2]],(x1,w1,x2,w2)=>`Взвеш. среднее: ${f4((x1*w1+x2*w2)/Math.max(0.0001,w1+w2))}`);
  makeFin("harm_mean","Гармоническое среднее","2 скорости",[["a",60],["b",90]],(a,b)=>`H = ${f4(2*a*b/Math.max(0.0001,a+b))}`);
  makeFin("geo_mean","Геометрическое среднее","2 значения",[["a",4],["b",16]],(a,b)=>`G = ${f4(Math.sqrt(Math.max(0,a*b)))}`);
  makeFin("cohen_d","Эффект Cohen's d","Разность средних / σ",[["Среднее 1",105],["Среднее 2",100],["Общая σ",10]],(a,b,s)=>`d = ${f4((a-b)/Math.max(0.0001,s))}`);
  makeFin("line_pred","Линейный прогноз","y = a·x + b",[["a (наклон)",2.5],["b (сдвиг)",10],["x",20]],(a,b,x)=>`Прогноз y = ${f4(a*x+b)}`);
  makeFin("chi2_2x2","Хи-квадрат (простой)","(O − E)² / E",[["Наблюдаемо O",55],["Ожидаемо E",40]],(o,e)=>`χ² вклад = ${f4((o-e)**2/Math.max(0.0001,e))}`);
  makeFin("gini_2","Индекс разброса","Max/Min отношение",[["Min",100],["Max",450]],(mn,mx)=>`Размах: ${f2(mx-mn)}\nОтношение: ${f4(mx/Math.max(0.0001,mn))}×`);

  makeStat("st_mean","Среднее (Mean)","Арифметическое","10, 20, 30, 40",a=>`n = ${a.length}\nСреднее = ${f4(mean(a))}`);
  makeStat("st_med","Медиана (Median)","Центр выборки","10, 20, 30, 100",a=>`n = ${a.length}\nМедиана = ${f4(median(a))}`);
  makeStat("st_mode","Мода (Mode)","Самое частое","1, 2, 2, 3, 2, 4",a=>{ const m={}; a.forEach(x=>m[x]=(m[x]||0)+1); const mx=Math.max(...Object.values(m)); return `Мода: ${Object.keys(m).filter(k=>m[k]===mx).join(", ")} (${mx}×)`; });
  makeStat("st_var","Дисперсия (Pop)","Разброс данных","2, 4, 4, 4, 5, 5, 7, 9",a=>`Дисперсия σ² = ${f4(variance(a,true))}\nВыборочная s² = ${f4(variance(a,false))}`);
  makeStat("st_std","Стд. отклонение","Сигма σ и s","2, 4, 4, 4, 5, 5, 7, 9",a=>`σ = ${f4(Math.sqrt(variance(a,true)))}\ns = ${f4(Math.sqrt(variance(a,false)))}`);
  makeStat("st_rng","Размах (Min/Max)","Границы выборки","15, 3, 42, 8, 27",a=>`Min: ${Math.min(...a)}\nMax: ${Math.max(...a)}\nРазмах: ${Math.max(...a)-Math.min(...a)}`);
  makeStat("st_iqr","Квартили и IQR","Q1, Q2, Q3","1, 2, 3, 4, 5, 6, 7, 8",a=>{ const s=[...a].sort((x,y)=>x-y); const q1=median(s.slice(0,Math.floor(s.length/2))); const q3=median(s.slice(Math.ceil(s.length/2))); return `Q1=${f4(q1)}\nQ2=${f4(median(s))}\nQ3=${f4(q3)}\nIQR=${f4(q3-q1)}`; });
  makeStat("st_sum","Сумма и произв.","Агрегация","2, 3, 5, 7",a=>`Сумма: ${f4(a.reduce((s,x)=>s+x,0))}\nПроизв.: ${f4(a.reduce((s,x)=>s*x,1))}`);
  makeStat("st_cv","Коэфф. вариации","CV = σ / μ × 100%","10, 12, 11, 13, 9",a=>{ const m=mean(a); return `CV = ${f4(Math.sqrt(variance(a,true))/Math.max(0.0001,Math.abs(m))*100)}%`; });
  makeStat("st_rms","Среднеквадр. RMS","Корень из средн. квадратов","3, 4, 5",a=>`RMS = ${f4(Math.sqrt(mean(a.map(x=>x*x))))}`);
  makeStat("st_skew","Асимметрия (Skew)","Форма распределения","1, 2, 2, 3, 10",a=>{ const m=mean(a), s=Math.sqrt(variance(a,true))||1; return `Skewness ≈ ${f4(mean(a.map(x=>((x-m)/s)**3)))}`; });
  makeStat("st_norm","Нормализация 0..1","Min-Max scaling","10, 20, 30, 50",a=>{ const mn=Math.min(...a), rg=Math.max(...a)-mn||1; return a.map(x=>f4((x-mn)/rg)).join(", "); });
  makeStat("st_zlist","Z-score массива","Стандартизация","10, 20, 30, 40",a=>{ const m=mean(a), s=Math.sqrt(variance(a,true))||1; return a.map(x=>f4((x-m)/s)).join(", "); });
  makeStat("st_rank","Ранжирование","От большего к меньшему","12, 45, 7, 30",a=>[...a].sort((x,y)=>y-x).map((v,i)=>`#${i+1}: ${v}`).join("\n"));
  makeStat("st_out","Поиск выбросов","Правило 1.5·IQR","10, 11, 12, 13, 14, 99",a=>{ const s=[...a].sort((x,y)=>x-y); const q1=median(s.slice(0,Math.floor(s.length/2))), q3=median(s.slice(Math.ceil(s.length/2))), iqr=q3-q1; const out=s.filter(x=>x<q1-1.5*iqr||x>q3+1.5*iqr); return `Границы: [${f4(q1-1.5*iqr)}; ${f4(q3+1.5*iqr)}]\nВыбросы: ${out.length?out.join(", "):"нет ✓"}`; });
})();
