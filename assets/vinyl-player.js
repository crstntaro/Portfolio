import { getListenBrainzTrack, spotifyCoverFor, spotifyCoverUrl, spotifyTrackId } from './listenbrainz.js';

export function mountVinylPlayer() {
  const link = document.querySelector('#spotify-track');
  const linkLabel = document.querySelector('#track-link-label');
  const cover = document.querySelector('#track-cover');
  const name = document.querySelector('#track-name');
  const artist = document.querySelector('#track-artist');
  const caption = document.querySelector('#track-caption');
  const play = document.querySelector('#play-track');
  const record = document.querySelector('#spotify-record');
  const player = document.querySelector('#spotify-player');
  if (![link, linkLabel, cover, name, artist, caption, play?.firstElementChild, record, player].every(Boolean)) return null;

  const listenBrainzUser = link.dataset.listenbrainzUser;
  const featured = {
    url: link.href, cover: cover.src, name: name.textContent, artist: artist.textContent,
    spotify: spotifyTrackId(link.href),
  };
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
  let playTimer;
  let pauseTimer;
  let coverVersion = 0;

  async function updateCover(track) {
    const version = ++coverVersion;
    cover.hidden = true;
    cover.removeAttribute('src');
    const art = track.cover || (track.spotify && await spotifyCoverFor(track.spotify));
    if (version !== coverVersion || !art) return;
    cover.loading = 'eager';
    cover.src = art;
  }

  cover.addEventListener('load', () => { cover.hidden = false; });
  cover.addEventListener('error', async () => {
    cover.hidden = true;
    if (!shown.spotify || spotifyCoverUrl(cover.src)) return;
    const version = coverVersion;
    const art = await spotifyCoverFor(shown.spotify);
    if (version === coverVersion && art) cover.src = art;
  });

  function closePlayer() {
    playerVersion++;
    clearTimeout(playTimer);
    clearTimeout(pauseTimer);
    const oldController = controller;
    controller = undefined;
    controllerReady = false;
    nativePlayer = false;
    isPlaying = false;
    playIntent = undefined;
    stoppingHover = false;
    oldController?.destroy();
    player.hidden = true;
    player.replaceChildren();
    play.setAttribute('aria-expanded', 'false');
    updateButton();
  }

  function showTrack(track) {
    const changed = track.spotify !== shown.spotify || track.name !== shown.name || track.artist !== shown.artist;
    if (changed && !player.hidden) closePlayer();
    if (changed || track.cover !== shown.cover) updateCover(track);
    shown = track;
    link.href = track.url;
    linkLabel.textContent = track.spotify ? 'Open in Spotify' : 'View on ListenBrainz';
    play.hidden = !track.spotify;
    name.textContent = track.name;
    artist.textContent = track.artist;
    caption.textContent = ({ current: 'Now listening to', recent: 'Recently played' })[track.status] || 'Featured on Spotify';
  }

  function playbackInUse() {
    return isPlaying || nativePlayer || playIntent || stoppingHover;
  }

  async function refresh() {
    if (!listenBrainzUser || !visible || document.hidden || playbackInUse()) return;
    const version = ++requestVersion;
    const latest = await getListenBrainzTrack(listenBrainzUser);
    if (version === requestVersion && visible && !document.hidden && !playbackInUse()) showTrack(latest || featured);
  }

  function observeFeed() {
    clearInterval(timer);
    if (!listenBrainzUser || document.hidden || !visible) return;
    refresh();
    timer = setInterval(refresh, 45000);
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
    const trackId = shown.spotify;
    if (!trackId) return;
    player.hidden = false;
    play.setAttribute('aria-expanded', 'true');
    updateButton();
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
          if (playIntent) tryPlayback();
        });
        embed.addListener('playback_update', event => {
          if (controller !== embed) return;
          const { isPaused, isBuffering } = event.data;
          if (stoppingHover && isPaused === false) {
            embed.pause();
            return;
          }
          if (isPaused === true) {
            clearTimeout(pauseTimer);
            stoppingHover = false;
            if (isPlaying && playIntent) {
              if (playIntent === 'hover') hoverEnabled = false;
              playIntent = undefined;
            }
          }
          isPlaying = isPaused === false && !isBuffering;
          if (isPlaying) {
            clearTimeout(playTimer);
            if (!playIntent) hoverEnabled = false;
          }
          updateButton();
        });
      });
    } catch {
      fallback();
    }
  }

  function tryPlayback() {
    controller.play();
    clearTimeout(playTimer);
    // A browser may deny autoplay without reporting a new playback state.
    playTimer = setTimeout(() => {
      if (!isPlaying) playIntent = undefined;
    }, 3500);
  }

  function requestPlayback(intent) {
    if (!shown.spotify) return;
    playIntent = intent;
    clearTimeout(pauseTimer);
    stoppingHover = false;
    if (player.hidden) startPlayer();
    else if (controllerReady) tryPlayback();
  }

  function endHoverPreview() {
    clearTimeout(hoverTimer);
    if (playIntent !== 'hover') return;
    playIntent = undefined;
    clearTimeout(playTimer);
    if (!controllerReady) return;
    stoppingHover = true;
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => { stoppingHover = false; }, 1500);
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
      closePlayer();
      observeFeed();
    } else if (controllerReady && isPlaying) {
      clearTimeout(playTimer);
      playIntent = undefined;
      controller.pause();
    } else requestPlayback('manual');
  });

  if (listenBrainzUser) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        observeFeed();
      }, { rootMargin: '110px' }).observe(record);
    } else {
      visible = true;
      observeFeed();
    }
    document.addEventListener('visibilitychange', observeFeed);
  }

  return {
    pause() {
      clearTimeout(hoverTimer);
      closePlayer();
    },
  };
}
