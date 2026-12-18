// Листва — каталог: вывод карточек, поиск, фильтры, сортировка и пагинация.
// Состояние фильтров хранится в объекте state и дублируется в адресной строке,
// поэтому ссылкой на отфильтрованный каталог можно поделиться.

const PAGE_SIZE = 6;

const SORTERS = {
  popular: (a, b) => b.popularity - a.popularity,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  title: (a, b) => a.title.localeCompare(b.title, 'ru'),
  rating: (a, b) => b.rating - a.rating,
};

const LIGHT_LEVELS = ['low', 'medium', 'high'];

const DEFAULT_STATE = {
  query: '',
  category: 'all',
  light: '',
  sort: 'popular',
  onlyAvailable: false,
  onlyFavorites: false,
  page: 1,
};

// Регистр и буква «ё» не должны мешать поиску: «ЕЛКА» найдёт «ёлка»
function normalizeText(text) {
  return text.toLowerCase().replace(/ё/g, 'е').trim();
}

function filterProducts(state) {
  const query = normalizeText(state.query);
  return products.filter((product) => {
    const matchesQuery = query === '' || normalizeText(product.title).includes(query);
    const matchesCategory = state.category === 'all' || product.category === state.category;
    const matchesLight = state.light === '' || product.lightLevel.includes(state.light);
    const matchesAvailability = !state.onlyAvailable || product.isAvailable;
    const matchesFavorites = !state.onlyFavorites || isFavorite(product.id);
    return matchesQuery && matchesCategory && matchesLight && matchesAvailability && matchesFavorites;
  });
}

// Сортируем копию массива, чтобы исходный порядок products не менялся
function sortProducts(list, sort) {
  return [...list].sort(SORTERS[sort] || SORTERS.popular);
}

// ---------- Состояние ↔ адресная строка ----------
function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const state = { ...DEFAULT_STATE };
  state.query = (params.get('q') || '').slice(0, 60);
  if (categories[params.get('category')]) {
    state.category = params.get('category');
  }
  if (LIGHT_LEVELS.includes(params.get('light'))) {
    state.light = params.get('light');
  }
  if (SORTERS[params.get('sort')]) {
    state.sort = params.get('sort');
  }
  state.onlyAvailable = params.get('available') === '1';
  state.onlyFavorites = params.get('fav') === '1';
  state.page = Math.max(Number.parseInt(params.get('page'), 10) || 1, 1);
  return state;
}

function writeStateToUrl(state) {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.category !== 'all') params.set('category', state.category);
  if (state.light) params.set('light', state.light);
  if (state.sort !== 'popular') params.set('sort', state.sort);
  if (state.onlyAvailable) params.set('available', '1');
  if (state.onlyFavorites) params.set('fav', '1');
  if (state.page > 1) params.set('page', String(state.page));
  const query = params.toString();
  history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
}

// ---------- Вывод ----------
function renderCount(element, total, from, to) {
  if (total === 0) {
    element.textContent = 'Ничего не найдено';
    return;
  }
  const word = plural(total, ['товар', 'товара', 'товаров']);
  const range = total > PAGE_SIZE ? `, показаны ${from}–${to}` : '';
  element.textContent = `Найдено: ${total} ${word}${range}`;
}

function renderEmpty(element, state) {
  const text = element.querySelector('[data-empty-text]');
  if (state.onlyFavorites && favorites.length === 0) {
    text.textContent = 'В избранном пока пусто. Нажмите на сердечко на карточке, чтобы отложить растение.';
  } else if (state.query) {
    text.textContent = `По запросу «${state.query}» с выбранными фильтрами ничего не нашлось. Попробуйте изменить запрос или сбросить фильтры.`;
  } else {
    text.textContent = 'С выбранными фильтрами товаров нет. Попробуйте убрать часть условий.';
  }
}

function createPageButton(label, page, options) {
  const button = createEl('button', 'pagination__button', label);
  button.type = 'button';
  button.dataset.page = String(page);
  if (options.current) {
    button.classList.add('pagination__button--current');
    button.setAttribute('aria-current', 'page');
  }
  if (options.disabled) {
    button.disabled = true;
  }
  if (options.ariaLabel) {
    button.setAttribute('aria-label', options.ariaLabel);
  }
  return button;
}

