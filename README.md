# Multi-brand swimming-school frontend

Shared Next.js App Router frontend for Cours de Nat', Les Petits Canards, LadySwim, and ActiveSwim. The current request host selects the shared public site's brand configuration and theme.

## Run locally

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

By default, the API client targets `http://localhost:3000/api/v1`. Override it with `NEXT_PUBLIC_API_URL`. `NEXT_PUBLIC_SEND_BRAND_DOMAIN=true` adds `X-Brand-Domain` from the current browser host for backends configured to require that header; it is disabled by default. `NEXT_PUBLIC_SPORTIGO_URL` optionally configures an external booking link. No credentials or private keys belong in public environment variables.

For local brand previews, use the relevant domain (or configure a local hosts entry) so the browser hostname matches a brand domain. `localhost` uses Cours de Nat' as the default theme.

## Screens

- Public home, active courses, published-page metadata links, and contact/lead submission are shared across the four brands.
- `/sign-in` authenticates against the backend.
- `/back-office` and `/back-office/[section]` provide role-filtered staff views for pages, media metadata, courses, leads, audit logs, staff, customers, and brand settings.
- `/account` reads and updates the signed-in customer's own profile.

Authenticated UI controls are convenience boundaries only; the backend must enforce authorization. The access token is kept in session storage for the current browser session.

## Ordered MVP structure

```text
app/
  layout.tsx                    Shared French document, metadata, global styles
  page.tsx                      Resolve request host and render the public home
  pages/[slug]/page.tsx          Public page metadata detail
  sign-in/page.tsx               Backend login
  account/page.tsx               Signed-in customer's own profile
  back-office/page.tsx           Shared staff overview
  back-office/[section]/page.tsx Shared role-aware management sections
components/
  public-site.tsx                Reusable branded public website and lead form
  back-office.tsx                Shared staff navigation, tables, forms, and role gates
lib/
  brands.ts                      Domain, theme, copy, and navigation configuration
  api.ts                         Typed REST envelope, bearer auth, and API errors
```

This keeps routing thin, puts reusable experiences in shared components, and centralizes brand lookup and HTTP behavior. The MVP's next enterprise hardening steps are to confirm every REST path and payload against the running Express API, add contract-driven integration tests, and move browser-held access tokens to an HttpOnly server-managed session if the backend supports it.

## Backend boundaries

The client uses the `{ data, meta? }` success and `{ error }` error envelopes, sends bearer tokens for authenticated calls, and surfaces network/API failures. API routes assume the REST resource paths reflected in the supported backend features. Adapt resource paths or request payloads in the centralized call sites if the existing Express router uses different names.

The backend stores page title, slug, SEO metadata, status, and media associations, but does not provide rich page bodies or content blocks. The public page detail screen therefore renders only the title and available SEO description. Media metadata can be registered, but this frontend does not upload binaries. Booking, scheduling, and payment APIs are not available; the public site links to the lead form unless an external Sportigo URL is configured.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
