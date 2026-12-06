# AGENTS.md — The Vintage Bakery ERP

Rules for AI coding agents (and humans) working in this repo.

## Project
B2B bakery ERP frontend. React 19 + Vite + TypeScript + Tailwind v4. Phase 1 = Dashboard + Inventory, running on a localStorage mock API. Brand reference: Instagram @thevintagebakery.india (cream/chocolate, red-velvet accent).

## Commands
- `npm run dev` — dev server
- `npm run typecheck` — must pass
- `npm test` — Vitest, must pass
- `npm run lint` — oxlint, no new errors
- `npm run build` — must pass before finishing a task

Run typecheck, tests and lint after every change. Report failures honestly; don't claim "done" if any fail.

## Architecture rules
1. **Screens never touch storage or `mockAdapter` directly.** All data goes through `src/services` (`api` from `src/services/index.ts`) and the hooks in `src/features/hooks.ts`.
2. **`ApiClient` (`src/services/api.ts`) is the backend contract.** Add new endpoints there first, then implement in `mockAdapter.ts`.
3. **Stock changes only via movements.** Never mutate `onHand` outside `applyMovement`. Consume batches FEFO using `consumeFefo`.
4. **Business logic is pure and tested.** Put calculations in `src/services/stock.ts` (or similar) with unit tests, not inside components.
5. **Alerts are derived**, not stored (`deriveAlerts`).
6. **Mutations use `useWrite`**, which invalidates the query cache.

## Roles & permissions
- Single source of truth: `src/lib/permissions.ts`.
- Gate nav items, routes (`RequirePermission`) and buttons/columns with `can(...)`. Never check role names in components.
- Cost, margin and supplier-price data requires `cost:view`. Hide it from Kitchen, Sales and Viewer.
- A real backend must enforce the same map; client checks are UX only.
- New feature → add a permission, assign it to roles, then guard it.

## UI & brand
- Use tokens from `src/index.css` (`bg-cream`, `text-choc`, `text-velvet`, `font-display`, …). No hard-coded hex in components except chart series.
- Reuse primitives in `src/components/ui`; extend them instead of one-off styling.
- Fonts are self-hosted via Fontsource (no CDN): Abril Fatface (`font-display`, single weight, so no faux bold), Pacifico (`font-script`), Oswald (`font-cond`), Inter Variable (body).
- Headings: `font-display`; eyebrow labels: `.eyebrow`; logo wordmark: `font-script`.
- Currency in INR via `inr()`; dates via `day()` (`src/lib/format.ts`).
- Accessibility: labelled inputs, `role="alert"` for errors, `aria-label` on icon buttons, Escape closes modals, keep contrast on cream/brown.
- Every list needs loading, empty and error handling. Charts need a text alternative (`aria-label`).
- Responsive down to 375px.

## Code style
- TypeScript strict; no `any`. `erasableSyntaxOnly` is on, so no enums or parameter properties.
- Feature code in `src/features/<module>/`; shared types in `src/types`.
- Keep components small; no unused code or dead comments.
- Prefer editing existing files over adding new ones.

## Data & security
- Demo data only; never add real customer, supplier or staff personal data or secrets.
- No secrets in the repo; configuration via `VITE_*` env vars.
- Seed data uses relative dates so alerts always demo correctly.

## Git
- Don't commit or push unless asked. Never skip hooks.
- Small, focused commits with imperative messages.
- Don't commit `dist/`, `node_modules/`, or `.env*`.

## Scope
Phase 1 is Inventory + Dashboard. Products & Recipes, Production, B2B Orders/Customers, Reports and Staff are later phases. Don't start them without being asked, but keep the service layer and permission model ready for them.
