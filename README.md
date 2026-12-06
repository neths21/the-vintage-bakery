# The Vintage Bakery — ERP (Phase 1: Dashboard + Inventory)

React + Vite + TypeScript + Tailwind v4. Frontend only, running on a localStorage-backed mock API.

```
npm install
npm run dev        # http://localhost:5173
npm test · npm run typecheck · npm run build
```

## Structure
- `src/services/api.ts` — `ApiClient` contract. `mockAdapter.ts` implements it; `index.ts` selects the adapter (`VITE_API_MODE=rest` is reserved for a real backend).
- `src/services/stock.ts` — pure stock logic (status, FEFO batch consumption, derived alerts), unit-tested.
- `src/lib/permissions.ts` — role → permission map (Owner, Store, Kitchen, Sales, Viewer). Drives nav, route guards and cost visibility. A real backend must enforce the same map.
- `src/features/*` — screens. `src/components/ui` — brand primitives. Brand tokens live in `src/index.css`.

## Swapping in a real backend
Implement `ApiClient` with `fetch` calls and export it from `src/services/index.ts`. No screen code changes.

Demo data can be reset by clearing `vb-erp-db-v1` in localStorage.
