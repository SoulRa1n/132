// Листва — корзина: состояние, промокоды, доставка, страница cart.html
// и сводка заказа на order.html. Корзина хранится в localStorage
// в виде массива [{ id, qty }], всё остальное берётся из data.js.

const CART_KEY = 'listva-cart';
const PROMO_KEY = 'listva-promo';

const DELIVERY = {
  courier: { label: 'Курьер по Москве', price: 390, freeFrom: 3000 },
  region: { label: 'Курьер по области', price: 590, freeFrom: 5000 },
  pickup: { label: 'Самовывоз', price: 0, freeFrom: 0 },
};

const PROMO_CODES = {
  ЛИСТВА10: { type: 'percent', value: 10, minTotal: 0, text: 'скидка 10% на товары' },
  ЗЕЛЕНЬ500: { type: 'fixed', value: 500, minTotal: 4000, text: '500 ₽ при заказе от 4 000 ₽' },
};

let cart = loadCart();

// Загружаем корзину и отбрасываем то, чего уже нет в каталоге или в наличии
function loadCart() {
  const saved = readStorage(CART_KEY, []);
  if (!Array.isArray(saved)) {
    return [];
  }
  return saved
    .map((item) => ({ id: Number(item.id), qty: Math.floor(Number(item.qty)) }))
    .filter((item) => {
      const product = getProductById(item.id);
      return product && product.isAvailable && item.qty > 0;
    })
    .map((item) => ({ id: item.id, qty: Math.min(item.qty, getProductById(item.id).stock) }));
}

function saveCart() {
  writeStorage(CART_KEY, cart);
  updateCartCounter();
  document.dispatchEvent(new CustomEvent('cart:change'));
}

function getCartQty(id) {
  const item = cart.find((entry) => entry.id === id);
  return item ? item.qty : 0;
}

// Возвращает текст для уведомления: добавили или упёрлись в остаток на складе
function addToCart(id, qty = 1) {
  const product = getProductById(id);
  if (!product || !product.isAvailable) {
    return { ok: false, message: 'Этого товара сейчас нет в наличии' };
  }
  const current = getCartQty(id);
  if (current + qty > product.stock) {
    return { ok: false, message: `На складе только ${product.stock} шт. — больше добавить нельзя` };
  }
  if (current > 0) {
    cart = cart.map((item) => (item.id === id ? { id, qty: current + qty } : item));
  } else {
    cart = [...cart, { id, qty }];
  }
  saveCart();
  return { ok: true, message: `«${product.title}» в корзине: ${current + qty} шт.` };
}

function setCartQty(id, qty) {
  const product = getProductById(id);
  if (!product) {
    return;
  }
  const safeQty = Math.min(Math.max(Math.floor(qty) || 0, 0), product.stock);
  if (safeQty === 0) {
    removeFromCart(id);
    return;
  }
  cart = cart.map((item) => (item.id === id ? { id, qty: safeQty } : item));
  saveCart();
}

function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
}

function clearCart() {
  cart = [];
  saveCart();
}

function restoreCart(items) {
  cart = items;
  saveCart();
}

// Строки корзины с данными товара и суммой по каждой позиции
function getCartLines() {
  return cart.map((item) => {
    const product = getProductById(item.id);
    return { product, qty: item.qty, sum: product.price * item.qty };
  });
}

function getCartCount() {
  return cart.reduce((total, item) => total + item.qty, 0);
}

function getSubtotal() {
  return getCartLines().reduce((total, line) => total + line.sum, 0);
}

// ---------- Промокоды ----------
function normalizePromo(code) {
  return code.trim().toUpperCase().replace(/Ё/g, 'Е').replace(/\s+/g, '');
}

function getActivePromo() {
  const code = readStorage(PROMO_KEY, null);
  return typeof code === 'string' && PROMO_CODES[code] ? code : null;
}

function applyPromo(rawCode) {
  const code = normalizePromo(rawCode);
  if (!code) {
    return { ok: false, message: 'Введите промокод' };
  }
  const promo = PROMO_CODES[code];
  if (!promo) {
    return { ok: false, message: 'Такого промокода нет. Проверьте раскладку и написание.' };
  }
  if (getSubtotal() < promo.minTotal) {
    return { ok: false, message: `Промокод ${code} действует при заказе от ${formatPrice(promo.minTotal)}` };
  }
  writeStorage(PROMO_KEY, code);
  return { ok: true, message: `Промокод ${code} применён: ${promo.text}` };
}

function removePromo() {
  removeStorage(PROMO_KEY);
}

function getDiscount(subtotal) {
  const code = getActivePromo();
  if (!code) {
    return 0;
  }
  const promo = PROMO_CODES[code];
  if (subtotal < promo.minTotal) {
    return 0;
  }
  if (promo.type === 'percent') {
    return Math.round((subtotal * promo.value) / 100);
  }
  return Math.min(promo.value, subtotal);
}

