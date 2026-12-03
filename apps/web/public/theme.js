/*
 * Sets the colour theme before the first paint.
 *
 * A file rather than an inline script because the site's CSP has no
 * `unsafe-inline`. It is render-blocking on purpose: deferred, every visitor
 * in dark mode would see a white flash. Follows the system until the visitor
 * picks a theme with the button in the header.
 */
(function () {
  var root = document.documentElement;
  var system = window.matchMedia('(prefers-color-scheme: dark)');
  var saved = null;
  function read() {
    try {
      saved = localStorage.getItem('tradefx-theme');
    } catch (e) {
      /* storage blocked: follow the system */
    }
  }
  function apply() {
    root.dataset.theme = saved === 'dark' || saved === 'light' ? saved : system.matches ? 'dark' : 'light';
  }
  read();
  apply();
  system.addEventListener('change', function () {
    read();
    apply();
  });
})();
