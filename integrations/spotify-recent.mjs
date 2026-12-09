// Optional Cloudflare Worker. Keep Spotify credentials in the worker's secret store.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json; charset=utf-8',
};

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
      });
      if (!tokenResponse.ok) return Response.json(null, { status: 503, headers });
      const { access_token: accessToken } = await tokenResponse.json();
      if (!accessToken) return Response.json(null, { status: 503, headers });

      const history = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
        headers: { Authorization: 'Bearer ' + accessToken },
      });
      if (!history.ok) return Response.json(null, { status: 503, headers });

      const { items } = await history.json();
      const item = items?.[0];
      const track = item?.track;
      const cover = track?.album?.images?.[0]?.url;
      const url = track?.external_urls?.spotify;
      const artist = track?.artists?.map(entry => entry.name).join(', ');
      const snapshot = track?.name && cover && url && artist && item.played_at ? {
        name: track.name,
        artist,
        cover,
        url,
        playedAt: item.played_at,
      } : null;
      const response = Response.json(snapshot, { headers: { ...headers, 'Cache-Control': 'public, max-age=120' } });
      context.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
      return response;
    } catch {
      return Response.json(null, { status: 503, headers });
    }
  },
};