// ---------- Итоги ----------
function getTotals(method = 'courier') {
  const delivery = DELIVERY[method] || DELIVERY.courier;
  const subtotal = getSubtotal();
  const discount = getDiscount(subtotal);
  const goods = subtotal - discount;
  const isFree = goods >= delivery.freeFrom;
  const deliveryCost = subtotal === 0 || isFree ? 0 : delivery.price;
  return {
    count: getCartCount(),
    subtotal,
    discount,
    delivery: deliveryCost,
    deliveryLabel: delivery.label,
    freeFrom: delivery.freeFrom,
    leftToFree: Math.max(delivery.freeFrom - goods, 0),
    total: goods + deliveryCost,
  };
}

// ---------- Счётчик в шапке ----------
function updateCartCounter() {
  const count = getCartCount();
  document.querySelectorAll('[data-cart-count]').forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
  document.querySelectorAll('[data-cart-link]').forEach((link) => {
    const label = count === 0 ? 'Корзина пуста' : `Корзина: ${count} ${plural(count, ['товар', 'товара', 'товаров'])}`;
    link.setAttribute('aria-label', label);
  });
}

// ---------- Страница корзины ----------
function createCartItem(line) {
  const { product, qty, sum } = line;
  const item = createEl('li', 'cart-item');
  item.dataset.id = String(product.id);

  const image = createEl('img', 'cart-item__image');
  image.src = `images/plants/${product.slug}-480.png`;
  image.alt = '';
  image.width = 96;
  image.height = 96;
  image.loading = 'lazy';

  const info = createEl('div', 'cart-item__info');
  const title = createEl('a', 'cart-item__title', product.title);
  title.href = `product.html?id=${product.id}`;
  const meta = createEl('p', 'cart-item__meta', `${categories[product.category]} · ${formatPrice(product.price)} за шт.`);
  info.append(title, meta);

  const stepper = createEl('div', 'stepper');
  const minus = createEl('button', 'stepper__button');
  minus.type = 'button';
  minus.dataset.action = 'decrease';
  minus.setAttribute('aria-label', `Уменьшить количество: ${product.title}`);
  minus.append(createIcon('minus'));

  const inputId = `qty-${product.id}`;
  const label = createEl('label', 'visually-hidden', `Количество: ${product.title}`);
  label.htmlFor = inputId;
  const input = createEl('input', 'stepper__input');
  input.id = inputId;
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = '1';
  input.max = String(product.stock);
  input.value = String(qty);
  input.dataset.action = 'qty';

  const plus = createEl('button', 'stepper__button');
  plus.type = 'button';
  plus.dataset.action = 'increase';
  plus.disabled = qty >= product.stock;
  plus.setAttribute('aria-label', `Увеличить количество: ${product.title}`);
  plus.append(createIcon('plus'));
  stepper.append(minus, label, input, plus);

  const total = createEl('p', 'cart-item__sum', formatPrice(sum));

  const remove = createEl('button', 'cart-item__remove');
  remove.type = 'button';
  remove.dataset.action = 'remove';
  remove.setAttribute('aria-label', `Удалить из корзины: ${product.title}`);
  remove.append(createIcon('trash'));

  item.append(image, info, stepper, total, remove);
  return item;
}

function renderSummaryRows(list, totals) {
  const rows = [
    [`Товары, ${totals.count} шт.`, formatPrice(totals.subtotal)],
  ];
  if (totals.discount > 0) {
    rows.push([`Промокод ${getActivePromo()}`, `−${formatPrice(totals.discount)}`]);
  }
  rows.push([totals.deliveryLabel, totals.delivery === 0 ? 'бесплатно' : formatPrice(totals.delivery)]);

  list.replaceChildren();
  rows.forEach(([label, value]) => {
    const row = createEl('li', 'summary__item');
    row.append(createEl('span', '', label), createEl('span', '', value));
    list.append(row);
  });
  const totalRow = createEl('li', 'summary__item summary__item--total');
  totalRow.append(createEl('strong', '', 'Итого'), createEl('strong', '', formatPrice(totals.total)));
  list.append(totalRow);
}

function renderFreeDelivery(root, totals) {
  const bar = root.querySelector('[data-free-bar]');
  const text = root.querySelector('[data-free-text]');
  if (!bar || !text) {
    return;
  }
  if (totals.freeFrom === 0) {
    bar.hidden = true;
    text.textContent = 'Самовывоз из шоурума всегда бесплатный.';
    return;
  }
  bar.hidden = false;
  bar.max = totals.freeFrom;
  bar.value = Math.min(totals.freeFrom - totals.leftToFree, totals.freeFrom);
  text.textContent = totals.leftToFree > 0
    ? `До бесплатной доставки осталось ${formatPrice(totals.leftToFree)}`
    : 'Доставка бесплатная';
}

