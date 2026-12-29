# Third-party software

## Three.js r187 / 0.187.0

- Authors: three.js contributors, copyright 2010–2026.
- License: MIT, retained in `assets/vendor/three-LICENSE.txt` and the distribution headers.
- Official release: https://github.com/mrdoob/three.js/releases/tag/r187
- Official source and license: https://github.com/mrdoob/three.js/tree/r187
- Delivered files: `assets/vendor/three.module.js` and `assets/vendor/three.core.js`, matching 0.187.0 module/core files minified by jsDelivr from the pinned npm package. The module imports its local sibling core file.
- Use: render the original explorable dojo and the reading edition’s 3D garden, including sakura, falling petals, shoji screens, and camera paths. Geometry and compositions are project-specific; no third-party 3D models are used.

Font source and license files are retained in [assets/fonts](assets/fonts/). The site serves its JavaScript and fonts locally.

## Lenis 1.3.32

- Author: darkroom.engineering, copyright 2024.
- License: MIT, retained in `assets/vendor/lenis-LICENSE.txt`.
- Official release: https://github.com/darkroomengineering/lenis/releases/tag/v1.3.32
- Delivered files: `assets/vendor/lenis.mjs` and `assets/vendor/lenis.css`, unchanged distributions from the pinned npm package via jsDelivr.
- Use: smooth wheel scrolling along the reading edition’s single document timeline, including longer sections. Touch, keyboard, fields, horizontal controls, and modal dialogs retain native input. The document and Three.js scene share one animation clock. The controller is removed for the dojo and reduced-motion settings.
