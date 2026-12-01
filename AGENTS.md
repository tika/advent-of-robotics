# Advent of Robotics

- Read `src/design-system/INDEX.md` before UI edits. Pages → molecules → primitives; no upward imports or product logic in primitives.
- Raw colors only in `src/design-system/tokens.css`; use semantic roles. Maple Mono for code and mono labels. Math and figure labels use Computer Modern.
- Buttons and single-line controls share `--control-height` and `--control-radius`. Variants are props; `className` may only change layout. The multiline editor is the deliberate height exception.
- Introduce only the physical problem and constraints; no controller recipe, solution hints or named solution in the starter.
- Lint includes @interfere/landmines recommended and Outtrue base; fix findings rather than bypassing rules.
- Accounts use GitHub OAuth; D1 on Cloudflare (`alchemy.run.ts`, `npm run deploy`), node:sqlite locally. Keep `.data` and `.env.local` private and uncommitted.
- Curriculum is `src/curriculum/doors/day-NN.ts`; `manifest.ts` controls order and live/preview state.
- Keep only useful content. No decorative badges, filler buttons, gratuitous 3D, or Devin session links.
- `npm run build`, `npm run lint`, `npm test`. Production: `npm start` (`PORT` defaults 3000). Browser test at 390px and 1280px after UI changes.
- Day 1 uses local deterministic hinge physics and isolated restricted Python. Browser scores are personal, not a secure shared leaderboard.
