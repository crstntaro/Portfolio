const coverHosts = new Set(['i.scdn.co', 'image-cdn-ak.spotifycdn.com', 'image-cdn-fa.spotifycdn.com']);

function readTrack(value) {
  if (typeof value?.name !== 'string' || !value.name || typeof value.artist !== 'string' || !value.artist) return null;
  try {
    const url = new URL(value.url);
    const cover = new URL(value.cover);
    if (url.origin !== 'https://open.spotify.com' || !/^\/track\/[a-z0-9]{22}$/i.test(url.pathname) ||
        cover.protocol !== 'https:' || !coverHosts.has(cover.hostname)) return null;
    const status = value.status ?? (value.playedAt ? 'recent' : null);
    if (!['current', 'recent'].includes(status)) return null;
    if (status === 'recent') {
      const age = Date.now() - Date.parse(value.playedAt);
      if (!Number.isFinite(age) || age < -300000 || age > 14 * 86400000) return null;
    }
    return { name: value.name, artist: value.artist, url: url.href, cover: cover.href, status };
  } catch {
    return null;
  }
}

export function mountVinylPlayer() {
  const link = document.querySelector('#spotify-track');
  const cover = document.querySelector('#track-cover');
  const name = document.querySelector('#track-name');
  const artist = document.querySelector('#track-artist');
  const caption = document.querySelector('#track-caption');
  const play = document.querySelector('#play-track');
  const record = document.querySelector('#spotify-record');
  const player = document.querySelector('#spotify-player');
  const feed = link.dataset.recent;
  const featured = { url: link.href, cover: cover.src, name: name.textContent, artist: artist.textContent };
  let shown = featured;
  let visible = false;
  let timer;
  let requestVersion = 0;
  let apiReady;
  let controller;
  let controllerReady = false;
  let nativePlayer = false;
  let isPlaying = false;
  let playerVersion = 0;
  let playIntent;
  let hoverTimer;
  let hoverEnabled = true;
  let stoppingHover = false;

  function showTrack(track) {
    if (track.url !== shown.url) cover.src = track.cover;
    shown = track;
    link.href = track.url;
    name.textContent = track.name;
    artist.textContent = track.artist;
    caption.textContent = ({ current: 'Now playing on Spotify', recent: 'Recently played on Spotify' })[track.status] || 'Featured on Spotify';
  }

  async function refresh() {
    if (!feed || !visible || !player.hidden || document.hidden) return;
    const version = ++requestVersion;
    let latest;
    try {
      const response = await fetch(feed, { signal: AbortSignal.timeout(4900) });
      if (response.ok) latest = readTrack(await response.json());
    } catch {
      // The featured track covers network and authorization failures.
    }
    if (version === requestVersion && player.hidden) showTrack(latest || featured);
  }

  function observeFeed() {
    clearInterval(timer);
    if (!feed || document.hidden || !visible || !player.hidden) return;
    refresh();
    timer = setInterval(refresh, 55000);
  }

  function updateButton() {
    record.toggleAttribute('data-playing', isPlaying);
    const label = player.hidden ? 'Play on this page'
      : nativePlayer ? 'Close Spotify player'
      : !controllerReady ? 'Loading Spotify'
      : isPlaying ? 'Pause' : 'Play';
    play.setAttribute('aria-label', label);
    play.title = label;
    play.firstElementChild.textContent = isPlaying ? '❚❚' : nativePlayer ? '×' : !player.hidden && !controllerReady ? '…' : '▶';
  }

  function loadSpotifyApi() {
    apiReady ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://open.spotify.com/embed/iframe-api/v1';
      script.async = true;
      const timeout = setTimeout(fail, 3400);
      function fail() {
        clearTimeout(timeout);
        script.remove();
        reject(new Error('Spotify player API unavailable'));
      }
      window.onSpotifyIframeApiReady = api => { clearTimeout(timeout); resolve(api); };
      script.onerror = fail;
      document.head.append(script);
    });
    return apiReady;
  }

  function showNativePlayer(trackId) {
    nativePlayer = true;
    controllerReady = false;
    playIntent = undefined;
    const iframe = document.createElement('iframe');
    iframe.src = 'https://open.spotify.com/embed/track/' + trackId;
    iframe.title = 'Spotify player for ' + shown.name;
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    player.replaceChildren(iframe);
    updateButton();
  }

  async function startPlayer() {
    const version = ++playerVersion;
    const trackId = new URL(shown.url).pathname.split('/').pop();
    player.hidden = false;
    play.setAttribute('aria-expanded', 'true');
    updateButton();
    clearInterval(timer);
    let timeout;
    function fallback() {
      if (version !== playerVersion) return;
      clearTimeout(timeout);
      playerVersion++;
      controller?.destroy();
      controller = undefined;
      showNativePlayer(trackId);
    }
    try {
      const api = await loadSpotifyApi();
      if (version !== playerVersion) return;
      const mount = document.createElement('div');
      player.replaceChildren(mount);
      timeout = setTimeout(fallback, 4500);
      api.createController(mount, { width: '100%', height: 152, uri: 'spotify:track:' + trackId }, embed => {
        if (version !== playerVersion) { embed.destroy(); return; }
        controller = embed;
        embed.addListener('ready', () => {
          if (controller !== embed) return;
          clearTimeout(timeout);
          controllerReady = true;
          updateButton();
          if (playIntent) embed.play();
        });
        embed.addListener('playback_update', event => {
          if (controller !== embed) return;
          const { isPaused, isBuffering } = event.data;
          if (stoppingHover && isPaused === false) {
            embed.pause();
            return;
          }
          if (isPaused === true) {
            stoppingHover = false;
            if (isPlaying && playIntent === 'hover') {
              hoverEnabled = false;
              playIntent = undefined;
            }
          }
          isPlaying = isPaused === false && !isBuffering;
          if (isPlaying && !playIntent) hoverEnabled = false;
          updateButton();
        });
      });
    } catch {
      fallback();
    }
  }

  function requestPlayback(intent) {
    playIntent = intent;
    stoppingHover = false;
    if (player.hidden) startPlayer();
    else if (controllerReady) controller.play();
  }

  function endHoverPreview() {
    clearTimeout(hoverTimer);
    if (playIntent !== 'hover') return;
    playIntent = undefined;
    if (!controllerReady) return;
    stoppingHover = true;
    isPlaying = false;
    controller.pause();
    updateButton();
  }

  play.hidden = false;
  updateButton();
  play.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || !hoverEnabled || nativePlayer || isPlaying) return;
    hoverTimer = setTimeout(() => { if (!document.hidden) requestPlayback('hover'); }, 240);
  });
  play.addEventListener('pointerleave', endHoverPreview);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endHoverPreview();
  });
  play.addEventListener('click', () => {
    clearTimeout(hoverTimer);
    hoverEnabled = false;
    if (nativePlayer) {
      playerVersion++;
      nativePlayer = false;
      player.hidden = true;
      player.replaceChildren();
      play.setAttribute('aria-expanded', 'false');
      updateButton();
      observeFeed();
    } else if (controllerReady && isPlaying) {
      playIntent = undefined;
      controller.pause();
    } else requestPlayback('manual');
  });

  if (feed) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        observeFeed();
      }, { rootMargin: '110px' }).observe(play);
    } else {
      visible = true;
      observeFeed();
    }
    document.addEventListener('visibilitychange', observeFeed);
  }
}
