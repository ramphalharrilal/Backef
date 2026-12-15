(() => {
  const form = document.getElementById('szara-enquiry');
  const select = form?.querySelector('select[name="service"]');
  const pos = select?.querySelector('[data-pos-demo]');
  const note = document.getElementById('sz-pos-demo-note');
  if (!select || !pos || !note) return;
  const refresh = () => { note.hidden = !pos.selected; };
  if (new URLSearchParams(location.search).get('service') === 'pos-demo' && !select.value) {
    select.value = pos.value;
  }
  select.addEventListener('change', refresh);
  form.addEventListener('reset', () => queueMicrotask(refresh));
  refresh();
})();
