---
name: ship-page
description: Finish a page or feature, run all checks, review against the rules, and commit. Use only when the user asks to ship or finish a page.
disable-model-invocation: true
---

# Ship page

Finish the current page or feature safely.

## Steps
1. Run `/design-review` on the change. Stop and report if there are any Must fix items.
2. Run `npm run typecheck`, `npm test`, `npm run lint`, `npm run build`. Stop and report real output if anything fails. Never claim success otherwise.
3. Confirm the route exists in `src/main.tsx`, the sidebar entry (if any) is guarded by a permission, and `README.md` or `AGENTS.md` are updated if structure or rules changed.
4. Check `git status`. Make sure `dist/`, `node_modules/` and any `.env*` files are not staged.
5. Show the user a short summary of what changed and ask for permission to commit. Wait for a yes. Do not commit without it, every time.
6. Commit with a single line imperative message, no body. Do not add a Co-Authored-By line or any Claude attribution. Do not push unless the user asks.

## Output
What shipped, which checks passed, the commit hash, and anything deferred.
