/* Country-only regional routing using same-origin Cloudflare trace.
   Explicit footer selections override detection. No IP is stored. */
(() => {
  const key = 'szara-market';
  const get = () => { try { return localStorage.getItem(key); } catch { return null; } };
  const set = value => { try { localStorage.setItem(key, value); } catch {} };
  document.querySelectorAll('[data-sz-region]').forEach(link => {
    link.addEventListener('click', () => set(link.dataset.szRegion));
  });
  // Only the entry homepage is adaptive; explicit regional and deep URLs stay accessible.
  if (location.pathname !== '/' || location.hash) return;
  const preference = get();
  if (preference === 'US') return;
  const go = () => location.replace('/tt/' + location.search);
  if (preference === 'TT') { go(); return; }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1600);
  fetch('/cdn-cgi/trace', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal })
    .then(response => response.ok ? response.text() : '')
    .then(trace => {
      if (/^loc=TT\r?$/m.test(trace) && !get() && !location.hash) go();
    })
    .catch(() => {})
    .finally(() => clearTimeout(timeout));
})();
