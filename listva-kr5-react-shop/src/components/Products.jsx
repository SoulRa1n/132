import { useContext } from 'react';
import { Shop } from '../hooks/useShop';
import { badges } from '../services/data';
import { money } from '../shop';

export function Heart({ p }) {
  const { favorites, toggle } = useContext(Shop);
  return (
    <button
      className="heart"
      aria-label={'Избранное — ' + p.title}
      aria-pressed={favorites.includes(p.id)}
      onClick={() => toggle(p.id)}
    >
      <svg width="21" height="21" viewBox="0 0 24 24">
        <path
          d="M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z"
          stroke="currentColor"
          strokeWidth="1.7"
        />
      </svg>
    </button>
  );
}
export function Buy({ p }) {
  const { change, items } = useContext(Shop);
  if (items.some((item) => item.id === p.id))
    return (
      <a className="btn mild" href="#/cart">
        В корзине →
      </a>
    );
  return (
    <button
      className="btn"
      disabled={!p.isAvailable}
      onClick={() => change(p, 1)}
    >
      {p.isAvailable ? 'В корзину' : 'Нет в наличии'}
    </button>
  );
}
export function Price({ p }) {
  return (
    <strong>
      {money(p.price)} {p.oldPrice && <del>{money(p.oldPrice)}</del>}
    </strong>
  );
}
export function ProductCard({ p }) {
  const url = '#/product/' + p.id;
  return (
    <article>
      <div className="picture">
        <a href={url}>
          <img src={'./' + p.slug + '-960.webp'} alt={p.title} />
        </a>
        {p.badge && <small>{badges[p.badge]}</small>}
        <Heart p={p} />
      </div>
      <div className="info">
        <span className="rating">★ {p.rating}</span>
        <h3>
          <a href={url}>{p.title}</a>
        </h3>
        <Price p={p} />
        <div className="row">
          <a href={url}>Подробнее</a>
          <Buy p={p} />
        </div>
      </div>
    </article>
  );
}
export function ProductList({ list }) {
  return (
    <div className="grid">
      {list.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
