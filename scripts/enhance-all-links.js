'use strict';

const fs = require('fs');
const path = require('path');
const { injectInternalLinks } = require('./lib/inject-internal-links.js');
const { injectHubLinks } = require('./lib/inject-hub-links.js');
const {
  loadBlogs,
  injectAfterProseBeforeCta,
  injectRelatedReadingBeforeCta,
  appendInlineRelatedLinks,
  dedupeLinkBlocks,
  pickRelatedPosts,
} = require('./lib/link-blocks.js');
const { injectChrome } = require('./lib/inject-chrome.js');
const { PROSE_REGEX } = require('./lib/article-prose.js');

const ROOT = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'blog');

const STRIP_BLOG_LINKS_RE = /<a href="\/blog\/[^"]+\/"[^>]*>([^<]+)<\/a>/g;
const STRIP_HUB_LINKS_RE = /<a href="\/(?:m99-[^"]+|responsible-gaming)[^"]*">([^<]+)<\/a>/g;

const CORE_FILES = [
  { file: 'index.html', signal: 'index' },
  { file: 'm99-slots.html', signal: 'slots', dataPage: 'slots' },
  { file: 'm99-live-casino.html', signal: 'live', dataPage: 'live' },
  { file: 'm99-bonuses.html', signal: 'bonuses', dataPage: 'bonuses' },
  { file: 'm99-player-guide.html', signal: 'guide', dataPage: 'guide' },
  { file: 'responsible-gaming.html', signal: 'responsible', dataPage: 'rg' },
  { file: 'blog/index.html', signal: 'index' },
  { file: 'about/index.html', signal: 'about' },
  { file: 'privacy/index.html', signal: 'privacy' },
  { file: 'contact/index.html', signal: 'contact' },
];

function getArticlePaths() {
  const paths = [];
  for (const e of fs.readdirSync(BLOG_DIR, { withFileTypes: true })) {
    if (e.isDirectory()) {
      const p = path.join(BLOG_DIR, e.name, 'index.html');
      if (fs.existsSync(p)) paths.push(p);
    }
  }
  return paths;
}

function enhanceArticle(filePath, blogs, force) {
  let content = dedupeLinkBlocks(fs.readFileSync(filePath, 'utf8'));
  const slug = path.basename(path.dirname(filePath));
  const match = content.match(PROSE_REGEX);
  if (!match) {
    const before = content;
    content = injectAfterProseBeforeCta(content);
    if (content !== before) {
      fs.writeFileSync(filePath, content, 'utf8');
      return 'blocks';
    }
    return 'skip';
  }

  let inner = match[1];
  if (force) {
    inner = inner.replace(STRIP_BLOG_LINKS_RE, '$1').replace(STRIP_HUB_LINKS_RE, '$1');
  }

  const relatedSlugs = new Set(blogs.find((b) => b.slug === slug)?.related_posts || []);
  let injected = injectInternalLinks(inner, blogs, slug, {
    relatedSlugs,
    maxLinks: 12,
    maxPerSlug: 1,
  });
  injected = injectHubLinks(injected, { maxLinks: 4 });
  injected = appendInlineRelatedLinks(injected, blogs, slug, relatedSlugs, 3);

  let newContent = content.replace(match[1], injected);
  newContent = injectAfterProseBeforeCta(newContent);

  if (newContent === content) return 'skip';
  fs.writeFileSync(filePath, newContent, 'utf8');
  return 'updated';
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dedupeBlogHubLinks(html) {
  const token = '<section class="section blog-hub-links"';
  let out = html;
  let second = out.indexOf(token, out.indexOf(token) + 1);
  while (second !== -1) {
    const end = out.indexOf('</section>', second);
    if (end === -1) break;
    out = out.slice(0, second) + out.slice(end + '</section>'.length);
    second = out.indexOf(token, out.indexOf(token) + 1);
  }
  return out;
}

function injectBlogIndexFeatured(html, blogs) {
  html = dedupeBlogHubLinks(html);
  if (html.includes('class="blog-hub-links"')) return html;
  const posts = pickRelatedPosts(blogs, 'index', 8);
  const links = posts
    .map((p) => `<li><a href="/blog/${p.slug}/">${escapeHtml(p.title)}</a></li>`)
    .join('\n            ');
  const section = `
    <section class="section blog-hub-links" aria-labelledby="blog-featured-title">
      <div class="container">
        <h2 id="blog-featured-title" class="section__title">Start with these guides</h2>
        <p class="section__lead">Hub pages and recent deep dives that connect slots, payments, and safer play.</p>
        <div class="link-hub link-hub--columns">
          <div>
            <h3 class="link-hub__subtitle">Player hubs</h3>
            <ul class="link-hub__list">
              <li><a href="/m99-slots">M99 slots</a></li>
              <li><a href="/m99-live-casino">M99 live casino</a></li>
              <li><a href="/m99-bonuses">M99 bonuses</a></li>
              <li><a href="/m99-player-guide">Player guide</a></li>
              <li><a href="/responsible-gaming">Responsible gaming</a></li>
            </ul>
          </div>
          <div>
            <h3 class="link-hub__subtitle">Popular articles</h3>
            <ul class="link-hub__list">
            ${links}
            </ul>
          </div>
        </div>
      </div>
    </section>`;
  return html.replace(
    /(<section class="section section--tight">\s*<div class="container">\s*<div id="blog-card-root")/,
    `${section}\n    $1`,
  );
}

function enhanceCoreFile({ file, signal }, blogs) {
  const filePath = path.join(ROOT, file);
  if (!fs.existsSync(filePath)) return 'missing';
  let html = fs.readFileSync(filePath, 'utf8');
  const before = html;

  if (file === 'blog/index.html') {
    html = dedupeBlogHubLinks(html);
    html = injectBlogIndexFeatured(html, blogs);
  }
  html = injectRelatedReadingBeforeCta(html, signal);

  if (html === before) return 'skip';
  fs.writeFileSync(filePath, html, 'utf8');
  return 'updated';
}

function run() {
  const force = process.argv.includes('--force');
  const blogs = loadBlogs();
  const articles = getArticlePaths();

  console.log(`Enhancing links: ${articles.length} articles, ${CORE_FILES.length} core pages (force=${force})`);

  let artUpdated = 0;
  for (const p of articles) {
    const r = enhanceArticle(p, blogs, force);
    if (r === 'updated' || r === 'blocks') artUpdated++;
  }

  let coreUpdated = 0;
  for (const cfg of CORE_FILES) {
    if (enhanceCoreFile(cfg, blogs) === 'updated') coreUpdated++;
  }

  const chrome = injectChrome();
  console.log(`Done. Articles touched: ${artUpdated}, core pages: ${coreUpdated}, chrome: ${chrome.changed} files.`);
}

if (require.main === module) {
  run();
}

module.exports = { run };