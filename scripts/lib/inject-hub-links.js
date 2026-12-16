'use strict';

const { CORE_HUB_LINKS } = require('./site-link-map.js');

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isInsideAnchor(textBeforeMatch) {
  const lastOpen = Math.max(textBeforeMatch.lastIndexOf('<a '), textBeforeMatch.lastIndexOf('<a>'));
  const lastClose = textBeforeMatch.lastIndexOf('</a>');
  if (lastOpen === -1) return false;
  return lastClose === -1 || lastOpen > lastClose;
}

function isInsideHeading(textBeforeMatch) {
  const tags = ['<h1', '<h2', '<h3', '<h4', '<h5', '<h6'];
  const closeTags = ['</h1>', '</h2>', '</h3>', '</h4>', '</h5>', '</h6>'];
  const lastOpen = Math.max(...tags.map((t) => textBeforeMatch.lastIndexOf(t)));
  const lastClose = Math.max(...closeTags.map((t) => textBeforeMatch.lastIndexOf(t)));
  if (lastOpen === -1) return false;
  return lastClose === -1 || lastOpen > lastClose;
}

/**
 * Link phrases in HTML to core hub pages (not blog slugs).
 */
function injectHubLinks(html, opts = {}) {
  const maxLinks = opts.maxLinks ?? 4;
  if (!html || typeof html !== 'string') return html;

  const entries = [];
  for (const row of CORE_HUB_LINKS) {
    for (const phrase of row.phrases) {
      if (phrase.split(/\s+/).length < 2 && phrase.length < 8) continue;
      entries.push({ phrase, href: row.href });
    }
  }
  entries.sort((a, b) => b.phrase.length - a.phrase.length);

  const usedHref = new Set();
  let total = 0;
  let result = html;

  for (const { phrase, href } of entries) {
    if (total >= maxLinks) break;
    if (usedHref.has(href)) continue;

    const re = new RegExp(escapeRegex(phrase), 'gi');
    let matched = false;
    result = result.replace(re, (match, offset, full) => {
      if (matched || total >= maxLinks) return match;
      const before = full.substring(0, offset);
      if (isInsideAnchor(before) || isInsideHeading(before)) return match;
      matched = true;
      total++;
      usedHref.add(href);
      return `<a href="${href}">${match}</a>`;
    });
  }

  return result;
}

module.exports = { injectHubLinks };