'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const { CORE_PAGE_SIGNALS } = require('./site-link-map.js');

const EXPLORE_HUB_MARKER = 'class="link-hub"';
const EEAT_SOURCES_MARKER = 'class="eeat-sources"';
const RELATED_READING_MARKER = 'class="related-reading"';

function exploreHubHtml() {
  return `
<nav class="link-hub" aria-label="M99Game guides">
  <h2 class="link-hub__title">Explore M99Game guides</h2>
  <ul class="link-hub__list">
    <li><a href="/">M99 casino hub</a></li>
    <li><a href="/m99-slots">M99 slots &amp; RTP</a></li>
    <li><a href="/m99-live-casino">M99 live casino</a></li>
    <li><a href="/m99-bonuses">M99 bonuses</a></li>
    <li><a href="/m99-player-guide">Player guide (accounts &amp; payments)</a></li>
    <li><a href="/responsible-gaming">Responsible gaming</a></li>
    <li><a href="/blog/">All blog articles</a></li>
    <li><a href="/about/">About our editorial process</a></li>
  </ul>
</nav>`;
}

function eeatSourcesHtml() {
  return `
<aside class="eeat-sources" aria-labelledby="eeat-sources-title">
  <h2 id="eeat-sources-title">Independent sources &amp; editorial</h2>
  <p class="eeat-sources__lead">We cite regulators and health bodies so you can verify claims outside casino marketing.</p>
  <ul class="eeat-sources__list">
    <li><a href="https://cga.cw/" rel="noopener noreferrer">Curaçao Gaming Authority — licence register</a></li>
    <li><a href="https://www.who.int/news-room/questions-and-answers/item/gambling" rel="noopener noreferrer">WHO — gambling Q&amp;A</a></li>
    <li><a href="https://ecogra.org/safer-gambling/" rel="noopener noreferrer">eCOGRA — safer gambling &amp; testing standards</a></li>
    <li><a href="https://www.gamblingtherapy.org" rel="noopener noreferrer">Gambling Therapy — confidential support</a></li>
    <li><a href="https://www.gamblinghelponline.org.au" rel="noopener noreferrer">Gambling Help Online (Australia)</a></li>
    <li><a href="https://www.ncpg.org.sg" rel="noopener noreferrer">NCPG Singapore</a></li>
  </ul>
  <p class="eeat-sources__meta">Reviewed by <a href="/contact/">Borislav Bozhilov</a>. See <a href="/about/">About M99Game</a> for how we test and update pages.</p>
</aside>`;
}

function scorePostForPage(b, signalKey) {
  const keys = CORE_PAGE_SIGNALS[signalKey] || CORE_PAGE_SIGNALS.index;
  const hay = `${b.title || ''} ${b.focus_keyword || ''} ${(b.keywords || []).join(' ')} ${b.slug || ''}`.toLowerCase();
  let score = 0;
  for (const k of keys) {
    if (hay.includes(k)) score += 2;
  }
  if (b.published_date) score += 0.001 * Date.parse(b.published_date);
  return score;
}

function pickRelatedPosts(blogs, signalKey, limit = 6, excludeSlug) {
  return [...blogs]
    .filter((b) => b.slug && b.slug !== excludeSlug)
    .map((b) => ({ b, score: scorePostForPage(b, signalKey) }))
    .sort((a, b) => b.score - a.score || String(b.b.published_date).localeCompare(String(a.b.published_date)))
    .slice(0, limit)
    .map(({ b }) => b);
}

