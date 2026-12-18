import { products } from './data.js';
const base = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, options) {
  const response = await fetch(base + path, {
    ...options,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
export async function getProducts() {
  if (base) return request('/products');
  await wait(180);
  return products;
}
export async function sendOrder(order) {
  if (base)
    return request('/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
  await wait(400);
  return { id: Date.now().toString().slice(-6) };
}
export const demo = !base;
