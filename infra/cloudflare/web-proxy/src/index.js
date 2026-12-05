// Cloudflare Worker: public edge for anytime-invoice-website on Google Cloud Run.
//
// Cloud Run only serves requests whose Host is its own *.run.app name in
// australia-southeast1 (domain mapping returns HTTP 501). This Worker terminates
// the public hostnames (Custom Domains), redirects alternate prod domains to
// CANONICAL_HOST when configured, and forwards requests to ORIGIN_URL.

const STATIC_ASSET = /^\/assets\//;

export default {
  async fetch(request, env) {
    let origin;
    try {
      origin = new URL(env.ORIGIN_URL);
    } catch {
      return new Response('web-proxy misconfigured: ORIGIN_URL missing or invalid', { status: 500 });
    }
    const incoming = new URL(request.url);

    if (env.CANONICAL_HOST && incoming.host !== env.CANONICAL_HOST) {
      const canonical = new URL(incoming.toString());
      canonical.protocol = 'https:';
      canonical.host = env.CANONICAL_HOST;
      return Response.redirect(canonical.toString(), 301);
    }

    // Assign parts instead of resolving a relative ref: "//evil.com/x" would change the host.
    const target = new URL(origin);
    target.pathname = incoming.pathname;
    target.search = incoming.search;
    if (target.origin !== origin.origin) return new Response('bad request', { status: 400 });

    const headers = new Headers(request.headers);
    headers.set('x-forwarded-host', incoming.host);
    headers.set('x-forwarded-proto', incoming.protocol.replace(':', ''));

    const init = {
      method: request.method,
      headers,
      body: request.body,
      redirect: 'manual',
    };
    if (STATIC_ASSET.test(incoming.pathname)) {
      init.cf = { cacheEverything: true, cacheTtl: 604800 };
    }

    const response = await fetch(new Request(target, init));

    // Never leak the run.app hostname to browsers via redirects.
    const location = response.headers.get('location');
    if (location) {
      const out = new Response(response.body, response);
      try {
        const loc = new URL(location, origin);
        if (loc.host === origin.host) {
          loc.protocol = incoming.protocol;
          loc.host = incoming.host;
          out.headers.set('location', loc.toString());
        }
      } catch {
        // leave malformed Location untouched
      }
      return out;
    }
    return response;
  },
};
