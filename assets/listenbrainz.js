const spotifyHosts = new Set(['i.scdn.co', 'image-cdn-ak.spotifycdn.com', 'image-cdn-fa.spotifycdn.com']);
const trackId = /^[A-Za-z0-9]{22}$/;
const mbid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const artCache = new Map();

export function spotifyTrackId(value) {
  if (typeof value !== 'string') return null;
  const plain = value.replace(/^spotify:track:/, '');
  if (trackId.test(plain)) return plain;
  try {
    const url = new URL(value);
    const match = /^\/track\/([A-Za-z0-9]{22})\/?$/.exec(url.pathname);
    return url.origin === 'https://open.spotify.com' ? match?.[1] ?? null : null;
  } catch {
    return null;
  }
}

export function spotifyCoverUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && spotifyHosts.has(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

export async function spotifyCoverFor(id) {
  if (!trackId.test(id ?? '')) return null;
  if (artCache.has(id)) return artCache.get(id);
  try {
    const endpoint = new URL('https://open.spotify.com/oembed');
    endpoint.searchParams.set('url', 'https://open.spotify.com/track/' + id);
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(3500) });
    if (!response.ok) return null;
    const metadata = await response.json();
    const art = spotifyCoverUrl(metadata.thumbnail_url);
    if (art) {
      if (artCache.size >= 12) artCache.delete(artCache.keys().next().value);
      artCache.set(id, art);
    }
    return art;
  } catch {
    return null;
  }
}

function coverArchiveUrl(mapping) {
  const release = mapping?.caa_release_mbid;
  const image = String(mapping?.caa_id ?? '');
  if (!mbid.test(release ?? '') || !/^\d+$/.test(image)) return null;
  return 'https://coverartarchive.org/release/' + release + '/' + image + '-250.jpg';
}

function parseListen(listen, status, userUrl) {
  const metadata = listen?.track_metadata;
  const name = typeof metadata?.track_name === 'string' ? metadata.track_name.trim() : '';
  const artist = typeof metadata?.artist_name === 'string' ? metadata.artist_name.trim() : '';
  if (!name || !artist) return null;
  const info = metadata.additional_info;
  const mapping = metadata.mbid_mapping;
  const relatedLinks = Array.isArray(mapping?.url_rels) ? mapping.url_rels.map(link => link?.url) : [];
  const spotify = [info?.spotify_id, info?.origin_url, ...relatedLinks].map(spotifyTrackId).find(Boolean) ?? null;
  return {
    name, artist, status, spotify,
    url: spotify ? 'https://open.spotify.com/track/' + spotify : userUrl,
    cover: coverArchiveUrl(mapping),
  };
}

async function requestListen(endpoint) {
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(4000), cache: 'no-cache' });
    return response.ok ? (await response.json()).payload : null;
  } catch {
    return null;
  }
}

export async function getListenBrainzTrack(user) {
  const path = encodeURIComponent(user);
  const endpoint = 'https://api.listenbrainz.org/1/user/' + path;
  const userUrl = 'https://listenbrainz.org/user/' + path + '/';
  const now = await requestListen(endpoint + '/playing-now');
  const current = parseListen(now?.playing_now ? now?.listens?.[0] : null, 'current', userUrl);
  if (current) return current;
  const latest = await requestListen(endpoint + '/listens?count=1');
  return parseListen(latest?.listens?.[0], 'recent', userUrl);
}
