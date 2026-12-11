# Brief: portfolio-grade upgrade pass (2026-12-04)

## Mission
Journalist is becoming a CV/portfolio statement piece (deployed on Jabril's YON homelab platform,
shown publicly eventually at a real domain). Jabril hasn't touched the app in months. Make it
portfolio-grade: flawless, modern, and demonstrably well-engineered. This is a code-quality + UX
upgrade pass, not a rewrite.

## Ground rules
- You have full autonomy in this repo. PRs into main via `gh pr create`; CI runs on push. Jabril
  merges or asks me to. Do NOT deploy from this repo's workflow without checking with me first —
  current live deploy is via the YON platform (yon repo), not this repo's GH workflow.
- Never touch Clerk keys or .env* files beyond reading frontend/.env.local for local builds.
- Tests: keep passing, extend where you add behavior. Lint/typecheck clean.

## Scope (work in this order)
1. Audit first: run the app, note anything broken/ugly/stale (deps, README claims vs reality —
   README says Civo/K3s prod, reality is YON k3s; fix docs), and produce a findings list.
2. Implement the Quick Wins from todo.md (all of them): word count + reading time, keyboard
   shortcuts (N, Cmd+K, Esc), random entry, pinned entries, export (markdown zip + JSON),
   "On this day", skeleton loaders, dark/light toggle with system preference.
3. Pick 2-3 from "Solid Effort" that best showcase eng skill for a portfolio (suggest: draft
   autosave, writing stats page, entry tagging). Skip Todoist sync for now (needs API planning).
4. Mobile responsiveness + accessibility pass (keyboard nav, aria labels, focus states).
5. Polish: error states, empty states, loading states, consistent shadcn/ui usage.
6. Update README to reflect reality (YON deployment story is actually a selling point: personal
   IDP, GitOps, cert-manager, external-secrets, OTel traces).

## Definition of done
- All quick wins + chosen solid-effort items shipped, tested (unit + manual checklist in PR body),
  typed and linted clean, README truthful, screenshots attached for UI changes.
- Report back a summary + PR links.
