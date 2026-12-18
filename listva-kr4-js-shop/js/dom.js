// Листва — маленькие помощники для создания DOM-элементов.
// Текст всегда записывается через textContent, поэтому строки из данных,
// формы или localStorage не могут превратиться в HTML-разметку.

function createEl(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.classList.add(...className.split(' '));
  }
  if (text !== undefined && text !== null) {
    element.textContent = text;
  }
  return element;
}

const ICON_PATHS = {
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  minus: 'M6 12h12',
  plus: 'M12 6v12M6 12h12',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  check: 'm6 12 4 4 8-8',
  close: 'M7 7l10 10M17 7 7 17',
};

// SVG-иконка из набора выше. Иконки декоративные: подпись даёт кнопка.
function createIcon(name, className) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('icon', className || `icon--${name}`);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICON_PATHS[name]);
  svg.append(path);
  return svg;
}

// Склонение: plural(3, ['товар', 'товара', 'товаров']) → «товара»
function plural(count, forms) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return forms[0];
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return forms[1];
  }
  return forms[2];
}
