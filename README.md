# Cristian Gannaban’s dojo portfolio

A dark illustrated reading portfolio built with HTML, CSS, and JavaScript, with an optional 3D dojo experience powered by self-hosted Three.js.

## Run locally

From the project root, serve the files over HTTP:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [localhost:4173](http://127.0.0.1:4173/). There is no build step or package installation. The site uses relative asset paths for [GitHub Pages](https://crstntaro.github.io/Portfolio/).

## Navigation

- The dark reading edition opens with Cristian’s name on one line, centered on an ink background. Once the landing fonts and artwork are ready, the two words move into the page’s stacked name layout. The artwork and navigation then fade in, with a stamp animation on the red seal. As the background appears, the cherry tree grows from its trunk through the branches, followed by opening blossoms. The page remains usable while the tree finishes growing. **Skip intro** opens the completed page immediately. Reduced motion skips the choreography; direct section links bypass the intro.
- The initial tree growth takes about two seconds. Scrolling starts drawing its canopy back gently, with the reverse growth spread across 72% of the visible hero height so the blossoms linger as the page moves. Returning to the top grows it again. Scrolling can also take over an unfinished entrance from its current growth stage. The moon and footer illustration stay still, and the tree stops drawing once it catches up with the scroll.
- **Meet me interactively** opens an invitation explaining the optional dojo experience. **Enter the dojo** bridges into the garden with the landing page’s moon, cherry tree, drifting petals, and red seal. The bridge stays visible until the 3D textures and first courtyard frame are ready, then fades into the live scene. **Back to portfolio** cancels the visit while it loads. **Read the portfolio** in the garden returns to the illustrated edition.
- The courtyard at `#garden` has a koi pond and a day/night lantern. Inside the dojo, drag to turn or focus the scene and use the arrow keys. Select room objects to open About, Work, Skills, Contact, or the Ink Desk. Click the background after a scroll opens to return to the room.
- Section entrances take their cues from Japanese paper and wood: sliding shoji doors reveal the About portrait, the biography turns into view, featured projects unfold from opposite corners, skill cards fan into place, and Contact opens like a folded letter. Effects wait until a meaningful portion of their content is on-screen, then open over 1.2–1.45 seconds of visible time. Unfinished entrances pause offscreen; fully revealed content stays open. The motion is prepared before the reading edition opens so section arrivals are not skipped. Navigation keeps the selected tab steady during travel and can be interrupted by wheel, touch, or keyboard input. The brush underline follows the selected tab; ordinary scrolling selects the section in the reading area. Short sections are centered, and longer sections start beneath the sticky navigation. More projects can be browsed side to side.
- Work features **Where’d It Go?**, a local-first expense tracker built with Next.js, React, TypeScript, and Tailwind CSS, alongside Nippon Hasha Survey. **CG.dev** appears in More projects and is described as Cristian’s personal-use document tool. The dojo’s Work gallery follows the same leading order. Body copy in both editions uses justified alignment, with naturally aligned final lines.
- **Taro — Internship Journal** appears in More projects and the dojo’s Work gallery as a preview-only personal workflow tool. The Work introduction explains Cristian’s approach: notice a problem, understand the friction, and use development to make it easier to solve. Its keyboard-accessible preview shows the welcome page and a journal using a demonstration profile with public opportunity examples. It loads only local screenshots; there is no live-tracker link, iframe, mailbox connection, real application history, personal notes, or account data. `assets/project-preview.js` and `assets/project-preview.css` provide the shared preview dialog for both editions.
- **PrimoDos Garage** appears in both editions as a public POS and inventory demo. Its case study connects the problem of separate sales and stock records to checkout, receipts, shared browser inventory, and reorder suggestions. The screenshot shows only the public landing page. The demo is explicitly described as browser-based, with no live shop database or payment processing.
- **CG.dev** now presents the working document studio in both editions. The case study explains the problem of scattered client documents and the guided editor, live A4 preview, PDF printing, document conversion, draft recovery, and browser-based backups. Its refreshed screenshot shows only the public welcome page with fictional document examples. The description no longer claims sign-in or cloud storage. The new entrance is a paper-toned workbench with quotation, proposal, and invoice examples.
- The contact form prepares a draft in the visitor’s email app. Call requests can include availability and time zone. Direct email is available in Contact and the footer.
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
| `assets/reading-motion.js`, `assets/reading-contact.js` | Section entrances and email drafts |
| `assets/footer-sakura.js`, `assets/reading-petals.js` | Sakura artwork and page-wide falling petals |
| `assets/spotify-player.js`, `assets/listenbrainz.js` | Spotify player and listening metadata |
| `assets/project-previews/` | Screenshots of the projects’ public landing pages |
| `assets/reading-dojo-ink.webp` | Ink-and-watercolor artwork based on the 3D courtyard |
| `THIRD-PARTY.md` | Dependency and font license information |
