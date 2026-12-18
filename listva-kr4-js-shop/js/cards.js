// Листва — карточка товара. Используется в каталоге, на главной
// и в блоке «С этим растением берут» на странице товара.

const IMAGE_WIDTHS = [480, 640, 960];
const CARD_SIZES = '(min-width: 1280px) 290px, (min-width: 1024px) 30vw, (min-width: 600px) 45vw, 100vw';

function buildSrcset(slug, format) {
  return IMAGE_WIDTHS.map((width) => `images/plants/${slug}-${width}.${format} ${width}w`).join(', ');
}

// <picture> с WebP и PNG в трёх размерах, как в КР № 3
function createPicture(product, options) {
  const picture = document.createElement('picture');
  const source = document.createElement('source');
  source.type = 'image/webp';
  source.srcset = buildSrcset(product.slug, 'webp');
  source.sizes = options.sizes;

  const image = createEl('img', options.className);
  image.src = `images/plants/${product.slug}-640.png`;
  image.srcset = buildSrcset(product.slug, 'png');
  image.sizes = options.sizes;
  image.alt = product.category === 'pots' ? product.title : `${product.title} в терракотовом горшке`;
  image.width = 640;
  image.height = 640;
  image.loading = options.loading || 'lazy';
  image.decoding = 'async';

  picture.append(source, image);
  return picture;
}

function getChips(product) {
  if (product.category === 'pots') {
    return [product.slug === 'kit' ? 'в комплекте 4 предмета' : `Ø ${product.height} см`];
  }
  return [`Свет: ${product.light.toLowerCase()}`, `Высота ${product.height} см`];
}

// Кнопка «В корзину» знает, сколько штук уже лежит в корзине
function updateCartButton(button, product) {
  const qty = getCartQty(product.id);
  button.textContent = qty > 0 ? `В корзине: ${qty}` : 'В корзину';
  button.classList.toggle('button--outline', qty > 0);
  button.setAttribute('aria-label', qty > 0
    ? `${product.title}: в корзине ${qty} шт., добавить ещё`
    : `Добавить в корзину: ${product.title}`);
}

function createCartButton(product, className) {
  const button = createEl('button', `button ${className || ''}`.trim());
  button.type = 'button';
  updateCartButton(button, product);
  button.addEventListener('click', () => {
    const result = addToCart(product.id);
    updateCartButton(button, product);
    showToast(result.message, result.ok ? { label: 'Открыть корзину', onClick: () => { window.location.href = 'cart.html'; } } : null);
  });
  return button;
}

function createProductCard(product, headingTag = 'h3') {
  const card = createEl('article', 'product-card');
  card.dataset.id = String(product.id);
  if (product.badge === 'sale') {
    card.classList.add('product-card--sale');
  }
  if (!product.isAvailable) {
    card.classList.add('product-card--unavailable');
  }
  const link = `product.html?id=${product.id}`;

  if (product.badge) {
    const badge = createEl('span', 'product-card__badge', badges[product.badge]);
    if (product.badge !== 'hit') {
      badge.classList.add(`product-card__badge--${product.badge}`);
    }
    card.append(badge);
  }

  card.append(createFavoriteButton(product, 'product-card__favorite'));

  // Картинка дублирует ссылку заголовка, поэтому убрана из порядка Tab и от скринридера
  const media = createEl('a', 'product-card__media');
  media.href = link;
  media.tabIndex = -1;
  media.setAttribute('aria-hidden', 'true');
  media.append(createPicture(product, { className: 'product-card__image', sizes: CARD_SIZES }));

  const category = createEl('p', 'product-card__category', categories[product.category]);

  const title = createEl(headingTag, 'product-card__title');
  const titleLink = createEl('a', '', product.title);
  titleLink.href = link;
  title.append(titleLink);

  const description = createEl('p', 'product-card__description', product.description);

  const meta = createEl('ul', 'product-card__meta');
  getChips(product).forEach((chip) => meta.append(createEl('li', 'product-card__chip', chip)));

  const footer = createEl('div', 'product-card__footer');
  const price = createEl('p', 'product-card__price', formatPrice(product.price));
  if (product.oldPrice) {
    price.append(createEl('s', 'product-card__old-price', formatPrice(product.oldPrice)));
  }
  const action = createEl('div', 'product-card__action');
  if (product.isAvailable) {
    action.append(createCartButton(product, 'button--small'));
  } else {
    action.append(createEl('span', 'product-card__status', 'Нет в наличии'));
  }
  footer.append(price, action);

  card.append(media, category, title, description, meta, footer);
  return card;
}

// Заполняет список карточками: очищаем контейнер и добавляем <li> на каждый товар
function renderProductList(list, items, headingTag) {
  list.replaceChildren();
  items.forEach((product) => {
    const item = document.createElement('li');
    item.append(createProductCard(product, headingTag));
    list.append(item);
  });
}

// Главная: блок «Популярное» — четыре самых популярных товара в наличии
function initFeatured() {
  const list = document.querySelector('[data-featured]');
  if (!list) {
    return;
  }
  const popular = [...products]
    .filter((product) => product.isAvailable)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, Number(list.dataset.featured) || 4);
  renderProductList(list, popular, 'h3');
}

// Кнопки на карточках обновляются, если корзину или избранное изменили в другом месте
document.addEventListener('cart:change', () => {
  document.querySelectorAll('.product-card').forEach((card) => {
    const button = card.querySelector('.product-card__action .button');
    if (button) {
      updateCartButton(button, getProductById(card.dataset.id));
    }
  });
});

document.addEventListener('favorites:change', () => {
  document.querySelectorAll('.product-card').forEach((card) => {
    updateFavoriteButton(card.querySelector('.favorite-button'), getProductById(card.dataset.id));
  });
});
