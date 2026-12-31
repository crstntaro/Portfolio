# Cristian Gannaban’s portfolio

An open canvas of ideas and work at [crstntaro.dev](https://crstntaro.dev/). Cream paper, ink, a vermilion moon, original sakura artwork, and an optional explorable dojo.

Dosis carries the rounded lettering of the drawn initials through headlines, copy and labels. Japanese accents use the existing local Japanese font stack. The fonts and licenses are served locally; the name entrance uses matching letter spacing and proportions throughout its handoff.

## Run locally

Serve this directory over HTTP with any static web server. No build or package installation is needed. Open index.html through the server rather than from the filesystem.

## Experience

Desktop scrolling moves the viewpoint across a continuous composition of identity, portrait, two featured projects, the wider work index, capabilities, client feedback, contact, and footer. Every scroll gesture translates to camera movement. Overview pulls back to a composed chapter map with larger labels, a portrait, selected project screens, and simple visual landmarks. Fine copy and forms fade out of the wide view. Use Left and Right in Overview to cycle through chapters, Enter to visit, and Escape to return. Markers support mouse and keyboard selection; the full content remains in the same DOM. Read view places that content into ordinary flow; phones and reduced-motion preferences use it automatically.

The C and G draw three times, then expand into the full name over a total of five seconds. On phones, swipes pan and zoom through the portrait, work and chapters. Reversing the scroll retraces the motion. Supporting details arrive next, and the red seal stays hidden until its single pop begins. The illustrated tree grows at entry, retracts while leaving, and grows back when returning. Drifting sakura, soft ink washes, a breathing moon, and subtle tree sway keep the background alive. Brush strokes sit behind section titles and active navigation tabs. A wind-and-petal cue suggests scrolling.

The fixed theme button offers a 1.1-second circular day/night reveal and remembers the visitor’s choice. Older browsers use a palette fade. Ambient motion pauses in hidden tabs, and reduced motion disables continuous background animation and the circular reveal. Locally served Lenis and camera transforms share one animation clock; navigation travels in 1.2 seconds. Fields, touch, and modal galleries retain native input.

Beyond the canvas closes the journey by pulling back to all eight chapter landmarks above a footer anchored to the screen’s bottom edge. Shorter desktop windows use a compact footer to leave the map readable. Scrolling upward reverses the pullback, and selecting a chapter returns to its close view. Close views share one open paper surface, with unboxed reviews and a contact form using simple field rules. Read view keeps the footer in ordinary document flow.

All eleven projects, four skill areas, four approved reviews, and the native contact form remain available. The optional dojo lives at dojo.html#garden and returns to the main canvas through its reading controls. The script-free reading.html document provides a fallback and the shared content source for the canvas.

## Source

| Path | Purpose |
| --- | --- |
| index.html, canvas.html | Production canvas entry and alternate URL |
| reading.html | Semantic shared content and no-JavaScript fallback |
| assets/canvas-edition.* | Responsive composition, scroll camera, overview, navigation, themes |
| assets/canvas-atlas.* | Readable chapter landmarks, semantic zoom, and keyboard access |
| assets/canvas-intro.js, assets/footer-sakura.js | Name handoff and original growing tree |
| assets/canvas-ambient.js, assets/canvas-theme.js | Composited background movement and circular theme reveal |
| assets/brush-stroke.svg, assets/sakura-petal.svg | Original local brush and petal shapes |
| assets/reading-assets.*, assets/reading-polish.js | Decoded images and gallery affordances |
| assets/reading-contact.*, contact-sent.html | Native email submission and confirmation |
| assets/project-catalog.js, assets/project-preview.* | Project screens, metadata, and accessible galleries |
| dojo.html, script.js, assets/dojo-* | Optional courtyard and dojo navigation |
| THIRD-PARTY.md, assets/fonts/ | Dependency and font licenses |

Earlier reading motion modules remain as dependencies of the legacy dojo document. The production canvas does not import their section animations or initialize Three.js.

## Public previews and feedback

CG.dev, PrimoDos Garage, and Taro are screens only. Their galleries contain fictional documents, demonstration profiles/inventory, and public information. Their live systems are neither linked nor embedded. The project catalog owns these restrictions in both experiences.

Jeremi Canlas’s supplied review remains a direct quote. MaridOne Industries, PrimoDosGarage, and Navitas remain labeled feedback summaries; the garage review concerns a prototype. No invented ratings, dates, or verification badges are added.

The form retains its existing native POST and returns to https://crstntaro.dev/contact-sent.html. Local layout checks do not submit messages or establish inbox delivery.

## Assets and references

The original taro.webp is retained. The transparent portrait cutout was made with the built-in Image Gen tool, preserving the person, pose, and clothing while removing the gray backdrop. It is a resampled extraction, not a pixel-identical mask. The Where’d It Go? dashboard shows fictional demo expenses from an isolated browser.

[Lando Norris’s site](https://landonorris.com/) informed continuity between imagery, typography, and purposeful movement. This portfolio’s composition, original artwork, photography, and project screens are its own. Lenis and Three.js are served locally with their licenses; no reference-site artwork or source is copied.
