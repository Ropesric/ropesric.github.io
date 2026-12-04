(() => {
  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  const themeToggles = document.querySelectorAll('[data-theme-toggle]');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('ropesric-theme', theme);
    } catch (error) {
      // Theme selection still works when storage is unavailable.
    }
    if (themeMeta) {
      const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      if (background) themeMeta.setAttribute('content', background);
    }
    themeToggles.forEach((toggle) => {
      toggle.setAttribute('aria-pressed', String(theme === 'light'));
      toggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    });
    document.dispatchEvent(new CustomEvent('ropesric:themechange', { detail: { theme } }));
  };

  themeToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
    });
  });
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.site-menu');
  if (menuButton && menu) {
    const setMenuOpen = (isOpen) => {
      menu.classList.toggle('is-open', isOpen);
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    };

    menuButton.addEventListener('click', () => {
      setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
    });
    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('click', (event) => {
      if (menuButton.getAttribute('aria-expanded') === 'true'
        && !menu.contains(event.target)
        && !menuButton.contains(event.target)) {
        setMenuOpen(false);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuButton.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    });

    const currentPage = location.pathname.split('/').pop() || 'index.html';
    menu.querySelectorAll('a[href]').forEach((link) => {
      if (link.getAttribute('href') === currentPage) link.setAttribute('aria-current', 'page');
    });
  }

})();