function renderPagination(nav, page, totalPages) {
  const list = nav.querySelector('.pagination__list');
  list.replaceChildren();
  nav.hidden = totalPages <= 1;
  if (totalPages <= 1) {
    return;
  }
  const buttons = [createPageButton('Назад', page - 1, { disabled: page === 1 })];
  for (let number = 1; number <= totalPages; number += 1) {
    buttons.push(createPageButton(String(number), number, {
      current: number === page,
      ariaLabel: `Страница ${number}`,
    }));
  }
  buttons.push(createPageButton('Вперёд', page + 1, { disabled: page === totalPages }));
  buttons.forEach((button) => {
    const item = document.createElement('li');
    item.append(button);
    list.append(item);
  });
}

function initCatalog() {
  const grid = document.querySelector('#catalog-grid');
  if (!grid) {
    return;
  }
  const form = document.querySelector('#catalog-filters');
  const search = document.querySelector('#search');
  const categorySelect = document.querySelector('#category');
  const lightSelect = document.querySelector('#light');
  const sortSelect = document.querySelector('#sort');
  const availableCheckbox = document.querySelector('#only-available');
  const favoritesCheckbox = document.querySelector('#only-favorites');
  const tabs = document.querySelectorAll('[data-category-tab]');
  const count = document.querySelector('#catalog-count');
  const empty = document.querySelector('#catalog-empty');
  const pagination = document.querySelector('#pagination');

  let state = readStateFromUrl();

  // Элементы управления показывают текущее состояние (важно при открытии по ссылке)
  function syncControls() {
    search.value = state.query;
    categorySelect.value = state.category;
    lightSelect.value = state.light;
    sortSelect.value = state.sort;
    availableCheckbox.checked = state.onlyAvailable;
    favoritesCheckbox.checked = state.onlyFavorites;
    tabs.forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.categoryTab === state.category));
    });
  }

  function render() {
    const visible = sortProducts(filterProducts(state), state.sort);
    const totalPages = Math.max(Math.ceil(visible.length / PAGE_SIZE), 1);
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = visible.slice(start, start + PAGE_SIZE);

    renderProductList(grid, pageItems, 'h2');
    renderCount(count, visible.length, start + 1, start + pageItems.length);
    grid.hidden = visible.length === 0;
    empty.hidden = visible.length > 0;
    if (visible.length === 0) {
      renderEmpty(empty, state);
    }
    renderPagination(pagination, state.page, totalPages);
    writeStateToUrl(state);
  }

  // Любое изменение фильтра возвращает на первую страницу
  function update(changes) {
    state = { ...state, ...changes, page: 1 };
    syncControls();
    render();
  }

  search.addEventListener('input', () => update({ query: search.value }));
  categorySelect.addEventListener('change', () => update({ category: categorySelect.value }));
  lightSelect.addEventListener('change', () => update({ light: lightSelect.value }));
  sortSelect.addEventListener('change', () => update({ sort: sortSelect.value }));
  availableCheckbox.addEventListener('change', () => update({ onlyAvailable: availableCheckbox.checked }));
  favoritesCheckbox.addEventListener('change', () => update({ onlyFavorites: favoritesCheckbox.checked }));

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => update({ category: tab.dataset.categoryTab }));
  });

  // Enter в поле поиска не должен перезагружать страницу
  form.addEventListener('submit', (event) => event.preventDefault());

  document.querySelectorAll('[data-catalog-reset]').forEach((button) => {
    button.addEventListener('click', () => {
      update({ ...DEFAULT_STATE });
      search.focus();
    });
  });

  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) {
      return;
    }
    state.page = Number(button.dataset.page);
    render();
    count.focus();
    count.scrollIntoView({ block: 'start' });
  });

  // В режиме «Только избранное» снятое сердечко сразу убирает карточку из списка
  document.addEventListener('favorites:change', () => {
    if (state.onlyFavorites) {
      render();
      // Кнопка, на которой был фокус, исчезла вместе с карточкой
      if (document.activeElement === document.body) {
        count.focus();
      }
    }
  });

  syncControls();
  render();
}
