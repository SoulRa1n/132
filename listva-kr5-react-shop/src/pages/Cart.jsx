import { useContext, useState } from 'react';
import { Shop } from '../hooks/useShop';
import { money, delivery } from '../shop';
export function Summary({ edit = false }) {
  const {
    items,
    method,
    setMethod,
    code,
    setCode,
    subtotal,
    shipping,
    discount,
    warning,
    total,
  } = useContext(Shop);
  const [draft, setDraft] = useState(code);
  return (
    <aside className="panel">
      <h2>Ваш заказ</h2>
      {!edit &&
        items.map((p) => (
          <p key={p.id}>
            {p.title} × {p.qty}
          </p>
        ))}
      {edit ? (
        <>
          <select
            aria-label="Доставка"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            {Object.entries(delivery).map(([id, [label]]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <form
            className="promo"
            onSubmit={(e) => {
              e.preventDefault();
              setCode(draft.trim().toUpperCase());
            }}
          >
            <input
              placeholder="Промокод"
              aria-label="Промокод"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="btn mild">Применить</button>
          </form>
          {code && (
            <button
              onClick={() => {
                setCode('');
                setDraft('');
              }}
            >
              {code} ×
            </button>
          )}
          {warning && <p role="alert">{warning}</p>}
        </>
      ) : (
        <p>{delivery[method][0]}</p>
      )}
      <p className="row">
        Товары <span>{money(subtotal)}</span>
      </p>
      <p className="row">
        Скидка <span>−{money(discount)}</span>
      </p>
      <p className="row">
        Доставка <span>{money(shipping)}</span>
      </p>
      <strong className="row">
        Итого <span>{money(total)}</span>
      </strong>
      {edit ? (
        <a className="btn" href="#/order">
          Оформить заказ →
        </a>
      ) : (
        <a href="#/cart">Изменить заказ</a>
      )}
    </aside>
  );
}
export default function Cart() {
  const { items, change, clear } = useContext(Shop);
  return (
    <>
      <h1>Корзина</h1>
      {items.length ? (
        <div className="split">
          <div>
            {items.map((p) => (
              <div className="line" key={p.id}>
                <img src={'./' + p.slug + '-960.webp'} alt="" />
                <div>
                  <a href={'#/product/' + p.id}>{p.title}</a>
                  <div className="actions">
                    <button
                      aria-label="Уменьшить"
                      disabled={p.qty === 1}
                      onClick={() => change(p, p.qty - 1)}
                    >
                      −
                    </button>
                    {p.qty}
                    <button
                      aria-label="Увеличить"
                      disabled={p.qty >= p.stock}
                      onClick={() => change(p, p.qty + 1)}
                    >
                      +
                    </button>
                    <button onClick={() => change(p, 0)}>Удалить</button>
                  </div>
                </div>
                <b>{money(p.price * p.qty)}</b>
              </div>
            ))}
            <button onClick={clear}>Очистить корзину</button>
          </div>
          <Summary edit />
        </div>
      ) : (
        <>
          <p>В корзине пока нет товаров.</p>
          <a className="btn" href="#/catalog">
            В каталог
          </a>
        </>
      )}
    </>
  );
}
