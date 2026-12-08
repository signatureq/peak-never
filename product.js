(() => {
  'use strict';

  const types = ['suit', 'jacket'];
  const colors = ['pine', 'cocoa', 'sand', 'neon'];
  const trims = { pink: 'Розовая', dark: 'Тёмная' };
  const sizes = { M: 'M (46–48)', L: 'L (48–50)', OS: 'Единый оверсайз' };
  const shots = [
    ['front', 'Вид спереди'], ['back', 'Вид сзади'], ['detail', 'Детали'],
    ['styled', 'В образе'], ['film', 'Видео расцветки']
  ];
  const key = 'peak-never-selection-v1';
  const product = document.createElement('dialog');
  const choice = document.createElement('dialog');
  const api = () => window.PEAK;
  const find = (root, selector) => root.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const closeIcon = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const playIcon = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"/></svg>';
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
  function photo(item, shot) { return api().photos(item.type, item.color, item.trim || 'pink', shot); }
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
    return '<details class="pn-guide"><summary>Замеры изделия</summary><div>' +
      table(top, type === 'suit' ? 'Верх костюма · оверсайз' : 'Кофта · оверсайз') +
      (type === 'suit' ? table([['Длина по боковому шву', '114'], ['Обхват по талии', '70–106'], ['Обхват по бёдрам', '114']], 'Брюки · M (46–48)') + '<p>Замеры брюк L уточняются.</p>' : '') +
      '<p>Измерения сняты с изделия в разложенном виде.</p></div></details>';
  }
  function showShot() {
    const stage = find(product, '.pn-stage');
    const item = itemNow();
    const [shot, label] = shots[state.shot];
    stage.querySelector('video')?.pause();
    stage.replaceChildren();
    const title = api().products[item.type].title;
    if (shot === 'film') {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.poster = api().film(item.type, item.color, 'webp');
      video.src = api().film(item.type, item.color, 'mp4');
      video.setAttribute('aria-label', title + ', видео расцветки «' + api().colors[item.color].title + '»');
      stage.append(video);
    } else {
      const img = new Image();
      img.src = photo(item, shot);
      img.alt = title + ', ' + colorName(item) + '. ' + label;
      img.width = 1008;
      img.height = 1344;
      stage.append(img);
    }
    product.querySelectorAll('[data-pn-shot]').forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === state.shot));
    });
  }
  function updateAddButton() {
    const alreadyChosen = selection.some(entry => id(entry) === id(itemNow()));
    find(product, '[data-pn-add]').textContent = alreadyChosen ? 'Открыть мой выбор' : 'Добавить в мой выбор';
  }
  function refreshProduct() {
    const item = itemNow();
    find(product, '[data-pn-color-name]').textContent = api().colors[item.color].title;
    find(product, '[data-pn-trims]').hidden = item.color !== 'neon';
    product.querySelectorAll('input[type="radio"]').forEach(input => {
      const field = input.name.slice(3);
      input.checked = state[field] === input.value;
    });
    product.querySelectorAll('[data-pn-shot] img').forEach((img, i) => {
      img.src = i === 4 ? api().film(item.type, item.color, 'webp') : photo(item, shots[i][0]);
    });
    updateAddButton();
    showShot();
  }
  function openProduct(type, color = 'pine', trim = 'pink') {
    if (!types.includes(type) || !api()) return;
    read();
    state = { type, color: colors.includes(color) ? color : 'pine', trim: Object.hasOwn(trims, trim) ? trim : 'pink', size: type === 'suit' ? 'M' : 'OS', shot: 0 };
    const model = api().products[type];
    const swatches = colors.map(value => {
      const option = api().colors[value];
      return '<label class="pn-swatch" title="' + escape(option.title) + '"><input type="radio" name="pn-color" value="' + value + '" aria-label="' + escape(option.title) + '"><span style="--pn-swatch:' + escape(option.hex) + '"></span></label>';
    }).join('');
    const thumbs = shots.map(([, label], i) => '<button type="button" data-pn-shot="' + i + '" aria-label="' + label + '" aria-pressed="false"><img alt="">' + (i === 4 ? '<i>' + playIcon + '</i>' : '') + '</button>').join('');
    product.innerHTML = closeButton + '<div class="pn-product-layout"><div class="pn-gallery"><div class="pn-stage"></div><div class="pn-thumbs" role="group" aria-label="Фото и видео">' + thumbs + '</div></div>' +
      '<div class="pn-info"><h2 id="pn-product-title">' + escape(model.title) + '</h2><p class="pn-price">' + escape(price(type)) + '</p><p class="pn-desc">' + escape(model.description) + '</p>' +
      '<fieldset class="pn-field"><legend>Цвет <strong data-pn-color-name></strong></legend><div class="pn-swatches">' + swatches + '</div></fieldset>' +
      '<fieldset class="pn-field" data-pn-trims><legend>Отделка</legend><div class="pn-options">' + Object.entries(trims).map(([v, n]) => radio('pn-trim', v, n)).join('') + '</div></fieldset>' +
      (type === 'suit' ? '<fieldset class="pn-field"><legend>Размер брюк</legend><div class="pn-options">' + ['M', 'L'].map(v => radio('pn-size', v, sizes[v])).join('') + '</div><p class="pn-small">Верх костюма — единый оверсайз.</p></fieldset>' : '<div class="pn-field"><span class="pn-field-title">Размер</span><p class="pn-single">Единый оверсайз</p></div>') +
      measurements(type) + '<button type="button" class="pn-action" data-pn-add></button></div></div>';
    refreshProduct();
    show(product);
  }
  product.addEventListener('change', event => {
    const input = event.target;
    if (!input.matches('input[type="radio"][name^="pn-"]')) return;
    const field = input.name.slice(3);
    state[field] = input.value;
    if (field === 'size') { updateAddButton(); return; }
    state.shot = 0;
    refreshProduct();
  });
  product.addEventListener('click', event => {
    const shot = event.target.closest('[data-pn-shot]');
    if (shot) { state.shot = Number(shot.dataset.pnShot); showShot(); }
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
      return '<li class="pn-row"><img src="' + escape(photo(item, 'front')) + '" width="80" height="106" alt=""><div><h3>' + escape(title) + '</h3><p>' + escape(colorName(item)) + '</p><p>' + escape(itemSize(item)) + '</p></div><button type="button" data-pn-remove="' + index + '" aria-label="Убрать ' + escape(title + ', ' + colorName(item) + ', ' + itemSize(item)) + '">Убрать</button></li>';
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
