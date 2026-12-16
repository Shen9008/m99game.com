'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'blog');

const { PROSE_REGEX, INTERNAL_LINK_IN_PROSE_RE } = require('./lib/article-prose.js');

function getArticlePaths() {
  const entries = fs.readdirSync(BLOG_DIR, { withFileTypes: true });
  const paths = [];
  for (const e of entries) {
    if (e.isDirectory()) {
      const indexPath = path.join(BLOG_DIR, e.name, 'index.html');
      if (fs.existsSync(indexPath)) {
        paths.push(indexPath);
      }
    }
  }
  return paths;
}

function auditFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const slug = path.basename(path.dirname(filePath));

  const match = content.match(PROSE_REGEX);
  if (!match) {
    return { slug, count: 0, linkedSlugs: [], error: 'could not find article-prose block' };
  }

  const proseHtml = match[1];
  const linkedSlugs = [];
  let m;
  while ((m = INTERNAL_LINK_IN_PROSE_RE.exec(proseHtml)) !== null) {
    linkedSlugs.push(m[1]);
  }

  return { slug, count: linkedSlugs.length, linkedSlugs };
}

function run() {
  const paths = getArticlePaths();
  const results = paths.map((p) => auditFile(p));

  results.sort((a, b) => a.count - b.count);

  console.log(`Audit report: ${results.length} articles\n`);

  let zeroCount = 0;
  for (const r of results) {
    const status = r.count === 0 ? '  <-- needs attention' : '';
    console.log(`  ${r.slug.padEnd(55)} ${String(r.count).padStart(2)} links${status}`);
    if (r.count === 0) zeroCount++;
  }

  console.log(`\nSummary: ${zeroCount} article(s) with 0 internal links.`);
}

run();
