import { useContext } from 'react';
import { Shop } from '../hooks/useShop';
import { ProductList } from '../components/Products';
export default function Home() {
  const { products } = useContext(Shop);
  const popular = products
    .filter((p) => p.isAvailable)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 4);
  return (
    <>
      <section className="hero">
        <div>
          <span className="tag">Комнатные растения · Москва</span>
          <h1>
            Зелёный угол,
            <br />
            <em>который приживётся</em>
          </h1>
          <p>Подберите растение под освещение в комнате и свой ритм жизни.</p>
          <a className="btn" href="#/catalog">
            Перейти в каталог　→
          </a>
        </div>
        <img src="./hero-960.webp" alt="Композиция из комнатных растений" />
      </section>
      <div className="row">
        <h2>Популярные растения</h2>
        <a href="#/catalog">Все товары →</a>
      </div>
      <ProductList list={popular} />
    </>
  );
}
export function About() {
  return (
    <section className="panel">
      <h1>О «Листве»</h1>
      <p>
        Мы помогаем подобрать комнатные растения для дома и офиса. В шоуруме
        можно сравнить размеры растений и выбрать кашпо.
      </p>
      <h2>Доставка и самовывоз</h2>
      <p>
        По Москве — 390 ₽, бесплатно от 3 000 ₽. По области — 590 ₽, бесплатно
        от 5 000 ₽. Самовывоз бесплатный.
      </p>
      <h2>Шоурум</h2>
      <p>
        Москва, ул. Садовая-Черногрязская, 8, стр. 2<br />
        Метро «Красные Ворота»
      </p>
      <p>
        <a href="mailto:hello@listva-plants.ru">hello@listva-plants.ru</a> ·{' '}
        <a href="tel:+74951234567">+7 (495) 123-45-67</a>
      </p>
      <a href="#/order" className="btn">
        Оставить заявку
      </a>
    </section>
  );
}
export function Care() {
  return (
    <section className="panel">
      <h1>Уход за растениями</h1>
      {[
        [
          'Свет',
          'Проверьте, сколько часов прямого солнца получает окно. Для рассеянного света поставьте растение за лёгкую занавеску.',
        ],
        [
          'Полив',
          'Сверяйтесь с карточкой растения и проверяйте влажность грунта. После полива сливайте лишнюю воду из поддона.',
        ],
        [
          'Пересадка',
          'Если корни выходят из дренажных отверстий, подберите горшок на 2–3 см шире и подходящий виду грунт.',
        ],
      ].map(([title, text]) => (
        <details key={title} open>
          <summary>{title}</summary>
          <p>{text}</p>
        </details>
      ))}
      <a href="#/catalog">Выбрать растение →</a>
    </section>
  );
}
