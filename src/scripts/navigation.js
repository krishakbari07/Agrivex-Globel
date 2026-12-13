// Navigation: Sticky header scroll transition, Mega Menu, Mobile Drawer & Back to Top

function initNavigation() {
  const header = document.getElementById('site-header');
  const topBar = document.getElementById('top-info-bar');

  if (header) {
    const isHome = header.getAttribute('data-is-home') === 'true';

    const updateHeaderState = () => {
      const scrolled = window.scrollY > 40;
      if (isHome) {
        if (scrolled) {
          header.classList.remove('glass-nav-hero', 'text-white');
          header.classList.add('liquid-glass-navbar', 'text-charcoal');
          if (topBar) {
            topBar.classList.remove('bg-forest-dark/70', 'text-ivory/90', 'border-white/10');
            topBar.classList.add('bg-forest', 'text-ivory', 'border-forest-dark/20');
          }
        } else {
          header.classList.add('glass-nav-hero', 'text-white');
          header.classList.remove('liquid-glass-navbar', 'text-charcoal');
          if (topBar) {
            topBar.classList.add('bg-forest-dark/70', 'text-ivory/90', 'border-white/10');
            topBar.classList.remove('bg-forest', 'text-ivory', 'border-forest-dark/20');
          }
        }
      } else if (scrolled) {
        header.classList.add('shadow-md');
      } else {
        header.classList.remove('shadow-md');
      }
    };

    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });
  }

  // Desktop Mega Menu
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

  // Mobile Drawer
  const mobileOpen = document.getElementById('mobile-menu-open');
  const mobileClose = document.getElementById('mobile-menu-close');
  const mobileBackdrop = document.getElementById('mobile-nav-backdrop');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobileCatToggle = document.getElementById('mobile-cat-toggle');
  const mobileCatList = document.getElementById('mobile-cat-list');

  const openMobileMenu = () => {
    if (!mobileDrawer || !mobileOpen) return;
    mobileDrawer.classList.remove('hidden');
    mobileOpen.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    mobileClose?.focus();
  };

  const closeMobileMenu = () => {
    if (!mobileDrawer || !mobileOpen) return;
    mobileDrawer.classList.add('hidden');
    mobileOpen.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  mobileOpen?.addEventListener('click', openMobileMenu);
  mobileClose?.addEventListener('click', closeMobileMenu);
  mobileBackdrop?.addEventListener('click', closeMobileMenu);

  document.querySelectorAll('[data-mobile-close]').forEach((el) => {
    el.addEventListener('click', closeMobileMenu);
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
    if (e.key === 'Escape' && mobileDrawer && !mobileDrawer.classList.contains('hidden')) {
      closeMobileMenu();
    }
  });

  // Back to Top
  const backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

document.addEventListener('DOMContentLoaded', initNavigation);
