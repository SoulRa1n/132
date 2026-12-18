// Листва — валидация формы заказа на order.html и имитация отправки.
// Браузерная проверка отключена атрибутом novalidate: ошибки показываем сами,
// рядом с полями и в общем блоке над формой. alert() не используется.

const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё\s'-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COMMENT_LIMIT = 300;
const LAST_ORDER_KEY = 'listva-last-order';

function getDigits(value) {
  return value.replace(/\D/g, '');
}

// Принимаем +7 900 000-00-00, 8 (900) 000 00 00 и 9000000000
function normalizePhone(value) {
  const digits = getDigits(value);
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) {
    return `7${digits.slice(1)}`;
  }
  if (digits.length === 10 && digits[0] === '9') {
    return `7${digits}`;
  }
  return null;
}

function formatPhone(phone) {
  return `+7 (${phone.slice(1, 4)}) ${phone.slice(4, 7)}-${phone.slice(7, 9)}-${phone.slice(9, 11)}`;
}

function toDateInputValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

// Каждое правило возвращает текст ошибки или пустую строку
const RULES = {
  name(value) {
    const text = value.trim();
    if (text === '') return 'Укажите имя и фамилию';
    if (text.length < 2) return 'Имя слишком короткое';
    if (!NAME_PATTERN.test(text)) return 'Имя может содержать только буквы, пробел и дефис';
    return '';
  },
  phone(value) {
    if (value.trim() === '') return 'Укажите телефон, чтобы курьер мог связаться';
    if (!normalizePhone(value)) return 'Телефон в формате +7 900 000-00-00';
    return '';
  },
  email(value) {
    const text = value.trim();
    if (text === '') return 'Укажите электронную почту для чека';
    if (!EMAIL_PATTERN.test(text)) return 'Почта в формате name@example.ru';
    return '';
  },
  address(value, form) {
    if (form.elements.delivery.value === 'pickup') return '';
    const text = value.trim();
    if (text === '') return 'Укажите адрес доставки';
    if (text.length < 8) return 'Добавьте улицу, дом и квартиру';
    return '';
  },
  date(value) {
    if (value === '') return '';
    const today = toDateInputValue(new Date());
    const limit = new Date();
    limit.setDate(limit.getDate() + 30);
    if (value < today) return 'Дата доставки уже прошла';
    if (value > toDateInputValue(limit)) return 'Принимаем заказы не дальше чем на 30 дней вперёд';
    return '';
  },
  comment(value) {
    return value.length > COMMENT_LIMIT ? `Комментарий не длиннее ${COMMENT_LIMIT} символов` : '';
  },
  consent(value, form) {
    return form.elements.consent.checked ? '' : 'Нужно согласие на обработку данных';
  },
};

const FIELD_LABELS = {
  name: 'Имя и фамилия',
  phone: 'Телефон',
  email: 'Электронная почта',
  address: 'Адрес доставки',
  date: 'Дата',
  comment: 'Комментарий',
  consent: 'Согласие',
};

// Элемент для текста ошибки создаётся один раз и связывается с полем через aria-describedby
function getErrorElement(field) {
  const id = `${field.id}-error`;
  let error = document.getElementById(id);
  if (!error) {
    error = createEl('p', 'order-form__error');
    error.id = id;
    const anchor = field.type === 'checkbox' ? field.closest('label') : field;
    anchor.after(error);
    const described = field.getAttribute('aria-describedby');
    field.setAttribute('aria-describedby', described ? `${described} ${id}` : id);
  }
  return error;
}

function showFieldState(field, message) {
  const error = getErrorElement(field);
  error.textContent = message;
  error.hidden = message === '';
  field.setAttribute('aria-invalid', String(message !== ''));
  field.classList.toggle('order-form__input--invalid', message !== '');
}

function validateField(form, name) {
  const field = form.elements[name];
  const message = RULES[name](field.value, form);
  showFieldState(field, message);
  return message;
}

function renderAlert(alertBox, errors, cartIsEmpty) {
  const list = alertBox.querySelector('[data-alert-list]');
  list.replaceChildren();
  if (cartIsEmpty) {
    const item = createEl('li', '');
    const link = createEl('a', '', 'Корзина пуста — добавьте растения в каталоге');
    link.href = 'catalog.html';
    item.append(link);
    list.append(item);
  }
  errors.forEach(({ name, message }) => {
    const item = createEl('li', '');
    const link = createEl('a', '', `${FIELD_LABELS[name]}: ${message}`);
    link.href = `#${name}`;
    item.append(link);
    list.append(item);
  });
  alertBox.hidden = false;
}