function renderPromoState(form, message) {
  const status = form.querySelector('[data-promo-status]');
  const active = form.querySelector('[data-promo-active]');
  const activeText = form.querySelector('[data-promo-active-text]');
  const code = getActivePromo();
  active.hidden = !code;
  if (code) {
    activeText.textContent = `Промокод ${code}: ${PROMO_CODES[code].text}`;
  }
  if (message) {
    status.textContent = message.text;
    status.classList.toggle('form-message--error', !message.ok);
    status.classList.toggle('form-message--success', message.ok);
  }
}

function renderCartPage() {
  const root = document.querySelector('#cart-root');
  const list = root.querySelector('#cart-list');
  const empty = document.querySelector('#cart-empty');
  const lines = getCartLines();

  list.replaceChildren(...lines.map(createCartItem));
  root.hidden = lines.length === 0;
  empty.hidden = lines.length > 0;

  const totals = getTotals('courier');
  renderSummaryRows(root.querySelector('#cart-summary-list'), totals);
  renderFreeDelivery(root, totals);

  const heading = document.querySelector('#cart-count');
  heading.textContent = lines.length === 0
    ? 'Корзина пуста'
    : `${totals.count} ${plural(totals.count, ['товар', 'товара', 'товаров'])} на ${formatPrice(totals.subtotal)}`;
}

function initCartPage() {
  const root = document.querySelector('#cart-root');
  if (!root) {
    return;
  }
  const list = root.querySelector('#cart-list');

  // Делегирование: один обработчик на весь список вместо обработчика на каждую кнопку
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }
    const id = Number(button.closest('.cart-item').dataset.id);
    const action = button.dataset.action;
    if (action === 'increase') {
      setCartQty(id, getCartQty(id) + 1);
    } else if (action === 'decrease') {
      setCartQty(id, getCartQty(id) - 1);
    } else if (action === 'remove') {
      const product = getProductById(id);
      const snapshot = [...cart];
      removeFromCart(id);
      showToast(`«${product.title}» удалён из корзины`, { label: 'Вернуть', onClick: () => restoreCart(snapshot) });
    }
    // saveCart() уже вызвал перерисовку через событие cart:change.
    // Возвращаем фокус на ту же кнопку после перерисовки, а если строки нет — на заголовок
    const again = list.querySelector(`.cart-item[data-id="${id}"] [data-action="${action}"]`);
    if (again && !again.disabled) {
      again.focus();
    } else {
      document.querySelector('#cart-title').focus();
    }
  });

  list.addEventListener('change', (event) => {
    if (event.target.dataset.action !== 'qty') {
      return;
    }
    const id = Number(event.target.closest('.cart-item').dataset.id);
    setCartQty(id, Number(event.target.value));
  });

  document.querySelector('#cart-clear').addEventListener('click', () => {
    const snapshot = [...cart];
    clearCart();
    document.querySelector('#cart-title').focus();
    showToast('Корзина очищена', { label: 'Вернуть', onClick: () => restoreCart(snapshot) });
  });

  const promoForm = document.querySelector('#promo-form');
  promoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = promoForm.querySelector('#promo-code');
    const result = applyPromo(input.value);
    input.setAttribute('aria-invalid', String(!result.ok));
    if (result.ok) {
      input.value = '';
    }
    renderPromoState(promoForm, { ok: result.ok, text: result.message });
    renderCartPage();
  });

  promoForm.querySelector('[data-promo-remove]').addEventListener('click', () => {
    removePromo();
    renderPromoState(promoForm, { ok: true, text: 'Промокод отменён' });
    renderCartPage();
    promoForm.querySelector('#promo-code').focus();
  });

  // Изменения из другой вкладки или кнопка «Вернуть» в уведомлении
  document.addEventListener('cart:change', renderCartPage);
  renderPromoState(promoForm);
  renderCartPage();
}

// ---------- Сводка на странице заказа ----------
function renderOrderSummary(method) {
  const summary = document.querySelector('#order-summary');
  if (!summary) {
    return;
  }
  const lines = getCartLines();
  const goods = summary.querySelector('#order-goods');
  goods.replaceChildren();
  lines.forEach((line) => {
    const row = createEl('li', 'summary__item summary__item--goods');
    row.append(createEl('span', '', `${line.product.title} × ${line.qty}`), createEl('span', '', formatPrice(line.sum)));
    goods.append(row);
  });
  summary.querySelector('#order-empty').hidden = lines.length > 0;
  const totals = getTotals(method);
  renderSummaryRows(summary.querySelector('#order-totals'), totals);
  summary.querySelector('#order-totals').hidden = lines.length === 0;
  renderFreeDelivery(summary, totals);
}

// Другая вкладка изменила корзину — подхватываем новое состояние
window.addEventListener('storage', (event) => {
  if (event.key === CART_KEY || event.key === PROMO_KEY) {
    cart = loadCart();
    updateCartCounter();
    document.dispatchEvent(new CustomEvent('cart:change'));
  }
});
