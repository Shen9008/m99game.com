/**
 * Apex canonicalization + block indexing on *.pages.dev previews.
 * Cloudflare Pages ignores hostname rules in _redirects for www/http.
 */
const APEX = 'm99game.com';
const PREVIEW_HOST = /\.pages\.dev$/i;

export async function onRequest(context) {
  const request = context.request;
  const url = new URL(request.url);
  const hostHeader = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  const host = hostHeader || url.hostname.toLowerCase();

  if (url.protocol === 'http:' && host === APEX) {
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }

  if (host === `www.${APEX}`) {
    url.hostname = APEX;
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }

  const response = await context.next();
  return applyPreviewRobots(host, response);
}

function applyPreviewRobots(host, response) {
  if (!PREVIEW_HOST.test(host)) return response;
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}