# Advent of Robotics

A rugged Christmas robotics calendar. Day 1 is a playable Python control lab; doors 2–25 are explicit mission previews, not finished simulators. The revised roadmap caps the planned scope at two hours using scaffolding, rotates robots, standardizes the Ackermann rover, introduces safety early, and avoids assuming nonexistent general humanoid world-model checkpoints.

## Run

Node 24+ (the account store uses built-in SQLite).

```sh
npm ci
npm run build
npm start
```

`PORT` defaults to 3000. The production server serves the compiled app and pinned, self-hosted Pyodide runtime. Guest play needs no account, GPU or cloud execution. GitHub sign-in uses the server’s SQLite store. Maple Mono and Computer Modern math fonts are self-hosted.

## GitHub accounts

Register an OAuth App at https://github.com/settings/applications/new. Set its callback to `PUBLIC_URL/auth/github/callback`, copy `.env.example` to `.env.local`, and fill in `PUBLIC_URL`, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Restart `npm start` after changing configuration. Without credentials the GitHub button is disabled; guest play still works.

Hosted callback: `https://advent-of-robotics--yiy4ph87.preview.devinapps.com/auth/github/callback`.

The server uses authorization-code OAuth with state and PKCE, requests public identity only, and stores no GitHub access token. A 30-day HTTP-only session identifies each account; HTTPS uses secure `__Host-` cookies. Parts, best scores and the draft are stored in `.data/accounts.sqlite` (or `DATABASE_PATH`). Keep that directory on persistent storage and back it up; this Devin App currently lives on its managing session’s VM. Guest work merges on sign-in; failed sync is cached per account, never copied into a different account. JSON mutation routes require an exact same-origin request.

Doors release at 00:00 UTC, December 1–25, 2026. Earn both parts to advance, with completed doors remaining replayable. Only Day 1 currently has a simulator; other released doors remain explicit previews.

## Day 1 mechanics

Implement `step(obs, dt)` in restricted Python 3.12; return torque clipped to ±6 N·m. Observations: `angle`, `velocity`, `target`, `time`, in radians and seconds. Globals persist per run, reset between runs. Arithmetic, conditionals, loops, helper functions and common numeric functions work. Imports, arbitrary attributes, introspection and I/O are rejected before execution.

Physics is a deterministic one-hinge model integrated at 120 Hz using semi-implicit Euler, **not MuJoCo**. Targets 30°, 90°, 45° each last three seconds. Pass: settle to ±1° and velocity <0.07 rad/s within 1.5s, hold 0.25s, no stop hits. Part 2 adds unknown load, Coulomb/stiction friction and ~17 ms encoder delay, graded across five hidden load seeds. Score penalizes settling time, integrated squared torque, total torque variation and collisions. Santa's Intern Bot is fixed PD, not a live LLM. Earned sleigh parts and best scores are kept locally for guests and synced to GitHub accounts when signed in.

## Isolation and limitations

Python executes in a dedicated worker within an opaque-origin `allow-scripts`-only sandboxed frame, not the app origin or a server. Frame CSP only permits our static runtime; Python AST validation allows a small controller language. Physics remains outside Python. The main thread validates finite outputs, caps torque and terminates on a per-call watchdog. Stop kills the worker/frame. Production adds CSP, MIME-sniffing protection, restrictive permissions, and only serves compiled/runtime files. Replays download local JSON; there is no upload or MCP endpoint.

This is **not anti-cheat infrastructure**. Browser physics, scores and parts can be modified in developer tools. There is no global leaderboard or hidden-seed verifier. Pathological allocation can still exhaust the browser process. Before competitive arbitrary-code submissions, add isolated resource-limited server jobs, authenticated ownership, request/size/rate limits, signed challenge versions, independent hidden-seed grading, and abuse monitoring. Python AST filtering alone is not a security boundary.

The web manifest and icons support home-screen shortcuts. No service worker is registered because Devin's proxy does not support them.

## Design and curriculum

Read `AGENTS.md` and `src/design-system/INDEX.md` before UI changes. Pages compose molecules and primitives; semantic roles live in `src/design-system/tokens.css`. Controls share one height/radius, equations open sourced explanations, and pointer text selection is rounded per line. Every door lives in `src/curriculum/doors/day-NN.ts`; the manifest defines ordering and live state.

## Checks

```sh
npm run build
npm run lint
npm test
```

Lint runs @interfere/landmines (recommended) and Outtrue (base), alongside the project’s semantic CSS/control checks. OAuth network tests use MSW; no real credentials are used in tests.

Account checks cover OAuth state/PKCE, session expiry, CSRF, account isolation, durable progress, UTC release and sequential access. Physics checks cover pass/fail behavior, determinism, bounds and non-finite outputs. Browser checks exercise actual Python loading, solving, timeout/Stop and persistence.
