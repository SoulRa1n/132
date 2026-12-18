import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { calculate, validate, filterProducts } from '../src/shop.js';
import { getProducts, sendOrder } from '../src/services/api.js';
import { products } from '../src/services/data.js';

test('Данные и изображения каталога', async () => {
  const list = await getProducts();
  assert.equal(list.length, 12);
  assert.equal(new Set(list.map((p) => p.id)).size, 12);
  for (const p of list) assert.ok(existsSync('public/' + p.slug + '-960.webp'));
});
test('Поиск и фильтрация', () => {
  assert.equal(
    filterProducts(products, {
      search: ' MONSTERA ',
      category: 'large',
      sort: 'asc',
    })[0].id,
    1,
  );
  assert.equal(
    filterProducts(products, { search: 'монстера', max: 3000, sort: 'title' })
      .length,
    0,
  );
  const list = filterProducts(products, {
    search: '',
    available: true,
    sort: 'desc',
  });
  assert.ok(
    list.every((p, i) => p.stock > 0 && (!i || list[i - 1].price >= p.price)),
  );
});
test('Скидки и пороги доставки', () => {
  const calc = (price, method, code) =>
    calculate([{ price, qty: 2 }], method, code);
  assert.equal(calc(1500, 'courier', 'ЛИСТВА10').total, 2700);
  assert.equal(calc(1000, 'courier', 'ЗЕЛЕНЬ500').total, 2390);
  assert.equal(calc(2000, 'region', 'ЗЕЛЕНЬ500').total, 4090);
  assert.equal(calc(2500, 'region', '').shipping, 0);
  assert.equal(calc(100, 'pickup', '').shipping, 0);
});
test('Обязательные поля и заявка', async () => {
  assert.equal(
    Object.keys(validate({ name: '', email: 'a@', message: '', address: '' }))
      .length,
    4,
  );
  const data = {
    name: 'Иван',
    email: 'test@example.com',
    message: 'Как выбрать кашпо?',
  };
  assert.deepEqual(validate(data), {});
  assert.ok((await sendOrder(data)).id);
});
