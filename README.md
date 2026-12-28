# Cristian Gannaban’s dojo portfolio

An illustrated Japanese portfolio built with HTML, CSS, and JavaScript: a scrolling journey through moonlight, warm paper, ink, and a writing desk, with an optional 3D dojo experience powered by self-hosted Three.js.

## Run locally

From the project root, serve the files over HTTP:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/). There is no build step or package installation. The site uses relative asset paths and is published at [crstntaro.dev](https://crstntaro.dev/).

## Navigation

- The dark reading edition opens with Cristian’s name on one line, centered on an ink background. Once the landing fonts and artwork are ready, the two words move into the page’s stacked name layout. The artwork and navigation then fade in, with a stamp animation on the red seal. As the background appears, the cherry tree grows from its trunk through the branches, followed by opening blossoms. The page remains usable while the tree finishes growing. **Skip intro** opens the completed page immediately. Reduced motion skips the choreography; direct section links bypass the intro.
- The initial tree growth takes about two seconds. Scrolling starts drawing its canopy back gently, with the reverse growth spread across 72% of the visible hero height so the blossoms linger as the page moves. Returning to the top grows it again. Scrolling can also take over an unfinished entrance from its current growth stage. The moon and footer illustration stay still, and the tree stops drawing once it catches up with the scroll.
- **Meet me interactively** opens an invitation explaining the optional dojo experience. **Enter the dojo** bridges into the garden with the landing page’s moon, cherry tree, drifting petals, and red seal. The bridge stays visible until the 3D textures and first courtyard frame are ready, then fades into the live scene. **Back to portfolio** cancels the visit while it loads. **Read the portfolio** in the garden returns to the illustrated edition.
- The courtyard at `#garden` has a koi pond and a day/night lantern. Inside the dojo, drag to turn or focus the scene and use the arrow keys. Select room objects to open About, Work, Skills, Contact, or the Ink Desk. Click the background after a scroll opens to return to the room.
- Section boundaries open with scroll-linked shoji details and distinct Japanese chapter markers. The hero recedes into About; Work changes to warm paper, Skills becomes an ink-toned workshop, and Contact becomes a writing desk. Wide, tall desktop screens use stacked sticky featured projects and a persistent skills heading. Touch layouts and reduced motion use normal document flow. The portrait has sliding shoji doors; headings, skill panels, review cards, and footer content enter over 800–1100 ms only after a meaningful portion reaches the visible reading area. Body paragraphs reveal separately so long mobile sections cannot finish animating before their copy appears. Focused controls become immediately readable.
- Self-hosted Lenis smooths wheel scrolling in the reading edition. Touch, keyboard, form controls, nested galleries, and modal dialogs retain native behavior. Section links glide to their destination and can be interrupted or retargeted; the navigation underline follows the section actually visible. The controller is removed for reduced motion, hidden tabs, intro loading, dialogs, and the dojo. A thin progress line shows the reading position.
- Project screenshots open their existing screen galleries. More projects includes a position counter, with screen-reader announcements only after an arrow-button action. Client reviews sit four across on wide screens and use a keyboard-accessible native swipe rail on phones. On mobile, the About heading and copy appear before the portrait. Email and footer links have at least 44 px touch targets.
- Work features **Where’d It Go?**, a local-first expense tracker built with Next.js, React, TypeScript, and Tailwind CSS, alongside Nippon Hasha Survey. **CG.dev** appears in More projects and is described as Cristian’s personal-use document tool. The dojo’s Work gallery follows the same leading order. Body copy in both editions uses justified alignment, with naturally aligned final lines.
- Every project has a **Preview screens** gallery in both editions, with accessible tabs, previous/next controls, captions, and full-size static images. The other eight projects also retain **Visit website** links. CG.dev, PrimoDos Garage, and Taro remain online as the owner requested; their screenshot-only portfolio entries do not open or embed those systems. `assets/project-catalog.js` centralizes metadata and screenshots, and explicitly denies live links for those three project keys.
- **Taro — Internship Journal** is screens only in both portfolio editions. Its gallery shows the welcome screen and journal with a demonstration profile and public opportunities. Real applications, emails, notes, and account details are omitted.
- **PrimoDos Garage** is screens only. Welcome, POS, dashboard, inventory, and restocking screenshots use fictional staff, products, suppliers, prices, and stock; no real transaction was created for the capture.
- **CG.dev** is screens only. Its welcome, library, editor, and review screenshots use fictional documents and a demonstration studio profile. Its live URL and practice document form are omitted from the portfolio.
- The contact form uses a normal HTML POST through [FormSubmit](https://formsubmit.co/documentation), which returns accepted submissions to `contact-sent.html` on the portfolio’s own domain. This avoids the previous cross-origin AJAX response and 20-second abort that could show an error after email had already arrived. JavaScript validates whitespace, sets the subject and reply address, and blocks duplicate clicks without disabling named fields before serialization. **Stop waiting** or Escape can interrupt confirmation while preserving the message and warning that it may already have been submitted; there is no automatic resend. Back/BFCache restores the controls. The native POST also works without JavaScript, and the service’s default CAPTCHA and honeypot remain enabled. Call requests can include availability and time zone; direct email is available in Contact and the footer.
- FormSubmit requires a one-time confirmation of the destination email before delivery. Submit a clearly labeled setup test from the live portfolio and follow the activation email in the owner’s inbox. Do not treat local mocked response checks or a deployed form as proof of inbox delivery. See the provider’s [activation instructions](https://formsubmit.co/).
- Work includes four permission-based client review cards: Jeremi Canlas (Nippon Hasha), MaridOne Industries, PrimoDosGarage, and Navitas. Jeremi’s supplied wording is preserved as a direct quote; the other cards are labeled feedback summaries based on the comments provided. PrimoDosGarage’s card explicitly refers to prototype feedback. Rounded cards, monogram avatars, compact titles, and a factual review count take their cues from app-store reviews, without assigning star ratings, dates, or verification badges. The dojo clones the reading edition’s review markup so the content stays consistent, including the no-JavaScript reading view.
- The sakura footer keeps its tree behind a dark shade so contact links and text remain clear. It includes a Spotify card with square album art. The public ListenBrainz feed for `crstntaro` supplies the current or latest track. If the feed has no usable listen, it shows “WESTSIDE” by keshi. The card uses matching cover art where available and embeds Spotify when the listen includes a Spotify track ID. Hover can request a preview. Playback may require clicking the player and depends on Spotify availability.
- Direct links to the interactive edition include the roof-level introduction at `#home`, the garden at `#garden`, `#pond`, `#dojo`, `#about`, `#work`, `#practice`, `#contact`, `#ink`, and the individual `#project-…` case studies.
- Reduced motion skips camera travel and reading-edition transitions. Without JavaScript, the illustrated portfolio is available as a single document.

## Source

| Path | Purpose |
| --- | --- |
| `index.html`, `script.js` | Page structure, routing, and application state |
| `assets/dojo-scene.js` | 3D scene, camera, doors, and lighting |
| `assets/dojo-content.js`, `assets/scroll-ink.js` | Portfolio scroll content and brush lettering |
| `assets/text-edition.js`, `assets/text-edition.css` | Reading edition navigation and layout |
| `assets/reading-intro.js`, `assets/reading-intro.css` | Asset readiness and name entrance |
| `assets/dojo-invitation.js`, `assets/dojo-invitation.css` | Optional interactive edition invitation |
| `assets/dojo-transition.js`, `assets/dojo-transition.css` | Animated reading-to-dojo bridge and loading handoff |
| `assets/reading-motion.js`, `assets/reading-contact.js`, `assets/reading-contact.css` | Section entrances, email submission, and form feedback |
| `assets/reading-journey.js`, `assets/reading-journey.css` | Scroll-linked chapters, scene palettes, and desktop project stacking |
| `assets/reading-polish.js`, `assets/reading-polish.css` | Project preview affordances, review rail, and touch/focus refinements |
| `assets/reading-scroll.js`, `assets/vendor/lenis.*` | Reading-only smooth wheel scrolling and lifecycle management |
| `contact-sent.html` | Portfolio-styled return page after an accepted contact submission |
| `assets/client-reviews.css` | Shared client review cards for the reading and dojo editions |
| `assets/footer-sakura.js`, `assets/reading-petals.js` | Sakura artwork and page-wide falling petals |
| `assets/spotify-player.js`, `assets/listenbrainz.js` | Spotify player and listening metadata |
| `assets/project-previews/` | Public page screenshots and sanitized system screens |
| `assets/reading-dojo-ink.webp` | Ink-and-watercolor artwork based on the 3D courtyard |
| `THIRD-PARTY.md` | Dependency and font license information |

## Motion references

The scene transitions take inspiration from [Lando Norris’s site](https://landonorris.com/): connected environments, changing scale, contrasting chapter palettes, and stable navigation. This portfolio uses its own sakura, shoji, paper, and ink compositions. Existing artwork and the optional dojo remain original to the project. The reading edition uses [Lenis 1.3.32](https://github.com/darkroomengineering/lenis/releases/tag/v1.3.32) for smooth wheel scrolling, with native touch and reduced-motion fallbacks.
