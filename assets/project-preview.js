// Static, sanitized project screenshots only. No live app, account, or API is loaded.
export function mountProjectPreview(root = document) {
  const dialog = root.querySelector('#taro-preview');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const tabs = [...dialog.querySelectorAll('[data-preview-view]')];
  const image = dialog.querySelector('[data-preview-image]');
  const panel = dialog.querySelector('[role="tabpanel"]');
  const caption = dialog.querySelector('[data-preview-caption]');
  const views = {
    welcome: { image: 'assets/project-previews/taro.webp', alt: 'Taro welcome page introducing a company-first internship workflow.', caption: 'Welcome page · public interface only' },
    journal: { image: 'assets/project-previews/taro-journal.webp', alt: 'Taro journal showing public opportunities with a demonstration profile and no saved applications.', caption: 'Journal preview · demonstration profile, no real application records' },
  };
  let opener, previousOverflow = '';
  function select(tab, focus = false) {
    const view = views[tab.dataset.previewView];
    if (!view) return;
    for (const item of tabs) { item.setAttribute('aria-selected', String(item === tab)); item.tabIndex = item === tab ? 0 : -1; }
    image.src = view.image; image.alt = view.alt;
    caption.textContent = view.caption;
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
  }
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest('[data-project-preview="taro"]');
    if (!link) return;
    event.preventDefault(); opener = link;
    select(tabs[0]);
    if (dialog.open) return;
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal(); dialog.scrollTop = 0;
    dialog.querySelector('[data-close-preview]').focus();
  });
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      let next = direction ? (index + direction + tabs.length) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : undefined;
      if (next === undefined) return;
      event.preventDefault(); select(tabs[next], true);
    });
  });
  dialog.querySelector('[data-close-preview]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.stopPropagation(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter(element => element.tabIndex >= 0 && element.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = previousOverflow;
    if (opener?.isConnected && !opener.closest('[hidden], [inert]')) opener.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
}
