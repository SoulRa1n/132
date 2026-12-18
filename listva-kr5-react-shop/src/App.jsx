import { useState, useEffect, useContext } from 'react';
import { getProducts } from './services/api';
import { Shop, useShop } from './hooks/useShop';
import Home, { About, Care } from './pages/Home';
import Catalog from './pages/Catalog';
import Product, { Missing } from './pages/Product';
import Cart from './pages/Cart';
import Order from './pages/Order';

function Header({ path }) {
  const { favorites, items } = useContext(Shop);
  const count = items.reduce((sum, p) => sum + p.qty, 0);
  return (
    <header>
      <div className="wrap">
        <a className="brand" href="#/">
          <img src="./favicon.svg" alt="" />
          Листва
        </a>
        <nav>
          {Object.entries({
            '/catalog': 'Каталог',
            '/care': 'Уход',
            '/about': 'О нас',
            '/order': 'Заявка',
          }).map(([url, name]) => (
            <a
              key={url}
              aria-current={path === url ? 'page' : undefined}
              href={'#' + url}
            >
              {name}
            </a>
          ))}
        </nav>
        <div className="actions">
          <a href="#/favorites" aria-label={'Избранное, ' + favorites.length}>
            ♡ {favorites.length}
          </a>
          <a className="btn" href="#/cart">
            Корзина · {count}
          </a>
        </div>
      </div>
    </header>
  );
}
function Route({ path }) {
  const match = path.match(/^\/product\/([^/]+)$/);
  if (match) return <Product id={match[1]} />;
  switch (path) {
    case '/':
      return <Home />;
    case '/catalog':
      return <Catalog />;
    case '/favorites':
      return <Catalog favoritesOnly />;
    case '/cart':
      return <Cart />;
    case '/order':
      return <Order />;
    case '/about':
      return <About />;
    case '/care':
      return <Care />;
    default:
      return <Missing />;
  }
}
const current = () => window.location.hash.slice(1) || '/';
export default function App() {
  const [path, setPath] = useState(current);
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(false);
  const shop = useShop(products || []);
  async function load() {
    setError(false);
    try {
      const list = await getProducts();
      if (!Array.isArray(list)) throw new Error();
      setProducts(list);
    } catch {
      setError(true);
    }
  }
  useEffect(() => {
    load();
    function update() {
      setPath(current());
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return (
    <Shop.Provider value={shop}>
      <Header path={path} />
      <main className="wrap">
        {error ? (
          <div role="alert">
            Не удалось загрузить каталог.{' '}
            <button onClick={load}>Повторить</button>
          </div>
        ) : products ? (
          <Route key={path} path={path} />
        ) : (
          <p role="status">Загружаем каталог…</p>
        )}
      </main>
      <footer>
        <div className="wrap row">
          <b>© Листва</b>
          <a href="#/about">Контакты и доставка</a>
          <a href="#/order">Оставить заявку →</a>
        </div>
      </footer>
    </Shop.Provider>
  );
}
