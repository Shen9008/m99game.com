'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

/** Exact-match keyword bolding in body copy (not UI labels). */
const KEYWORD_STRONG = [
  'm99 game',
  'm99game login',
  'm99 casino slots',
  'm99 slots',
  'm99 live casino',
  'm99 online casino',
  'play m99',
  'm99 bonus',
  'm99 login',
  'm99game',
  'm99 casino',
  'm99 promo',
];

const FILES = [
  'index.html',
  'm99-slots.html',
  'm99-live-casino.html',
  'm99-bonuses.html',
  'm99-player-guide.html',
  'responsible-gaming.html',
];

function stripInMain(html) {
  const start = html.indexOf('<main');
  const end = html.indexOf('</main>', start);
  if (start < 0 || end < 0) return html;
  let main = html.slice(start, end + 7);
  for (const kw of KEYWORD_STRONG) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<strong>\\s*(${escaped})\\s*</strong>`, 'gi');
    main = main.replace(re, '$1');
    const reEm = new RegExp(`<strong>\\s*(<em>)?\\s*(${escaped})\\s*(</em>)?\\s*</strong>`, 'gi');
    main = main.replace(reEm, '$2');
  }
  return html.slice(0, start) + main + html.slice(end + 7);
}

let changed = 0;
for (const rel of FILES) {
  const file = path.join(ROOT, rel);
  const before = fs.readFileSync(file, 'utf8');
  const after = stripInMain(before);
  if (after !== before) {
    fs.writeFileSync(file, after, 'utf8');
    changed += 1;
  }
}
console.log(`strip-prose-keyword-bold: updated ${changed} files`);