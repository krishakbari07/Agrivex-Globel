// Lightweight static client-side i18n engine + searchable 20-language selector
// Uses locally stored /i18n/<lang>.json packs (no deprecated widgets or exposed API keys)

const STORAGE_KEY = 'agv_lang';
const RTL_LANGS = new Set(['ar', 'ur']);
const PROTECTED_REGEX = /(agrivex\s+global\s+impex|agrivexglobalimpex@gmail\.com|https?:\/\/|\+91[\s\d()-]+|\bAGV-[A-Z0-9-]+\b)/i;

const packCache = new Map();
const originalTextMap = new WeakMap();
const originalPlaceholderMap = new WeakMap();

let currentLang = 'en';
let activePack = null;

function isProtectedText(str) {
  if (!str || str.length < 2) return true;
  if (/^[\d\s+()%•|/\-.,:©→&]+$/.test(str)) return true;
  if (PROTECTED_REGEX.test(str) && str.trim().length < 40) {
    // Allow copyright sentence or longer mixed text if exact dictionary key exists
    return false;
  }
  return false;
}

function translateExactOrPattern(rawEnglish, pack) {
  if (!pack || !rawEnglish) return null;
  const trimmed = rawEnglish.trim();
  if (!trimmed) return null;

  if (pack.strings && Object.prototype.hasOwnProperty.call(pack.strings, trimmed)) {
    return rawEnglish.replace(trimmed, pack.strings[trimmed]);
  }

  if (pack.patterns && pack.patterns.length) {
    for (const [patternStr, replacement] of pack.patterns) {
      const rx = new RegExp(patternStr);
      if (rx.test(trimmed)) {
        const replaced = trimmed.replace(rx, replacement);
        return rawEnglish.replace(trimmed, replaced);
      }
    }
  }

  return null;
}

function shouldSkipNode(node) {
  const el = node.parentElement;
  if (!el) return true;
  if (el.closest('[data-no-translate], script, style, code, pre, svg, textarea, option')) {
    // Allow <option> text translation if needed? Keep option values untouched, skip protected elements
    if (el.tagName !== 'OPTION') return true;
  }
  return false;
}

function applyTranslationToDOM(pack) {
  const roots = [
    document.querySelector('header'),
    document.querySelector('main'),
    document.querySelector('footer'),
    document.getElementById('global-quote-modal'),
    document.getElementById('cert-preview-modal'),
    document.getElementById('product-lightbox'),
    ...document.querySelectorAll('body > aside, body > div.fixed'),
  ].filter(Boolean);

  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (shouldSkipNode(node)) continue;

      if (!originalTextMap.has(node)) {
        originalTextMap.set(node, node.nodeValue || '');
      }
      const orig = originalTextMap.get(node);
      if (!orig || !orig.trim() || isProtectedText(orig)) continue;

      if (!pack) {
        if (node.nodeValue !== orig) node.nodeValue = orig;
        continue;
      }

      const translated = translateExactOrPattern(orig, pack);
      if (translated) {
        node.nodeValue = translated;
      } else if (node.nodeValue !== orig) {
        node.nodeValue = orig;
      }
    }

    // Input placeholders
    root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((input) => {
      if (input.closest('[data-no-translate]')) return;
      if (!originalPlaceholderMap.has(input)) {
        originalPlaceholderMap.set(input, input.getAttribute('placeholder') || '');
      }
      const origPh = originalPlaceholderMap.get(input);
      if (!origPh) return;
      if (!pack) {
        input.setAttribute('placeholder', origPh);
        return;
      }
      const trPh = translateExactOrPattern(origPh, pack);
      input.setAttribute('placeholder', trPh || origPh);
    });
  }
}

async function loadLanguagePack(code) {
  if (code === 'en') return null;
  if (packCache.has(code)) return packCache.get(code);

  const res = await fetch(`/i18n/${encodeURIComponent(code)}.json`);
  if (!res.ok) throw new Error(`Missing language pack: ${code}`);
  const data = await res.json();
  packCache.set(code, data);
  return data;
}

