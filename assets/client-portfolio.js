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
  status.textContent = 'Your email app will open the draft so you can review and send it.';
  location.href = emailLink.href + '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body);
});

if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const draft = inquiryDraft();
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.body);
      status.textContent = 'Message copied. Paste it into an email to Cristian.';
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

function openLinkedProject() {
  const id = location.hash.slice(1);
  if (!id.startsWith('project-')) return;
  const project = document.getElementById(id);
  const more = project?.closest('details');
  if (!more || more.open) return;
  more.open = true;
  project.scrollIntoView({ block: 'start' });
}

openLinkedProject();
window.addEventListener('hashchange', openLinkedProject);

const track = document.querySelector('#spotify-track');
const recentFeed = track.dataset.recent;

async function refreshTrack() {
  try {
    const response = await fetch(recentFeed, { signal: AbortSignal.timeout(4500) });
    if (!response.ok) return;
    const recent = await response.json();
    const elapsed = Date.now() - Date.parse(recent?.playedAt);
    if (typeof recent?.name !== 'string' || !recent.name || typeof recent.artist !== 'string' || !recent.artist
        || !Number.isFinite(elapsed) || elapsed < -300000 || elapsed > 14 * 86400000) return;

    const link = new URL(recent.url);
    const cover = new URL(recent.cover);
    if (link.origin !== 'https://open.spotify.com' || !/^\/track\/[A-Za-z0-9]{22}$/.test(link.pathname)
        || cover.protocol !== 'https:' || !['i.scdn.co', 'image-cdn-ak.spotifycdn.com', 'image-cdn-fa.spotifycdn.com'].includes(cover.hostname)) return;

    document.querySelector('#track-caption').textContent = 'Recently played on Spotify';
    document.querySelector('#track-name').textContent = recent.name;
    document.querySelector('#track-artist').textContent = recent.artist;
    document.querySelector('#track-cover').src = cover.href;
    track.href = link.href;
    track.setAttribute('aria-label', 'Open ' + recent.name + ' by ' + recent.artist + ' on Spotify');
  } catch {
    // The featured track remains available when the recent feed is unreachable.
  }
}

if (recentFeed) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      refreshTrack();
    }, { rootMargin: '160px' });
    observer.observe(track);
  } else refreshTrack();
}
