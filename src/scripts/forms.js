// Client-side validation, configurable form submission, and WhatsApp quotation builder

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

function showFieldError(input, message) {
  input.setAttribute('aria-invalid', 'true');
  input.classList.add('border-red-600');
  const errEl = input.parentElement?.querySelector('[data-field-error]');
  if (errEl) {
    errEl.textContent = message;
    errEl.classList.remove('hidden');
  }
}

function clearFieldError(input) {
  input.removeAttribute('aria-invalid');
  input.classList.remove('border-red-600');
  const errEl = input.parentElement?.querySelector('[data-field-error]');
  if (errEl) {
    errEl.textContent = '';
    errEl.classList.add('hidden');
  }
}

function tr(text) {
  return typeof window.agvT === 'function' ? window.agvT(text) : text;
}

function validateForm(form) {
  let valid = true;
  const fields = form.querySelectorAll('input[required], select[required], textarea[required]');

  fields.forEach((field) => {
    clearFieldError(field);
    const val = field.value.trim();

    if (!val) {
      showFieldError(field, tr('This field is required.'));
      valid = false;
      return;
    }

    if (field.type === 'email' && !validateEmail(val)) {
      showFieldError(field, tr('Please enter a valid business email address.'));
      valid = false;
    }
  });

  return valid;
}

async function handleFormSubmit(form, statusEl) {
  if (!validateForm(form)) {
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    firstInvalid?.focus();
    return;
  }

  // Honeypot spam protection
  const honeypot = form.querySelector('input[name="_gotcha"]');
  if (honeypot && honeypot.value.trim() !== '') {
    return;
  }

  const endpoint = (form.getAttribute('data-endpoint') || '').trim();
  const submitBtn = form.querySelector('button[type="submit"]');
  const btnText = submitBtn?.querySelector('[data-btn-label]');
  const originalLabel = btnText ? btnText.textContent : 'Submit';

  statusEl.className = 'mt-4 p-4 rounded-sm text-sm border hidden';

  if (!endpoint) {
    statusEl.className =
      'mt-4 p-4 rounded-sm text-sm border bg-amber-50 border-amber-300 text-amber-950 block';
    statusEl.innerHTML = `<strong>${tr('Form endpoint not yet configured.')}</strong> <span>${tr('Please send your inquiry directly via WhatsApp or email')}</span> <a href="mailto:info@agrivexglobalimpex.com" class="underline font-semibold" data-no-translate>info@agrivexglobalimpex.com</a> / <a href="mailto:export@agrivexglobalimpex.com" class="underline font-semibold" data-no-translate>export@agrivexglobalimpex.com</a>.`;
    statusEl.focus?.();
    return;
  }

  try {
    if (submitBtn) submitBtn.disabled = true;
    if (btnText) btnText.textContent = tr('Sending...');

    const formData = new FormData(form);
    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' },
    });

    if (response.ok) {
      statusEl.className =
        'mt-4 p-4 rounded-sm text-sm border bg-emerald/10 border-emerald/30 text-forest block';
      statusEl.innerHTML = `<strong>${tr('Inquiry dispatched successfully.')}</strong> <span>${tr('Our export desk will respond within 4 business hours.')}</span>`;
      form.reset();
    } else {
      throw new Error('Submission failed');
    }
  } catch {
    statusEl.className =
      'mt-4 p-4 rounded-sm text-sm border bg-red-50 border-red-300 text-red-900 block';
    statusEl.innerHTML = `<strong>${tr('Unable to submit online right now.')}</strong> <span>${tr('Please email or use the WhatsApp option below:')}</span> <a href="mailto:info@agrivexglobalimpex.com" class="underline font-semibold" data-no-translate>info@agrivexglobalimpex.com</a> / <a href="mailto:export@agrivexglobalimpex.com" class="underline font-semibold" data-no-translate>export@agrivexglobalimpex.com</a>`;
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    if (btnText) btnText.textContent = originalLabel;
  }
}

