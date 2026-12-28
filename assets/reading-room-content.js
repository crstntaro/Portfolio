const ease = 'cubic-bezier(.22,1,.36,1)';

// These controls rearrange the existing reading edition. No project or contact
// content is cloned, and disabling the room view restores the original nodes.
export function mountReadingRoomContent(root, reducedMotion, { prepare = async () => {}, reveal = () => {}, onLayout = () => {} } = {}) {
  let enabled = false;
  let opener;
  const moved = [];
  const about = root.querySelector('.reading-bio');
  const featured = root.querySelector('.reading-featured-projects');
  const skills = root.querySelector('.reading-skills');
  const shelf = root.querySelector('.reading-project-shelf');
  const reviews = root.querySelector('.client-reviews');

  const approach = document.createElement('details');
  approach.className = 'reading-room-approach';
  const approachSummary = document.createElement('summary');
  approachSummary.textContent = 'My approach';
  approach.append(approachSummary);
  approach.addEventListener('toggle', onLayout);
  const approachCopy = [...(about?.querySelectorAll(':scope > p') || [])].slice(-2);

  async function ready(element, options = {}) {
    if (!element) return;
    try {
      await Promise.race([
        Promise.resolve(prepare(element, options)),
        new Promise(resolve => setTimeout(resolve, 2000)),
      ]);
    } catch { /* The existing image alt text remains available after a failure. */ }
  }

  function move(element, parent) {
    if (!element?.parentNode) return;
    const placeholder = document.createComment('Reading edition position');
    element.before(placeholder);
    moved.push({ element, placeholder });
    parent.append(element);
  }

  function makeSwitcher(container, type) {
    if (!container) return { enable() {}, disable() {}, prepare: async () => {} };
    const panels = [...container.querySelectorAll(':scope > article')];
    const original = panels.map(panel => ({
      hidden: panel.hidden,
      role: panel.getAttribute('role'),
      labelledby: panel.getAttribute('aria-labelledby'),
      tabindex: panel.getAttribute('tabindex'),
      inert: panel.inert,
    }));
    const controls = document.createElement('div');
    controls.className = `reading-room-selector reading-room-selector-${type}`;
    controls.hidden = true;
    const tabs = document.createElement('div');
    tabs.className = 'reading-room-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', type === 'projects' ? 'Featured projects' : 'Skill areas');
    const vertical = matchMedia('(min-width: 760px)');
    function orientation() { tabs.setAttribute('aria-orientation', type === 'skills' && vertical.matches ? 'vertical' : 'horizontal'); }
    orientation();
    if (type === 'skills') vertical.addEventListener('change', orientation);
    const buttons = panels.map((panel, index) => {
      if (!panel.id) panel.id = `reading-room-${type}-panel-${index + 1}`;
      if (type === 'skills') panel.dataset.roomSkillIndex = String(index + 1).padStart(2, '0');
      const button = document.createElement('button');
      button.type = 'button';
      button.id = `reading-room-${type}-tab-${index + 1}`;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', panel.id);
      const number = document.createElement('span');
      number.className = 'reading-room-tab-number';
      number.setAttribute('aria-hidden', 'true');
      number.textContent = String(index + 1).padStart(2, '0');
      const label = document.createElement('span');
      label.textContent = panel.querySelector('h3')?.textContent || `Item ${index + 1}`;
      button.append(number, label);
      tabs.append(button);
      return button;
    });
    const previous = document.createElement('button');
    const next = document.createElement('button');
    previous.type = next.type = 'button';
    previous.className = next.className = 'reading-room-step';
    previous.textContent = '←';
    next.textContent = '→';
    previous.setAttribute('aria-label', type === 'projects' ? 'Previous featured project' : 'Previous skill area');
    next.setAttribute('aria-label', type === 'projects' ? 'Next featured project' : 'Next skill area');
    previous.setAttribute('aria-controls', container.id || 'plain-work');
    next.setAttribute('aria-controls', container.id || 'plain-work');
    const steps = document.createElement('div');
    steps.className = 'reading-room-steps';
    steps.append(previous, next);
    controls.append(tabs);
    if (type === 'projects') controls.append(steps);
    container.before(controls);
    container.classList.add(`reading-room-${type}`);
    let index = 0;
    let generation = 0;
    let animation;
    let selected = false;

    function bringTabIntoView(button) {
      if (tabs.scrollWidth <= tabs.clientWidth + 1) return;
      const area = tabs.getBoundingClientRect();
      const item = button.getBoundingClientRect();
      if (item.left >= area.left && item.right <= area.right) return;
      tabs.scrollBy({ left: item.left - area.left - (tabs.clientWidth - item.width) / 2, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }

    function sync() {
      panels.forEach((panel, position) => {
        const active = position === index;
        panel.hidden = !active;
        panel.inert = !active;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', buttons[position].id);
        panel.tabIndex = 0;
        buttons[position].setAttribute('aria-selected', String(active));
        buttons[position].tabIndex = active ? 0 : -1;
      });
      previous.disabled = index === 0;
      next.disabled = index === panels.length - 1;
    }

    async function select(position, focus = false) {
      const target = Math.max(0, Math.min(panels.length - 1, position));
      if (!enabled || !selected || !panels[target]) return;
      if (focus) buttons[target].focus({ preventScroll: true });
      bringTabIntoView(buttons[target]);
      if (target === index) {
        generation++;
        container.removeAttribute('aria-busy');
        return;
      }
      const token = ++generation;
      container.setAttribute('aria-busy', 'true');
      await ready(panels[target]);
      if (!enabled || !selected || token !== generation) return;
      const backwards = target < index;
      animation?.cancel();
      index = target;
      sync();
      reveal(panels[index]);
      container.removeAttribute('aria-busy');
      onLayout();
      if (!reducedMotion.matches && typeof panels[index].animate === 'function') {
        animation = panels[index].animate([
          { opacity: 0, transform: `translate3d(${backwards ? -22 : 22}px, 0, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ], { duration: 650, easing: ease });
        animation.finished.catch(() => {});
      }
    }

    buttons.forEach((button, position) => {
      button.addEventListener('click', () => select(position));
      button.addEventListener('keydown', event => {
        const target = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (position + 1) % panels.length
          : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (position + panels.length - 1) % panels.length
          : event.key === 'Home' ? 0 : event.key === 'End' ? panels.length - 1 : -1;
        if (target < 0) return;
        event.preventDefault();
        event.stopPropagation();
        select(target, true);
      });
    });
    previous.addEventListener('click', () => select(index - 1));
    next.addEventListener('click', () => select(index + 1));
    return {
      enable() { selected = true; controls.hidden = false; sync(); },
      disable() {
        selected = false;
        generation++;
        animation?.cancel();
        controls.hidden = true;
        container.removeAttribute('aria-busy');
        panels.forEach((panel, position) => {
          const saved = original[position];
          panel.hidden = saved.hidden;
          panel.inert = saved.inert;
          for (const [attribute, value] of [['role', saved.role], ['aria-labelledby', saved.labelledby], ['tabindex', saved.tabindex]]) {
            if (value === null) panel.removeAttribute(attribute);
            else panel.setAttribute(attribute, value);
          }
        });
      },
      prepare: () => ready(panels[index]),
    };
  }

  const projectSwitcher = makeSwitcher(featured, 'projects');
  const skillSwitcher = makeSwitcher(skills, 'skills');
  const libraryButton = document.createElement('button');
  libraryButton.type = 'button';
  libraryButton.className = 'reading-room-library-open';
  libraryButton.textContent = 'More projects & client reviews';
  libraryButton.setAttribute('aria-haspopup', 'dialog');
  libraryButton.setAttribute('aria-controls', 'reading-room-library');
  libraryButton.hidden = true;
  featured?.after(libraryButton);
  const library = document.createElement('dialog');
  library.id = 'reading-room-library';
  library.className = 'reading-room-library';
  library.setAttribute('aria-labelledby', 'reading-room-library-title');
  library.dataset.nativeScroll = '';
  const libraryHeader = document.createElement('header');
  libraryHeader.className = 'reading-room-library-header';
  const libraryTitle = document.createElement('h2');
  libraryTitle.id = 'reading-room-library-title';
  libraryTitle.textContent = 'Projects & client reviews';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'reading-room-library-close';
  close.textContent = 'Close ×';
  close.setAttribute('aria-label', 'Close projects and client reviews');
  libraryHeader.append(libraryTitle, close);
  const libraryBody = document.createElement('div');
  libraryBody.className = 'reading-room-library-body';
  library.append(libraryHeader, libraryBody);
  root.append(library);

  libraryButton.addEventListener('click', async () => {
    if (!enabled || library.open || typeof library.showModal !== 'function') return;
    opener = libraryButton;
    library.showModal();
    library.scrollTop = 0;
    close.focus({ preventScroll: true });
    await ready(libraryBody, { limit: Infinity });
    if (enabled && library.open) reveal(libraryBody);
    onLayout();
  });
  close.addEventListener('click', () => library.close());
  library.addEventListener('close', () => {
    if (enabled && opener?.isConnected && !opener.closest('[hidden],[inert]')) opener.focus({ preventScroll: true });
  });
  library.addEventListener('click', event => {
    if (event.target !== library) return;
    const bounds = library.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) library.close();
  });
  library.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...library.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex]')]
      .filter(element => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length && !element.closest('[hidden],[inert]'));
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  window.addEventListener('hashchange', () => { if (library.open) library.close(); });

  return {
    enable() {
      if (enabled) return;
      enabled = true;
      if (approachCopy.length === 2) {
        approachCopy[0].before(approach);
        approachCopy.forEach(paragraph => move(paragraph, approach));
      }
      projectSwitcher.enable();
      skillSwitcher.enable();
      if (typeof library.showModal === 'function') {
        move(shelf, libraryBody);
        move(reviews, libraryBody);
        libraryButton.hidden = false;
      }
      onLayout();
    },
    disable() {
      if (!enabled) return;
      enabled = false;
      if (library.open) library.close();
      libraryButton.hidden = true;
      projectSwitcher.disable();
      skillSwitcher.disable();
      for (const { element, placeholder } of moved.splice(0)) placeholder.replaceWith(element);
      approach.remove();
      approach.open = false;
      onLayout();
    },
    async prepare(id) {
      if (id === 'plain-work') await projectSwitcher.prepare();
      else if (id === 'plain-about') await ready(root.querySelector('.reading-about-visual'));
      else if (id === 'plain-skills') await skillSwitcher.prepare();
    },
  };
}
