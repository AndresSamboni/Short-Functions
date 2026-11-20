// Applies the saved (or OS) theme before the first paint to avoid a flash of the wrong theme.
// Loaded synchronously from index.html; must stay a classic script (the CSP forbids inline
// scripts). Keep the storage key in sync with src/lib/preferences.ts.
(function () {
  var theme = null;
  try {
    var saved = window.localStorage.getItem('sf.theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch {
    theme = null;
  }
  if (!theme) {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
})();
