import { useContext, useState } from 'react';
import { Shop } from '../hooks/useShop';
import { categories } from '../services/data';
import { filterProducts } from '../shop';
import { ProductList } from '../components/Products';

const defaults = {
  search: '',
  category: '',
  light: '',
  max: '',
  available: false,
  safe: false,
  sort: 'popular',
};
export default function Catalog({ favoritesOnly }) {
  const { products, favorites } = useContext(Shop);
  const [f, set] = useState(defaults);
  function field(key) {
    const check = typeof f[key] === 'boolean';
    return {
      [check ? 'checked' : 'value']: f[key],
      onChange: (e) =>
        set({ ...f, [key]: check ? e.target.checked : e.target.value }),
    };
  }
  const source = favoritesOnly
    ? products.filter((p) => favorites.includes(p.id))
    : products;
  const list = filterProducts(source, f);
  return (
    <>
      <h1>
        {favoritesOnly ? 'Избранное' : 'Каталог'} <sup>{list.length}</sup>
      </h1>
      {!source.length ? (
        <p>
          Здесь появятся отмеченные сердечком товары.{' '}
          <a href="#/catalog">В каталог →</a>
        </p>
      ) : (
        <>
          <section className="filters">
            <input
              type="search"
              placeholder="Поиск по названию"
              aria-label="Поиск"
              {...field('search')}
            />
            <select aria-label="Категория" {...field('category')}>
              <option value="">Все категории</option>
              {Object.entries(categories).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              placeholder="Цена до, ₽"
              aria-label="Цена до"
              {...field('max')}
            />
            <select aria-label="Сортировка" {...field('sort')}>
              <option value="popular">По популярности</option>
              <option value="title">По названию</option>
              <option value="asc">Сначала дешевле</option>
              <option value="desc">Сначала дороже</option>
            </select>
            <select aria-label="Освещение" {...field('light')}>
              <option value="">Любой свет</option>
              <option value="low">Мало света</option>
              <option value="medium">Рассеянный свет</option>
              <option value="high">Солнечное окно</option>
            </select>
            <label>
              <input type="checkbox" {...field('available')} /> В наличии
            </label>
            <label>
              <input type="checkbox" {...field('safe')} /> Безопасно для
              питомцев
            </label>
            <button onClick={() => set(defaults)}>Сбросить фильтры</button>
          </section>
          {list.length ? (
            <ProductList list={list} />
          ) : (
            <p role="status">Ничего не нашли. Попробуйте изменить фильтры.</p>
          )}
        </>
      )}
    </>
  );
}
