export function mountDojoInvitation(details) {
  if (!details) return;
  const summary = details.querySelector('summary');
  const enter = details.querySelector('#return-experience');

  function close({ restoreFocus = false } = {}) {
    if (!details.open) return;
    details.open = false;
    if (restoreFocus) summary.focus({ preventScroll: true });
  }

  details.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !details.open) return;
    event.preventDefault();
    event.stopPropagation();
    close({ restoreFocus: true });
  });
  document.addEventListener('pointerdown', event => {
    if (!details.contains(event.target)) close();
  });
  details.addEventListener('focusout', event => {
    if (event.relatedTarget && !details.contains(event.relatedTarget)) close();
  });
  // Close before the application's existing button listener changes editions.
  enter?.addEventListener('click', () => close(), { capture: true });
  window.addEventListener('hashchange', () => close());
}
