'use strict';

/** Match article body inside `.article-prose` whether or not link-hub blocks follow. */
const PROSE_REGEX =
  /<div class="article-prose(?: [^"]*)?">\s*([\s\S]*?)\s*<\/div>\s*\n\s*(?=<nav class="link-hub"|<aside class="eeat-sources"|<!-- CTA Block -->|<section class="[^"]*\bblog-inline-cta\b)/;

const INTERNAL_LINK_IN_PROSE_RE = /href="\/blog\/([^/"]+)\//g;

function countInternalLinksInProse(proseHtml) {
  let n = 0;
  const re = new RegExp(INTERNAL_LINK_IN_PROSE_RE.source, 'g');
  while (re.exec(proseHtml)) n += 1;
  return n;
}

module.exports = {
  PROSE_REGEX,
  INTERNAL_LINK_IN_PROSE_RE,
  countInternalLinksInProse,
};