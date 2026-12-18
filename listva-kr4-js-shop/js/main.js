// Листва — общая инициализация: мобильное меню, счётчик корзины
// и запуск модулей нужной страницы. Каждый init* сам проверяет,
// есть ли на странице его элементы, поэтому на других страницах ошибок нет.

function initMobileMenu() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) {
    return;
  }

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('site-nav--open', open);
  };

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) {
      nav.querySelector('a').focus();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('site-nav--open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', () => setOpen(false));
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initModals();
  updateCartCounter();
  initFeatured();
  initCatalog();
  initProductPage();
  initCartPage();
  initOrderForm();
});
