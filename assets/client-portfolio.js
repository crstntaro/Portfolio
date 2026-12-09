import { mountNavigation } from './night-navigation.js?v=courtyard';
import { mountVinylPlayer } from './vinyl-player.js?v=courtyard';

const form = document.querySelector('#project-inquiry');
const emailLink = document.querySelector('.email-link');
const email = document.querySelector('#inquiry-email');
const topic = document.querySelector('#inquiry-topic');
const message = document.querySelector('#inquiry-message');
const times = document.querySelector('#inquiry-times');
const callTimes = document.querySelector('#call-times');
const status = document.querySelector('#contact-status');
const copy = document.querySelector('#copy-draft');

function updateTopic() {
  callTimes.hidden = topic.value !== 'call';
  times.disabled = callTimes.hidden;
}

function inquiryDraft() {
  message.setCustomValidity(message.value.trim() ? '' : 'Tell me a little about your project.');
  if (!form.reportValidity()) return null;

  const requestCall = topic.value === 'call';
  const lines = ['Hi Cristian,', '', message.value.trim(), '', 'My email: ' + email.value.trim()];
  if (requestCall && times.value.trim()) lines.push('Possible times and time zone: ' + times.value.trim());
  return {
    subject: requestCall ? 'Intro call request' : 'Portfolio project inquiry',
    body: lines.join('\r\n'),
  };
}

topic.addEventListener('change', updateTopic);
message.addEventListener('input', () => message.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const draft = inquiryDraft();
  if (!draft) return;
  status.textContent = 'Send the draft from your email app.';
  location.href = emailLink.href + '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body);
});

if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const draft = inquiryDraft();
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.body);
      status.textContent = 'Message copied.';
    } catch {
      status.textContent = 'Copying is unavailable here. You can still open the email draft.';
    }
  });
}

document.querySelector('#request-call').addEventListener('click', event => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  topic.value = 'call';
  updateTopic();
  form.scrollIntoView({ block: 'start' });
  email.focus({ preventScroll: true });
});

updateTopic();
form.hidden = false;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
mountNavigation(reducedMotion);
mountVinylPlayer();

const dragonCanvas = document.querySelector('#print-dragon');
let dragonLoad;
let setDragonActive;

function updateDragon() {
  const animate = !document.hidden && !reducedMotion.matches;
  setDragonActive?.(animate);
  if (!animate || dragonLoad || !('ResizeObserver' in window)) return;
  dragonLoad = new Promise(resolve => {
    if ('requestIdleCallback' in window) requestIdleCallback(resolve, { timeout: 1250 });
    else setTimeout(resolve, 250);
  }).then(async () => {
    if (document.hidden || reducedMotion.matches) {
      dragonLoad = undefined;
      return;
    }
    const { mountPrintDragon } = await import('./print-dragon.js?v=courtyard');
    setDragonActive = mountPrintDragon(dragonCanvas);
    updateDragon();
  }).catch(() => {
    // The illustration works without WebGL.
  });
}

reducedMotion.addEventListener('change', updateDragon);
document.addEventListener('visibilitychange', updateDragon);
updateDragon();

const artwork = document.querySelector('#footer-sakura');
if ('IntersectionObserver' in window) {
  const footerArtwork = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    footerArtwork.disconnect();
    import('./footer-sakura.js').then(({ mountFooterSakura }) => mountFooterSakura(artwork)).catch(() => {});
  }, { rootMargin: '200px' });
  footerArtwork.observe(artwork);
}

const gate = document.querySelector('.courtyard-gate');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  gate.closest('.hero').addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType !== 'mouse') return;
    const x = event.clientX / innerWidth - .5;
    const y = event.clientY / innerHeight - .5;
    gate.style.setProperty('--gate-x', `${(x * 15).toFixed(2)}px`);
    gate.style.setProperty('--gate-y', `${(y * 9).toFixed(2)}px`);
    gate.style.setProperty('--gate-turn', `${(-12 + x * 5).toFixed(2)}deg`);
  });
  gate.closest('.hero').addEventListener('pointerleave', () => {
    gate.style.removeProperty('--gate-x');
    gate.style.removeProperty('--gate-y');
    gate.style.removeProperty('--gate-turn');
  });
}
