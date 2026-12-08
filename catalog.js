(() => {
  "use strict";

  // Set the brand's order chat and prices here once the client supplies them.
  const settings = { telegram: "", prices: { suit: null, jacket: null } };
  const products = {
    suit: {
      title: "Флисовый костюм",
      description: "Анорак на короткой молнии и брюки свободного кроя. Контрастный нагрудный карман и вставки на локтях.",
      subtitle: "Анорак и брюки"
    },
    jacket: {
      title: "Флисовая кофта",
      description: "Кофта свободного кроя на полной молнии. Высокий воротник, боковые карманы и контрастные вставки на рукавах.",
      subtitle: "На полной молнии"
    }
  };
  const colors = {
    pine: { title: "Хвоя", hex: "#176247" },
    cocoa: { title: "Шоколад", hex: "#3d302a" },
    sand: { title: "Песок", hex: "#af8050" },
    neon: { title: "Неон", hex: "#d8ef28" }
  };
  const filmNames = { pine: "green", cocoa: "brown", sand: "sand", neon: "neon" };
  const campaignColors = { suit: "cocoa", jacket: "pine" };
  function photos(type, color, trim = "pink", shot = "front") {
    if (shot === "styled" && color === campaignColors[type]) return "media/campaign/" + type + ".webp";
    const finish = color === "neon" ? "neon-" + (trim === "dark" ? "dark" : "pink") : color;
    return "media/photos/" + [type, finish, shot].join("-") + ".webp";
  }
  function film(type, color, extension = "mp4") {
    return "media/film/" + type + "-" + filmNames[color] + "." + extension;
  }
  function price(type) {
    const amount = settings.prices[type];
    if (typeof amount === "number") return new Intl.NumberFormat("ru-RU").format(amount) + " ₽";
    return amount || "Цена уточняется";
  }
  window.PEAK = { products, colors, photos, film, settings, price };

  const grid = document.getElementById("product-grid");
  function makeCard(type) {
    const item = products[type];
    let activeColor = campaignColors[type];
    const article = document.createElement("article");
    article.className = "catalog-card";
    article.dataset.model = type;
    article.innerHTML = `
      <button type="button" class="catalog-frame">
        <img class="main-shot" width="1008" height="1344" loading="lazy" alt="">
      </button>
      <div class="card-info">
        <h3 class="card-title"><button type="button"></button></h3>
        <p class="card-desc"></p>
        <div class="card-colors">
          <div class="swatch-set" role="group"></div>
          <span class="card-color-name" aria-live="polite"></span>
        </div>
      </div>`;
    const frame = article.querySelector(".catalog-frame");
    const photo = frame.querySelector(".main-shot");
    const title = article.querySelector(".card-title button");
    const swatches = article.querySelector(".swatch-set");
    const currentColor = article.querySelector(".card-color-name");
    title.textContent = item.title;
    article.querySelector(".card-desc").textContent = item.subtitle;
    swatches.setAttribute("aria-label", "Цвет модели «" + item.title + "»");
    for (const id of ["cocoa", "pine", "sand", "neon"]) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "swatch";
      option.dataset.color = id;
      option.title = colors[id].title;
      option.setAttribute("aria-label", colors[id].title);
      option.style.setProperty("--swatch", colors[id].hex);
      swatches.append(option);
    }

    function select(color) {
      activeColor = color;
      const shot = color === campaignColors[type] ? "styled" : "front";
      frame.dataset.shot = shot;
      photo.src = photos(type, color, "pink", shot);
      frame.setAttribute("aria-label", "Выбрать модель «" + item.title + "», цвет «" + colors[color].title + "»");
      currentColor.textContent = colors[color].title;
      for (const button of swatches.children) {
        button.setAttribute("aria-pressed", String(button.dataset.color === color));
      }
    }
    swatches.addEventListener("click", event => {
      const button = event.target.closest("[data-color]");
      if (button) select(button.dataset.color);
    });
    const open = () => window.openProduct(type, activeColor, "pink");
    frame.addEventListener("click", open);
    title.addEventListener("click", open);
    select(activeColor);
    return article;
  }
  grid.append(makeCard("suit"), makeCard("jacket"));

  document.getElementById("campaign-detail").addEventListener("click", () => window.openProduct("suit", "neon", "pink"));
  document.getElementById("selection-trigger").addEventListener("click", () => window.openSelection());
  const count = document.querySelector("[data-choice-count]");
  function syncCount(){count.dataset.zero = String(!Number(count.textContent));}
  syncCount();
  new MutationObserver(syncCount).observe(count, { childList: true, characterData: true, subtree: true });

})();
