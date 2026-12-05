// Run: node --test infra/cloudflare/web-proxy/src/index.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';

const ORIGIN = 'https://anytime-invoice-website-abc-ts.a.run.app';

async function run(url, { env = { ORIGIN_URL: ORIGIN }, headers = {}, reply } = {}) {
  let seen;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (req) => {
    seen = req;
    return reply ? reply() : new Response('ok');
  };
  try {
    const res = await worker.fetch(new Request(url, { headers }), env);
    return { res, seen };
  } finally {
    globalThis.fetch = realFetch;
  }
}

test('builds target URL on origin, sets forwarded headers and HSTS', async () => {
  const { res, seen } = await run('https://anytimeinvoice.com.au/features.html?x=1');
  assert.equal(seen.url, `${ORIGIN}/features.html?x=1`);
  assert.equal(seen.headers.get('x-forwarded-host'), 'anytimeinvoice.com.au');
  assert.equal(seen.headers.get('x-forwarded-proto'), 'https');
  assert.equal(res.headers.get('strict-transport-security'), 'max-age=63072000');
});

test('protocol-relative path cannot change the origin host', async () => {
  const { seen } = await run('https://anytimeinvoice.com.au//evil.com/x?y=1');
  assert.equal(new URL(seen.url).host, 'anytime-invoice-website-abc-ts.a.run.app');
});

test('redirects non-canonical host to CANONICAL_HOST preserving path and query', async () => {
  const { res, seen } = await run('https://www.anytimeinvoice.com/pricing.html?utm=1', {
    env: { ORIGIN_URL: ORIGIN, CANONICAL_HOST: 'anytimeinvoice.com.au' },
  });
  assert.equal(seen, undefined);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://anytimeinvoice.com.au/pricing.html?utm=1');
  assert.equal(res.headers.get('strict-transport-security'), 'max-age=63072000');
});

test('forwards when request host matches CANONICAL_HOST', async () => {
  const { res, seen } = await run('https://anytimeinvoice.com.au/about.html', {
    env: { ORIGIN_URL: ORIGIN, CANONICAL_HOST: 'anytimeinvoice.com.au' },
  });
  assert.equal(res.status, 200);
  assert.equal(seen.url, `${ORIGIN}/about.html`);
});

test('rewrites same-host Location, leaves foreign and malformed alone', async () => {
  const redirect = (loc) => () => new Response(null, { status: 301, headers: { location: loc } });
  const same = await run('https://anytimeinvoice.com.au/index.html', { reply: redirect(`${ORIGIN}/`) });
  assert.equal(same.res.headers.get('location'), 'https://anytimeinvoice.com.au/');
  const foreign = await run('https://anytimeinvoice.com.au/', { reply: redirect('https://app.anytimeinvoice.com.au/') });
  assert.equal(foreign.res.headers.get('location'), 'https://app.anytimeinvoice.com.au/');
  const bad = await run('https://anytimeinvoice.com.au/', { reply: redirect('http://[bad') });
  assert.equal(bad.res.headers.get('location'), 'http://[bad');
});

test('missing ORIGIN_URL returns 500', async () => {
  const { res } = await run('https://anytimeinvoice.com.au/', { env: {} });
  assert.equal(res.status, 500);
});
