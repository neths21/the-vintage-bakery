# CLAUDE.md

@AGENTS.md

## Claude Code specifics
- Before building or restyling a screen, run `/design-references`. After, run `/design-review`. To finish a page, run `/ship-page`.
- Use the `@ui-critic` subagent for an independent review of UI changes, and `@reference-researcher` to gather brand or UI references.
- Brand source of truth: the Instagram screenshots of @thevintagebakery.india, summarised in the "Brand" section of `.claude/skills/design-references/SKILL.md`.
- Never start a dev server on a port that is already in use. Check first, and tell the user which port the app is on.
- Ask the user's permission before every commit. Never add Co-Authored-By or Claude attribution to commits or PRs.
- Commit messages are one line only, no body.
