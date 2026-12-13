'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SITEMAP_PATH = path.join(ROOT, 'sitemap.xml');
const BLOGS_JSON_PATH = path.join(ROOT, 'assets/data/blogs.json');
const SITE = 'https://m99game.com';
const TODAY = new Date().toISOString().slice(0, 10);

const STATIC_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/m99-slots', changefreq: 'weekly', priority: '0.9' },
  { path: '/m99-live-casino', changefreq: 'weekly', priority: '0.9' },
  { path: '/m99-bonuses', changefreq: 'weekly', priority: '0.85' },
  { path: '/m99-player-guide', changefreq: 'monthly', priority: '0.85' },
  { path: '/responsible-gaming', changefreq: 'monthly', priority: '0.7' },
  { path: '/about/', changefreq: 'yearly', priority: '0.5' },
  { path: '/privacy/', changefreq: 'yearly', priority: '0.4' },
  { path: '/contact/', changefreq: 'yearly', priority: '0.5' },
  { path: '/blog/', changefreq: 'weekly', priority: '0.8' },
];

function xmlEscape(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function urlEntry(loc, lastmod, changefreq, priority) {
  return `  <url><loc>${xmlEscape(loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

function generateSitemap(opts = {}) {
  const blogsPath = opts.blogsPath || BLOGS_JSON_PATH;
  const outPath = opts.sitemapPath || SITEMAP_PATH;

  let blogs = [];
  try {
    const raw = fs.readFileSync(blogsPath, 'utf8');
    blogs = JSON.parse(raw);
    if (!Array.isArray(blogs)) blogs = [];
  } catch (err) {
    throw new Error(`Failed to read blogs.json: ${err.message}`);
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="https://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const route of STATIC_ROUTES) {
    lines.push(urlEntry(`${SITE}${route.path}`, TODAY, route.changefreq, route.priority));
  }

  const sorted = [...blogs].sort((a, b) => {
    const da = a.published_date || '';
    const db = b.published_date || '';
    return db.localeCompare(da) || String(b.slug).localeCompare(String(a.slug));
  });

  for (const b of sorted) {
    const slug = b.slug || '';
    if (!slug) continue;
    const lastmod = b.published_date || TODAY;
    lines.push(urlEntry(`${SITE}/blog/${slug}/`, lastmod, 'monthly', '0.7'));
  }

  lines.push('</urlset>', '');
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  return { path: outPath, urlCount: STATIC_ROUTES.length + sorted.filter((b) => b.slug).length };
}

if (require.main === module) {
  const r = generateSitemap();
  console.log(`sitemap: wrote ${r.urlCount} URLs to ${r.path}`);
}

module.exports = { generateSitemap };