function initOrderForm() {
  const form = document.querySelector('#order-form');
  if (!form) {
    return;
  }
  const alertBox = document.querySelector('#order-alert');
  const success = document.querySelector('#order-success');
  const submit = form.querySelector('[type="submit"]');
  const addressField = document.querySelector('#address-field');
  const pickupNote = document.querySelector('#pickup-note');
  const dateInput = form.elements.date;
  const comment = form.elements.comment;
  const counter = document.querySelector('#comment-counter');
  let submitted = false;

  dateInput.min = toDateInputValue(new Date());

  // Ссылки в блоке ошибок переводят фокус прямо на поле
  alertBox.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      event.preventDefault();
      form.elements[link.getAttribute('href').slice(1)].focus();
    }
  });

  function updateDelivery() {
    const method = form.elements.delivery.value;
    addressField.hidden = method === 'pickup';
    pickupNote.hidden = method !== 'pickup';
    if (method === 'pickup') {
      showFieldState(form.elements.address, '');
    }
    renderOrderSummary(method);
  }

  function updateCounter() {
    const left = COMMENT_LIMIT - comment.value.length;
    counter.textContent = left >= 0 ? `Осталось ${left} символов` : `Лишних символов: ${-left}`;
    counter.classList.toggle('order-form__counter--over', left < 0);
  }

  form.querySelectorAll('input[name="delivery"]').forEach((radio) => {
    radio.addEventListener('change', updateDelivery);
  });

  // До первой отправки проверяем поле, когда пользователь из него ушёл,
  // после неудачной отправки — сразу при вводе, чтобы ошибка исчезала на глазах
  Object.keys(RULES).forEach((name) => {
    const field = form.elements[name];
    field.addEventListener('blur', () => {
      if ((field.type !== 'checkbox' && field.value !== '') || submitted) {
        validateField(form, name);
      }
    });
    field.addEventListener(field.type === 'checkbox' ? 'change' : 'input', () => {
      if (submitted || field.getAttribute('aria-invalid') === 'true') {
        validateField(form, name);
      }
    });
  });

  form.elements.phone.addEventListener('blur', () => {
    const phone = normalizePhone(form.elements.phone.value);
    if (phone) {
      form.elements.phone.value = formatPhone(phone);
    }
  });

  comment.addEventListener('input', updateCounter);

  form.addEventListener('reset', () => {
    submitted = false;
    alertBox.hidden = true;
    // reset срабатывает до очистки полей, поэтому ждём следующего кадра
    requestAnimationFrame(() => {
      Object.keys(RULES).forEach((name) => showFieldState(form.elements[name], ''));
      updateDelivery();
      updateCounter();
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted = true;
    const errors = Object.keys(RULES)
      .map((name) => ({ name, message: validateField(form, name) }))
      .filter((item) => item.message !== '');
    const cartIsEmpty = getCartCount() === 0;

    if (errors.length > 0 || cartIsEmpty) {
      renderAlert(alertBox, errors, cartIsEmpty);
      alertBox.focus();
      return;
    }
    alertBox.hidden = true;
    sendOrder();
  });

  // Имитация отправки: сервера нет, поэтому ждём секунду и показываем результат
  function sendOrder() {
    const method = form.elements.delivery.value;
    const totals = getTotals(method);
    const order = {
      number: `LV-${String(Date.now()).slice(-6)}`,
      name: form.elements.name.value.trim(),
      phone: formatPhone(normalizePhone(form.elements.phone.value)),
      email: form.elements.email.value.trim(),
      delivery: DELIVERY[method].label,
      address: method === 'pickup' ? 'Шоурум на Покровке, 12' : form.elements.address.value.trim(),
      total: totals.total,
      items: getCartLines().map((line) => ({ id: line.product.id, qty: line.qty })),
    };

    submit.disabled = true;
    submit.textContent = 'Отправляем…';
    form.setAttribute('aria-busy', 'true');

    setTimeout(() => {
      writeStorage(LAST_ORDER_KEY, order);
      clearCart();
      removePromo();
      form.removeAttribute('aria-busy');
      form.hidden = true;
      showSuccess(order);
    }, 1000);
  }

  function showSuccess(order) {
    success.querySelector('[data-order-number]').textContent = order.number;
    success.querySelector('[data-order-name]').textContent = order.name;
    success.querySelector('[data-order-total]').textContent = formatPrice(order.total);
    success.querySelector('[data-order-delivery]').textContent = `${order.delivery}: ${order.address}`;
    success.querySelector('[data-order-contact]').textContent = `${order.phone}, ${order.email}`;
    success.hidden = false;
    success.querySelector('h2').focus();
  }

  updateDelivery();
  updateCounter();
}
