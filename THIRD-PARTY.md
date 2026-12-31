# Third-party software

## Three.js r187 / 0.187.0

- Authors: three.js contributors, copyright 2010–2026.
- License: MIT, retained in `assets/vendor/three-LICENSE.txt` and the distribution headers.
- Official release: https://github.com/mrdoob/three.js/releases/tag/r187
- Official source and license: https://github.com/mrdoob/three.js/tree/r187
- Delivered files: `assets/vendor/three.module.js` and `assets/vendor/three.core.js`, matching 0.187.0 module/core files minified by jsDelivr from the pinned npm package. The module imports its local sibling core file.
- Use: render the original optional explorable dojo, including sakura, falling petals, shoji screens, and camera paths. The current reading edition does not initialize Three.js. Geometry and compositions are project-specific; no third-party 3D models are used.

Font source and license files are retained in [assets/fonts](assets/fonts/). The site serves its JavaScript and fonts locally.

The canvas typography uses Barlow Condensed (600/700), IBM Plex Sans (variable 400–700), and the existing IBM Plex Mono. Latin and Latin-extended WOFF2 files were obtained from the Google Fonts CSS API and are self-hosted. The original SIL OFL 1.1 licenses are retained alongside the font files; source links are listed in `assets/fonts/LICENSES.md`.

## Lenis 1.3.32

- Author: darkroom.engineering, copyright 2024.
- License: MIT, retained in `assets/vendor/lenis-LICENSE.txt`.
- Official release: https://github.com/darkroomengineering/lenis/releases/tag/v1.3.32
- Delivered files: `assets/vendor/lenis.mjs` and `assets/vendor/lenis.css`, unchanged distributions from the pinned npm package via jsDelivr.
- Use: smooth wheel scrolling drives the portfolio canvas camera and its alternative reading flow. Touch, keyboard, fields, and modal dialogs retain native input. Document scrolling and camera transforms share one animation clock. The controller is removed for the dojo and reduced-motion settings.

[Lucide](https://lucide.dev/) 0.468.0 SVG icons are bundled as a local sprite with adjusted stroke weight. [ISC and MIT notices](assets/vendor/lucide-LICENSE.txt).

[Dosis](https://github.com/impallari/Dosis) variable Latin font from Fontsource 5.2.5, [SIL Open Font License](assets/fonts/dosis-LICENSE.txt).
