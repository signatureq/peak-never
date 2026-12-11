(() => {
  'use strict';

  const types = ['suit', 'jacket'];
  const colors = Object.keys(window.PEAK.colors);
  const trims = { pink: 'Розовая', dark: 'Тёмная' };
  const sizes = { M: 'M (46–48)', L: 'L (48–50)', OS: 'Единый оверсайз' };
  const groups = { woman: 'На девушке', man: 'На мужчине', details: 'Детали', film: 'Видео' };
  let photos;
  const key = 'peak-never-selection-v1';
  const orderEmail = 'peaknever.outdoor@gmail.com';
  const orderSubject = 'Новая заявка с сайта PEAK NEVER';
  const checkoutFields = ['customer', 'contact', 'delivery', 'city', 'pickup', 'comment'];
  const requiredMessages = {
    customer: 'Укажите, как к вам обращаться.',
    contact: 'Введите телефон или имя в Telegram.',
    delivery: 'Выберите СДЭК или Ozon.',
    city: 'Укажите город или населённый пункт.',
    pickup: 'Укажите адрес пункта выдачи.',
    consent: 'Для отправки заявки подтвердите согласие на обработку персональных данных.'
  };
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
  let pendingOrder = null;
  let failedOrder = null;
  const retryNotice = document.createElement('aside');
  retryNotice.className = 'pn-retry-notice';
  retryNotice.hidden = true;
  retryNotice.innerHTML = '<span role="alert"></span><button type="button" data-pn-retry>Открыть корзину</button>' +
    '<button type="button" data-pn-dismiss aria-label="Скрыть уведомление">' + closeIcon + '</button>';
  document.body.append(retryNotice);
  retryNotice.addEventListener('click', event => {
    if (event.target.closest('[data-pn-retry]')) openSelection();
    if (event.target.closest('[data-pn-dismiss]')) retryNotice.hidden = true;
  });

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
  function price(type) { return api().price(type); }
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
      (type === 'suit' ?
        table([['Длина по боковому шву', '114'], ['Обхват по талии', '70–106'], ['Обхват по бёдрам', '114']], 'Брюки · M (46–48)') +
        table([['Обхват по талии', '76–112'], ['Обхват по бёдрам', '120']], 'Брюки · L (48–50)') : '') +
      '<p>Измерения сняты с изделия в разложенном виде.</p></div></details>';
  }
  function ordering() {
    return '<details class="pn-guide"><summary>Как заказать</summary><div><p>Выберите цвет и размер, нажмите «Оформить заказ» и проверьте товары в корзине.</p>' +
      '<p>Укажите имя и телефон или Telegram. Выберите СДЭК или Ozon, введите город и адрес пункта выдачи. Менеджер подтвердит наличие вещей и согласует с вами стоимость доставки.</p></div></details>';
  }
  function careGuide() {
    return '<details class="pn-guide"><summary>Состав и уход</summary><div>' +
      '<p><strong>Флис, 100% полиэстер. Плотность 360 г/м².</strong></p><ul class="pn-care">' +
      '<li>Стирайте на деликатном режиме при температуре до 30 °C с вещами похожих цветов.</li>' +
      '<li>Стирайте без отбеливателя.</li><li>Сушите вдали от батареи и источников сильного тепла.</li>' +
      '<li>При глажке обходите принты и декоративные элементы.</li></ul></div></details>';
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
      photos.cancel();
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
      picture.classList.toggle('pn-cutout', frame.src === 'media/campaign/rider.webp');
      photos.show(image, frames, index);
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
        '"><img src="' + escape(entry.src) + '" decoding="async" loading="lazy" fetchpriority="low" alt=""></button>').join('');
      rail.scrollLeft = 0;
    }
    rail.querySelectorAll('button').forEach(button => {
      const active = Number(button.dataset.pnShot) === index;
      button.setAttribute('aria-pressed', String(active));
      if (active && product.open) positionThumbnail(button);
    });
  }
  function moveShot(direction) {
    if (photos.pending || (zoom.open && zoomPhotos.pending)) return;
    const length = state.frames.length - (zoom.open ? 1 : 0);
    showShot((state.shot + direction + length) % length);
    if (zoom.open) refreshZoom();
  }
  function refreshProduct(openingSrc) {
    const item = itemNow();
    find(product, '[data-pn-color-name]').textContent = api().colors[item.color].title;
    find(product, '[data-pn-trims]').hidden = item.color !== 'neon';
    product.querySelectorAll('input[type="radio"]').forEach(input => {
      const field = input.name.slice(3);
      input.checked = state[field] === input.value;
    });
    loadSeries(openingSrc);
  }
  function openProduct(type, color = 'pine', trim = 'pink', openingSrc) {
    if (!types.includes(type) || !api()) return;
    photos?.cancel();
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
      '<button type="button" class="pn-action" data-pn-add aria-haspopup="dialog">Оформить заказ</button>' + measurements(type) + careGuide() + ordering() + '</div></div>';
    photos = api().photoLoader(find(product, '.pn-stage'), product.querySelectorAll('[data-pn-step]'));
    api().bindSwipe(find(product, '[data-pn-zoom]'), moveShot);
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
    if (field !== 'size') refreshProduct();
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
    if (event.target.closest('[data-pn-zoom]')) openZoom();
    if (event.target.closest('[data-pn-params]')) {
      const current = find(product, '[name="pn-color"]:checked');
      current.closest('fieldset').scrollIntoView({ block: 'center', behavior: 'instant' });
      current.focus({ preventScroll: true });
    }
    if (!event.target.closest('[data-pn-add]')) return;
    const item = itemNow();
    read();
    if (pendingOrder?.items.some(entry => id(entry) === id(item))) {
      renderConfirmation(pendingOrder.items.length);
      show(choice);
      return;
    }
    if (!selection.some(entry => id(entry) === id(item))) selection.push(item);
    save();
    openSelection();
  });
  function message(items = selection) {
    const lines = items.map((item, index) =>
      (index + 1) + '. ' + api().products[item.type].title + ' — ' + colorName(item) + '. ' + itemSize(item) + '. ' + price(item.type)
    );
    return 'Здравствуйте! Мой выбор PEAK NEVER:\n\n' + lines.join('\n') + '\n\nЗа товары — ' + api().subtotal(items) + '. Подтвердите, пожалуйста, наличие и условия доставки.';
  }
  function itemCount(total) {
    const forms = { one: 'вещь', few: 'вещи', many: 'вещей' };
    return total + ' ' + forms[new Intl.PluralRules('ru').select(total)];
  }
  function cartRows() {
    return selection.map(item => {
      const title = api().products[item.type].title;
      const firstPhoto = api().gallery(item.type, item.color, item.trim || 'pink')[0];
      return '<li class="pn-row"><img src="' + escape(firstPhoto.src) + '" width="80" height="106" alt=""><div><h3>' + escape(title) + '</h3><p>' + escape(colorName(item)) + '</p><p>' + escape(itemSize(item)) + '</p><strong>' + price(item.type) + '</strong></div><button type="button" data-pn-remove="' + escape(id(item)) + '" aria-label="Убрать ' + escape(title + ', ' + colorName(item) + ', ' + itemSize(item)) + '">Убрать</button></li>';
    }).join('');
  }
  function renderSelection() {
    retryNotice.hidden = true;
    const heading = '<header class="pn-cart-head"><h2 id="pn-choice-title">Корзина</h2><p class="pn-summary-count"></p></header>';
    if (!selection.length) {
      if (pendingOrder) return renderConfirmation(pendingOrder.items.length);
      failedOrder = null;
      choice.innerHTML = closeButton + heading + '<p class="pn-empty">Корзина пока пуста. Выберите костюм или кофту в каталоге.</p><button class="pn-action" type="button" data-pn-browse>Перейти в каталог</button>';
      return;
    }
    if (!find(choice, '.pn-checkout-form')) {
      choice.innerHTML = closeButton + heading + '<ul class="pn-list" aria-label="Вещи в корзине"></ul><p class="pn-subtotal">За товары <strong></strong></p>' +
        '<form class="pn-checkout-form" method="post" action="https://formsubmit.co/ajax/' + orderEmail + '">' +
        '<label class="pn-contact-field"><span>Ваше имя</span><input type="text" name="customer" maxlength="80" required autocomplete="given-name" placeholder="Как к вам обращаться"></label>' +
        '<label class="pn-contact-field"><span>Телефон или Telegram</span><input type="text" name="contact" maxlength="64" required autocapitalize="none" spellcheck="false" placeholder="+7 900 000-00-00 или @primer"></label>' +
        '<fieldset class="pn-field pn-delivery"><legend>Доставка в пункт выдачи</legend><div class="pn-options">' +
        '<label class="pn-option"><input type="radio" name="delivery" value="СДЭК" required><span>СДЭК</span></label>' +
        '<label class="pn-option"><input type="radio" name="delivery" value="Ozon" required><span>Ozon</span></label>' +
        '</div></fieldset>' +
        '<label class="pn-contact-field"><span>Город или населённый пункт</span><input type="text" name="city" maxlength="120" required autocomplete="address-level2" placeholder="Например, Екатеринбург"></label>' +
        '<label class="pn-contact-field"><span>Адрес пункта выдачи</span><input type="text" name="pickup" maxlength="250" required autocomplete="off" placeholder="Улица, дом, корпус"></label>' +
        '<label class="pn-contact-field"><span>Комментарий к заказу (необязательно)</span><textarea name="comment" rows="2" maxlength="1000" placeholder="Например, вопрос о размере или доставке"></textarea></label>' +
        '<input type="text" name="_honey" hidden tabindex="-1" autocomplete="off">' +
        '<p class="pn-order-note">Менеджер подтвердит наличие вещей и согласует с вами стоимость доставки.</p>' +
        '<div class="pn-permission"><label><input type="checkbox" name="consent" required><span>Даю согласие на обработку персональных данных для оформления заявки</span></label>' +
        '<p><a href="consent.html" target="_blank" rel="noopener">Обработка персональных данных</a> · <a href="privacy.html" target="_blank" rel="noopener">Политика обработки данных</a></p></div>' +
        '<p class="pn-send-error" role="alert"></p>' +
        '<div class="pn-choice-actions"><button class="pn-action" type="submit">Отправить заявку менеджеру</button>' +
        '<button class="pn-cart-back" type="button" data-pn-browse>Продолжить покупки</button>' +
        '<button class="pn-cart-back" type="button" data-pn-copy>Скопировать список вещей</button></div></form>' +
        '<p class="pn-feedback" role="status"></p>';
    }
    find(choice, '.pn-list').innerHTML = cartRows();
    find(choice, '.pn-subtotal strong').textContent = api().subtotal(selection);
    find(choice, '.pn-summary-count').textContent = itemCount(selection.length);
    const error = find(choice, '.pn-send-error');
    error.replaceChildren();
    if (failedOrder) {
      const fields = find(choice, 'form').elements;
      // If another cart is open, keep any new contact information the shopper is typing.
      if (checkoutFields.every(name => !fields[name].value)) {
        for (const [key, value] of Object.entries(failedOrder.fields)) fields[key].value = value;
      }
      const link = document.createElement('a');
      link.textContent = 'напишите нам на почту';
      link.href = 'mailto:' + orderEmail + '?subject=' + encodeURIComponent(orderSubject) + '&body=' + encodeURIComponent(message());
      error.append(failedOrder.notice, link, '.');
    }
    updateSubmitButton();
    find(choice, '.pn-feedback').replaceChildren();
    find(choice, '.pn-manual')?.remove();
  }
  function updateSubmitButton() {
    const submit = find(choice, '[type="submit"]');
    if (!submit) return;
    submit.disabled = Boolean(pendingOrder);
    submit.textContent = pendingOrder ? 'Предыдущая заявка ещё в пути' :
      failedOrder ? 'Отправить ещё раз' : 'Отправить заявку менеджеру';
  }
  function renderConfirmation(total) {
    choice.innerHTML = closeButton + '<section class="pn-confirmation"><span class="pn-confirm-mark" aria-hidden="true">' + svg('m5 12 4.5 4.5L19 7') + '</span>' +
      '<h2 id="pn-choice-title" tabindex="-1">Заявка отправлена</h2>' +
      '<p class="pn-summary-count">В заявке ' + itemCount(total) + '</p>' +
      '<p class="pn-confirm-copy" role="status">Спасибо! Как только менеджер получит заявку, он свяжется с вами и уточнит детали заказа.</p>' +
      '<button class="pn-action" type="button" data-pn-browse>Вернуться в каталог</button></section>';
    choice.scrollTop = 0;
    find(choice, 'h2').focus({ preventScroll: true });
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
  const zoomPhotos = api().photoLoader(zoom, zoom.querySelectorAll('[data-pn-step]'));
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
    zoomPhotos.show(zoomImage, state.frames, state.shot, () => fitZoom(), false);
    zoomImage.alt = api().products[state.type].title + ', ' + colorName(itemNow()) + '. ' + frame.label;
    zoomImage.classList.toggle('pn-cutout', frame.src === 'media/campaign/rider.webp');
    find(zoom, '#pn-zoom-title').textContent = frame.label;
    find(zoom, '.pn-zoom-count').textContent = (state.shot + 1) + ' / ' + (state.frames.length - 1);
    setZoomScale(false);
  }
  function openZoom() {
    if (zoom.open) return;
    zoom.showModal();
    refreshZoom();
  }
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
    if (zoom.open) return;
    zoomPhotos.cancel();
    if (product.open) find(product, '[data-pn-zoom]').focus({ preventScroll: true });
  });
  product.addEventListener('close', () => {
    if (!product.open) photos?.cancel();
  });
  function galleryKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!zoom.open && !event.target.closest('.pn-gallery, .pn-close')) return;
    if (event.target.closest('video') || (zoom.open && enlarged && event.target === zoomWindow)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (event.repeat) return;
    const thumbHadFocus = event.target.hasAttribute('data-pn-shot');
    moveShot(event.key === 'ArrowLeft' ? -1 : 1);
    if (thumbHadFocus) {
      const next = find(product, '.pn-thumbs [aria-pressed="true"]') || find(product, '[data-pn-group="film"]');
      next.focus({ preventScroll: true });
    }
  }
  product.addEventListener('keydown', galleryKeys);
  zoom.addEventListener('keydown', galleryKeys);
  api().bindSwipe(zoomWindow, moveShot, () => !enlarged);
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
    status.textContent = copied ? 'Список вещей скопирован.' : 'Текст выделен. Выберите «Копировать».';
  }
  function orderPayload(form, items, isPhone) {
    const fields = form.elements;
    const data = {
      _subject: orderSubject,
      _template: 'table',
      _url: location.origin + location.pathname,
      _honey: fields._honey.value,
      'Имя покупателя': fields.customer.value.trim(),
      [isPhone ? 'Телефон' : 'Telegram']: fields.contact.value.trim(),
      'Служба доставки': fields.delivery.value,
      'Город или населённый пункт': fields.city.value.trim(),
      'Адрес ПВЗ': fields.pickup.value.trim(),
      'Количество позиций': String(items.length)
    };
    items.forEach((item, index) => {
      data['Товар ' + (index + 1)] = [api().products[item.type].title, colorName(item), itemSize(item), price(item.type)].join(' · ');
    });
    data['За товары без доставки'] = api().subtotal(items);
    const comment = fields.comment.value.trim();
    if (comment) data['Комментарий'] = comment;
    const body = new URLSearchParams();
    for (const [label, value] of Object.entries(data)) {
      // FormSubmit normalizes ordinary spaces in form keys. A four-per-em space keeps email labels readable and wrappable.
      body.append(label.replaceAll(' ', '\u2005'), value);
    }
    return body;
  }
  async function sendOrder(form, items, isPhone) {
    const payload = orderPayload(form, items, isPhone);
    // Keep contact and pickup details only in this page's memory for a possible retry.
    const fields = Object.fromEntries(checkoutFields.map(name => [name, form.elements[name].value]));
    pendingOrder = { items };
    failedOrder = null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    let needsActivation = false;
    try {
      if (!navigator.onLine) throw new Error('Offline');
      const request = fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: payload,
        keepalive: true,
        signal: controller.signal,
        credentials: 'omit',
        redirect: 'error'
      });
      // These are exactly the items reviewed on submit. Further additions belong to a new cart.
      selection = [];
      save();
      renderConfirmation(items.length);
      const response = await request;
      if (!response.ok) throw new Error('Order request failed');
      const result = await response.json();
      needsActivation = /needs activation/i.test(result.message || '');
      if (result.success !== true && result.success !== 'true') throw new Error('Submission was rejected');
    } catch {
      const notice = needsActivation
        ? 'Сервис ожидает подтверждения почты магазина. Чтобы связаться с менеджером, '
        : 'Не удалось подтвердить отправку. Проверьте корзину и попробуйте ещё раз или ';
      pendingOrder = null;
      failedOrder = { fields, notice };
      read();
      selection = clean([...items, ...selection]);
      save();
      if (choice.open) {
        renderSelection();
        const error = find(choice, '.pn-send-error');
        error.scrollIntoView({ block: 'center', behavior: 'instant' });
        find(choice, '[type="submit"]').focus({ preventScroll: true });
      } else {
        retryNotice.hidden = false;
        find(retryNotice, '[role="alert"]').textContent = 'Не удалось подтвердить отправку. Товары вернулись в корзину.';
      }
      return;
    } finally {
      clearTimeout(timeout);
    }
    pendingOrder = null;
    const receipt = find(choice, '.pn-confirm-copy');
    if (receipt) receipt.textContent = 'Спасибо! Менеджер PEAK NEVER свяжется с вами и уточнит детали заказа.';
    updateSubmitButton();
  }
  choice.addEventListener('input', event => {
    if (event.target.name === 'delivery') {
      for (const radio of event.target.form.elements.delivery) radio.setCustomValidity('');
    } else {
      event.target.setCustomValidity('');
    }
    if (failedOrder && Object.hasOwn(failedOrder.fields, event.target.name)) {
      failedOrder.fields[event.target.name] = event.target.value;
    }
  });
  choice.addEventListener('invalid', event => {
    if (!event.target.validity.valueMissing) return;
    const message = requiredMessages[event.target.name];
    if (message) event.target.setCustomValidity(message);
  }, true);
  choice.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    if (pendingOrder || !form.matches('.pn-checkout-form') || form.elements._honey.value) return;
    if (!form.elements.consent.reportValidity()) return;
    for (const name of ['customer', 'city', 'pickup']) {
      const field = form.elements[name];
      if (!field.value.trim()) {
        field.setCustomValidity(requiredMessages[name]);
        field.reportValidity();
        return;
      }
    }
    const contact = form.elements.contact;
    const value = contact.value.trim();
    const isPhone = /^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''));
    const isTelegram = /^(?:@|(?:https?:\/\/)?t\.me\/)[a-z][a-z0-9_]{3,31}$/i.test(value);
    if (!isPhone && !isTelegram) {
      contact.setCustomValidity('Введите телефон с кодом или имя в Telegram, например @primer.');
      contact.reportValidity();
      return;
    }
    // Keep an order from consuming cart changes the shopper hasn't reviewed.
    const displayed = Array.from(choice.querySelectorAll('[data-pn-remove]'), button => button.dataset.pnRemove);
    read();
    if (!selection.length || displayed.join(',') !== selection.map(id).join(',')) {
      count(); renderSelection();
      const feedback = find(choice, '.pn-feedback');
      if (feedback) feedback.textContent = 'Корзина изменилась. Проверьте состав заявки.';
      return;
    }
    sendOrder(form, selection.slice(), isPhone);
  });
  choice.addEventListener('close', () => {
    if (!choice.open) choice.replaceChildren();
  });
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
      const index = Array.from(choice.querySelectorAll('[data-pn-remove]')).indexOf(remove);
      read();
      selection = selection.filter(entry => id(entry) !== remove.dataset.pnRemove);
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
    if (choice.open && !find(choice, '.pn-confirmation')) renderSelection();
  });
  window.openProduct = openProduct;
  window.openSelection = openSelection;
  read(); count();
})();
