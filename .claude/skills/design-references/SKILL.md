---
name: design-references
description: Gather and apply visual references and brand rules before designing or restyling a screen in The Vintage Bakery ERP. Use at the start of any new page or visual change.
---

# Design references

Run this before designing anything. The goal is to design from real references and the brand, not from habit.

## Steps
1. Read `AGENTS.md` (hard rules) and `src/index.css` (tokens) and `src/components/ui/index.tsx` (primitives).
2. State the screen's job in one line: who uses it, what they decide, what they do next.
3. Pick 2 to 3 references. Prefer, in order: the brand Instagram look (below), existing screens in this repo, then a well known ERP or admin pattern for the same job (inventory table, order detail, dashboard). For outside references, delegate to the `@reference-researcher` subagent.
4. Write a short brief: layout, hierarchy, key components to reuse, states (loading, empty, error), and the roles that see it.
5. Only then write code.

## Brand
- Palette: cream background, peach and sand surfaces, deep chocolate text, red velvet accent for alerts and primary emphasis, fern green for success, amber for warnings.
- Type: Abril Fatface for headings, Pacifico for the wordmark, Inter for UI text, tracked small caps for eyebrow labels.
- Feel: warm, premium, editorial. Thin rules, rounded cards, generous spacing, kraft cup and dessert photography when imagery is used.
- Voice: "Good people. Good bakes. Great things ahead."
- Audience: B2B buyers (cafes, restaurants) and bakery staff. Dense data screens must still feel on brand.

## Output
A brief of under 150 words plus the list of tokens and components to reuse. No new colours, fonts or one-off components unless the brief justifies it.
