---
name: design-review
description: Review changed UI against the project's hard rules, brand tokens, accessibility and responsive behaviour. Use after building or editing any screen.
---

# Design review

Review the current diff (`git diff` plus untracked files under `src/`). Report findings by severity. Do not fix anything unless asked.

## Hard rules (fail on any)
1. No popups: no modals, dialogs, drawers, popovers or `window.alert/confirm/prompt`. Flows are routed subpages using `SubPage`.
2. List rows open their detail page on click, and the name is a real `Link`. No separate Details, Open or View buttons for navigation.
3. No em dashes, en dashes or `--` in UI text, comments, docs or seed data. `--` is allowed only in CSS custom properties and CLI flags.
4. One font system: no ad hoc `font-family` or font imports in components.

## Checklist
- Tokens: colours and fonts come from `src/index.css`. No hard-coded hex outside chart series.
- Primitives: reuses `src/components/ui` rather than one-off markup.
- States: loading, empty and error handled for every list and page.
- Permissions: routes and actions guarded by `can(...)` and `RequirePermission`. Cost data hidden without `cost:view`.
- Accessibility: labelled inputs, `role="alert"` on errors, `aria-label` on icon buttons, visible focus, text contrast on cream and brown, chart text alternatives.
- Responsive: works at 375, 768 and 1280 px. No horizontal page scroll. Tables scroll inside their card.
- Copy: short, plain, on brand. INR via `inr()`, dates via `day()`.

## Commands to run
`npm run typecheck`, `npm test`, `npm run lint`, `npm run build`. Quote any failure.

## Output
Three lists: Must fix, Should fix, Nice to have. Each item names the file and line and the fix. End with a one line verdict: pass or needs changes. For an independent second opinion, hand the diff to `@ui-critic`.
