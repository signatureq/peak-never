(() => {
  'use strict';

  const types = ['suit', 'jacket'];
  const colors = ['pine', 'cocoa', 'sand', 'neon'];
  const trims = { pink: 'Розовая', dark: 'Тёмная' };
  const sizes = { M: 'M (46–48)', L: 'L (48–50)', OS: 'Единый оверсайз' };
  const groups = { woman: 'На девушке', man: 'На мужчине', details: 'Детали', film: 'Видео' };
  const key = 'peak-never-selection-v1';
  const product = document.createElement('dialog');
  const choice = document.createElement('dialog');
  const zoom = document.createElement('dialog');
  const api = () => window.PEAK;
  const find = (root, selector) => root.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const closeIcon = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const svg = path => '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
  const prevIcon = svg('m14.5 5.5-6.5 6.5 6.5 6.5');
  const nextIcon = svg('m9.5 5.5 6.5 6.5-6.5 6.5');
  const expandIcon = svg('M8.5 3.5h-5v5m12-5h5v5m0 7v5h-5m-7 0h-5v-5');
  const closeButton = '<button type="button" class="pn-close" data-pn-close aria-label="Закрыть окно" autofocus>' + closeIcon + '</button>';
  let state;
  let selection = [];
  let origin = null;
  let useStorage = true;

  function id(item) {
    return [item.type, item.color, item.trim, item.size].join('|');
  }
  function clean(items) {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    return items.filter(item => {
      if (!item || !types.includes(item.type) || !colors.includes(item.color)) return false;
      if (item.color === 'neon' ? !Object.hasOwn(trims, item.trim) : item.trim !== '') return false;
      if (item.type === 'suit' ? !['M', 'L'].includes(item.size) : item.size !== 'OS') return false;
      if (seen.has(id(item))) return false;
      seen.add(id(item));
      return true;
    });
  }
  function read() {
    if (!useStorage) return;
    try { selection = clean(JSON.parse(localStorage.getItem(key) || '[]')); } catch { /* The in-memory selection stays available. */ }
  }
  function count() {
    document.querySelectorAll('[data-choice-count]').forEach(node => { node.textContent = String(selection.length); });
  }
  function save() {
    if (useStorage) {
      try { localStorage.setItem(key, JSON.stringify(selection)); } catch { useStorage = false; }
    }
    count();
  }

  function setup(dialog, modifier, label) {
    dialog.className = 'pn-dialog ' + modifier;
    dialog.setAttribute('aria-labelledby', label);
    document.body.append(dialog);
    dialog.addEventListener('click', event => {
      if (event.target.closest('[data-pn-close]')) dialog.close();
      if (event.target === dialog) {
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      }
    });
    dialog.addEventListener('close', () => {
      if (!dialog.open) dialog.querySelectorAll('video').forEach(player => player.pause());
      if (product.open || choice.open) return;
      document.documentElement.classList.remove('pn-dialog-open');
      if (origin && origin.isConnected) origin.focus({ preventScroll: true });
      origin = null;
    });
  }
  function show(dialog) {
    const other = dialog === product ? choice : product;
    if (!other.open && !dialog.open) origin = document.activeElement;
    if (other.open) other.close();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.documentElement.classList.add('pn-dialog-open');
  }
  function colorName(item) {
    const base = api().colors[item.color].title;
    return item.color === 'neon' ? base + ', ' + trims[item.trim].toLowerCase() + ' отделка' : base;
  }
  function itemNow() {
    return { type: state.type, color: state.color, trim: state.color === 'neon' ? state.trim : '', size: state.size };
  }
  function itemSize(item) { return item.type === 'suit' ? 'Брюки ' + sizes[item.size] + ', верх оверсайз' : sizes.OS; }
  function price(type) { return api().price(type) || 'Цена уточняется'; }
  function radio(name, value, label) {
    return '<label class="pn-option"><input type="radio" name="' + name + '" value="' + value + '"><span>' + label + '</span></label>';
  }
  function measurements(type) {
    const top = [
      ['Длина по спинке от горловины', '67'], ['Обхват по груди', '136'], ['Обхват по низу изделия', '130'],
      ['Длина рукава от плечевого шва', '50'], ['Длина плеча', type === 'suit' ? '28,5' : '28']
    ];
    function table(rows, caption) {
      return '<table class="pn-measures"><caption>' + caption + '</caption><tbody>' +
        rows.map(([name, value]) => '<tr><th scope="row">' + name + '</th><td>' + value + ' см</td></tr>').join('') + '</tbody></table>';
    }
    return '<details class="pn-guide"><summary>Замеры и посадка</summary><div>' +
      '<p>Свободная посадка унисекс. Разложите похожую вещь и сравните её с таблицей. Чтобы получить обхват, умножьте ширину на два.</p>' +
      table(top, type === 'suit' ? 'Верх костюма · оверсайз' : 'Кофта · оверсайз') +
      (type === 'suit' ? table([['Длина по боковому шву', '114'], ['Обхват по талии', '70–106'], ['Обхват по бёдрам', '114']], 'Брюки · M (46–48)') + '<p>Замеры брюк L уточняются.</p>' : '') +
      '<p>Измерения сняты с изделия в разложенном виде.</p></div></details>';
  }
  function ordering() {
    const channel = api().settings?.telegram
      ? 'В «Моём выборе» откройте Telegram и отправьте заявку бренду.'
      : 'Откройте «Мой выбор», скопируйте заявку и отправьте её бренду в переписке.';
    return '<details class="pn-guide"><summary>Как заказать</summary><div><p>Выберите параметры и нажмите «Добавить в мой выбор». ' +
      channel + '</p><p>Цену, наличие и условия доставки бренд подтвердит в переписке.</p></div></details>';
  }
  function navigationButton(direction, label) {
    return '<button class="pn-arrow" type="button" data-pn-step="' + direction + '" aria-label="' + label + '">' +
      (direction < 0 ? prevIcon : nextIcon) + '</button>';
  }
  function loadSeries(openingSrc) {
    const item = itemNow();
    const pictures = api().gallery(item.type, item.color, item.trim || 'pink');
    state.frames = pictures.concat({
      group: 'film',
      src: api().film(item.type, item.color, 'mp4'),
      label: 'Посадка в движении',
    });
    state.shot = Math.max(0, pictures.findIndex(frame =>
      frame.src === openingSrc || (openingSrc && new URL(frame.src, document.baseURI).href === openingSrc)));
    const bar = find(product, '.pn-series');
    bar.innerHTML = Object.entries(groups).filter(([id]) => state.frames.some(frame => frame.group === id))
      .map(([id, name]) => '<button type="button" data-pn-group="' + id + '">' + name + '</button>').join('');
    find(product, '.pn-thumbs').removeAttribute('data-group');
    showShot(state.shot);
  }
  function positionThumbnail(button) {
    const rail = button.parentElement;
    const left = button.offsetLeft;
    if (left < rail.scrollLeft) rail.scrollLeft = left;
    if (left + button.offsetWidth > rail.scrollLeft + rail.clientWidth) {
      rail.scrollLeft = left + button.offsetWidth - rail.clientWidth;
    }
  }
  function showShot(index) {
    const { frames } = state;
    state.shot = index;
    const frame = frames[index];
    const item = itemNow();
    const isFilm = frame.group === 'film';
    const stage = find(product, '.pn-stage');
    const picture = find(stage, '[data-pn-zoom]');
    const label = api().products[item.type].title + ', ' + colorName(item) + '. ' + frame.label;
    const oldVideo = stage.querySelector('video');
    if (oldVideo) {
      oldVideo.pause();
      oldVideo.removeAttribute('src');
      oldVideo.load();
      oldVideo.remove();
    }
    picture.hidden = isFilm;
    if (isFilm) {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.poster = api().film(item.type, item.color, 'webp');
      video.src = frame.src;
      video.setAttribute('aria-label', 'Видео расцветки ' + api().colors[item.color].title);
      stage.append(video);
    } else {
      const image = find(picture, 'img');
      picture.classList.toggle('pn-on-pink', frame.src === 'media/campaign/rider.webp');
      image.src = frame.src;
      image.alt = label;
      picture.setAttribute('aria-label', 'Рассмотреть крупнее. ' + label);
    }
    find(product, '.pn-caption').textContent = isFilm && item.color === 'neon'
      ? 'Розовая и тёмная отделка в движении' : frame.label;
    find(product, '.pn-counter').textContent = isFilm ? 'Видео' : (index + 1) + ' / ' + (frames.length - 1);
    product.querySelectorAll('[data-pn-group]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.pnGroup === frame.group));
    });
    const rail = find(product, '.pn-thumbs');
    if (rail.dataset.group !== frame.group) {
      rail.dataset.group = frame.group;
      rail.hidden = isFilm;
      rail.innerHTML = frames.map((entry, i) => entry.group !== frame.group || isFilm ? '' :
        '<button type="button" data-pn-shot="' + i + '" aria-label="' + escape(entry.label) + '" title="' + escape(entry.label) +
        '"><img src="' + escape(entry.src) + '" decoding="async" loading="lazy" alt=""></button>').join('');
      rail.scrollLeft = 0;
    }
    rail.querySelectorAll('button').forEach(button => {
      const active = Number(button.dataset.pnShot) === index;
      button.setAttribute('aria-pressed', String(active));
      if (active && product.open) positionThumbnail(button);
    });
  }
  function moveShot(direction) {
    const length = state.frames.length - (zoom.open ? 1 : 0);
    showShot((state.shot + direction + length) % length);
    if (zoom.open) refreshZoom();
  }
  function updateAddButton() {
    const alreadyChosen = selection.some(entry => id(entry) === id(itemNow()));
    find(product, '[data-pn-add]').textContent = alreadyChosen ? 'Открыть мой выбор' : 'Добавить в мой выбор';
  }
  function refreshProduct(openingSrc) {
    const item = itemNow();
    find(product, '[data-pn-color-name]').textContent = api().colors[item.color].title;
    find(product, '[data-pn-trims]').hidden = item.color !== 'neon';
    product.querySelectorAll('input[type="radio"]').forEach(input => {
      const field = input.name.slice(3);
      input.checked = state[field] === input.value;
    });
    updateAddButton();
    loadSeries(openingSrc);
  }
  function openProduct(type, color = 'pine', trim = 'pink', openingSrc) {
    if (!types.includes(type) || !api()) return;
    startTouch = null;
    suppressZoomUntil = 0;
    read();
    state = { type, color: colors.includes(color) ? color : 'pine', trim: Object.hasOwn(trims, trim) ? trim : 'pink', size: type === 'suit' ? 'M' : 'OS', frames: [], shot: 0 };
    const model = api().products[type];
    const swatches = colors.map(value => {
      const option = api().colors[value];
      return '<label class="pn-swatch" title="' + escape(option.title) + '"><input type="radio" name="pn-color" value="' + value + '" aria-label="' + escape(option.title) + '"><span style="--pn-swatch:' + escape(option.hex) + '"></span></label>';
    }).join('');
    product.innerHTML = closeButton + '<div class="pn-product-layout">' +
      '<div class="pn-product-heading"><h2 id="pn-product-title">' + escape(model.title) + '</h2><p class="pn-price">' + escape(price(type)) + '</p><button type="button" data-pn-params>Цвет и размер</button></div>' +
      '<section class="pn-gallery" aria-label="Фотографии и видео"><div class="pn-series" role="group" aria-label="Серии съёмки"></div>' +
      '<div class="pn-stage"><button type="button" data-pn-zoom><img alt=""><span class="pn-expand">' + expandIcon + '</span></button></div>' +
      '<div class="pn-gallery-bar">' + navigationButton(-1, 'Предыдущий кадр') + '<div class="pn-caption-wrap" aria-live="polite" aria-atomic="true"><span class="pn-caption"></span><span class="pn-counter"></span></div>' +
      navigationButton(1, 'Следующий кадр') + '</div><div class="pn-thumbs" role="group" aria-label="Кадры выбранной серии"></div></section>' +
      '<div class="pn-info"><p class="pn-desc">' + escape(model.description) + '</p>' +
      '<fieldset class="pn-field"><legend>Цвет <strong data-pn-color-name></strong></legend><div class="pn-swatches">' + swatches + '</div></fieldset>' +
      '<fieldset class="pn-field" data-pn-trims><legend>Отделка</legend><div class="pn-options">' + Object.entries(trims).map(([v, n]) => radio('pn-trim', v, n)).join('') + '</div></fieldset>' +
      (type === 'suit' ? '<fieldset class="pn-field"><legend>Размер брюк</legend><div class="pn-options">' + ['M', 'L'].map(v => radio('pn-size', v, sizes[v])).join('') + '</div><p class="pn-small">Верх костюма — единый оверсайз.</p></fieldset>' : '<div class="pn-field"><span class="pn-field-title">Размер</span><p class="pn-single">Единый оверсайз</p></div>') +
      '<button type="button" class="pn-action" data-pn-add></button>' + measurements(type) + ordering() + '</div></div>';
    refreshProduct(openingSrc);
    show(product);
    const active = find(product, '.pn-thumbs [aria-pressed="true"]');
    if (active) positionThumbnail(active);
  }
  product.addEventListener('change', event => {
    const input = event.target;
    if (!input.matches('input[type="radio"][name^="pn-"]')) return;
    const field = input.name.slice(3);
    state[field] = input.value;
    if (field === 'size') { updateAddButton(); return; }
    refreshProduct();
  });
  product.addEventListener('click', event => {
    const series = event.target.closest('[data-pn-group]');
    if (series && series.getAttribute('aria-pressed') !== 'true') {
      showShot(state.frames.findIndex(frame => frame.group === series.dataset.pnGroup));
    }
    const shot = event.target.closest('[data-pn-shot]');
    if (shot) showShot(Number(shot.dataset.pnShot));
    const step = event.target.closest('[data-pn-step]');
    if (step) moveShot(Number(step.dataset.pnStep));
    if (event.target.closest('[data-pn-zoom]') && (event.detail === 0 || performance.now() > suppressZoomUntil)) openZoom();
    if (event.target.closest('[data-pn-params]')) {
      const current = find(product, '[name="pn-color"]:checked');
      current.closest('fieldset').scrollIntoView({ block: 'center', behavior: 'instant' });
      current.focus({ preventScroll: true });
    }
    if (!event.target.closest('[data-pn-add]')) return;
    const item = itemNow();
    read();
    if (!selection.some(entry => id(entry) === id(item))) selection.push(item);
    save();
    openSelection();
  });
  function message() {
    const lines = selection.map((item, index) =>
      (index + 1) + '. ' + api().products[item.type].title + ' — ' + colorName(item) + '. ' + itemSize(item) + '.'
    );
    return 'Здравствуйте! Мой выбор PEAK NEVER:\n\n' + lines.join('\n') + '\n\nПодскажите, пожалуйста, наличие и стоимость.';
  }
  function telegramUrl() {
    const value = String(api().settings?.telegram || '').trim();
    const match = /^(?:(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/|@)?([A-Za-z][A-Za-z0-9_]{3,31})\/?$/.exec(value);
    if (!match) return '';
    const url = new URL('https://t.me/' + match[1]);
    url.searchParams.set('text', message());
    return url.href;
  }
  function renderSelection() {
    const rows = selection.map((item, index) => {
      const title = api().products[item.type].title;
      const firstPhoto = api().gallery(item.type, item.color, item.trim || 'pink')[0];
      return '<li class="pn-row"><img src="' + escape(firstPhoto.src) + '" width="80" height="106" alt=""><div><h3>' + escape(title) + '</h3><p>' + escape(colorName(item)) + '</p><p>' + escape(itemSize(item)) + '</p></div><button type="button" data-pn-remove="' + index + '" aria-label="Убрать ' + escape(title + ', ' + colorName(item) + ', ' + itemSize(item)) + '">Убрать</button></li>';
    }).join('');
    const url = selection.length ? telegramUrl() : '';
    choice.innerHTML = closeButton + '<h2 id="pn-choice-title">Мой выбор</h2>' + (selection.length ?
      '<ul class="pn-list">' + rows + '</ul><div class="pn-choice-actions">' +
      (url ? '<a class="pn-action" href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">Открыть в Telegram</a>' : '') +
      '<button class="' + (url ? 'pn-secondary' : 'pn-action') + '" type="button" data-pn-copy>Скопировать заявку</button></div>' +
      '<p class="pn-feedback" role="status" aria-live="polite"></p>' :
      '<p class="pn-empty">Добавьте модель из каталога, чтобы собрать заявку.</p><button class="pn-action" type="button" data-pn-browse>Перейти в каталог</button>');
  }
  function openSelection() {
    if (!api()) return;
    read(); count(); renderSelection(); show(choice);
  }
  zoom.className = 'pn-dialog pn-zoom';
  zoom.setAttribute('aria-labelledby', 'pn-zoom-title');
  zoom.innerHTML = '<header class="pn-zoom-head"><h2 id="pn-zoom-title">Фото крупно</h2><button type="button" class="pn-close" aria-label="Закрыть увеличенное фото" autofocus>' + closeIcon + '</button></header>' +
    '<div class="pn-zoom-window" tabindex="0" aria-label="Увеличенная фотография"><img alt=""></div>' +
    '<div class="pn-zoom-foot">' + navigationButton(-1, 'Предыдущее фото') + '<div class="pn-zoom-count" aria-live="polite"></div>' +
    navigationButton(1, 'Следующее фото') + '<button type="button" class="pn-zoom-scale" aria-pressed="false">Увеличить вдвое</button></div>';
  document.body.append(zoom);
  const zoomWindow = find(zoom, '.pn-zoom-window');
  const zoomImage = find(zoomWindow, 'img');
  let enlarged = false;
  function fitZoom(focalX = .5, focalY = .5) {
    if (!zoom.open || !zoomImage.naturalWidth) return;
    const w = zoomWindow.clientWidth;
    const h = zoomWindow.clientHeight;
    const fit = Math.min(w / zoomImage.naturalWidth, h / zoomImage.naturalHeight);
    const scale = fit * (enlarged ? 2 : 1);
    const width = Math.round(zoomImage.naturalWidth * scale);
    const height = Math.round(zoomImage.naturalHeight * scale);
    zoomImage.style.width = width + 'px';
    zoomImage.style.height = height + 'px';
    zoomImage.style.marginTop = Math.max(0, (h - height) / 2) + 'px';
    zoomWindow.scrollLeft = enlarged ? width * focalX - w / 2 : 0;
    zoomWindow.scrollTop = enlarged ? height * focalY - h / 2 : 0;
  }
  function setZoomScale(value, x, y) {
    enlarged = value;
    zoomWindow.classList.toggle('pn-enlarged', value);
    const control = find(zoom, '.pn-zoom-scale');
    control.textContent = value ? 'Вписать в экран' : 'Увеличить вдвое';
    control.setAttribute('aria-pressed', String(value));
    fitZoom(x, y);
  }
  function refreshZoom() {
    const frame = state.frames[state.shot];
    zoomImage.src = frame.src;
    zoomImage.alt = api().products[state.type].title + ', ' + colorName(itemNow()) + '. ' + frame.label;
    zoomImage.classList.toggle('pn-on-pink', frame.src === 'media/campaign/rider.webp');
    find(zoom, '#pn-zoom-title').textContent = frame.label;
    find(zoom, '.pn-zoom-count').textContent = (state.shot + 1) + ' / ' + (state.frames.length - 1);
    setZoomScale(false);
  }
  function openZoom() {
    if (zoom.open) return;
    zoom.showModal();
    refreshZoom();
  }
  zoomImage.addEventListener('load', () => fitZoom());
  new ResizeObserver(() => fitZoom()).observe(zoomWindow);
  zoom.addEventListener('click', event => {
    if (event.target.closest('.pn-close')) zoom.close();
    if (event.target.closest('.pn-zoom-scale')) setZoomScale(!enlarged);
    if (event.target === zoomImage) {
      const bounds = zoomImage.getBoundingClientRect();
      setZoomScale(!enlarged, (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
    }
    const step = event.target.closest('[data-pn-step]');
    if (step) moveShot(Number(step.dataset.pnStep));
  });
  zoom.addEventListener('close', () => {
    if (product.open) find(product, '[data-pn-zoom]').focus({ preventScroll: true });
  });
  function galleryKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!zoom.open && !event.target.closest('.pn-gallery, .pn-close')) return;
    if (event.target.closest('video') || (zoom.open && enlarged && event.target === zoomWindow)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const thumbHadFocus = event.target.hasAttribute('data-pn-shot');
    moveShot(event.key === 'ArrowLeft' ? -1 : 1);
    if (thumbHadFocus) {
      const next = find(product, '.pn-thumbs [aria-pressed="true"]') || find(product, '[data-pn-group="film"]');
      next.focus({ preventScroll: true });
    }
  }
  product.addEventListener('keydown', galleryKeys);
  zoom.addEventListener('keydown', galleryKeys);
  let startTouch = null;
  let suppressZoomUntil = 0;
  for (const surface of [product, zoom]) {
    surface.addEventListener('touchstart', event => {
      const valid = event.touches.length === 1 && (surface === zoom
        ? !enlarged && event.target.closest('.pn-zoom-window')
        : event.target.closest('[data-pn-zoom]'));
      startTouch = valid ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    surface.addEventListener('touchend', event => {
      if (!startTouch) return;
      const dx = event.changedTouches[0].clientX - startTouch.x;
      const dy = event.changedTouches[0].clientY - startTouch.y;
      startTouch = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (event.cancelable) event.preventDefault();
      suppressZoomUntil = performance.now() + 400;
      moveShot(dx < 0 ? 1 : -1);
    }, { passive: false });
    surface.addEventListener('touchcancel', () => { startTouch = null; });
  }
  async function copyMessage() {
    const value = message();
    const status = find(choice, '.pn-feedback');
    let copied = false;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch { /* Older browsers allow a manual or legacy copy. */ }
    if (!status || !status.isConnected || !choice.open) return;
    if (!copied) {
      const box = find(choice, '.pn-manual') || document.createElement('textarea');
      box.className = 'pn-manual';
      box.readOnly = true;
      box.setAttribute('aria-label', 'Текст заявки');
      box.value = value;
      status.after(box);
      box.focus(); box.select();
      try { copied = document.execCommand('copy'); } catch { /* Keep the selected text visible. */ }
      if (copied) { box.remove(); find(choice, '[data-pn-copy]').focus(); }
    }
    status.textContent = copied ? 'Заявка скопирована. Её можно отправить менеджеру.' : 'Текст заявки выделен. Выберите «Копировать».';
  }
  choice.addEventListener('click', event => {
    if (event.target.closest('[data-pn-browse]')) {
      choice.close();
      const catalog = document.getElementById('catalog');
      origin = catalog.querySelector('.catalog-frame');
      catalog.scrollIntoView();
      return;
    }
    const remove = event.target.closest('[data-pn-remove]');
    if (remove) {
      const index = Number(remove.dataset.pnRemove);
      const item = selection[index];
      read();
      if (item) selection = selection.filter(entry => id(entry) !== id(item));
      save(); renderSelection();
      const buttons = choice.querySelectorAll('[data-pn-remove]');
      (buttons[Math.min(index, buttons.length - 1)] || find(choice, '.pn-action')).focus();
    }
    if (event.target.closest('[data-pn-copy]')) copyMessage();
  });
  setup(product, 'pn-product', 'pn-product-title');
  setup(choice, 'pn-choice', 'pn-choice-title');
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    read(); count();
    if (choice.open) renderSelection();
    if (product.open) updateAddButton();
  });
  window.openProduct = openProduct;
  window.openSelection = openSelection;
  read(); count();
})();
