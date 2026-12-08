(() => {
  "use strict";

  const settings = { telegram: "", prices: { suit: null, jacket: null } };
  const products = {
    suit: {
      title: "Флисовый костюм",
      subtitle: "Анорак и брюки",
      description: "Анорак на короткой молнии и брюки свободного кроя. Контрастный нагрудный карман и вставки на локтях."
    },
    jacket: {
      title: "Флисовая кофта",
      subtitle: "На полной молнии",
      description: "Кофта свободного кроя на полной молнии. Высокий воротник, боковые карманы и контрастные вставки на рукавах."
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
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  function gallery(type, color, trim = "pink") {
    const variant = color === "neon" ? "neon-" + trim : color;
    return window.PEAK_GALLERIES[type][variant];
  }
  function film(type, color, extension = "mp4") {
    return "media/film/" + type + "-" + filmNames[color] + "." + extension;
  }
  function price(type) {
    const amount = settings.prices[type];
    if (typeof amount === "number") return new Intl.NumberFormat("ru-RU").format(amount) + " ₽";
    return amount || "Цена уточняется";
  }
  window.PEAK = { products, colors, gallery, film, settings, price };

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
        <h3 id="title-${type}"><button type="button" class="card-title" aria-haspopup="dialog">${model.title}</button></h3>
        <p>${model.subtitle}</p>
      </header>
      <div class="catalog-stage">
        <button type="button" class="catalog-frame" aria-haspopup="dialog">
          <canvas class="studio-margins" aria-hidden="true" width="2" height="128"></canvas>
          <img class="main-shot" loading="lazy" decoding="async" width="1008" height="1344" alt="">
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
        <button type="button" class="card-open" aria-haspopup="dialog">Открыть карточку</button>
      </div>
      <span class="catalog-announce" role="status" aria-live="polite"></span>`;
    const get = selector => article.querySelector(selector);
    const photoButton = get(".catalog-frame");
    const photo = get(".main-shot");
    const canvas = get(".studio-margins");
    const views = get(".card-views");
    const swatches = get(".swatch-set");
    const trimControl = get(".catalog-trim");
    let frameAnimation;
    photo.addEventListener("load", () => {
      paintMargins(photo, canvas);
      if (!motion.matches) return;
      frameAnimation?.cancel();
      frameAnimation = photoButton.animate([{ opacity: 0.6 }, { opacity: 1 }], {
        duration: 220,
        easing: "ease-out"
      });
    });

    function renderFrame(position) {
      index = (position + frames.length) % frames.length;
      const frame = frames[index];
      const caption = model.title + ", " + colors[color].title + ". " + groupLabels[frame.group] + ". " + frame.label;
      photo.alt = caption;
      photo.src = frame.src;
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
    get(".catalog-prev").addEventListener("click", () => renderFrame(index - 1));
    get(".catalog-next").addEventListener("click", () => renderFrame(index + 1));
    renderVariant("woman");
    return article;
  }

  document.getElementById("product-grid").append(makeCard("suit"), makeCard("jacket"));
  for (const [id, file] of [["campaign-rider", "rider"], ["campaign-detail", "pocket"]]) {
    document.getElementById(id).addEventListener("click", () => window.openProduct("suit", "neon", "pink", "media/campaign/" + file + ".webp"));
  }
  document.getElementById("selection-trigger").addEventListener("click", () => window.openSelection());
  const count = document.querySelector("[data-choice-count]");
  function syncCount() { count.dataset.zero = String(!Number(count.textContent)); }
  syncCount();
  new MutationObserver(syncCount).observe(count, { childList: true, characterData: true, subtree: true });
})();
