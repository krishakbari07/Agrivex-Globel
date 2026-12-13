// Lightweight dynamic GSAP + ScrollTrigger loader (keeps initial paint unblocked & hero immediate)

async function initAnimations() {
  if (window.__agvAnimationsInit) return;
  window.__agvAnimationsInit = true;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  const revealEls = document.querySelectorAll('[data-reveal]');
  const staggerGrids = document.querySelectorAll('[data-stagger-grid]');
  const counterEls = document.querySelectorAll('[data-counter]');

  if (!revealEls.length && !staggerGrids.length && !counterEls.length) return;

  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]);

  gsap.registerPlugin(ScrollTrigger);

  const isMobile = window.innerWidth < 768;

  // Reveal sections only when below initial viewport so first paint stays immediate
  revealEls.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;

    gsap.from(el, {
      y: isMobile ? 12 : 18,
      opacity: 0,
      duration: 0.45,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: el,
        start: 'top 94%',
        once: true,
      },
    });
  });

  // Staggered card grids
  staggerGrids.forEach((grid) => {
    const items = grid.querySelectorAll('[data-stagger-item]');
    if (!items.length) return;

    const rect = grid.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;

    gsap.from(items, {
      y: isMobile ? 10 : 14,
      opacity: 0,
      duration: 0.4,
      stagger: isMobile ? 0.03 : 0.05,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: grid,
        start: 'top 94%',
        once: true,
      },
    });
  });

  // Animated Counters
  counterEls.forEach((el) => {
    const target = Number(el.getAttribute('data-counter')) || 0;
    const suffix = el.getAttribute('data-counter-suffix') || '';
    const counter = { val: 0 };

    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(counter, {
          val: target,
          duration: 1.2,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = `${Math.round(counter.val)}${suffix}`;
          },
        });
      },
    });
  });
}

function scheduleAnimations() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('[data-reveal], [data-stagger-grid], [data-counter]');
  if (!targets.length) return;

  let started = false;
  const startOnce = () => {
    if (started) return;
    started = true;
    window.removeEventListener('scroll', startOnce);
    window.removeEventListener('wheel', startOnce);
    window.removeEventListener('touchmove', startOnce);
    observer?.disconnect();
    initAnimations();
  };

  let observer = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startOnce();
        }
      },
      { rootMargin: '120px 0px' }
    );
    targets.forEach((el) => observer.observe(el));
  }

  window.addEventListener('scroll', startOnce, { passive: true, once: true });
  window.addEventListener('wheel', startOnce, { passive: true, once: true });
  window.addEventListener('touchmove', startOnce, { passive: true, once: true });
}

document.addEventListener('DOMContentLoaded', scheduleAnimations);
