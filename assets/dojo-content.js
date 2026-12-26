import { mountProjectDemos } from './project-demos.js';
import { mountInkDesk } from './ink-desk.js';

import { projects, publicProjectUrl } from './project-catalog.js?v=screen-galleries-20261222';
export { projects };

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
        <aside class="dojo-testimonial" aria-labelledby="dojo-testimonial-title">
          <p class="eyebrow"><span lang="ja" aria-hidden="true">お客様の声</span> · Client feedback</p>
          <h3 id="dojo-testimonial-title">From launch to ongoing care.</h3>
          <figure>
            <blockquote><p>Working with Cristian was nothing but smooth sailing. from prod to deployment and up to our monthly retainer maintenance, we had no problem working with him.</p></blockquote>
            <figcaption><strong>Jeremi Canlas</strong><span>Nippon Hasha Representative</span></figcaption>
          </figure>
        </aside>
      </div>
      ${projects.map((project, index) => {
        const next = projects[(index + 1) % projects.length];
        return `<article class="project-case" id="${detailId(project)}" aria-labelledby="${detailId(project)}-title" hidden inert>
          <a class="paper-link project-back" href="#work" data-destination="work"><span aria-hidden="true">←</span> All projects</a>
          <p class="eyebrow">${project.type}</p>
          <h2 id="${detailId(project)}-title" tabindex="-1">${project.name}</h2>
          <p class="section-lead">${project.summary}</p>
          <dl class="project-notes case-role"><div><dt>My role</dt><dd>${project.role}</dd></div></dl>
          <figure class="project-capture"><a href="assets/project-previews/${project.key}.webp" data-project-preview="${project.key}" aria-label="Preview ${project.name} screens">${preview(project)}</a><figcaption>${project.previewOnly ? 'Screens only · demonstration data' : 'Project screenshot'} · <a href="assets/project-previews/${project.key}.webp" data-project-preview="${project.key}">Preview screens <span aria-hidden="true">↗</span></a>${publicProjectUrl(project) ? ` · <a href="${publicProjectUrl(project)}" ${external}>Visit website <span aria-hidden="true">↗</span></a>` : ''}</figcaption></figure>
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
        <a class="paper-link" href="#plain-contact">Send a message <span aria-hidden="true">↗</span></a>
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
