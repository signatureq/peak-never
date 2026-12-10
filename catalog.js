(() => {
  "use strict";

  const settings = { telegram: "", prices: { suit: 14900, jacket: 8900 } };
  const products = {
    suit: {
      title: "Флисовый костюм",
      subtitle: "Анорак и брюки",
      description: "Костюм из плотного флиса. Анорак оверсайз с короткой молнией, контрастным нагрудным карманом и накладками на локтях. У брюк свободный крой и эластичный пояс."
    },
    jacket: {
      title: "Флисовая кофта",
      subtitle: "На полной молнии",
      description: "Кофта оверсайз из плотного флиса с высоким воротником. Молния расстёгивается по всей длине. По бокам — карманы, на рукавах — контрастные вставки."
    }
  };
  const colors = {
    neon: { title: "Неоновый лайм", hex: "#d8ef28" },
    pine: { title: "Малахит", hex: "#176247" },
    cocoa: { title: "Шоколадный", hex: "#3d302a" },
    sand: { title: "Песочный", hex: "#af8050" }
  };
  const groupLabels = { woman: "На девушке", man: "На мужчине", details: "Детали" };
  const filmNames = { pine: "green", cocoa: "brown", sand: "sand", neon: "neon" };
  const initialColors = { suit: "cocoa", jacket: "pine" };
  function gallery(type, color, trim = "pink") {
    const variant = color === "neon" ? "neon-" + trim : color;
    return window.PEAK_GALLERIES[type][variant];
  }
  function film(type, color, extension = "mp4") {
    return "media/film/" + type + "-" + filmNames[color] + "." + extension;
  }
  const rubles = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
  function price(type) { return rubles.format(settings.prices[type]); }
  function subtotal(items) { return rubles.format(items.reduce((sum, item) => sum + settings.prices[item.type], 0)); }
  window.PEAK = { products, colors, gallery, film, settings, price, subtotal, photoLoader, bindSwipe };

  // Keep the next and previous photos warm without retaining a whole collection.
  function preloadNeighbours(frames, index) {
    if (navigator.connection?.saveData) return;
    for (const step of [-1, 1]) {
      const frame = frames[(index + step + frames.length) % frames.length];
      if (frame.group === "film") continue;
      const neighbour = new Image();
      neighbour.fetchPriority = "low";
      neighbour.src = frame.src;
    }
  }

  // A direct selection can replace a pending request. Relative steps wait for
  // the current photo to reach the screen so a slow load cannot skip a frame.
  function photoLoader(surface, arrows) {
    const notice = document.createElement("div");
    notice.className = "photo-notice";
    notice.innerHTML = '<span role="status"></span><button type="button" hidden>Повторить</button>';
    notice.hidden = true;
    surface.append(notice);
    const retry = notice.querySelector("button");
    const status = notice.querySelector("span");
    let version = 0;
    let timer;
    let timeout;
    let pending = false;
    function finish(failed = false) {
      clearTimeout(timer);
      clearTimeout(timeout);
      pending = false;
      surface.removeAttribute("aria-busy");
      for (const arrow of arrows) arrow.removeAttribute("aria-disabled");
      notice.hidden = !failed;
      retry.hidden = !failed;
      if (failed) status.textContent = "Фото не загрузилось";
    }
    function cancel() {
      version++;
      finish();
      retry.onclick = null;
    }
    function show(image, frames, index, ready, preload = true) {
      cancel();
      const request = version;
      pending = true;
      surface.setAttribute("aria-busy", "true");
      for (const arrow of arrows) arrow.setAttribute("aria-disabled", "true");
      timer = setTimeout(() => {
        status.textContent = "Загружаем фото…";
        notice.hidden = false;
      }, 100);
      const fail = () => {
        if (request !== version) return;
        version++;
        finish(true);
        retry.onclick = () => {
          image.removeAttribute("src");
          show(image, frames, index, ready, preload);
        };
      };
      timeout = setTimeout(fail, 15000);
      image.src = frames[index].src;
      image.decode().then(() => {
        if (request !== version) return;
        clearTimeout(timeout);
        ready?.();
        finish();
        if (preload) preloadNeighbours(frames, index);
      }, fail);
    }
    return { show, cancel, get pending() { return pending; } };
  }

  function bindSwipe(surface, move, enabled = () => true) {
    let start;
    let suppressClickUntil = 0;
    surface.addEventListener("touchstart", event => {
      suppressClickUntil = 0;
      start = event.touches.length === 1 && enabled() ? event.touches[0] : null;
    }, { passive: true });
    surface.addEventListener("touchcancel", () => { start = null; });
    surface.addEventListener("touchend", event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (event.cancelable) event.preventDefault();
      suppressClickUntil = performance.now() + 400;
      move(dx < 0 ? 1 : -1);
    }, { passive: false });
    surface.addEventListener("click", event => {
      if (event.detail === 0 || performance.now() >= suppressClickUntil) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  // Match the narrow side margins of the wide frame to the studio background.
  function paintMargins(image, canvas) {
    const context = canvas.getContext("2d");
    if (!context || !image.naturalWidth) return;
    try {
      context.drawImage(image, 0, 0, 1, image.naturalHeight, 0, 0, 1, canvas.height);
      context.drawImage(image, image.naturalWidth - 1, 0, 1, image.naturalHeight, 1, 0, 1, canvas.height);
    } catch { context.clearRect(0, 0, 2, canvas.height); }
  }
  const chevron = direction => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' +
    (direction < 0 ? 'm14 5-7 7 7 7' : 'm10 5 7 7-7 7') + '"/></svg>';

  function makeCard(type) {
    const model = products[type];
    let color = initialColors[type];
    let trim = "pink";
    let frames = gallery(type, color, trim);
    let index = 0;
    const article = document.createElement("article");
    article.id = type;
    article.className = "catalog-card";
    article.dataset.model = type;
    article.setAttribute("aria-labelledby", "title-" + type);
    article.innerHTML = `
      <header class="card-heading">
        <div><h3 id="title-${type}"><button type="button" class="card-title" aria-haspopup="dialog">${model.title}</button></h3>
        <p>${model.subtitle}</p></div>
      </header>
      <div class="catalog-stage">
        <button type="button" class="catalog-frame" aria-haspopup="dialog">
          <canvas class="studio-margins" aria-hidden="true" width="2" height="128"></canvas>
          <img class="main-shot" decoding="async" width="1008" height="1344" alt="">
        </button>
        <div class="catalog-pager" role="group" aria-label="Листать фотографии">
          <button type="button" class="catalog-prev" aria-label="Предыдущий кадр">${chevron(-1)}</button>
          <span class="catalog-counter"></span>
          <button type="button" class="catalog-next" aria-label="Следующий кадр">${chevron(1)}</button>
        </div>
      </div>
      <div class="card-views" role="group" aria-label="Что посмотреть"></div>
      <div class="card-purchase">
        <div class="card-options">
          <div class="card-colors"><div class="swatch-set" role="group" aria-label="Цвет изделия"></div><span class="card-color-name"></span></div>
          <label class="catalog-trim" hidden>Отделка
            <select aria-label="Отделка неоновой модели"><option value="pink">Розовая</option><option value="dark">Тёмная</option></select>
          </label>
        </div>
        <button type="button" class="card-open" aria-haspopup="dialog" aria-label="${price(type)} — ${model.title}. Открыть карточку"><span class="card-price">${price(type)}</span></button>
      </div>
      <span class="catalog-announce" role="status" aria-live="polite"></span>`;
    const get = selector => article.querySelector(selector);
    const photoButton = get(".catalog-frame");
    const photo = get(".main-shot");
    const canvas = get(".studio-margins");
    const views = get(".card-views");
    const swatches = get(".swatch-set");
    const trimControl = get(".catalog-trim");
    const loader = photoLoader(get(".catalog-stage"), article.querySelectorAll(".catalog-pager button"));

    function renderFrame(position) {
      index = (position + frames.length) % frames.length;
      const frame = frames[index];
      const caption = model.title + ", " + colors[color].title + ". " + groupLabels[frame.group] + ". " + frame.label;
      photo.alt = caption;
      loader.show(photo, frames, index, () => paintMargins(photo, canvas));
      photoButton.dataset.seated = String(frame.src === "media/campaign/suit.webp");
      photoButton.dataset.detail = String(frame.group === "details");
      photoButton.dataset.cutout = String(frame.src === "media/campaign/rider.webp");
      photoButton.setAttribute("aria-label", "Открыть карточку. " + caption);
      get(".catalog-counter").textContent = (index + 1) + " / " + frames.length;
      get(".catalog-announce").textContent = caption + ". Кадр " + (index + 1) + " из " + frames.length + ".";
      for (const button of views.children) {
        button.setAttribute("aria-pressed", String(button.dataset.group === frame.group));
      }
    }
    function renderVariant(preferredGroup) {
      frames = gallery(type, color, trim);
      for (const button of views.children) {
        button.hidden = !frames.some(frame => frame.group === button.dataset.group);
      }
      get(".card-color-name").textContent = colors[color].title;
      trimControl.hidden = color !== "neon";
      for (const button of swatches.children) {
        button.setAttribute("aria-pressed", String(button.dataset.color === color));
      }
      renderFrame(Math.max(0, frames.findIndex(frame => frame.group === preferredGroup)));
    }
    for (const [group, label] of Object.entries(groupLabels)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.group = group;
      button.textContent = label;
      button.addEventListener("click", () => renderFrame(frames.findIndex(frame => frame.group === group)));
      views.append(button);
    }
    for (const [id, option] of Object.entries(colors)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.dataset.color = id;
      button.title = option.title;
      button.setAttribute("aria-label", option.title);
      button.style.setProperty("--swatch", option.hex);
      button.addEventListener("click", () => {
        if (color === id) return;
        const group = frames[index].group;
        color = id;
        renderVariant(group);
      });
      swatches.append(button);
    }
    trimControl.querySelector("select").addEventListener("change", event => {
      const group = frames[index].group;
      trim = event.target.value;
      renderVariant(group);
    });
    const open = () => window.openProduct(type, color, trim, frames[index].src);
    for (const target of [photoButton, get(".card-title"), get(".card-open")]) target.addEventListener("click", open);
    function step(direction) {
      if (!loader.pending) renderFrame(index + direction);
    }
    get(".catalog-prev").addEventListener("click", () => step(-1));
    get(".catalog-next").addEventListener("click", () => step(1));
    bindSwipe(photoButton, step);
    renderVariant("woman");
    return article;
  }

  document.getElementById("product-grid").append(makeCard("suit"), makeCard("jacket"));
  for (const target of document.querySelectorAll("#campaign-rider, #campaign-detail")) {
    const shot = target.querySelector("img").getAttribute("src");
    target.addEventListener("click", () => window.openProduct("suit", "neon", "pink", shot));
  }
  document.getElementById("selection-trigger").addEventListener("click", () => window.openSelection());
  const count = document.querySelector("[data-choice-count]");
  function syncCount() { count.dataset.zero = String(!Number(count.textContent)); }
  syncCount();
  new MutationObserver(syncCount).observe(count, { childList: true, characterData: true, subtree: true });
})();
