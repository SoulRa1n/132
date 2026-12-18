import { useContext, useState } from 'react';
import { Shop } from '../hooks/useShop';
import { sendOrder, demo } from '../services/api';
import { validate } from '../shop';
import { Summary } from './Cart';
export default function Order() {
  const { items, method, code, discount, clear } = useContext(Shop);
  const [errors, setErrors] = useState({});
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(
      [...new FormData(form)].map(([k, v]) => [k, v.trim()]),
    );
    const problems = validate(data);
    setErrors(problems);
    if (Object.keys(problems).length) {
      form.elements.namedItem(Object.keys(problems)[0]).focus();
      return;
    }
    setPending(true);
    try {
      const response = await sendOrder({
        ...data,
        items: items.map(({ id, qty }) => ({ id, qty })),
        delivery: items.length ? method : null,
        promo: discount ? code : null,
      });
      if (!response?.id) throw new Error();
      setResult(response.id);
      if (items.length) clear();
    } catch {
      setErrors({
        server:
          'Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.',
      });
    } finally {
      setPending(false);
    }
  }
  if (result)
    return (
      <section className="panel" role="status">
        <h1>Заявка №{result} принята</h1>
        {demo && <p>Учебная отправка. Данные остались в браузере.</p>}
        <a className="btn" href="#/catalog">
          Вернуться в каталог
        </a>
      </section>
    );
  const fields = { name: 'Имя', email: 'Email' };
  if (items.length && method !== 'pickup') fields.address = 'Адрес доставки';
  fields.message = 'Сообщение';
  return (
    <>
      <h1>{items.length ? 'Оформление заказа' : 'Оставить заявку'}</h1>
      <div className="split">
        <form className="panel order" noValidate onSubmit={submit}>
          {Object.entries(fields).map(([key, title]) => {
            const Tag = key === 'message' ? 'textarea' : 'input';
            return (
              <label key={key}>
                {title}
                <Tag
                  name={key}
                  type={key === 'email' ? 'email' : undefined}
                  required
                  maxLength={key === 'message' ? 1000 : 150}
                  aria-invalid={!!errors[key]}
                  onChange={() => setErrors({ ...errors, [key]: null })}
                />
                {errors[key] && <span role="alert">{errors[key]}</span>}
              </label>
            );
          })}
          {errors.server && <p role="alert">{errors.server}</p>}
          <button className="btn" disabled={pending}>
            {pending ? 'Отправляем…' : 'Отправить заявку'}
          </button>
        </form>
        {items.length ? (
          <Summary />
        ) : (
          <div>
            <h2>Нужна помощь с выбором?</h2>
            <p>
              Расскажите, куда хотите поставить растение, сколько там света и
              есть ли дома питомцы.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
