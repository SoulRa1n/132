// Листва — безопасная работа с localStorage.
// В приватном режиме или при запрете cookies хранилище может быть недоступно,
// поэтому чтение и запись обёрнуты в try/catch: сайт работает и без него.

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Хранилище недоступно: состояние останется только до перезагрузки страницы
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // нечего удалять
  }
}
