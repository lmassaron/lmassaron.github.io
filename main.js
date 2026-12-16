/* ==========================================================================
   Luca Massaron — Site Interactivity (Vanilla JS, Zero Dependencies)
   1. Two-state dark mode toggle synced with <meta name="color-scheme">
   2. Responsive navbar layout measurement (popover <-> inline)
   3. Client-side search & category filter pills for Blog, Books, Talks
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Conditional Popover Polyfill (only loaded if browser lacks native support)
     ------------------------------------------------------------------------ */
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
    script.defer = true;
    document.head.appendChild(script);
  }

  /* ------------------------------------------------------------------------
     1. Dark Mode Toggle (two-state: system default <-> opposite literal)
     ------------------------------------------------------------------------ */
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const themeToggle = document.getElementById('theme-toggle');

  function getSystemScheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function getStoredScheme() {
    try {
      const val = localStorage.getItem('color-scheme');
      return val === 'light' || val === 'dark' ? val : null;
    } catch {
      return null;
    }
  }

  function applyScheme(stored) {
    if (metaScheme) {
      metaScheme.content = stored ?? 'light dark';
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const system = getSystemScheme();
      const rendered = getStoredScheme() ?? system;
      const target = rendered === 'dark' ? 'light' : 'dark';

      try {
        if (target === system) {
          localStorage.removeItem('color-scheme');
          applyScheme(null);
        } else {
          localStorage.setItem('color-scheme', target);
          applyScheme(target);
        }
      } catch {
        applyScheme(target === system ? null : target);
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      applyScheme(getStoredScheme());
    }
  });

  /* ------------------------------------------------------------------------
     2. Responsive Navbar (auto-switches between inline & popover when tight)
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const headerInner = document.querySelector('.header-inner');
  const siteMenu = document.getElementById('site-menu');

  if (header && headerInner && siteMenu) {
    let lastHeaderWidth = 0;

    function updateNavLayout() {
      const currentWidth = header.clientWidth;
      const isCurrentlyWide = header.classList.contains('is-wide');

      // While collapsed, only remeasure when header grows to avoid thrashing
      if (!isCurrentlyWide && currentWidth <= lastHeaderWidth && lastHeaderWidth > 0) {
        return;
      }
      lastHeaderWidth = currentWidth;

      const wasOpen = !isCurrentlyWide && siteMenu.matches(':popover-open');

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      siteMenu.removeAttribute('popover');

      const fits = headerInner.scrollWidth <= headerInner.clientWidth + 1;

      if (!fits) {
        header.classList.remove('is-wide');
        siteMenu.setAttribute('popover', 'auto');
        if (wasOpen && typeof siteMenu.showPopover === 'function') {
          try {
            siteMenu.showPopover();
          } catch {
            // ignore if already open
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    }

    const ro = new ResizeObserver(updateNavLayout);
    ro.observe(header);
    ro.observe(siteMenu);
    updateNavLayout();
  }

  /* ------------------------------------------------------------------------
     3. Filter Pills & Live Search (Blog, Books, Talks)
     ------------------------------------------------------------------------ */
  const filterContainer = document.querySelector('[data-filter-root]');
  if (filterContainer) {
    const items = Array.from(filterContainer.querySelectorAll('[data-filter-item]'));
    const pills = Array.from(filterContainer.querySelectorAll('.filter-pill'));
    const searchInput = filterContainer.querySelector('[data-filter-search]');
    const emptyState = filterContainer.querySelector('[data-filter-empty]');
    const countLabel = filterContainer.querySelector('[data-filter-count]');

    let activeCategory = 'all';
    let query = '';

    function applyFilter() {
      let visible = 0;
      const q = query.trim().toLowerCase();

      items.forEach((item) => {
        const tags = (item.dataset.tags || '').toLowerCase().split(',').map((s) => s.trim());
        const text = item.textContent.toLowerCase();
        const matchesCat = activeCategory === 'all' || tags.includes(activeCategory);
        const matchesQuery = !q || text.includes(q);
        const show = matchesCat && matchesQuery;
        item.hidden = !show;
        if (show) visible += 1;
      });

      if (emptyState) {
        emptyState.hidden = visible > 0;
      }
      if (countLabel) {
        countLabel.textContent = `${visible} of ${items.length}`;
      }
    }

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        activeCategory = pill.dataset.filter || 'all';
        pills.forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        query = e.target.value;
        applyFilter();
      });
    }

    applyFilter();
  }
})();
