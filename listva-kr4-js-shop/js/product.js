// Листва — страница товара. Какой товар показать, решает параметр ?id= в адресе:
// product.html?id=6 — антуриум. Без параметра открывается первый товар,
// с несуществующим id показывается сообщение «Товар не найден».

function getProductFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('id');
  return getProductById(raw === null ? 1 : raw);
}

function getSpecRows(product) {
  const rows = [['Раздел каталога', categories[product.category]]];
  if (product.category === 'pots') {
    rows.push(['Размер', product.slug === 'kit' ? 'Коробка 30 × 20 × 15 см' : `Диаметр ${product.height} см`]);
  } else {
    rows.push(
      ['Латинское название', product.latin],
      ['Высота с горшком', `${product.height} см`],
      ['Освещение', product.light],
      ['Полив', product.water],
      ['Безопасно для кошек и собак', product.petSafe ? 'Да' : 'Нет, ставьте выше'],
    );
  }
  rows.push(
    ['Рейтинг покупателей', `${product.rating.toFixed(1).replace('.', ',')} из 5`],
    ['Наличие', product.isAvailable ? `${product.stock} шт. на складе` : 'Ожидается поставка'],
  );
  return rows;
}

function renderSpecs(tbody, product) {
  tbody.replaceChildren();
  getSpecRows(product).forEach(([name, value]) => {
    const row = document.createElement('tr');
    const head = createEl('th', '', name);
    head.scope = 'row';
    row.append(head, createEl('td', '', value));
    tbody.append(row);
  });
}

function renderBadges(container, product) {
  container.replaceChildren();
  if (product.badge) {
    container.append(createEl('span', 'tag', badges[product.badge]));
  }
  if (product.isAvailable && product.stock <= 5) {
    container.append(createEl('span', 'tag tag--accent', `Осталось ${product.stock} шт.`));
  }
  if (product.petSafe) {
    container.append(createEl('span', 'tag', 'Безопасно для животных'));
  }
}

function renderCare(list, product) {
  list.replaceChildren();
  const items = product.category === 'pots'
    ? [['Раздел', categories[product.category]], ['Рейтинг', String(product.rating).replace('.', ',')]]
    : [['Свет', product.light], ['Полив', product.water], ['Высота', `${product.height} см`]];
  items.forEach(([label, value]) => {
    const item = createEl('li', 'product__care-item');
    item.append(createEl('span', 'product__care-label', label), createEl('span', 'product__care-value', value));
    list.append(item);
  });
}

// Похожие товары: тот же раздел, в наличии; если мало — добавляем кашпо и наборы
function getRelated(product) {
  const sameCategory = products.filter((item) => item.category === product.category && item.id !== product.id && item.isAvailable);
  const extras = products.filter((item) => item.category === 'pots' && item.id !== product.id);
  return [...sameCategory, ...extras].filter((item, index, list) => list.indexOf(item) === index).slice(0, 3);
}

function initProductPage() {
  const root = document.querySelector('#product-root');
  if (!root) {
    return;
  }
  const product = getProductFromUrl();
  const missing = document.querySelector('#product-missing');
  const details = document.querySelectorAll('[data-product-section]');

  if (!product) {
    root.hidden = true;
    details.forEach((section) => { section.hidden = true; });
    // Заголовок h1 переносим в блок сообщения, чтобы на странице остался ровно один видимый h1
    const title = root.querySelector('#product-title');
    title.textContent = 'Товар не найден';
    missing.prepend(title);
    missing.hidden = false;
    document.querySelector('#crumb-current').textContent = 'Товар не найден';
    document.title = 'Товар не найден — Листва';
    return;
  }

  document.title = `${product.title} — Листва`;
  const crumbCategory = document.querySelector('#crumb-category');
  crumbCategory.textContent = categories[product.category];
  crumbCategory.href = `catalog.html?category=${product.category}`;
  document.querySelector('#crumb-current').textContent = product.title;

  const media = root.querySelector('#product-media');
  media.replaceChildren(createPicture(product, { sizes: '(min-width: 768px) 50vw, 100vw', loading: 'eager' }));

  renderBadges(root.querySelector('#product-badges'), product);
  root.querySelector('#product-title').textContent = product.title;
  root.querySelector('#product-latin').textContent = product.latin;
  root.querySelector('#product-description').textContent = product.description;

  const price = root.querySelector('#product-price');
  price.replaceChildren(document.createTextNode(formatPrice(product.price)));
  if (product.oldPrice) {
    price.append(' ', createEl('s', 'product-card__old-price', formatPrice(product.oldPrice)));
  }
  renderCare(root.querySelector('#product-care'), product);

  const favorite = createFavoriteButton(product, 'favorite-button--large');
  root.querySelector('#product-favorite').replaceChildren(favorite);
  document.addEventListener('favorites:change', () => updateFavoriteButton(favorite, product));

  const buyForm = root.querySelector('#buy-form');
  const qtyInput = buyForm.querySelector('#buy-qty');
  const status = root.querySelector('#buy-status');

  function showCartStatus() {
    const inCart = getCartQty(product.id);
    status.replaceChildren();
    if (inCart > 0) {
      const link = createEl('a', '', 'Перейти в корзину');
      link.href = 'cart.html';
      status.append(`В корзине ${inCart} шт. `, link);
    }
  }

  if (product.isAvailable) {
    qtyInput.max = String(product.stock);
    buyForm.addEventListener('click', (event) => {
      const button = event.target.closest('[data-step]');
      if (!button) {
        return;
      }
      const next = Number(qtyInput.value) + Number(button.dataset.step);
      qtyInput.value = String(Math.min(Math.max(next, 1), product.stock));
    });
    buyForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const qty = Math.floor(Number(qtyInput.value));
      if (!Number.isFinite(qty) || qty < 1) {
        status.textContent = 'Укажите количество от 1';
        qtyInput.focus();
        return;
      }
      const result = addToCart(product.id, qty);
      showToast(result.message);
      qtyInput.value = '1';
      if (!result.ok) {
        status.textContent = result.message;
        return;
      }
      showCartStatus();
    });
    document.addEventListener('cart:change', showCartStatus);
    showCartStatus();
  } else {
    buyForm.querySelectorAll('input, button').forEach((control) => { control.disabled = true; });
    buyForm.querySelector('[type="submit"]').textContent = 'Нет в наличии';
    status.textContent = 'Растение закончилось. Поставка ожидается в декабре.';
  }

  renderSpecs(document.querySelector('#product-specs'), product);
  renderProductList(document.querySelector('#related-grid'), getRelated(product), 'h3');
  root.hidden = false;
}
