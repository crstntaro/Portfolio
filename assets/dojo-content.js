import { mountProjectDemos } from './project-demos.js';
import { mountInkDesk } from './ink-desk.js';

export const projects = [
  { key: 'nippon', name: 'Nippon Hasha Survey', type: 'Client project · Full stack', summary: 'Turns customer feedback into structured survey responses for a restaurant.', details: 'Customers are prompted to have their receipt number ready before starting the survey. The application connects authentication, response collection, and a SQL-backed system.', role: 'Full-stack development across the survey interface, authentication, and database integration.', tools: 'JavaScript, SQL', url: 'https://survey.nipponhasha.com/', demo: 'survey' },
  { key: 'whered', name: 'Where’d It Go?', type: 'Personal project · Expense tracker', summary: 'A local-first expense tracker for logging purchases and understanding where your money goes.', details: 'Quick expense logging, monthly budgets, spending analytics, and Catch-Up for missed or unfinished entries. Records stay in the browser, with CSV export, JSON backup and import, and offline support after a first online visit.', role: 'Built the responsive interface, local expense workflows, spending analytics, and offline-capable app.', tools: 'Next.js, React, TypeScript, Tailwind CSS', url: 'https://crstntaro.github.io/WD_GO_LazyExpenses/' },
  {"key":"taro","name":"Taro — Internship Journal","type":"Personal project · Workflow tool","summary":"A personal internship journal that turns scattered research and application steps into a clearer workflow.","problem":"Company research, role requirements, drafts, and follow-ups can become scattered across tabs, email, and notes. It becomes difficult to see what matters and what to do next.","details":"Company context, role requirements, explainable skill-fit checks, draft preparation, and separate New, Shortlist, and Applied sections. Public employer-feed checks keep opportunities current. The preview uses a demonstration profile; real applications, emails, notes, and account details are omitted.","role":"Problem framing, interface design, frontend development, matching logic, and workflow automation.","tools":"React, TypeScript, Vite, GitHub Actions","previewOnly":true},
  {"key":"primo","name":"PrimoDos Garage","type":"Demo project · POS & inventory","summary":"A motorcycle shop demo that connects counter sales with stock visibility and restocking.","problem":"Selling parts and labor while tracking stock separately can make it difficult to keep quantities accurate and notice what needs replenishing.","details":"Parts and labor checkout, single-item and set pricing, printable receipts, stock-status filters, delivery receiving, and supplier-grouped purchase-order suggestions based on reorder thresholds. Sales update the shared inventory in the same browser. This public demo uses browser storage; it does not process payments or connect to a live shop database.","role":"Interface development, checkout and receipt workflows, browser-based inventory logic, and rule-based restocking suggestions.","tools":"HTML, CSS, JavaScript, localStorage","url":"https://crstntaro.github.io/PrimoDosGarage/","publicDemo":true},
  {"key":"cgdev","name":"CG.dev","type":"Personal project · Document studio","summary":"A private, browser-based document studio for quotations, proposals, and invoices.","problem":"Preparing client documents in separate files makes pricing, terms, versions, and follow-ups harder to keep consistent.","details":"A four-step People → Scope → Details → Review editor, live A4 previews, multi-page PDF printing, quotation-to-invoice conversion, draft recovery, and validated JSON backups. A reusable profile keeps issuer details consistent. The welcome page lets visitors explore example documents and start the type they need. Documents stay in the browser; backup and restore handle device transfers.","role":"Product framing, interface design, document workflows, currency calculations, and reliable browser persistence.","tools":"HTML, CSS, JavaScript, browser storage","url":"https://crstntaro.github.io/CG.dev/","demo":"documents","previewVersion":"studio-20261222"},
  { key: 'bone', name: 'BoneAppetite', type: 'Hackathon · Map application', summary: 'Helps dog owners find restaurants that welcome their pets.', details: 'Visitors can choose a province or use their location to open the Philippine map. The landing page points visitors to details such as outdoor seating and leash rules.', role: 'Worked on the hackathon web application and its location-based restaurant discovery.', tools: 'JavaScript, Leaflet', url: 'https://crstntaro.github.io/SajaBoysRepo/' },
  { key: 'navitas', name: 'Navitas', type: 'Freelance · Company website', summary: 'A company portfolio for a Philippine generator systems supplier.', details: 'Introduces the company and its custom-assembled generator systems, with routes to products, inquiries, and quote requests.', role: 'Built the company portfolio as a freelance project.', url: 'https://crstntaro.github.io/navitas/' },
  { key: 'twistara', name: 'Twistara', type: 'Client project · Storefront', summary: 'A storefront for a detachable makeup brush with interchangeable heads.', details: 'The landing page explains the product, then leads shoppers into the catalog, cart, and checkout flow.', role: 'Built the commissioned storefront and its shopping flow.', url: 'https://crstntaro.github.io/Twistara/' },
  { key: 'bambrella', name: 'Bambrella', type: 'Client project · Storefront', summary: 'A small-business storefront for bamboo umbrellas.', details: 'The site introduces the brand and its product, with separate areas for product information, impact, and help.', role: 'Developed the storefront in HTML, CSS, and JavaScript.', tools: 'HTML, CSS, JavaScript', url: 'https://crstntaro.github.io/Bambrella/' },
  { key: 'pixel', name: 'Pixel Art Board', type: 'Personal project · Experiment', summary: 'A shared wall for tiny 16 × 16 drawings.', details: 'Visitors choose a color, draw on the grid, and save their artwork to the community wall.', role: 'Built the drawing interface and collaborative wall as a personal experiment.', url: 'https://crstntaro.github.io/pixel-art-wall/' },
  { key: 'wordle', name: 'Wordle Clone', type: 'Personal project · Experiment', summary: 'A browser word puzzle with an on-screen keyboard.', details: 'The project explores input handling and the visual feedback that follows each guess.', role: 'Recreated the interaction as a personal JavaScript exercise.', tools: 'JavaScript', url: 'https://crstntaro.github.io/wordle-clone/' },
];