function updateSelectorUI(code) {
  const buttons = document.querySelectorAll('[data-lang-option]');
  let selectedMeta = { code: 'en', name: 'English', nativeName: 'English', short: 'EN' };

  buttons.forEach((btn) => {
    const btnCode = btn.getAttribute('data-lang-option');
    const isActive = btnCode === code;
    btn.setAttribute('aria-selected', String(isActive));
    btn.classList.toggle('bg-mint', isActive);
    btn.classList.toggle('text-agri', isActive);
    btn.classList.toggle('font-bold', isActive);
    if (isActive) {
      selectedMeta = {
        code: btnCode,
        name: btn.getAttribute('data-lang-name') || 'English',
        nativeName: btn.getAttribute('data-lang-native') || 'English',
        short: (btn.getAttribute('data-lang-short') || btnCode.toUpperCase()),
      };
    }
  });

  document.querySelectorAll('[data-lang-current-name]').forEach((el) => {
    el.textContent = selectedMeta.nativeName;
  });
  document.querySelectorAll('[data-lang-current-short]').forEach((el) => {
    el.textContent = selectedMeta.short;
  });

  const mobileSelect = document.getElementById('mobile-lang-select');
  if (mobileSelect && mobileSelect.value !== code) {
    mobileSelect.value = code;
  }
}

export async function setLanguage(code = 'en', persist = true) {
  const safeCode = (code || 'en').toLowerCase();
  const isRtl = RTL_LANGS.has(safeCode);

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, safeCode);
    } catch {}
  }

  document.documentElement.setAttribute('lang', safeCode);
  document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');

  currentLang = safeCode;
  updateSelectorUI(safeCode);

  if (safeCode === 'en') {
    activePack = null;
    applyTranslationToDOM(null);
    window.dispatchEvent(new CustomEvent('agv:langchange', { detail: { code: 'en', dir: 'ltr' } }));
    return;
  }

  try {
    const pack = await loadLanguagePack(safeCode);
    activePack = pack;
    applyTranslationToDOM(pack);
    window.dispatchEvent(
      new CustomEvent('agv:langchange', { detail: { code: safeCode, dir: pack?.dir || (isRtl ? 'rtl' : 'ltr') } })
    );
  } catch {
    // Graceful fallback: keep readable English site if language file fails to load
    document.documentElement.setAttribute('lang', 'en');
    document.documentElement.setAttribute('dir', 'ltr');
    currentLang = 'en';
    activePack = null;
    updateSelectorUI('en');
  }
}

function initLanguageSelector() {
  const wrapper = document.getElementById('lang-selector-wrapper');
  const toggleBtn = document.getElementById('lang-menu-toggle');
  const dropdown = document.getElementById('lang-menu-dropdown');
  const searchInput = document.getElementById('lang-search-input');
  const options = document.querySelectorAll('[data-lang-option]');
  const mobileSelect = document.getElementById('mobile-lang-select');

  function closeDropdown() {
    if (!dropdown || !toggleBtn) return;
    dropdown.classList.add('hidden');
    toggleBtn.setAttribute('aria-expanded', 'false');
  }

  function openDropdown() {
    if (!dropdown || !toggleBtn) return;
    dropdown.classList.remove('hidden');
    toggleBtn.setAttribute('aria-expanded', 'true');
    setTimeout(() => searchInput?.focus(), 40);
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

  mobileSelect?.addEventListener('change', (e) => {
    setLanguage(e.target.value || 'en', true);
  });

  // Expose helper for dynamic components (product filter / map / modals)
  window.agvSetLanguage = (code) => setLanguage(code, true);
  window.agvRefreshTranslation = () => {
    if (activePack && currentLang !== 'en') {
      applyTranslationToDOM(activePack);
    }
  };

  // Restore saved preference or URL param (?lang=xx)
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
}

document.addEventListener('DOMContentLoaded', initLanguageSelector);