export function initForms() {
  // Attach validation on input blur/change (idempotent across page/modal instances)
  document.querySelectorAll('[data-validated-form]').forEach((form) => {
    if (form.dataset.bound === 'true') return;
    form.dataset.bound = 'true';

    form.querySelectorAll('input, select, textarea').forEach((field) => {
      field.addEventListener('input', () => clearFieldError(field));
      field.addEventListener('change', () => clearFieldError(field));
    });

    const statusEl = form.querySelector('[data-form-status]');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (statusEl) handleFormSubmit(form, statusEl);
    });
  });

  // Dynamic Category -> Product population + WhatsApp Quotation Builder
  document.querySelectorAll('[data-quote-form]').forEach((form) => {
    if (form.dataset.quoteBound === 'true') return;
    form.dataset.quoteBound = 'true';
    const categorySelect = form.querySelector('select[name="productCategory"]');
    const productSelect = form.querySelector('select[name="productName"]');
    const waQuoteBtn = form.querySelector('[data-whatsapp-quote]');
    const catalogRaw = form.getAttribute('data-products-catalog');

    if (!catalogRaw || !categorySelect || !productSelect) return;

    let catalog = [];
    try {
      catalog = JSON.parse(catalogRaw);
    } catch {
      catalog = [];
    }

    const populateProducts = (selectedCat, preferredProduct = '') => {
      const filtered = selectedCat
        ? catalog.filter((p) => p.category === selectedCat || p.categoryName === selectedCat)
        : catalog;

      productSelect.innerHTML = '';
      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = tr('Select Product');
      productSelect.appendChild(defaultOpt);

      filtered.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.name;
        opt.textContent = tr(p.name);
        if (preferredProduct && (p.slug === preferredProduct || p.name.toLowerCase() === preferredProduct.toLowerCase())) {
          opt.selected = true;
        }
        productSelect.appendChild(opt);
      });
    };

    categorySelect.addEventListener('change', () => {
      populateProducts(categorySelect.value);
    });

    // Check URL params for pre-selection (?product=...&category=...&inquiry=...)
    const params = new URLSearchParams(window.location.search);
    const paramProduct = params.get('product') || '';
    const paramCategory = params.get('category') || '';

    if (paramProduct) {
      const matched = catalog.find(
        (p) =>
          p.slug.toLowerCase() === paramProduct.toLowerCase() ||
          p.name.toLowerCase() === paramProduct.toLowerCase()
      );
      if (matched) {
        categorySelect.value = matched.category;
        populateProducts(matched.category, matched.name);
      } else if (paramCategory) {
        categorySelect.value = paramCategory;
        populateProducts(paramCategory, paramProduct);
      } else {
        populateProducts('', paramProduct);
      }
    } else if (paramCategory) {
      categorySelect.value = paramCategory;
      populateProducts(paramCategory);
    } else {
      populateProducts('');
    }

    // WhatsApp Quotation Builder
    if (waQuoteBtn) {
      waQuoteBtn.addEventListener('click', () => {
        const waNum = form.getAttribute('data-whatsapp-number') || '919106125051';
        const getVal = (name) => form.querySelector(`[name="${name}"]`)?.value?.trim() || '';

        const lines = [
          'Hello Agrivex Global Impex, I would like to request an export quotation:',
          getVal('fullName') ? `Name: ${getVal('fullName')}` : '',
          getVal('companyName') ? `Company: ${getVal('companyName')}` : '',
          getVal('productCategory') ? `Category: ${categorySelect.options[categorySelect.selectedIndex]?.text || getVal('productCategory')}` : '',
          getVal('productName') ? `Product: ${getVal('productName')}` : '',
          getVal('quantity') ? `Quantity: ${getVal('quantity')} ${getVal('quantityUnit') || ''}`.trim() : '',
          getVal('packaging') ? `Packaging: ${getVal('packaging')}` : '',
          getVal('destinationCountry') ? `Destination Country: ${getVal('destinationCountry')}` : '',
          getVal('destinationPort') ? `Destination Port: ${getVal('destinationPort')}` : '',
          getVal('additionalRequirements') ? `Notes: ${getVal('additionalRequirements')}` : '',
        ].filter(Boolean);

        const url = `https://wa.me/${waNum}?text=${encodeURIComponent(lines.join('\n'))}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      });
    }
  });

  // Reusable Quote Modal trigger from product cards / detail pages
  const quoteModal = document.getElementById('global-quote-modal');
  const modalCloseBtn = document.getElementById('quote-modal-close');
  const modalBackdrop = document.getElementById('quote-modal-backdrop');

  if (quoteModal && quoteModal.dataset.modalBound !== 'true') {
    quoteModal.dataset.modalBound = 'true';
    const openModal = (productSlug = '', categorySlug = '') => {
      const form = quoteModal.querySelector('[data-quote-form]');
      if (form && productSlug) {
        const catSel = form.querySelector('select[name="productCategory"]');
        const prodSel = form.querySelector('select[name="productName"]');
        const catalogRaw = form.getAttribute('data-products-catalog');
        if (catSel && prodSel && catalogRaw) {
          try {
            const catalog = JSON.parse(catalogRaw);
            const match = catalog.find(
              (p) => p.slug === productSlug || p.name.toLowerCase() === productSlug.toLowerCase()
            );
            const targetCat = match ? match.category : categorySlug;
            if (targetCat) {
              catSel.value = targetCat;
              catSel.dispatchEvent(new Event('change'));
            }
            if (match) {
              prodSel.value = match.name;
            }
          } catch {
            // noop
          }
        }
      }
      quoteModal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      modalCloseBtn?.focus();
    };

    const closeModal = () => {
      quoteModal.classList.add('hidden');
      document.body.style.overflow = '';
    };

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-quote-modal]');
      if (trigger) {
        e.preventDefault();
        openModal(
          trigger.getAttribute('data-product-slug') || '',
          trigger.getAttribute('data-category-slug') || ''
        );
      }
    });

    modalCloseBtn?.addEventListener('click', closeModal);
    modalBackdrop?.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !quoteModal.classList.contains('hidden')) {
        closeModal();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', initForms);
