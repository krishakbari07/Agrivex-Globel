// Lightweight i18n selector bootstrapper; full translation engine loads on demand

const STORAGE_KEY = 'agv_lang';
let enginePromise = null;

function getEngine() {
  if (!enginePromise) enginePromise = import('./i18n-engine.js');
  return enginePromise;
}

function updateSelectorUI(code) {
  const buttons = document.querySelectorAll('[data-lang-option]');
  let selectedMeta = { nativeName: 'English', short: 'EN' };

  buttons.forEach((btn) => {
    const btnCode = btn.getAttribute('data-lang-option');
    const isActive = btnCode === code;
    btn.setAttribute('aria-selected', String(isActive));
    btn.classList.toggle('bg-mint', isActive);
    btn.classList.toggle('text-agri', isActive);
    btn.classList.toggle('font-bold', isActive);
    if (isActive) {
      selectedMeta = {
        nativeName: btn.getAttribute('data-lang-native') || 'English',
        short: btn.getAttribute('data-lang-short') || (btnCode || 'en').toUpperCase(),
      };
    }
  });

  document.querySelectorAll('[data-lang-current-name]').forEach((el) => {
    el.textContent = selectedMeta.nativeName;
  });
  document.querySelectorAll('[data-lang-current-short]').forEach((el) => {
    el.textContent = selectedMeta.short;
  });
}

export async function setLanguage(code = 'en', persist = true) {
  const safeCode = (code || 'en').toLowerCase();
  if (safeCode === 'en' && !enginePromise) {
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, 'en');
      } catch {}
    }
    document.documentElement.setAttribute('lang', 'en');
    document.documentElement.setAttribute('dir', 'ltr');
    updateSelectorUI('en');
    return;
  }
  const { applyEngineLanguage } = await getEngine();
  return applyEngineLanguage(safeCode, persist, updateSelectorUI, STORAGE_KEY);
}

function initLanguageSelector() {
  if (window.__agvI18nInit) return;
  window.__agvI18nInit = true;

  const wrapper = document.getElementById('lang-selector-wrapper');
  const toggleBtn = document.getElementById('lang-menu-toggle');
  const dropdown = document.getElementById('lang-menu-dropdown');
  const searchInput = document.getElementById('lang-search-input');
  const options = document.querySelectorAll('[data-lang-option]');

  function closeDropdown() {
    if (!dropdown || !toggleBtn) return;
    dropdown.classList.add('hidden');
    toggleBtn.setAttribute('aria-expanded', 'false');
  }

  function openDropdown() {
    if (!dropdown || !toggleBtn) return;
    dropdown.classList.remove('hidden');
    toggleBtn.setAttribute('aria-expanded', 'true');
    if (searchInput) {
      searchInput.value = '';
      options.forEach((opt) => opt.classList.remove('hidden'));
      setTimeout(() => searchInput.focus(), 40);
    }
  }

  toggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = dropdown?.classList.contains('hidden');
    if (isHidden) openDropdown();
    else closeDropdown();
  });

  document.addEventListener('click', (e) => {
    if (wrapper && !wrapper.contains(e.target)) {
      closeDropdown();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDropdown();
  });

  searchInput?.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    options.forEach((opt) => {
      const haystack = `${opt.getAttribute('data-lang-name') || ''} ${opt.getAttribute('data-lang-native') || ''} ${opt.getAttribute('data-lang-option') || ''}`.toLowerCase();
      opt.classList.toggle('hidden', q !== '' && !haystack.includes(q));
    });
  });

  options.forEach((opt) => {
    opt.addEventListener('click', () => {
      const code = opt.getAttribute('data-lang-option') || 'en';
      closeDropdown();
      setLanguage(code, true);
    });
  });

  window.agvSetLanguage = (code) => setLanguage(code, true);

  const restoreSavedLanguage = () => {
    let saved = 'en';
    try {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      saved = urlLang || localStorage.getItem(STORAGE_KEY) || 'en';
    } catch {}

    if (saved && saved !== 'en') {
      setLanguage(saved, false);
    } else {
      updateSelectorUI('en');
    }
  };

  restoreSavedLanguage();

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) restoreSavedLanguage();
  });
}

document.addEventListener('DOMContentLoaded', initLanguageSelector);
