(() => {
  const defaultSkin = 'backstage';
  const skinIds = new Set([defaultSkin, 'blue-note', 'after-hours', 'tape', 'daylight']);
  const storageKey = 'makumusica-skin-v1';
  const root = document.documentElement;
  const toolbar = document.querySelector('meta[name="theme-color"]');

  function validSkin(value) {
    return skinIds.has(value) ? value : defaultSkin;
  }

  let saved = defaultSkin;
  try {
    saved = validSkin(localStorage.getItem(storageKey));
  } catch {
    // The picker still works for this visit when storage is unavailable.
  }
  root.dataset.skin = saved;

  function applySkin(id) {
    root.dataset.skin = id;
    toolbar?.setAttribute('content', getComputedStyle(root).getPropertyValue('--background').trim());
  }

  document.addEventListener('DOMContentLoaded', () => {
    const dialog = document.querySelector('.skin-dialog');
    const form = dialog.querySelector('form');
    const options = form.elements.skin;
    let opener;

    applySkin(saved);

    document.querySelectorAll('[data-open-skins]').forEach(trigger => {
      trigger.addEventListener('click', () => {
        opener = trigger;
        options.value = saved;
        dialog.showModal();
        dialog.querySelector('input:checked')?.focus();
      });
    });

    form.addEventListener('change', () => applySkin(validSkin(options.value)));
    form.addEventListener('submit', event => {
      event.preventDefault();
      saved = validSkin(options.value);
      let message = 'Skin saved.';
      try {
        localStorage.setItem(storageKey, saved);
      } catch {
        message = 'Skin applied for this visit.';
      }
      dialog.close();
      document.dispatchEvent(new CustomEvent('skin:saved', { detail: message }));
    });

    dialog.querySelectorAll('[data-cancel-skin]').forEach(button => {
      button.addEventListener('click', () => dialog.close());
    });

    dialog.addEventListener('close', () => {
      applySkin(saved);
      opener?.focus();
    });

    window.addEventListener('storage', event => {
      if (event.key !== storageKey && event.key !== null) return;
      saved = validSkin(event.newValue);
      if (!dialog.open) applySkin(saved);
    });
  }, { once: true });
})();
