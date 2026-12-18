import { useContext } from 'react';
import { Shop } from '../hooks/useShop';
import { categories } from '../services/data';
import { Price, Heart, Buy } from '../components/Products';

export function Missing({ product = false }) {
  return (
    <section className="panel">
      <h1>404</h1>
      <h2>{product ? 'Товар не найден' : 'Страница не найдена'}</h2>
      <a className="btn" href="#/">
        На главную
      </a>{' '}
      <a href="#/catalog">В каталог</a>
    </section>
  );
}
export default function Product({ id }) {
  const { products } = useContext(Shop);
  const p = products.find((item) => String(item.id) === id);
  if (!p) return <Missing product />;
  return (
    <>
      <a href="#/catalog">← Каталог</a>
      <section className="split detail">
        <img src={'./' + p.slug + '-960.webp'} alt={p.title} />
        <div>
          <span className="tag">
            {categories[p.category]} · ★ {p.rating}
          </span>
          <h1>{p.title}</h1>
          <i>{p.latin}</i>
          <p>{p.description}</p>
          {p.height > 0 && (
            <dl>
              {[
                ['Высота', p.height + ' см'],
                ['Свет', p.light],
                ['Полив', p.water],
                [
                  'Для питомцев',
                  p.petSafe ? 'Безопасно' : 'Держите вне доступа',
                ],
              ].map(([key, value]) => (
                <div className="row" key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p>Остаток — {p.stock} шт.</p>
          <Price p={p} />
          <div className="actions">
            <Buy p={p} />
            <Heart p={p} />
          </div>
        </div>
      </section>
    </>
  );
}
