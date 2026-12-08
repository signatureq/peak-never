(() => {
  const section = document.getElementById("lookbook");
  const { products, colors, film } = window.PEAK;
  const looks = [
    { type: "jacket", color: "sand", cover: "film-sand-portrait", alt: "Модель сидит в песочной кофте, видны ворот и охристая вставка рукава" },
    { type: "suit", color: "cocoa", cover: "film-cocoa-pocket", alt: "Рука у молнии лаймового кармана на шоколадном анораке" },
    { type: "suit", color: "pine", cover: "film-pine-pair", alt: "Две модели с рюкзаком в хвойных флисовых костюмах" }
  ];

  const playIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 4.7a.8.8 0 0 1 1.2-.7l11 7.3a.8.8 0 0 1 0 1.4l-11 7.3a.8.8 0 0 1-1.2-.7Z"/></svg>';
  const closeIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const caption = (type, color) => products[type].title + ", " + colors[color].title;

  const dialog = document.createElement("dialog");
  dialog.className = "lookbook-player";
  dialog.setAttribute("aria-labelledby", "lookbook-player-title");
  dialog.innerHTML = `
    <div class="lookbook-player-bar">
      <h2 id="lookbook-player-title"></h2>
      <button type="button" class="lookbook-player-close" aria-label="Закрыть видео" autofocus>${closeIcon}</button>
    </div>
    <video class="lookbook-video" controls playsinline preload="none"></video>
    <div class="lookbook-player-error" hidden>
      <span role="status">Не удалось загрузить видео.</span>
      <button type="button">Попробовать ещё раз</button>
    </div>`;
  document.body.append(dialog);
  const video = dialog.querySelector("video");
  const title = dialog.querySelector("h2");
  const error = dialog.querySelector(".lookbook-player-error");

  function play() {
    error.hidden = true;
    video.play().catch(() => {
      if (dialog.open && video.error) error.hidden = false;
    });
  }

  window.openFilm = (type, color) => {
    if (!Object.hasOwn(products, type) || !Object.hasOwn(colors, color)) return;
    title.textContent = caption(type, color);
    video.setAttribute("aria-label", title.textContent);
    video.poster = film(type, color, "webp");
    video.src = film(type, color, "mp4");
    if (!dialog.open) dialog.showModal();
    play();
  };

  dialog.querySelector(".lookbook-player-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) {
      const { left, top, right, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.load();
    error.hidden = true;
  });
  video.addEventListener("error", () => {
    if (dialog.open) error.hidden = false;
  });
  error.querySelector("button").addEventListener("click", () => {
    video.load();
    play();
  });

  if (!section) return;
  section.innerHTML = `<div class="shell">
    <h2 id="lookbook-title" class="section-title">Лукбук в движении</h2>
    <ul class="lookbook-rail"></ul>
  </div>`;
  const rail = section.querySelector(".lookbook-rail");
  looks.forEach(({ type, color, cover, alt }) => {
    const item = document.createElement("li");
    const label = caption(type, color);
    item.innerHTML = `<button type="button" class="lookbook-card" aria-label="Смотреть видео. ${label}">
      <span class="lookbook-cover">
        <img src="media/campaign/${cover}.webp" width="840" height="1120" alt="${alt}" loading="lazy" decoding="async">
        <span class="lookbook-play" aria-hidden="true">${playIcon}<span>0:18</span></span>
      </span>
      <span class="lookbook-caption">
        <span class="lookbook-model">${products[type].title}</span>
        <span class="lookbook-color">${colors[color].title}</span>
      </span>
    </button>`;
    item.querySelector("button").addEventListener("click", () => window.openFilm(type, color));
    rail.append(item);
  });
})();