const email = 'cristian.gannaban24@gmail.com';
const external = 'target="_blank" rel="noopener noreferrer"';
const detailId = project => `project-${project.key}`;
const preview = project => `<img src="assets/project-previews/${project.key}.webp${project.previewVersion ? `?v=${project.previewVersion}` : ''}" width="1280" height="800" loading="lazy" decoding="async" alt="${project.name}${project.previewOnly ? ' sanitized demonstration preview' : project.publicDemo ? ' public demo landing page' : ' public landing page'}">`;

export function mountDojoContent(host) {
  host.innerHTML = `
    <section class="portfolio-section" data-section="about" aria-labelledby="section-about-title">
      <div class="profile-intro">
        <div><p class="eyebrow"><span lang="ja" aria-hidden="true">自己紹介</span> · Freelance developer · Manila</p><h2 id="section-about-title" tabindex="-1">Hi, I’m Cristian.</h2></div>
        <img src="taro.webp" width="864" height="856" alt="Cristian Gannaban, smiling in a barong." decoding="async">
        <p class="section-lead">Your next idea deserves a developer who sees the whole picture. I bring a designer’s eye, a developer’s curiosity, and a practical mindset to helping your ideas take shape.</p>
      </div>
      <div class="editorial-block"><h3>An eye for the details</h3>
        <p>I care about the details your customers notice and the decisions that make an experience feel effortless. For me, good design and good development come from the same place: understanding people, asking the right questions, and giving every detail a purpose.</p>
        <a class="paper-link" href="#work" data-destination="work">See my projects <span aria-hidden="true">↗</span></a>
      </div>
      <div class="editorial-block"><h3>A partner in your next step</h3>
        <p>Working with me means a direct conversation and a partner who takes your goals seriously. You don’t need a perfect technical brief. Bring your idea, and we’ll find a clear direction together.</p>
        <a class="paper-link" href="#contact" data-destination="contact">Let’s build your next project <span aria-hidden="true">↗</span></a>
      </div>
      <div class="editorial-block"><h3>Off the clock</h3>
        <a class="paper-link" href="https://open.spotify.com/user/12142799692" ${external}>Find me on Spotify <span aria-hidden="true">↗</span></a>
      </div>
    </section>

    <section class="portfolio-section" data-section="work" aria-labelledby="section-work-title" hidden inert>
      <div id="project-gallery"><p class="eyebrow"><span lang="ja" aria-hidden="true">制作実績</span> · Portfolio</p>
        <h2 id="section-work-title" tabindex="-1">Selected work</h2>
        <p class="section-lead">I look for a problem, understand the friction, and use development to make the next step easier. From client websites to personal workflow tools, each project is built around a need I can explain.</p>
        <div class="project-gallery">${projects.map(project => `
          <a class="project-card" href="#${detailId(project)}" data-destination="work" data-project="${detailId(project)}">
            ${preview(project)}
            <div class="project-card-copy"><p class="eyebrow">${project.type}</p><h3>${project.name} <span aria-hidden="true">↗</span></h3><p>${project.summary}</p></div>
          </a>`).join('')}</div>
      </div>
      ${projects.map((project, index) => {
        const next = projects[(index + 1) % projects.length];
        return `<article class="project-case" id="${detailId(project)}" aria-labelledby="${detailId(project)}-title" hidden inert>
          <a class="paper-link project-back" href="#work" data-destination="work"><span aria-hidden="true">←</span> All projects</a>
          <p class="eyebrow">${project.type}</p>
          <h2 id="${detailId(project)}-title" tabindex="-1">${project.name}</h2>
          <p class="section-lead">${project.summary}</p>
          <dl class="project-notes case-role"><div><dt>My role</dt><dd>${project.role}</dd></div></dl>
          ${project.previewOnly ? `<figure class="project-capture"><a href="assets/project-previews/${project.key}.webp" data-project-preview="${project.key}" aria-label="View ${project.name} preview">${preview(project)}</a><figcaption>Sanitized preview only · <a href="assets/project-previews/${project.key}.webp" data-project-preview="${project.key}">View preview <span aria-hidden="true">↗</span></a>. Demonstration profile; private records omitted.</figcaption></figure>` : `<figure class="project-capture"><a href="${project.url}" ${external}>${preview(project)}</a><figcaption>${project.publicDemo ? 'Public demo landing page' : 'Public landing page'} · <a href="${project.url}" ${external}>${project.publicDemo ? 'Open public demo' : 'Visit live site'} <span aria-hidden="true">↗</span></a></figcaption></figure>`}
          <dl class="project-notes">${project.problem ? `<div><dt>The problem</dt><dd>${project.problem}</dd></div>` : ''}<div><dt>What it does</dt><dd>${project.details}</dd></div>${project.tools ? `<div><dt>Built with</dt><dd>${project.tools}</dd></div>` : ''}</dl>
          ${project.demo ? `<details class="project-study"><summary>Try a sample workflow</summary><p>This practice version uses sample data in your browser.</p><div data-demo="${project.demo}"></div></details>` : ''}
          <a class="paper-link" href="#${detailId(next)}" data-destination="work" data-project="${detailId(next)}">Next project, ${next.name} <span aria-hidden="true">→</span></a>
        </article>`;
      }).join('')}
    </section>

    <section class="portfolio-section" data-section="practice" aria-labelledby="section-practice-title" hidden inert>
      <p class="eyebrow"><span lang="ja" aria-hidden="true">技術</span> · Development and data</p><h2 id="section-practice-title" tabindex="-1">Skills</h2>
      <div class="editorial-block"><h3>Interfaces</h3><p>I turn the path from “I’m interested” to “done” into clear, responsive interfaces. My HTML, CSS, and JavaScript work includes storefronts, forms, and map-based restaurant discovery.</p></div>
      <div class="editorial-block"><h3>Application logic</h3><p>I connect the screens to the work behind them: sign-in, SQL-backed submissions, document workflows, and REST APIs. JavaScript, Java, and SQL are part of my toolkit.</p></div>
      <div class="editorial-block"><h3>Data</h3><p>My background in Python, R, and statistics helps me think beyond the form: what should be collected, how it should be structured, and what questions the resulting data can answer.</p></div>
      <a class="paper-link" href="#work" data-destination="work">See these skills in my work <span aria-hidden="true">↗</span></a>
    </section>

    <section class="portfolio-section" data-section="contact" aria-labelledby="section-contact-title" hidden inert>
      <p class="eyebrow"><span lang="ja" aria-hidden="true">お問い合わせ</span> · Contact</p><h2 id="section-contact-title" tabindex="-1">Let’s build something useful.</h2>
      <p class="section-lead">A new storefront, a stronger company website, or software for a workflow that needs more care. Tell me what you want to build, who it’s for, and where you need a hand.</p>
      <div class="contact-address"><a href="mailto:${email}">cristian.gannaban24<wbr>@gmail.com</a><button type="button" id="dojo-copy-email">Copy email</button></div>
      <p class="contact-feedback" id="dojo-copy-feedback" role="status"></p>
      <nav class="contact-links" aria-label="Profiles and CV">
        <a class="paper-link" href="https://github.com/crstntaro" ${external}>GitHub <span aria-hidden="true">↗</span></a>
        <a class="paper-link" href="https://linkedin.com/in/crstntaro" ${external}>LinkedIn <span aria-hidden="true">↗</span></a>
        <a class="paper-link" href="assets/Cristian_Gannaban_Resume.pdf" download="Cristian_Gannaban_Resume.pdf">Download résumé (PDF) <span aria-hidden="true">↗</span></a>
      </nav>
      <p class="eyebrow contact-location">Manila, Philippines</p>
    </section>

    <section class="portfolio-section" data-section="ink" aria-labelledby="section-ink-title" hidden inert>
      <p class="eyebrow"><span lang="ja" aria-hidden="true">一筆</span> · A break in the dojo</p><h2 id="section-ink-title" tabindex="-1">Ink desk</h2>
      <p class="section-lead">Try a brushstroke on washi paper.</p>
      <div class="ink-tools" aria-label="Ink colors and drawing controls">
        <div class="ink-colors" role="group" aria-label="Ink colors">
          <button type="button" data-ink-color="#272127" aria-label="Charcoal" aria-pressed="true"></button>
          <button type="button" data-ink-color="#9b362b" aria-label="Vermilion" aria-pressed="false"></button>
          <button type="button" data-ink-color="#36574b" aria-label="Jade" aria-pressed="false"></button>
        </div>
        <button type="button" data-undo-ink disabled>Undo</button><button type="button" data-clear-ink disabled>Clear</button>
      </div>
      <div class="ink-paper"><canvas id="ink-canvas" width="840" height="560" tabindex="0" aria-label="Ink drawing paper" aria-describedby="ink-instructions"></canvas></div>
      <p class="drawing-instructions" id="ink-instructions">Drag to paint. With a keyboard, use the arrow keys to move and hold Space while moving to paint.</p>
      <p class="sr-only" role="status" data-ink-status></p>
    </section>`;

  const sections = [...host.querySelectorAll('[data-section]')];
  const gallery = host.querySelector('#project-gallery');
  const cases = [...host.querySelectorAll('.project-case')];
  mountProjectDemos(host);
  mountInkDesk(host.querySelector('[data-section="ink"]'));

  host.querySelector('#dojo-copy-email').addEventListener('click', async () => {
    const feedback = host.querySelector('#dojo-copy-feedback');
    try {
      await navigator.clipboard.writeText(email);
      feedback.textContent = 'Email address copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(host.querySelector('.contact-address a'));
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      feedback.textContent = 'Email address selected. You can copy it.';
    }
  });

  return {
    showSection(id, project) {
      const selected = cases.find(item => item.id === project);
      const visible = id === 'work' ? selected || gallery : null;
      for (const section of sections) {
        section.hidden = section.dataset.section !== id;
        section.inert = section.hidden;
      }
      for (const item of [gallery, ...cases]) {
        item.hidden = item !== visible;
        item.inert = item.hidden;
      }
      const active = visible || sections.find(section => section.dataset.section === id);
      return { active, heading: active.querySelector('h2') };
    },
  };
}
