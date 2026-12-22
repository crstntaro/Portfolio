// This gallery loads static local images. It never mounts a project's app or account.
import { projects, projectScreens, publicProjectUrl } from './project-catalog.js?v=screen-galleries-20261222';

export function mountProjectPreview(root = document) {
  const dialog = root.querySelector('#project-preview');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const find = selector => dialog.querySelector(selector);
  const image = find('[data-preview-image]'), panel = find('[role="tabpanel"]');
  const tabsHost = find('[data-preview-tabs]'), close = find('[data-close-preview]');
  const previous = find('[data-preview-previous]'), next = find('[data-preview-next]');
  const website = find('[data-preview-website]'), error = find('[data-preview-error]');
  const byKey = new Map(projects.map(project => [project.key, project]));
  let opener, previousOverflow = '', current, screens = [], index = 0, tabs = [];
  const safeImage = path => /^assets\/project-previews\/[a-z0-9-]+\.webp$/.test(path) ? path + '?v=screen-galleries-20261222' : '';
  const privacy = {
    taro: 'Screens only. The journal uses a demonstration profile and public opportunities. Actual applications, emails, personal notes, and account details are omitted. This preview does not connect to the live tracker.',
    cgdev: 'Screens only. The documents, client details, and studio profile shown are fictional. Real documents and the working system are not connected to this gallery.',
    primo: 'Screens only. The staff, products, suppliers, prices, and stock quantities shown are fictional. No real sales, inventory records, or working system are connected to this gallery.',
  };
  function select(position, focus = false) {
    index = Math.max(0, Math.min(screens.length - 1, position));
    const screen = screens[index], src = safeImage(screen.image); if (!src) return;
    for (const [i, tab] of tabs.entries()) { const active = i === index; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; }
    error.hidden = true; image.src = src; image.alt = `${current.name} — ${screen.label}. ${screen.caption}`;
    find('[data-preview-caption]').textContent = screen.caption;
    find('[data-preview-count]').textContent = `${index + 1} / ${screens.length}`;
    find('[data-preview-count]').setAttribute('aria-label', `Screen ${index + 1} of ${screens.length}`);
    find('[data-preview-full]').href = src;
    panel.setAttribute('aria-labelledby', tabs[index].id);
    previous.disabled = index === 0; next.disabled = index === screens.length - 1;
    previous.parentElement.hidden = screens.length === 1;
    if (focus) { tabs[index].focus(); tabs[index].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  function open(project, link) {
    current = project; screens = projectScreens[project.key] || []; if (!screens.length) return;
    opener = link;
    find('#project-preview-title').textContent = project.name;
    find('[data-preview-eyebrow]').textContent = project.previewOnly ? 'Screens only · demonstration data' : 'Project screen preview';
    find('#project-preview-summary').textContent = project.summary;
    close.setAttribute('aria-label', `Close ${project.name} preview`);
    find('[data-preview-problem-section]').hidden = !project.problem;
    find('[data-preview-problem]').textContent = project.problem || '';
    find('[data-preview-solution]').textContent = project.details;
    find('.project-preview-story').classList.toggle('single-story', !project.problem);
    find('[data-preview-privacy]').textContent = privacy[project.key] || 'Screenshots of the public interface. The website opens separately through the Visit website link.';
    const publicUrl = publicProjectUrl(project); website.hidden = !publicUrl;
    if (publicUrl) website.href = publicUrl; else website.removeAttribute('href');
    tabsHost.setAttribute('aria-label', project.name + ' screens');
    tabs = screens.map((screen, position) => {
      const tab = document.createElement('button'); tab.type = 'button'; tab.setAttribute('role', 'tab'); tab.id = `project-preview-${project.key}-${position}`; tab.textContent = screen.label; tab.setAttribute('aria-controls', panel.id);
      tab.addEventListener('click', () => select(position));
      tab.addEventListener('keydown', event => {
        const target = event.key === 'ArrowRight' ? (position + 1) % screens.length : event.key === 'ArrowLeft' ? (position + screens.length - 1) % screens.length : event.key === 'Home' ? 0 : event.key === 'End' ? screens.length - 1 : -1;
        if (target < 0) return; event.preventDefault(); select(target, true);
      });
      return tab;
    });
    tabsHost.replaceChildren(...tabs); select(0);
    if (dialog.open) return;
    previousOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    dialog.showModal(); dialog.scrollTop = 0; close.focus();
  }
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest('[data-project-preview]'); if (!link) return;
    const project = byKey.get(link.dataset.projectPreview); if (!project) return;
    event.preventDefault(); open(project, link);
  });
  image.addEventListener('error', () => error.hidden = false);
  previous.addEventListener('click', () => select(index - 1)); next.addEventListener('click', () => select(index + 1));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.stopPropagation(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter(element => element.tabIndex >= 0 && element.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return; const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = previousOverflow;
    if (opener?.isConnected && !opener.closest('[hidden], [inert]')) opener.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
}