function relatedReadingHtml(posts, title = 'Related reading on M99Game') {
  if (!posts.length) return '';
  const items = posts
    .map(
      (p) =>
        `<li><a href="/blog/${p.slug}/">${escapeHtml(p.title || p.slug)}</a></li>`,
    )
    .join('\n        ');
  return `
<section class="related-reading" aria-labelledby="related-reading-title">
  <div class="container">
    <h2 id="related-reading-title" class="section__title">${escapeHtml(title)}</h2>
    <ul class="related-reading__list">
        ${items}
    </ul>
  </div>
</section>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadBlogs() {
  const raw = fs.readFileSync(path.join(ROOT, 'assets/data/blogs.json'), 'utf8');
  const data = JSON.parse(raw);
  return Array.isArray(data) ? data : [];
}

function dedupeLinkBlocks(html) {
  const hubNavRe = /<nav class="link-hub"[\s\S]*?<\/nav>\s*/g;
  const eeatRe = /<aside class="eeat-sources"[\s\S]*?<\/aside>\s*/g;
  let hubCount = 0;
  let eeatCount = 0;
  let out = html.replace(hubNavRe, (m) => {
    hubCount += 1;
    return hubCount === 1 ? m : '';
  });
  out = out.replace(eeatRe, (m) => {
    eeatCount += 1;
    return eeatCount === 1 ? m : '';
  });
  return out;
}

function injectAfterProseBeforeCta(html) {
  let out = dedupeLinkBlocks(html);
  const needsHub = !out.includes(EXPLORE_HUB_MARKER);
  const needsEeat = !out.includes(EEAT_SOURCES_MARKER);
  if (!needsHub && !needsEeat) return out;

  const bundle = [needsHub ? exploreHubHtml() : '', needsEeat ? eeatSourcesHtml() : '']
    .filter(Boolean)
    .join('\n\n');

  const withComment = out.replace(/(\s*)(<!-- CTA Block -->)/, `$1${bundle}\n$1$2`);
  if (withComment !== out) return withComment;

  return out.replace(
    /(\s*)(<section class="[^"]*\bblog-inline-cta\b)/,
    `$1${bundle}\n$1$2`,
  );
}

function injectRelatedReadingBeforeCta(html, signalKey, excludeSlug) {
  if (html.includes(RELATED_READING_MARKER)) return html;
  const blogs = loadBlogs();
  const posts = pickRelatedPosts(blogs, signalKey, 6, excludeSlug);
  const block = relatedReadingHtml(posts);
  if (!block) return html;
  return html.replace(/(\s*)(<!--ssr:partial-cta-->)/, `${block}\n$1$2`);
}

function appendInlineRelatedLinks(proseHtml, blogs, currentSlug, relatedSlugs, minLinks = 3) {
  const { countInternalLinksInProse } = require('./article-prose.js');
  if (countInternalLinksInProse(proseHtml) >= minLinks) return proseHtml;

  const picked = [];
  const seen = new Set([currentSlug]);
  const rel = relatedSlugs instanceof Set ? relatedSlugs : new Set(relatedSlugs || []);
  for (const slug of rel) {
    if (seen.has(slug)) continue;
    const b = blogs.find((x) => x.slug === slug);
    if (b) {
      picked.push(b);
      seen.add(slug);
    }
    if (picked.length >= 5) break;
  }
  if (picked.length < 5) {
    for (const b of pickRelatedPosts(blogs, 'index', 8, currentSlug)) {
      if (seen.has(b.slug)) continue;
      picked.push(b);
      seen.add(b.slug);
      if (picked.length >= 5) break;
    }
  }
  if (!picked.length) return proseHtml;

  const links = picked
    .map((p) => `<a href="/blog/${p.slug}/">${escapeHtml(p.title || p.slug)}</a>`)
    .join(', ');
  return `${proseHtml}\n<p class="related-inline"><strong>Further reading:</strong> ${links}.</p>`;
}

module.exports = {
  exploreHubHtml,
  eeatSourcesHtml,
  relatedReadingHtml,
  pickRelatedPosts,
  loadBlogs,
  injectAfterProseBeforeCta,
  injectRelatedReadingBeforeCta,
  dedupeLinkBlocks,
  appendInlineRelatedLinks,
  EXPLORE_HUB_MARKER,
  EEAT_SOURCES_MARKER,
  RELATED_READING_MARKER,
};