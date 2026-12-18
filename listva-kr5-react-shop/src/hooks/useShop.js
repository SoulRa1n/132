import { createContext, useState, useEffect } from 'react';
import { calculate, delivery } from '../shop.js';
export const Shop = createContext(null);
function read() {
  try {
    return JSON.parse(localStorage.getItem('listva-5')) || {};
  } catch {
    return {};
  }
}
export function useShop(products) {
  const [saved] = useState(read);
  const [cart, setCart] = useState(saved.cart || {});
  const [favorites, setFavorites] = useState(
    Array.isArray(saved.favorites) ? saved.favorites : [],
  );
  const [method, setMethod] = useState(
    Object.hasOwn(delivery, saved.method) ? saved.method : 'courier',
  );
  const [code, setCode] = useState(
    typeof saved.code === 'string' ? saved.code : '',
  );
  useEffect(() => {
    try {
      localStorage.setItem(
        'listva-5',
        JSON.stringify({ cart, favorites, method, code }),
      );
    } catch {
      /* Магазин работает и без хранилища. */
    }
  }, [cart, favorites, method, code]);
  const items = products
    .filter(
      (p) => p.isAvailable && Number.isInteger(cart[p.id]) && cart[p.id] > 0,
    )
    .map((p) => ({ ...p, qty: Math.min(p.stock, cart[p.id]) }));
  function change(p, qty) {
    setCart((old) => ({ ...old, [p.id]: Math.max(0, Math.min(p.stock, qty)) }));
  }
  function toggle(id) {
    setFavorites((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  }
  function clear() {
    setCart({});
    setCode('');
  }
  return {
    products,
    items,
    change,
    clear,
    favorites,
    toggle,
    method,
    setMethod,
    code,
    setCode,
    ...calculate(items, method, code),
  };
}
