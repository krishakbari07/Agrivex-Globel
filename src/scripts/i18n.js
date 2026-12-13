// Static client-side i18n engine + searchable language selector
// Uses locally stored /i18n/<lang>.json dictionaries (persists across pages, refreshes & bfcache)

const STORAGE_KEY = 'agv_lang';
const RTL_LANGS = new Set(['ar', 'ur']);
const PROTECTED_EXACT = new Set([
  'Agrivex Global Impex',
  'agrivexglobalimpex@gmail.com',
  '+91 91061 25051',
  'MT',
  'KG',
  '20ft FCL',
  '40ft FCL',
  'FOB',
  'CIF',
  'CFR',
  'ISO 9001:2015',
  'APEDA',
  'FSSAI',
  'SGS',
  'Geo-Chem',
  'VN',
  'ID',
  'NP',
  'BT',
  'BD',
  'MY',
  'AE',
  'SG',
  'CA',
  'AU',
  'SA',
  'GB',
]);

const packCache = new Map();
const originalTextMap = new WeakMap();
const originalPlaceholderMap = new WeakMap();
const originalTitle = typeof document !== 'undefined' ? document.title : '';

let currentLang = 'en';
let activePack = null;
let isApplying = false;

function isProtectedToken(trimmed) {
  if (!trimmed || trimmed.length < 2) return true;
  if (PROTECTED_EXACT.has(trimmed)) return true;
  if (/^[\d\s+()%•|/\-.,:©→&*]+$/.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^[+\d][\d\s()-]{6,}$/.test(trimmed)) return true;
  if (/^[A-Z0-9-]+$/.test(trimmed) && trimmed.includes('AGV-')) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  return false;
}

function translateString(rawEnglish, pack) {
  if (!pack || !rawEnglish) return null;
  const trimmed = rawEnglish.trim();
  if (!trimmed || isProtectedToken(trimmed)) return null;

  if (pack.strings && Object.prototype.hasOwnProperty.call(pack.strings, trimmed)) {
    return rawEnglish.replace(trimmed, pack.strings[trimmed]);
  }

  if (pack.patterns && pack.patterns.length) {
    for (const [patternStr, replacement] of pack.patterns) {
      const rx = new RegExp(patternStr);
      if (rx.test(trimmed)) {
        // Resolve nested category/country substitutions inside $1 / $2 when present
        const m = trimmed.match(rx);
        let replaced = trimmed.replace(rx, replacement);
        if (m && pack.strings) {
          for (let g = 1; g < m.length; g++) {
            const grp = (m[g] || '').trim();
            if (grp && pack.strings[grp]) {
              replaced = replaced.replace(grp, pack.strings[grp]);
            }
          }
        }
        return rawEnglish.replace(trimmed, replaced);
      }
    }
  }

  return null;
}

function shouldSkipTextNode(node) {
  const el = node.parentElement;
  if (!el) return true;
  if (el.closest('[data-no-translate], script, style, code, pre, svg, textarea, [contenteditable]')) {
    return true;
  }
  return false;
}

function applyTranslationToDOM(pack) {
  if (isApplying) return;
  isApplying = true;

  try {
    // Translate page <title> using segment lookup
    if (!pack) {
      if (originalTitle) document.title = originalTitle;
    } else if (originalTitle) {
      const parts = originalTitle.split('|').map((s) => s.trim());
      const translatedParts = parts.map((p) => {
        if (p === 'Agrivex Global Impex') return p;
        return translateString(p, pack) || p;
      });
      document.title = translatedParts.join(' | ');
    }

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
        if (shouldSkipTextNode(node)) continue;

        if (!originalTextMap.has(node)) {
          originalTextMap.set(node, node.nodeValue || '');
        }
        const orig = originalTextMap.get(node);
        if (!orig || !orig.trim() || isProtectedToken(orig.trim())) continue;

        if (!pack) {
          if (node.nodeValue !== orig) node.nodeValue = orig;
          continue;
        }

        const translated = translateString(orig, pack);
        if (translated) {
          if (node.nodeValue !== translated) node.nodeValue = translated;
        } else if (node.nodeValue !== orig) {
          node.nodeValue = orig;
        }
      }

      // Translate input/textarea placeholders cleanly without touching user-entered .value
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
        const trPh = translateString(origPh, pack);
        input.setAttribute('placeholder', trPh || origPh);
      });
    }
  } finally {
    isApplying = false;
  }
}

async function loadLanguagePack(code) {
  if (code === 'en') return null;
  if (packCache.has(code)) return packCache.get(code);

  const res = await fetch(`/i18n/${encodeURIComponent(code)}.json`, { cache: 'no-cache' });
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
        short: btn.getAttribute('data-lang-short') || btnCode.toUpperCase(),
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
  } catch (err) {
    console.warn('[i18n] Language pack load failed, falling back to English:', err);
    document.documentElement.setAttribute('lang', 'en');
    document.documentElement.setAttribute('dir', 'ltr');
    currentLang = 'en';
    activePack = null;
    applyTranslationToDOM(null);
    updateSelectorUI('en');
  }
}

function observeDynamicRegions() {
  const targets = [
    document.getElementById('hero-slider'),
    document.getElementById('product-count'),
    document.getElementById('global-quote-modal'),
    document.getElementById('cert-preview-modal'),
    ...document.querySelectorAll('[data-form-status]'),
  ].filter(Boolean);

  if (!targets.length || typeof MutationObserver === 'undefined') return;

  let rafPending = false;
  const observer = new MutationObserver(() => {
    if (isApplying || currentLang === 'en' || !activePack || rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      if (activePack && currentLang !== 'en') {
        applyTranslationToDOM(activePack);
      }
    });
  });

  targets.forEach((t) => {
    observer.observe(t, { childList: true, subtree: true, characterData: true });
  });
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
  window.agvRefreshTranslation = () => {
    if (activePack && currentLang !== 'en') {
      applyTranslationToDOM(activePack);
    }
  };
  window.agvT = (text) => {
    if (!activePack || currentLang === 'en') return text;
    return translateString(text, activePack) || text;
  };

  observeDynamicRegions();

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

  // Handle browser Back/Forward bfcache restoration cleanly
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) restoreSavedLanguage();
  });
}

document.addEventListener('DOMContentLoaded', initLanguageSelector);
