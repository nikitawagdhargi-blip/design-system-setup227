# AI Resume Builder — Premium (Project 3)

Local SPA implementing the KodNest Premium layout and requested features (skeleton + functional behaviors).

Quick start

1. Open `index.html` in a browser (for full route behavior use a simple static server like `npx serve` or `python -m http.server`).

2. Routes implemented (exact paths):
- `/` — Home
- `/builder` — Builder
- `/preview` — Preview
- `/proof` — Proof
- `/rb/01-problem` ... `/rb/08-ship` and `/rb/proof` — RB step rail

Notes
- All resume data is persisted in `localStorage` under the key `resumeBuilderData`.
- Template choice persisted in `resumeTemplate`, color in `resumeColor`.
- ATS scoring updates live.
- Export buttons: Print (uses browser print) and copy resume as text.

Verification steps
1. Open `/builder`, fill fields; refresh — inputs should persist.
2. Check live preview updates as you type.
3. Switch templates/colors — preview layout updates; refresh persists choice.
4. Check ATS score on `/preview` updates live with edits.
5. Use "Copy Resume as Text" to verify clipboard content.
6. On RB pages upload an artifact file — it will be stored to localStorage under `rb_step_X_artifact`.
