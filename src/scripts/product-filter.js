// Client-side product filtering & search for /products and /products/category/[slug]

function initProductFilter() {
  const searchInput = document.getElementById('product-search-input');
  const categoryButtons = document.querySelectorAll('[data-filter-category]');
  const productCards = document.querySelectorAll('[data-product-card]');
  const countEl = document.getElementById('product-count');
  const emptyState = document.getElementById('empty-search-state');
  const clearBtn = document.getElementById('clear-filters-btn');
  const clearBtnEmpty = document.getElementById('clear-filters-empty');

  if (!productCards.length) return;

  let activeCategory = 'all';
  let searchQuery = '';

  // Support URL query parameter (?category=...) including legacy "cattlefeed" -> "cattle-feed"
  const params = new URLSearchParams(window.location.search);
  const urlCat = params.get('category');
  if (urlCat) {
    const normalized = urlCat === 'cattlefeed' ? 'cattle-feed' : urlCat.toLowerCase();
    const hasBtn = Array.from(categoryButtons).some(
      (b) => b.getAttribute('data-filter-category') === normalized
    );
    if (hasBtn) activeCategory = normalized;
  }

  const applyFilter = () => {
    let visibleCount = 0;

    productCards.forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      const name = card.getAttribute('data-name') || '';
      const desc = card.getAttribute('data-desc') || '';

      const matchesCategory = activeCategory === 'all' || cat === activeCategory;
      const matchesSearch =
        !searchQuery || name.includes(searchQuery) || desc.includes(searchQuery);

      if (matchesCategory && matchesSearch) {
        card.classList.remove('hidden');
        visibleCount++;
      } else {
        card.classList.add('hidden');
      }
    });

    if (countEl) {
      countEl.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'commodity' : 'commodities'}`;
    }

    if (emptyState) {
      if (visibleCount === 0) emptyState.classList.remove('hidden');
      else emptyState.classList.add('hidden');
    }

    // Update active filter button styling
    categoryButtons.forEach((btn) => {
      const btnCat = btn.getAttribute('data-filter-category');
      if (btnCat === activeCategory) {
        btn.classList.add('bg-forest', 'text-white', 'border-forest');
        btn.classList.remove('bg-white', 'text-forest', 'border-forest/20');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('bg-forest', 'text-white', 'border-forest');
        btn.classList.add('bg-white', 'text-forest', 'border-forest/20');
        btn.setAttribute('aria-pressed', 'false');
      }
    });

    window.agvRefreshTranslation?.();
  };

  categoryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.getAttribute('data-filter-category') || 'all';
      applyFilter();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      applyFilter();
    });
  }

  const resetFilters = () => {
    activeCategory = 'all';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    applyFilter();
  };

  clearBtn?.addEventListener('click', resetFilters);
  clearBtnEmpty?.addEventListener('click', resetFilters);

  applyFilter();
}

document.addEventListener('DOMContentLoaded', initProductFilter);
