# Cristian Gannaban’s dojo portfolio

A dark illustrated reading portfolio built with HTML, CSS, and JavaScript, with an optional 3D dojo experience powered by self-hosted Three.js.

## Run locally

From the project root, serve the files over HTTP:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/). There is no build step or package installation. The site uses relative asset paths for [GitHub Pages](https://crstntaro.github.io/Portfolio/).

## Navigation

- The dark reading edition is the homepage. **Explore the dojo** opens the roof-level introduction, where **Explore** flies through the dojo doors and **Straight to the point** returns to reading.
- The courtyard at `#garden` has a koi pond and a day/night lantern. Inside the dojo, drag to turn or focus the scene and use the arrow keys. Select room objects to open About, Work, Skills, Contact, or the Ink Desk. Click the background after a scroll opens to return to the room.
- **Read the portfolio** opens the illustrated edition. About, Work, Skills, and Contact are anchored sections on one scrolling page. The portrait opens behind sliding shoji, the Work heading has an ink-brush reveal, the Skills cards enter in sequence, and an ink wash introduces Contact.
- The contact form prepares a draft in the visitor’s email app. Call requests can include availability and time zone. Direct email is available in Contact and the footer.
- The sakura footer includes contact links and a vinyl player. The public ListenBrainz feed for `crstntaro` supplies the current or latest track. If the feed has no usable listen, it shows “WESTSIDE” by keshi. The player uses matching cover art where available and embeds Spotify when the listen includes a Spotify track ID. Hover can request a preview. Playback may require clicking the player and depends on Spotify availability.
- Direct links to the interactive edition include `#garden`, `#pond`, `#dojo`, `#about`, `#work`, `#practice`, `#contact`, `#ink`, and the individual `#project-…` case studies.
- Reduced motion skips camera travel and reading-edition transitions. Without JavaScript, the illustrated portfolio is available as a single document.

## Source

| Path | Purpose |
| --- | --- |
| `index.html`, `script.js` | Page structure, routing, and application state |
| `assets/dojo-scene.js` | 3D scene, camera, doors, and lighting |
| `assets/dojo-content.js`, `assets/scroll-ink.js` | Portfolio scroll content and brush lettering |
| `assets/text-edition.js`, `assets/text-edition.css` | Reading edition navigation and layout |
| `assets/reading-motion.js`, `assets/reading-contact.js` | Section entrances and email drafts |
| `assets/reading-lantern.js`, `assets/reading-gate.js` | On-demand 3D lantern and torii |
| `assets/footer-sakura.js`, `assets/vinyl-player.js`, `assets/listenbrainz.js` | Sakura artwork, Spotify player, and listening metadata |
| `assets/project-previews/` | Screenshots of the projects’ public landing pages |
| `assets/reading-dojo-ink.jpg` | Ink-and-watercolor artwork based on the 3D courtyard |
| `THIRD-PARTY.md` | Dependency and font license information |
