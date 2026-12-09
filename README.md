# Cristian Gannaban’s dojo portfolio

An interactive 3D portfolio built with HTML, CSS, JavaScript modules, and self-hosted Three.js. Explore the courtyard and dojo, open the portfolio scrolls, or switch to the illustrated reading edition.

## Run locally

From the project root, serve the files over HTTP:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/). There is no build step or package installation. The site uses relative asset paths for [GitHub Pages](https://crstntaro.github.io/Portfolio/).

## Navigation

- The home page opens just above the dojo roof, where a dragon loops through the floating 3D name. **Explore** descends to the approach and flies through the dojo doors. **Straight to the point** opens the illustrated reading edition directly.
- The courtyard at `#garden` has a koi pond and a day/night lantern. Inside the dojo, drag to turn or focus the scene and use the arrow keys. Select room objects to open About, Work, Skills, Contact, or the Ink Desk. Click the background after a scroll opens to return to the room.
- **Read the portfolio** opens the illustrated edition. Its pages have shareable links, including `#plain-home`, `#plain-about`, `#plain-work`, `#plain-skills`, and `#plain-contact`.
- Direct links to the interactive edition include `#garden`, `#pond`, `#dojo`, `#about`, `#work`, `#practice`, `#contact`, `#ink`, and the individual `#project-…` case studies.
- Reduced motion skips camera travel and reading-edition transitions. Without JavaScript, the illustrated portfolio is available as a single document.

## Source

| Path | Purpose |
| --- | --- |
| `index.html`, `script.js` | Page structure, routing, and application state |
| `assets/dojo-scene.js` | 3D scene, camera, doors, and lighting |
| `assets/dojo-content.js`, `assets/scroll-ink.js` | Portfolio scroll content and brush lettering |
| `assets/text-edition.js`, `assets/text-edition.css` | Reading edition navigation, transitions, and layout |
| `assets/project-previews/` | Screenshots of the projects’ public landing pages |
| `assets/reading-dojo-ink.jpg` | Ink-and-watercolor artwork based on the 3D courtyard |
| `THIRD-PARTY.md` | Dependency and font license information |
