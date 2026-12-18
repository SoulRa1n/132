// Листва — модальные окна на <dialog> и всплывающие уведомления.

// Модальное окно: showModal() сам переносит фокус внутрь, держит его там
// и закрывает окно по Esc. После закрытия возвращаем фокус на кнопку.
function initModals() {
  document.querySelectorAll('[data-modal-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const dialog = document.getElementById(button.dataset.modalOpen);
      if (dialog && typeof dialog.showModal === 'function') {
        dialog.showModal();
        dialog.addEventListener('close', () => button.focus(), { once: true });
      }
    });
  });

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.querySelectorAll('[data-modal-close]').forEach((button) => {
      button.addEventListener('click', () => dialog.close());
    });

    // Клик по затемнённому фону: событие приходит на сам <dialog>
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  });
}

// Уведомление внизу экрана вместо alert(). Область с aria-live зачитывается
// скринридером. action — необязательная кнопка, например «Вернуть».
let toastTimer = null;

function showToast(message, action) {
  const region = document.querySelector('#toast-region');
  if (!region) {
    return;
  }
  clearTimeout(toastTimer);
  region.replaceChildren();

  const toast = createEl('div', 'toast');
  toast.append(createEl('p', 'toast__text', message));

  if (action) {
    const button = createEl('button', 'toast__action', action.label);
    button.type = 'button';
    button.addEventListener('click', () => {
      action.onClick();
      region.replaceChildren();
    });
    toast.append(button);
  }

  const close = createEl('button', 'toast__close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Закрыть уведомление');
  close.append(createIcon('close'));
  close.addEventListener('click', () => region.replaceChildren());
  toast.append(close);

  region.append(toast);
  // С кнопкой действия уведомление висит дольше, чтобы успеть нажать
  toastTimer = setTimeout(() => region.replaceChildren(), action ? 8000 : 4000);
}
