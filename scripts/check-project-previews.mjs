import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { projects, projectScreens, publicProjectUrl } from '../assets/project-catalog.js';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const protectedKeys = ['cgdev', 'primo', 'taro'];
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
assert.equal(new Set(projects.map(p => p.key)).size, projects.length, 'Project keys must be unique');
for (const project of projects) {
  assert(projectScreens[project.key]?.length, project.key + ' needs a screen preview');
  for (const screen of projectScreens[project.key]) {
    assert.match(screen.image, /^assets\/project-previews\/[a-z0-9-]+\.webp$/);
    assert(existsSync(resolve(root, screen.image)), 'Missing image: ' + screen.image);
    assert(screen.caption && screen.label, 'Screens need labels and captions');
  }
  const card = html.match(new RegExp(`<article id="plain-project-${project.key}">([\\s\\S]*?)<\\/article>`))?.[1];
  assert(card?.includes(`data-project-preview="${project.key}"`), project.key + ' needs a reading-edition preview link');
  if (protectedKeys.includes(project.key)) {
    assert.equal(project.previewOnly, true); assert.equal(project.url, undefined); assert.equal(project.demo, undefined);
    assert.equal(publicProjectUrl({ ...project, url: 'https://example.com/accidental-link' }), '');
    const links = [...card.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    assert(links.every(link => link.startsWith('assets/project-previews/')), project.key + ' must link to images only');
  } else {
    assert.match(publicProjectUrl(project), /^https:\/\//);
    assert(card.includes('Visit website'), project.key + ' should retain its public website link');
  }
}
assert(!/github\.io\/(?:CG\.dev|PrimoDosGarage|OJT_TRACKER)\//i.test(html), 'Protected app URLs must not appear in portfolio HTML');
console.log(`PASS ${projects.length} project galleries, all local screenshots, and protected link policy for CG.dev, PrimoDos Garage, and Taro.`);
