# Cristian Gannaban’s portfolio

A Japanese portfolio with a continuous, scroll-driven 3D garden, original sakura artwork, and an optional explorable dojo. Published at [crstntaro.dev](https://crstntaro.dev/).

## Run locally

Serve the project over HTTP; no build or package installation is needed:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/).

## Experience

- Native scrolling drives a continuous camera journey through Arrival, About, Work, Skills, Contact, and After hours. Forward and reverse gestures scrub the same motion. Header navigation and the quiet chapter locator move to camera stops; browser history and direct `#plain-…` links remain supported. Longer content and dialogs retain their own native scrolling.
- The moon, layered mountains, sakura, shoji screens, garden path, and project exhibits occupy an original Three.js scene. Camera position and look direction change in X, Y, and Z. The same portrait moves between the hero and About, oversized typography passes behind it, and a dimensional red seal moves across the foreground. Project previews float in perspective. Mouse movement adds restrained parallax.
- Scroll geometry is cached on resize. The scroll frame updates composited transform/opacity on individual planes; it does not measure every section or rewrite inherited style variables each frame. The scene uses instanced geometry and caps idle ambient movement at 30 fps, while camera changes render at the browser's frame rate. The renderer pauses for hidden tabs and modal dialogs and is disposed on dojo entry. If WebGL cannot start, the content and CSS depth composition remain usable.
- Portraits and project screenshots decode before they are revealed. The next room’s first images are prepared in advance; a bounded wait prevents stalled media from blocking navigation. Late images fade forward from a reserved frame. A failed asset keeps a labeled placeholder. Images never appear fully visible and then jump back to an animation’s hidden starting point.
- About keeps the introduction in view, with its longer paragraphs under **My approach**. Work has a featured-project selector and a native **More projects & client reviews** dialog. Skills presents four selectable areas. All original copy, eleven project previews, and four permission-based client reviews remain available.
- The contact form keeps its native POST, named fields, validation, duplicate-send protection, and own-domain confirmation page. No setup messages are sent automatically. **Stop waiting** and Escape can interrupt confirmation without clearing the message or automatically resending it.
- The entrance keeps the centered name and readiness checks, preparing the first 3D frame before the name settles into the scene. **Skip intro** opens the completed page immediately. The illustrated tree remains a fallback; After hours retains the shaded footer and existing listening card.
- **Meet me interactively** opens the optional dojo invitation. The illustrated bridge waits for the first courtyard frame. Room scrolling is released on dojo entry and restored when returning. The courtyard, koi pond, day/night lantern, keyboard camera controls, and ink desk retain their existing behavior.
- Reduced motion restores the native document layout. Without JavaScript, the complete portfolio and native contact form remain available. Expanded content and modal galleries keep native scrolling and focus handling.

## Public previews

CG.dev, PrimoDos Garage, and Taro are screens only. Their galleries contain fictional documents, demonstration profiles/inventory, and public information. Their live systems are neither linked nor embedded. `assets/project-catalog.js` owns that restriction in both editions.

Jeremi Canlas’s supplied review remains a direct quote. MaridOne Industries, PrimoDosGarage, and Navitas remain labeled feedback summaries; the garage review concerns a prototype. No invented ratings, dates, or verification badges are added.

## Email delivery

The form posts through [FormSubmit](https://formsubmit.co/documentation) and returns to `https://crstntaro.dev/contact-sent.html`. Destination activation is managed through the owner’s inbox. Local validation and a deployed form alone do not establish inbox delivery. The public interface does not expose provider setup details.

## Source

| Path | Purpose |
| --- | --- |
| `index.html`, `script.js` | Accessible document, routing, and dojo state |
| `assets/text-edition.js` | Reading lifecycle, navigation, intro, and shared integrations |
| `assets/reading-rooms.js`, `assets/reading-rooms.css` | Native scroll timeline, camera stops, and projected content |
| `assets/reading-spatial.js`, `assets/reading-depth.css` | Shared portrait, foreground seal, layered typography, and depth compositions |
| `assets/reading-spatial-scene.js` | Original Three.js garden, camera paths, instanced sakura, and project exhibits |
| `assets/reading-room-content.js`, `assets/reading-room-content.css` | Project and skill selectors, About details, library dialog |
| `assets/reading-assets.js`, `assets/reading-assets.css` | Bounded media preparation and decoded image reveals |
| `assets/text-edition.css`, `assets/reading-journey.css`, `assets/reading-polish.*` | Base typography, palettes, touch targets, preview affordances |
| `assets/reading-intro.*`, `assets/footer-sakura.js` | Name entrance and original illustrated tree |
| `assets/reading-contact.*`, `contact-sent.html` | Native email submission and confirmation |
| `assets/dojo-*.js`, `assets/dojo-*.css` | Optional 3D experience and bridge |
| `assets/project-catalog.js`, `assets/project-preview.*` | Project metadata, screen-only restrictions, accessible galleries |
| `THIRD-PARTY.md`, `assets/fonts/` | Dependency and font licenses |

## References

[Lando Norris’s site](https://landonorris.com/) informed the continuous, reversible camera choreography: shared imagery changes scale and orientation, foreground objects cross typography, and near/far planes move independently. This portfolio’s garden, camera path, seal, and compositions are original. Lenis and Three.js are served locally with their licenses; no third-party site artwork or source is copied.
