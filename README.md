# Cristian Gannaban · Freelance developer portfolio

GitHub Pages serves this single HTML document. Home, Projects, Services, and About are separate hash-linked views when JavaScript runs. The courtyard is built from CSS layers, including a freestanding torii. The procedural dragon roams across the viewport, and the footer’s sakura tree is drawn on Canvas. Reduced motion switches views immediately and skips the dragon and drifting petals.

## Local preview

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/). Without JavaScript, all sections are readable on the same page, direct email and project links still work, and the featured track opens in Spotify. The inquiry form opens a draft in the visitor’s email app.

## Spotify playback and listening feed

The footer tries to play a Spotify preview after a mouse hover. Pressing the record also opens the in-page player when hover playback is unavailable. Spotify decides which playback is available for each listener; the direct Spotify link remains visible.

The site displays WESTSIDE until a listening feed is connected. To enable the feed, authorize your Spotify account via [Spotify’s Authorization Code flow](https://developer.spotify.com/documentation/web-api/tutorials/code-flow) with `user-read-currently-playing` and `user-read-recently-played`.

Deploy [the optional endpoint](integrations/spotify-recent.mjs) as a Cloudflare Worker. Add `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` as [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Set `data-recent` on `#spotify-track` in `index.html` to the endpoint’s HTTPS URL. It publishes the currently playing track, or the last played track when playback is inactive or unavailable. The browser uses the featured track if the feed fails or the last play is more than 14 days old.

Spotify refresh tokens [expire after six months](https://developer.spotify.com/blog/2026-06-18-refresh-token-expiration). Reauthorize Spotify and replace the Worker secret when that happens.
