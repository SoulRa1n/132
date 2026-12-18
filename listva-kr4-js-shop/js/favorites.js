// Листва — избранное: список id в localStorage и кнопка-сердечко на карточках.

const FAVORITES_KEY = 'listva-favorites';

let favorites = loadFavorites();

function loadFavorites() {
  const saved = readStorage(FAVORITES_KEY, []);
  if (!Array.isArray(saved)) {
    return [];
  }
  return saved.map(Number).filter((id) => getProductById(id));
}

function isFavorite(id) {
  return favorites.includes(id);
}

// Добавляет или убирает товар, возвращает новое состояние
function toggleFavorite(id) {
  favorites = isFavorite(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
  writeStorage(FAVORITES_KEY, favorites);
  document.dispatchEvent(new CustomEvent('favorites:change'));
  return isFavorite(id);
}

function updateFavoriteButton(button, product) {
  const active = isFavorite(product.id);
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', active
    ? `Убрать из избранного: ${product.title}`
    : `Добавить в избранное: ${product.title}`);
  button.classList.toggle('favorite-button--active', active);
}

function createFavoriteButton(product, className) {
  const button = createEl('button', `favorite-button ${className || ''}`.trim());
  button.type = 'button';
  button.append(createIcon('heart'));
  updateFavoriteButton(button, product);
  button.addEventListener('click', () => {
    const active = toggleFavorite(product.id);
    updateFavoriteButton(button, product);
    showToast(active ? `«${product.title}» в избранном` : `«${product.title}» убран из избранного`);
  });
  return button;
}

window.addEventListener('storage', (event) => {
  if (event.key === FAVORITES_KEY) {
    favorites = loadFavorites();
    document.dispatchEvent(new CustomEvent('favorites:change'));
  }
});
