/* ============================================================================
   os/apps_videogen.js — App #104: Видео-Генератор (Instabox)
   Embeds https://3000-agricreggysn6ms2wes3iy7ize.instabox.tech inside the OS
   with reload, copy link, and direct open-in-new-tab controls.
   ============================================================================ */
(function () {
  const OS = window.NYOS;
  const URL_MAIN = "https://3000-agricreggysn6ms2wes3iy7ize.instabox.tech";

  OS.regApp({
    id: "videogen",
    name: "Видео-Генератор",
    icon: "videogen",
    category: "Творчество",
    desc: "Встроенный генератор видео — открывается прямо в окне или в новой вкладке!",
    w: 820,
    h: 580,
    render(body) {
      body.innerHTML = `
        <div class="app-toolbar" style="gap:6px">
          <input id="vgUrl" class="px-input" value="${OS.esc(URL_MAIN)}" readonly style="font-size:12px" />
          <button type="button" class="px-btn" id="vgReload" title="Перезагрузить">↻ Обновить</button>
          <button type="button" class="px-btn" id="vgCopy" title="Скопировать ссылку">Копировать</button>
          <a id="vgOpen" class="px-btn accent" href="${OS.esc(URL_MAIN)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">↗ Новая вкладка</a>
        </div>
        <div style="position:relative;flex:1;background:#0a0f22;display:flex;flex-direction:column;min-height:300px">
          <iframe id="vgFrame" src="${OS.esc(URL_MAIN)}" title="Видео-Генератор"
            style="width:100%;height:100%;flex:1;border:none;background:#0a0f22"
            allow="clipboard-read; clipboard-write; autoplay; fullscreen"></iframe>
          <div style="padding:5px 10px;background:#0e152b;border-top:2px solid var(--shadow-px);font-size:11px;color:var(--txt-dim)">
            Если встроенное окно не грузится или песочница уснула — нажми <b>«↗ Новая вкладка»</b>.
          </div>
        </div>
      `;

      const frame = body.querySelector("#vgFrame");
      body.querySelector("#vgReload").onclick = () => {
        frame.src = URL_MAIN + (URL_MAIN.includes("?") ? "&" : "?") + "t=" + Date.now();
        OS.toast("Видео-Генератор", "Страница обновлена", "ok");
      };
      body.querySelector("#vgCopy").onclick = () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(URL_MAIN).catch(() => {});
        }
        OS.toast("Ссылка скопирована!", URL_MAIN, "ok");
      };
    }
  });
})();
