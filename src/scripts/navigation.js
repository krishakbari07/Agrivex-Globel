// Navigation: Sticky Liquid Glass scroll shadow, Mega Menu, Mobile & Tablet Drawer (< 1280px), and Back to Top

function initNavigation() {
  if (window.__agvNavInit) return;
  window.__agvNavInit = true;

  const header = document.getElementById('site-header');

  if (header) {
    const updateHeaderState = () => {
      header.classList.toggle('shadow-md', window.scrollY > 24);
    };

    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });
  }

  // Desktop Mega Menu (1280px+)
  const megaWrapper = document.querySelector('[data-mega-menu-wrapper]');
  const megaToggle = document.getElementById('products-mega-toggle');
  const megaMenu = document.getElementById('products-mega-menu');

  if (megaWrapper && megaToggle && megaMenu) {
    let hoverTimeout = null;

    const openMega = () => {
      clearTimeout(hoverTimeout);
      megaMenu.classList.remove('hidden');
      megaToggle.setAttribute('aria-expanded', 'true');
      const icon = megaToggle.querySelector('svg');
      if (icon) icon.style.transform = 'rotate(180deg)';
    };

    const closeMega = () => {
      megaMenu.classList.add('hidden');
      megaToggle.setAttribute('aria-expanded', 'false');
      const icon = megaToggle.querySelector('svg');
      if (icon) icon.style.transform = 'rotate(0deg)';
    };

    megaWrapper.addEventListener('mouseenter', openMega);
    megaWrapper.addEventListener('mouseleave', () => {
      hoverTimeout = setTimeout(closeMega, 140);
    });

    megaToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = megaToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) closeMega();
      else openMega();
    });

    document.addEventListener('click', (e) => {
      if (!megaWrapper.contains(e.target)) closeMega();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMega();
    });
  }

  // Unified Single Language Selector placement (moves cleanly between desktop bar and drawer at 1280px)
  const langWrapper = document.getElementById('lang-selector-wrapper');
  const desktopLangSlot = document.getElementById('desktop-lang-slot');
  const drawerLangSlot = document.getElementById('drawer-lang-slot');
  const desktopMq = window.matchMedia('(min-width: 1280px)');

  function syncLanguageSelectorMount() {
    if (!langWrapper || !desktopLangSlot || !drawerLangSlot) return;
    const dropdown = document.getElementById('lang-menu-dropdown');
    const toggleBtn = document.getElementById('lang-menu-toggle');
    if (dropdown && toggleBtn) {
      dropdown.classList.add('hidden');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
    if (desktopMq.matches) {
      if (!desktopLangSlot.contains(langWrapper)) desktopLangSlot.appendChild(langWrapper);
    } else {
      if (!drawerLangSlot.contains(langWrapper)) drawerLangSlot.appendChild(langWrapper);
    }
  }

  syncLanguageSelectorMount();

  // Mobile & Tablet Drawer (< 1280px)
  const mobileOpen = document.getElementById('mobile-menu-open');
  const mobileClose = document.getElementById('mobile-menu-close');
  const mobileBackdrop = document.getElementById('mobile-nav-backdrop');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobilePanel = document.getElementById('mobile-nav-panel');
  const mobileCatToggle = document.getElementById('mobile-cat-toggle');
  const mobileCatList = document.getElementById('mobile-cat-list');

  let closeTimer = null;

  const isDrawerOpen = () =>
    mobileDrawer && !mobileDrawer.classList.contains('hidden') && !mobileDrawer.classList.contains('opacity-0');

  const openMobileMenu = () => {
    if (!mobileDrawer || !mobileOpen || !mobilePanel) return;
    clearTimeout(closeTimer);
    mobileDrawer.classList.remove('hidden', 'pointer-events-none');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    mobileOpen.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        mobileDrawer.classList.remove('opacity-0');
        mobilePanel.classList.remove('translate-x-full', 'rtl:-translate-x-full');
        mobileClose?.focus();
      });
    });
  };

  const closeMobileMenu = (restoreFocus = true) => {
    if (!mobileDrawer || !mobileOpen || !mobilePanel) return;
    clearTimeout(closeTimer);
    mobileDrawer.classList.add('opacity-0', 'pointer-events-none');
    mobilePanel.classList.add('translate-x-full', 'rtl:-translate-x-full');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    mobileOpen.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';

    closeTimer = setTimeout(() => {
      mobileDrawer.classList.add('hidden');
    }, 300);

    if (restoreFocus && !desktopMq.matches) {
      mobileOpen.focus();
    }
  };

  mobileOpen?.addEventListener('click', openMobileMenu);
  mobileClose?.addEventListener('click', () => closeMobileMenu(true));
  mobileBackdrop?.addEventListener('click', () => closeMobileMenu(true));

  document.querySelectorAll('[data-mobile-close]').forEach((el) => {
    el.addEventListener('click', () => closeMobileMenu(false));
  });

  if (mobileCatToggle && mobileCatList) {
    mobileCatToggle.addEventListener('click', () => {
      const expanded = mobileCatToggle.getAttribute('aria-expanded') === 'true';
      mobileCatToggle.setAttribute('aria-expanded', String(!expanded));
      mobileCatList.classList.toggle('hidden');
      const icon = mobileCatToggle.querySelector('svg');
      if (icon) icon.style.transform = expanded ? 'rotate(0deg)' : 'rotate(180deg)';
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isDrawerOpen()) {
      closeMobileMenu(true);
    }
  });

  const handleViewportChange = () => {
    syncLanguageSelectorMount();
    if (desktopMq.matches && mobileDrawer && !mobileDrawer.classList.contains('hidden')) {
      closeMobileMenu(false);
    }
  };

  if (typeof desktopMq.addEventListener === 'function') {
    desktopMq.addEventListener('change', handleViewportChange);
  } else {
    window.addEventListener('resize', handleViewportChange);
  }

  // Back to Top
  const backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

document.addEventListener('DOMContentLoaded', initNavigation);
