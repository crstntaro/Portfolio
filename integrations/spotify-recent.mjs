// Optional Cloudflare Worker. Keep Spotify credentials in the worker's secret store.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json; charset=utf-8',
};

function snapshot(track, status, playedAt) {
  const cover = track?.album?.images?.[0]?.url;
  const url = track?.external_urls?.spotify;
  const artist = track?.artists?.map(entry => entry.name).join(', ');
  if (track?.type !== 'track' || !track.name || !cover || !url || !artist) return null;
  return { name: track.name, artist, cover, url, status, ...(playedAt ? { playedAt } : {}) };
}

async function spotifyGet(endpoint, token) {
  const response = await fetch('https://api.spotify.com/v1/me/player/' + endpoint, {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok || response.status === 204) return null;
  return response.json();
}

export default {
  async fetch(request, env, context) {
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = env;
    if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
      return Response.json(null, { status: 503, headers });
    }

    const cache = caches.default;
    const cacheKey = new Request(new URL('/', request.url));
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    try {
      const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + btoa(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: SPOTIFY_REFRESH_TOKEN }),
        signal: AbortSignal.timeout(4000),
      });
      if (!tokenResponse.ok) return Response.json(null, { status: 503, headers });
      const { access_token: accessToken } = await tokenResponse.json();
      if (!accessToken) return Response.json(null, { status: 503, headers });

      const current = await spotifyGet('currently-playing', accessToken).catch(() => null);
      let result = current?.is_playing ? snapshot(current.item, 'current') : null;
      if (!result) {
        const history = await spotifyGet('recently-played?limit=1', accessToken);
        const item = history?.items?.[0];
        if (item?.played_at) result = snapshot(item.track, 'recent', item.played_at);
      }
      const response = Response.json(result, { headers: { ...headers, 'Cache-Control': 'public, max-age=30' } });
      context.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
      return response;
    } catch {
      return Response.json(null, { status: 503, headers });
    }
  },
};
