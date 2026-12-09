# Cristian Gannaban · Freelance developer portfolio

The site is a single page built with HTML, CSS, and a small JavaScript module. GitHub Pages serves it from the repository root. The Japanese-inspired design reuses the painted dojo artwork and the animated dragon as a small illustration. The artwork also works by itself on devices without WebGL or with reduced motion enabled.

## Local preview

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/). Work, Services, About, Contact, project links, and the featured Spotify track are available without JavaScript. The inquiry form opens a draft in the visitor’s email app. Call requests go to the same address with optional availability and time zone. The direct email links remain usable without the form.

## Featured and recently played Spotify tracks

The music card in About defaults to the featured track specified in `index.html`. To add automatic recent-track updates, authorize your Spotify account via [Spotify’s Authorization Code flow](https://developer.spotify.com/documentation/web-api/tutorials/code-flow) with `user-read-recently-played`.

Deploy [the optional endpoint](integrations/spotify-recent.mjs) as a Cloudflare Worker, and add `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` as [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Set `data-recent` on `#spotify-track` in `index.html` to the HTTPS endpoint. The endpoint shares only the latest track’s name, artist, cover, Spotify link, and play time. If it’s unavailable or the track was played more than 14 days ago, the card shows the featured track.

Spotify refresh tokens [expire after six months](https://developer.spotify.com/blog/2026-06-18-refresh-token-expiration). Reauthorize Spotify and replace the Worker secret when that happens.
