const inkText = 'h2,h3,p,dt,dd,figcaption,summary,.paper-link,.contact-address > a,.contact-address > button,.ink-tools > button';

function getInkLines(element, bounds) {
  const range = element.ownerDocument.createRange();
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const fragments = [];
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (text.parentElement.closest('.sr-only')) continue;
    for (const match of text.data.matchAll(/\S+/gu)) {
      range.setStart(text, match.index);
      range.setEnd(text, match.index + match[0].length);
      for (const rect of range.getClientRects()) {
        if (rect.width && rect.height) fragments.push(rect);
      }
    }
  }
  fragments.sort((a, b) => a.top - b.top);
  const lines = [];
  for (const rect of fragments) {
    const top = rect.top - bounds.top;
    const bottom = rect.bottom - bounds.top;
    const left = rect.left - bounds.left;
    const right = rect.right - bounds.left + 4;
    const previous = lines.at(-1);
    if (previous && Math.min(bottom, previous.bottom) - top > rect.height * .35) {
      previous.bottom = Math.max(previous.bottom, bottom);
      previous.words.push({ left, right });
    } else {
      lines.push({ top, bottom, words: [{ left, right }] });
    }
  }
  return lines;
}

function inkFrames(lines, bounds) {
  const edge = bounds.width + 12;
  const wordCount = lines.reduce((count, line) => count + line.words.length, 0);
  let wordIndex = 0;
  return lines.flatMap((line, index) => {
    const previous = lines[index - 1];
    const next = lines[index + 1];
    const top = previous ? (previous.bottom + line.top) / 2 : -10;
    const bottom = next ? (line.bottom + next.top) / 2 : Math.max(bounds.height, line.bottom) + 9;
    const middle = (top + bottom) / 2;
    const trailY = (line.top + line.bottom) / 2 + (line.bottom - line.top) * .17;
    const words = line.words.sort((a, b) => a.left - b.left);
    return words.flatMap((word, i) => {
      const sequence = wordIndex++;
      const left = Math.max(words[i - 1]?.right ?? -10, word.left - 4);
      const width = Math.max(1, word.right - left);
      const sample = (phase, tip, pressure, lift = 0) => ({
        offset: (sequence + phase) / wordCount,
        clipPath: `polygon(-10px -10px, ${edge}px -10px, ${edge}px ${top}px, ${tip - 5 * pressure}px ${top}px, ${tip - 2 * pressure}px ${top + (middle - top) * .45}px, ${tip + 4 * pressure}px ${middle}px, ${tip + 2 * pressure}px ${middle + (bottom - middle) * .42}px, ${tip - 4 * pressure}px ${bottom}px, -10px ${bottom}px)`,
        x: tip,
        y: trailY + pressure * 2 - lift,
        pressure,
      });
      return [
        sample(0, left, 0, 5),
        sample(.19, left + width * .15, .78),
        sample(.47, left + width * .47, .55),
        sample(.72, left + width * .79, .94),
        sample(.91, word.right, .4, 1),
        sample(1, word.right, 0, 5),
      ];
    });
  });
}

export function writeScrollInk(active, viewport, startDelay) {
  const viewportBounds = viewport.getBoundingClientRect();
  const viewportHeight = viewport.clientHeight;
  const animations = [];
  const brushLayer = document.createElement('div');
  brushLayer.className = 'scroll-brush-layer';
  brushLayer.setAttribute('aria-hidden', 'true');
  brushLayer.style.top = `${viewport.scrollTop}px`;
  brushLayer.style.height = `${viewportHeight}px`;
  const trails = [];
  for (const element of active.querySelectorAll(inkText)) {
    if (!element.textContent.trim() || element.closest('.sr-only,[data-demo]')) continue;
    const bounds = element.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const lines = getInkLines(element, bounds);
    if (!lines.length) continue;
    const heading = element.matches('h2,h3');
    const elementTop = bounds.top - viewportBounds.top;
    const distance = Math.max(0, elementTop);
    const drift = Math.min(760, distance / Math.max(1, viewportHeight) * 880);
    const wordCount = lines.reduce((count, line) => count + line.words.length, 0);
    const timing = {
      duration: Math.min(heading ? 1750 : 2400, heading ? 260 + wordCount * 240 : 180 + wordCount * 101),
      delay: startDelay + drift + (heading || element.matches('.eyebrow') ? 0 : 75),
      fill: 'backwards',
      easing: 'linear',
    };
    const frames = inkFrames(lines, bounds);
    animations.push(element.animate(frames.map(({ offset, clipPath }) => ({ offset, clipPath })), timing));

    if (elementTop + bounds.height < 0 || elementTop >= viewportHeight || !element.matches('h2,h3,.section-lead,.editorial-block p')) continue;
    const tip = document.createElement('span');
    tip.className = element.matches('h2') ? 'scroll-brush scroll-brush-title' : 'scroll-brush';
    brushLayer.append(tip);
    const elementLeft = bounds.left - viewportBounds.left;
    const trail = tip.animate(frames.map(({ offset, x, y, pressure }) => ({
      offset,
      opacity: pressure,
      transform: `translate3d(${elementLeft + x}px, ${elementTop + y}px, 0) scale(${.72 + pressure * .28})`,
    })), timing);
    trails.push(trail);
  }
  if (trails.length) {
    viewport.append(brushLayer);
    Promise.allSettled(trails.map(trail => trail.finished)).then(() => brushLayer.remove());
  }
  return [...animations, ...trails];
}
