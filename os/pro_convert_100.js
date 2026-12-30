/* ============================================================================
   os/pro_convert_100.js — 100 Serious Bidirectional Unit & Scale Converters
   Every single app converts live A ↔ B with Swap button & Copy!
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const fmt = (v) => (Number.isFinite(v) ? Number(v.toPrecision(7)).toString() : "—");

  function makeConv(id, name, aUnit, bUnit, toB, toA, defA = 1, desc = "") {
    OS.regApp({
      id: "cv_" + id,
      name,
      icon: "pro_conv",
      category: "Конвертеры",
      desc: desc || `${aUnit} ↔ ${bUnit}`,
      w: 420,
      h: 270,
      render(body) {
        body.innerHTML = `<div class="app-pad">
          <label class="px-label" style="justify-content:space-between">
            <span style="min-width:110px"><b>${OS.esc(aUnit)}</b></span>
            <input class="px-input" type="number" step="any" id="cvA" value="${defA}" />
          </label>
          <div style="text-align:center"><button type="button" class="px-btn" id="cvSwap">⇅ Поменять местами</button></div>
          <label class="px-label" style="justify-content:space-between">
            <span style="min-width:110px"><b>${OS.esc(bUnit)}</b></span>
            <input class="px-input" type="number" step="any" id="cvB" />
          </label>
          <div class="mixer-row">
            <button type="button" class="px-btn accent" id="cvCopy">Копировать пару</button>
          </div>
        </div>`;
        const elA = body.querySelector("#cvA"), elB = body.querySelector("#cvB");
        const syncA = () => { elB.value = fmt(toB(Number(elA.value))); };
        const syncB = () => { elA.value = fmt(toA(Number(elB.value))); };
        elA.addEventListener("input", syncA);
        elB.addEventListener("input", syncB);
        body.querySelector("#cvSwap").onclick = () => {
          const v = elB.value; elA.value = v; syncA();
        };
        body.querySelector("#cvCopy").onclick = () => {
          const txt = `${elA.value} ${aUnit} = ${elB.value} ${bUnit}`;
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          OS.toast("Скопировано!", txt, "ok");
        };
        syncA();
      }
    });
  }

  const lin = (id, name, a, b, factor, def = 1) => makeConv(id, name, a, b, x => x * factor, x => x / factor, def);

  // 1. Длина (16)
  lin("km_mi", "км ↔ мили", "км", "мили", 0.62137119, 10);
  lin("m_ft", "метры ↔ футы", "м", "фт", 3.2808399, 10);
  lin("m_yd", "метры ↔ ярды", "м", "ярд", 1.0936133, 10);
  lin("cm_in", "см ↔ дюймы", "см", "″", 0.39370079, 25.4);
  lin("mm_in", "мм ↔ дюймы", "мм", "″", 0.039370079, 100);
  lin("km_nm", "км ↔ морские мили", "км", "NM", 0.5399568, 100);
  lin("m_cm", "метры ↔ сантиметры", "м", "см", 100, 1.8);
  lin("cm_mm", "см ↔ миллиметры", "см", "мм", 10, 15);
  lin("km_m", "км ↔ метры", "км", "м", 1000, 5);
  lin("mi_ft", "мили ↔ футы", "мили", "фт", 5280, 1);
  lin("ft_in", "футы ↔ дюймы", "фт", "″", 12, 6);
  lin("yd_ft", "ярды ↔ футы", "ярд", "фт", 3, 10);
  lin("um_mm", "мкм ↔ мм", "мкм", "мм", 0.001, 500);
  lin("nm_um", "нм ↔ мкм", "нм", "мкм", 0.001, 550);
  lin("ly_au", "св. годы ↔ а.е.", "св. год", "а.е.", 63241.077, 1);
  lin("pc_ly", "парсеки ↔ св. годы", "пк", "св. год", 3.26156, 1);

  // 2. Масса (12)
  lin("kg_lb", "кг ↔ фунты (lb)", "кг", "lb", 2.20462262, 10);
  lin("g_oz", "граммы ↔ унции (oz)", "г", "oz", 0.03527396, 100);
  lin("kg_g", "кг ↔ граммы", "кг", "г", 1000, 2.5);
  lin("t_kg", "тонны ↔ кг", "т", "кг", 1000, 1.5);
  lin("g_mg", "граммы ↔ мг", "г", "мг", 1000, 1);
  lin("lb_oz", "фунты ↔ унции", "lb", "oz", 16, 1);
  lin("kg_st", "кг ↔ стоуны (st)", "кг", "st", 0.157473, 70);
  lin("t_sh_t", "метрич. т ↔ US т", "т", "short t", 1.102311, 1);
  lin("ct_g", "караты ↔ граммы", "кт", "г", 0.2, 5);
  lin("g_gr", "граммы ↔ граны", "г", "gr", 15.432358, 1);
  lin("ozt_g", "тройская унция ↔ г", "ozt", "г", 31.1034768, 1);
  lin("kg_pood", "кг ↔ пуды", "кг", "пуд", 0.061048, 16.38);

  // 3. Температура (6)
  makeConv("c_f", "°C ↔ °F", "°C", "°F", c => c * 9/5 + 32, f => (f - 32) * 5/9, 0);
  makeConv("c_k", "°C ↔ Кельвин (K)", "°C", "K", c => c + 273.15, k => k - 273.15, 20);
  makeConv("f_k", "°F ↔ Кельвин (K)", "°F", "K", f => (f - 32) * 5/9 + 273.15, k => (k - 273.15) * 9/5 + 32, 68);
  makeConv("c_re", "°C ↔ Реомюр (°Ré)", "°C", "°Ré", c => c * 0.8, r => r * 1.25, 25);
  makeConv("c_ra", "°C ↔ Ранкин (°R)", "°C", "°R", c => (c + 273.15) * 9/5, r => (r - 491.67) * 5/9, 0);
  makeConv("f_ra", "°F ↔ Ранкин (°R)", "°F", "°R", f => f + 459.67, r => r - 459.67, 32);

  // 4. Площадь (8)
  lin("m2_ft2", "м² ↔ кв. футы", "м²", "ft²", 10.76391, 50);
  lin("ha_ac", "гектары ↔ акры", "га", "ac", 2.4710538, 1);
  lin("km2_mi2", "км² ↔ кв. мили", "км²", "mi²", 0.38610216, 10);
  lin("ha_m2", "гектары ↔ м²", "га", "м²", 10000, 1);
  lin("sot_m2", "сотки ↔ м²", "сотка", "м²", 100, 6);
  lin("cm2_in2", "см² ↔ кв. дюймы", "см²", "in²", 0.1550003, 100);
  lin("m2_yd2", "м² ↔ кв. ярды", "м²", "yd²", 1.19599, 10);
  lin("ha_sot", "гектары ↔ сотки", "га", "сотка", 100, 1);

  // 5. Объём и кулинария (12)
  lin("l_gal", "литры ↔ галлоны US", "л", "gal", 0.26417205, 10);
  lin("l_ukgal", "литры ↔ галлоны UK", "л", "gal UK", 0.2199692, 10);
  lin("l_ml", "литры ↔ миллилитры", "л", "мл", 1000, 1.5);
  lin("m3_l", "м³ ↔ литры", "м³", "л", 1000, 1);
  lin("l_floz", "литры ↔ fl oz US", "л", "fl oz", 33.814023, 0.5);
  lin("cup_ml", "стаканы ↔ мл (240)", "стакан", "мл", 240, 2);
  lin("tbsp_ml", "ст. ложки ↔ мл", "ст.л.", "мл", 15, 3);
  lin("tsp_ml", "ч. ложки ↔ мл", "ч.л.", "мл", 5, 2);
  lin("l_pt", "литры ↔ пинты US", "л", "pt", 2.1133764, 1);
  lin("l_qt", "литры ↔ кварты US", "л", "qt", 1.0566882, 1);
  lin("m3_ft3", "м³ ↔ куб. футы", "м³", "ft³", 35.314667, 1);
  lin("bbl_l", "баррели ↔ литры", "bbl", "л", 158.9873, 1);

  // 6. Скорость и расход (8)
  lin("kmh_ms", "км/ч ↔ м/с", "км/ч", "м/с", 1 / 3.6, 100);
  lin("kmh_mph", "км/ч ↔ миль/ч (mph)", "км/ч", "mph", 0.62137119, 100);
  lin("kn_kmh", "узлы ↔ км/ч", "уз", "км/ч", 1.852, 20);
  lin("kn_ms", "узлы ↔ м/с", "уз", "м/с", 0.514444, 10);
  lin("mach_kmh", "Мах ↔ км/ч", "Mach", "км/ч", 1234.8, 1);
  makeConv("l100_mpg", "л/100км ↔ MPG (US)", "л/100км", "MPG", x => x ? 235.214583 / x : 0, y => y ? 235.214583 / y : 0, 8);
  makeConv("pace_kmh", "темп мин/км ↔ км/ч", "мин/км", "км/ч", x => x ? 60 / x : 0, y => y ? 60 / y : 0, 5);
  lin("fts_ms", "фт/с ↔ м/с", "ft/s", "м/с", 0.3048, 10);

  // 7. Время (8)
  lin("h_min", "часы ↔ минуты", "ч", "мин", 60, 2.5);
  lin("min_s", "минуты ↔ секунды", "мин", "с", 60, 5);
  lin("d_h", "дни ↔ часы", "д", "ч", 24, 7);
  lin("wk_d", "недели ↔ дни", "нед", "д", 7, 4);
  lin("yr_d", "годы ↔ дни", "год", "д", 365.25, 1);
  lin("s_ms", "секунды ↔ мс", "с", "мс", 1000, 1.5);
  lin("ms_us", "мс ↔ мкс", "мс", "мкс", 1000, 1);
  lin("yr_h", "годы ↔ часы", "год", "ч", 8766, 1);

  // 8. Данные, сеть и графика (16)
  lin("mb_gb", "МБ ↔ ГБ (1000)", "МБ", "ГБ", 0.001, 2048);
  lin("mib_gib", "МиБ ↔ ГиБ (1024)", "МиБ", "ГиБ", 1 / 1024, 4096);
  lin("gb_tb", "ГБ ↔ ТБ (1000)", "ГБ", "ТБ", 0.001, 1500);
  lin("kb_mb", "КБ ↔ МБ (1000)", "КБ", "МБ", 0.001, 5120);
  lin("b_bit", "байты ↔ биты", "Б", "бит", 8, 64);
  lin("mbps_mbs", "Мбит/с ↔ МБ/с", "Мбит/с", "МБ/с", 0.125, 100);
  lin("gbps_mbps", "Гбит/с ↔ Мбит/с", "Гбит/с", "Мбит/с", 1000, 1);
  lin("px_rem", "px ↔ rem (16px)", "px", "rem", 1 / 16, 24);
  lin("px_pt", "px ↔ pt (96 DPI)", "px", "pt", 0.75, 16);
  lin("in_px", "дюймы ↔ px (96 DPI)", "″", "px", 96, 1);
  lin("cm_px", "см ↔ px (96 DPI)", "см", "px", 37.7952756, 1);
  lin("mm_pt", "мм ↔ pt", "мм", "pt", 2.8346457, 10);
  lin("deg_rad", "градусы ↔ радианы", "°", "rad", Math.PI / 180, 180);
  lin("deg_grad", "градусы ↔ грады", "°", "grad", 10 / 9, 90);
  lin("hz_rpm", "Гц ↔ RPM", "Гц", "RPM", 60, 50);
  lin("ghz_mhz", "ГГц ↔ МГц", "ГГц", "МГц", 1000, 3.6);

  // 9. Энергия, мощность и давление (14)
  lin("kcal_kj", "ккал ↔ кДж", "ккал", "кДж", 4.184, 500);
  lin("kwh_mj", "кВт·ч ↔ МДж", "кВт·ч", "МДж", 3.6, 10);
  lin("j_ev", "Дж ↔ эВ (×10¹⁸)", "Дж", "ЭэВ", 6.241509, 1);
  lin("kw_hp", "кВт ↔ л.с. (метрич.)", "кВт", "л.с.", 1.3596216, 100);
  lin("hp_w", "л.с. ↔ Ватты", "л.с.", "Вт", 735.49875, 150);
  lin("kw_btuh", "кВт ↔ BTU/ч", "кВт", "BTU/ч", 3412.142, 2.5);
  lin("bar_psi", "бар ↔ PSI", "бар", "PSI", 14.503774, 2.2);
  lin("bar_kpa", "бар ↔ кПа", "бар", "кПа", 100, 2.5);
  lin("atm_mmhg", "атм ↔ мм рт. ст.", "атм", "мм рт.ст.", 760, 1);
  lin("atm_bar", "атм ↔ бар", "атм", "бар", 1.01325, 1);
  lin("kpa_mmhg", "кПа ↔ мм рт. ст.", "кПа", "мм рт.ст.", 7.5006168, 101.3);
  lin("mpa_bar", "МПа ↔ бар", "МПа", "бар", 10, 1);
  lin("n_kgf", "ньютоны ↔ кгс", "Н", "кгс", 0.1019716, 100);
  makeConv("db_gain", "дБ ↔ линейный ×", "дБ", "×", x => Math.pow(10, x / 20), y => (y > 0 ? 20 * Math.log10(y) : 0), 6, "Усиление по амплитуде 20·log10");
})();
