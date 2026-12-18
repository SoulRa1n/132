export const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
export const delivery = {
  courier: ['Курьер по Москве', 390, 3000],
  region: ['Курьер по области', 590, 5000],
  pickup: ['Самовывоз', 0, 0],
};
export function calculate(items, method, code) {
  const subtotal = items.reduce((sum, p) => sum + p.price * p.qty, 0);
  const [, fee, limit] = delivery[method];
  const shipping = !subtotal || subtotal >= limit ? 0 : fee;
  let discount = 0,
    warning = '';
  if (code === 'ЛИСТВА10') discount = Math.round(subtotal * 0.1);
  else if (code === 'ЗЕЛЕНЬ500') {
    if (subtotal >= 4000) discount = 500;
    else warning = 'Скидка доступна от 4 000 ₽';
  } else if (code) warning = 'Промокод не найден';
  return {
    subtotal,
    shipping,
    discount,
    warning,
    total: subtotal + shipping - discount,
  };
}
export function filterProducts(list, f) {
  const term = f.search.trim().toLowerCase();
  const sorts = {
    popular: (a, b) => b.popularity - a.popularity,
    asc: (a, b) => a.price - b.price,
    desc: (a, b) => b.price - a.price,
    title: (a, b) => a.title.localeCompare(b.title, 'ru'),
  };
  return list
    .filter(
      (p) =>
        (p.title + ' ' + p.latin).toLowerCase().includes(term) &&
        (!f.category || f.category === p.category) &&
        (!f.light || p.lightLevel.includes(f.light)) &&
        (!f.max || p.price <= Number(f.max)) &&
        (!f.available || p.isAvailable) &&
        (!f.safe || p.petSafe),
    )
    .sort(sorts[f.sort]);
}
export function validate(data) {
  const errors = {};
  if (!/^[а-яёa-z][а-яёa-z .'-]*[а-яёa-z]$/iu.test(data.name))
    errors.name = 'Укажите имя минимум из двух букв';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
    errors.email = 'Введите корректный email';
  if (!data.message) errors.message = 'Напишите вопрос или пожелания к заказу';
  if ('address' in data && data.address.length < 5)
    errors.address = 'Укажите улицу и номер дома';
  return errors;
}
