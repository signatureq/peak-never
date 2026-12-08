(() => {
  'use strict';

  const { products, colors, film } = window.PEAK;
  const filmsByModel = {
    suit: [
      { color: 'pine', cover: 'media/campaign/film-pine-pair.webp', position: '50% 12%' },
      { color: 'cocoa', cover: 'media/campaign/film-cocoa-pocket.webp' },
      { color: 'sand', position: '50% 54%' },
      { color: 'neon', position: '50% 45%' }
    ],
    jacket: [
      { color: 'sand', cover: 'media/campaign/film-sand-portrait.webp', position: '50% 9%' },
      { color: 'pine', cover: 'media/campaign/jacket.webp', position: '50% 20%' },
      { color: 'neon', position: '50% 40%' },
      { color: 'cocoa', position: '50% 55%' }
    ]
  };
  const playIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  const strip = document.getElementById('film-strip');
  const modelButtons = document.querySelectorAll('[data-film-model]');
  const dialog = document.getElementById('film-dialog');
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('h2');
  const productButton = dialog.querySelector('[data-film-product]');
  const error = dialog.querySelector('.film-error');
  let model = 'suit';
  let activeIndex = 0;

  function renderStrip(changed = false) {
    modelButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filmModel === model)));
    strip.setAttribute('aria-label', 'Видео примерки. ' + products[model].title);
    strip.classList.toggle('film-strip-changed', changed);
    strip.innerHTML = filmsByModel[model].map(({ color, cover, position }) => {
      const label = colors[color].title;
      const poster = cover || film(model, color, 'webp');
      return '<li><button type="button" class="film-tile" data-film-color="' + color + '" aria-haspopup="dialog" aria-label="Смотреть видео. ' + products[model].title + ', ' + label + ', 18 секунд">' +
        '<span class="film-frame"><img src="' + poster + '" alt="" width="540" height="960" loading="lazy" decoding="async" style="object-position:' + (position || 'center') + '">' +
        '<span class="film-play" aria-hidden="true">' + playIcon + '</span></span>' +
        '<span class="film-caption"><strong>' + label + '</strong> <time datetime="PT18S">0:18</time></span></button></li>';
    }).join('');
  }
  function playFilm(index) {
    activeIndex = index;
    const { color } = filmsByModel[model][index];
    title.textContent = products[model].title + ' · ' + colors[color].title;
    video.setAttribute('aria-label', title.textContent);
    productButton.textContent = model === 'suit' ? 'Посмотреть костюм' : 'Посмотреть кофту';
    error.hidden = true;
    video.poster = film(model, color, 'webp');
    video.src = film(model, color);
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('film-open');
    video.play().catch(() => {
      // When the browser requires a second tap, native playback controls stay available.
      if (dialog.open && video.error) error.hidden = false;
    });
  }
  modelButtons.forEach(button => button.addEventListener('click', () => {
    if (model === button.dataset.filmModel) return;
    model = button.dataset.filmModel;
    renderStrip(true);
  }));
  strip.addEventListener('click', event => {
    const button = event.target.closest('[data-film-color]');
    if (button) playFilm(filmsByModel[model].findIndex(frame => frame.color === button.dataset.filmColor));
  });
  dialog.querySelectorAll('[data-film-step]').forEach(button => button.addEventListener('click', () => {
    const count = filmsByModel[model].length;
    playFilm((activeIndex + Number(button.dataset.filmStep) + count) % count);
  }));
  dialog.querySelector('[data-film-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    document.documentElement.classList.remove('film-open');
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  });
  video.addEventListener('error', () => { if (dialog.open) error.hidden = false; });
  dialog.querySelector('[data-film-retry]').addEventListener('click', () => playFilm(activeIndex));
  productButton.addEventListener('click', () => {
    const { color } = filmsByModel[model][activeIndex];
    dialog.close();
    strip.querySelector('[data-film-color="' + color + '"]').focus({ preventScroll: true });
    window.openProduct(model, color);
  });
  renderStrip();
})();
