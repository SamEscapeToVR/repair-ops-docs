import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'parse5';

const origin = 'https://docs.repairops.app';
const base = process.env.BASE_URL;
const pages = new Map();
const descriptions = new Set();
const links = new Set();
let articles = 0;

async function read(path) {
  if (!base) return readFileSync('dist' + path + (path.endsWith('/') ? 'index.html' : ''), 'utf8');
  const response = await fetch(new URL(path, base), { redirect: 'manual' });
  assert.equal(response.status, 200, path);
  assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i, path);
  return response.text();
}

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes || []) yield* elements(child);
}

const robots = await read('/robots.txt');
assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap-index.xml'));
const index = await read('/sitemap-index.xml');
assert.ok(index.includes('<loc>' + origin + '/sitemap-0.xml</loc>'));
const sitemap = await read('/sitemap-0.xml');
for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const { pathname } = new URL(url);
  assert.equal(url, origin + pathname);
  assert.ok(!pages.has(pathname), 'Duplicate ' + url);
  const ids = new Set();
  pages.set(pathname, ids);
  const html = await read(pathname);
  let headings = 0;
  const canonicals = [];
  const summaries = [];
  let article;
  for (const node of elements(parse(html))) {
    const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
    if (attrs.id) ids.add(attrs.id);
    if (node.tagName === 'h1') headings++;
    if (attrs.rel === 'canonical') canonicals.push(attrs.href);
    if (attrs.name === 'description') summaries.push(attrs.content);
    if (attrs.name === 'robots') assert.doesNotMatch(attrs.content, /noindex/i, url);
    if (node.tagName === 'a' && attrs.href) links.add(new URL(attrs.href, url).href);
    if (node.tagName === 'img' && attrs.src?.startsWith('/')) {
      assert.ok(existsSync('dist' + new URL(attrs.src, url).pathname), url + ' missing ' + attrs.src);
    }
    if (attrs.type === 'application/ld+json') {
      const data = JSON.parse(node.childNodes[0].value);
      if (data['@type'] === 'Article') article = data;
    }
  }
  assert.deepEqual(canonicals, [url]);
  assert.equal(headings, 1, url);
  assert.equal(summaries.length, 1, url);
  const [description] = summaries;
  assert.ok(description?.trim() && !descriptions.has(description), 'Missing or duplicate summary on ' + url);
  descriptions.add(description);
  if (article) {
    articles++;
    assert.equal(article.mainEntityOfPage, url);
    assert.equal(article.description, description);
    assert.ok(Date.parse(article.datePublished) <= Date.parse(article.dateModified), 'Check dates on ' + url);
  }
  if (pathname === '/getting-started/quick-start/') assert.ok(article, 'Missing Quick Start article');
}

for (const [, url] of (await read('/llms.txt')).matchAll(/\]\((https?:[^)]+)\)/g)) links.add(url);
for (const href of links) {
  const target = new URL(href);
  assert.ok(!['repairops.app', 'community.repairops.app', 'app.repairops.app'].includes(target.hostname), href);
  if (target.origin !== origin) continue;
  const ids = pages.get(target.pathname);
  assert.ok(ids, 'Unlisted internal link ' + href);
  if (target.hash) assert.ok(ids.has(decodeURIComponent(target.hash.slice(1))), 'Broken anchor ' + href);
}
assert.ok(pages.has('/') && pages.has('/getting-started/quick-start/'));
console.log(`Checked ${pages.size} pages, ${articles} articles and ${links.size} distinct link targets.`);
