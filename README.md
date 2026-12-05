# Anytime Invoice — Marketing Website (transition-period static site)

Plain static HTML/CSS site (no build step, no framework, no CMS) serving as
the interim public marketing site while the full headless-CMS build
(Strapi + Next.js) described in ADR-0020 is implemented.

- Brand tokens (colors, type, spacing) copied from the
  [Anytime Invoice Design System](https://claude.ai/design) — see
  `assets/styles.css` header comment.
- Logo/favicon assets copied from the same design system snapshot.
- Copy is grounded in shipped product features only (see the invoicing
  repo's `docs/PRD.md` Phase 1–4 tables) — nothing marketed here is
  unbuilt or unavailable to a signed-up user.

## Pages

- `index.html` — home
- `features.html` — feature tour
- `pricing.html` — Free vs Pro
- `about.html` — mission / audience

## Deploy

Static site packaged in an `nginx:1.27-alpine` container (`Dockerfile`) and
deployed to Google Cloud Run (`australia-southeast1`), fronted by the
Cloudflare Worker proxy in `infra/cloudflare/web-proxy` (matching the
`anytime-invoice` app architecture):

- **Non-prod (`dev` branch)**: `.github/workflows/deploy-non-prod.yml` deploys
  `anytime-invoice-website-preview` in GCP project `anytime-invoice-nonprod`,
  fronted at `https://website-preview.anytimeinvoice.com`.
- **Prod (`master` / semver tag, human-dispatched)**: `.github/workflows/deploy-prod.yml`
  deploys `anytime-invoice-website` in GCP project `anytime-invoice`, fronted
  at `https://anytimeinvoice.com.au` (with `www.anytimeinvoice.com.au`,
  `anytimeinvoice.com`, and `www.anytimeinvoice.com` 301-redirecting to it).

Worker unit tests:

```bash
node --test infra/cloudflare/web-proxy/src/index.test.mjs
```

## Retiring this site

Per ADR-0020 (anytime-invoice repo) D2, this coexists with the invoicing
app's in-app landing page (F48) during a transition period. Once the full
CMS-based site (see `docs/grooming/2026-07-24-marketing-site.md` in the
anytime-invoice repo) ships, this repo should be retired/redirected.
