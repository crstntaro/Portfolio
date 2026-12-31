// Add clear affordances around the existing project gallery and native rails.
// Approved copy and contact delivery remain owned by their original modules.
export function mountReadingPolish(root, reducedMotion) {
  if (!root || root.dataset.readingPolish) return { open() {}, close() {} };
  root.dataset.readingPolish = 'ready';

  for (const article of root.querySelectorAll('.plain-projects article')) {
    const image = article.querySelector(':scope > img');
    const preview = article.querySelector('[data-project-preview]');
    if (!image || !preview) continue;
    const link = document.createElement('a');
    link.className = 'reading-project-image-link';
    link.href = preview.href;
    link.dataset.projectPreview = preview.dataset.projectPreview;
    link.setAttribute('aria-label', preview.getAttribute('aria-label') || `Preview ${article.querySelector('h3')?.textContent || 'project'} screens`);
    image.before(link);
    link.append(image);
  }

  const reviewGrid = root.querySelector('.client-review-grid');
  const mobileReviews = matchMedia('(max-width: 680px)');
  if (reviewGrid) {
    const hint = document.createElement('p');
    hint.className = 'reading-review-hint';
    hint.id = 'reading-review-hint';
    const mark = document.createElement('span');
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<svg class="icon-arrow-left-right" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" style="vertical-align:middle"><use href="assets/vendor/lucide.svg#arrow-left-right"/></svg>';
    const keyboardHint = document.createElement('span');
    keyboardHint.className = 'sr-only';
    keyboardHint.textContent = ' When this row is focused, use the left and right arrow keys to read more reviews.';
    hint.append(mark, 'Swipe for more reviews.', keyboardHint);
    reviewGrid.before(hint);
    reviewGrid.setAttribute('role', 'region');
    reviewGrid.setAttribute('aria-label', 'Client review cards');
    function syncReviewRegion() {
      if (mobileReviews.matches) {
        reviewGrid.tabIndex = 0;
        reviewGrid.setAttribute('aria-describedby', hint.id);
      } else {
        reviewGrid.removeAttribute('tabindex');
        reviewGrid.removeAttribute('aria-describedby');
      }
    }
    syncReviewRegion();
    mobileReviews.addEventListener('change', syncReviewRegion);
  }

  const track = root.querySelector('.reading-project-track');
  const controls = root.querySelector('.reading-shelf-controls');
  let announcementTimer;
  let announcementPending = false;
  let syncCounter = () => {};
  if (track && controls && track.children.length) {
    const counter = document.createElement('span');
    counter.className = 'reading-shelf-progress';
    counter.setAttribute('aria-hidden', 'true');
    controls.prepend(counter);
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    controls.append(status);
    const cards = [...track.children];
    let position = 1;
    syncCounter = () => {
      if (!track.clientWidth) return;
      const origin = track.getBoundingClientRect().left;
      const distances = cards.map(card => Math.abs(card.getBoundingClientRect().left - origin));
      position = distances.indexOf(Math.min(...distances)) + 1;
      const label = `${String(position).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
      if (counter.textContent !== label) counter.textContent = label;
    };
    const announce = () => {
      clearTimeout(announcementTimer);
      if (!announcementPending) return;
      announcementPending = false;
      syncCounter();
      const title = cards[position - 1]?.querySelector('h3')?.textContent;
      status.textContent = `Project ${position} of ${cards.length}${title ? ': ' + title : ''}.`;
    };
    controls.addEventListener('click', event => {
      const button = event.target.closest('button[data-shelf-direction]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      announcementPending = true;
      clearTimeout(announcementTimer);
      announcementTimer = setTimeout(announce, reducedMotion.matches ? 50 : 220);
    });
    track.addEventListener('scroll', () => {
      syncCounter();
      if (announcementPending) {
        clearTimeout(announcementTimer);
        announcementTimer = setTimeout(announce, 180);
      }
    }, { passive: true });
    track.addEventListener('scrollend', announce);
    if ('ResizeObserver' in window) new ResizeObserver(syncCounter).observe(track);
    else window.addEventListener('resize', syncCounter, { passive: true });
    syncCounter();
  }

  return {
    open() { syncCounter(); },
    close() {
      announcementPending = false;
      clearTimeout(announcementTimer);
    },
  };
}
