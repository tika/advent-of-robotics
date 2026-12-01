# Advent of Robotics

A rugged Christmas robotics calendar. Day 1 is a playable Python control lab; doors 2–25 are explicit mission previews, not finished simulators. The revised roadmap caps the planned scope at two hours using scaffolding, rotates robots, standardizes the Ackermann rover, introduces safety early, and avoids assuming nonexistent general humanoid world-model checkpoints.

## Run

Node 22.12+; Node 24 recommended.

```sh
npm ci
npm run build
npm start
```

`PORT` defaults to 3000. The production server serves the compiled app and pinned, self-hosted Pyodide runtime. No API keys, database, account, GPU or cloud execution required. Maple Mono and Computer Modern math fonts are self-hosted. The server exposes no mutation endpoints.

## Day 1

Implement `step(obs, dt)` in restricted Python 3.12; return torque clipped to ±6 N·m. Observations: `angle`, `velocity`, `target`, `time`, in radians and seconds. Globals persist per run, reset between runs. Arithmetic, conditionals, loops, helper functions and common numeric functions work. Imports, arbitrary attributes, introspection and I/O are rejected before execution.

Physics is a deterministic one-hinge model integrated at 120 Hz using semi-implicit Euler, **not MuJoCo**. Targets 30°, 90°, 45° each last three seconds. Pass: settle to ±1° and velocity <0.07 rad/s within 1.5s, hold 0.25s, no stop hits. Part 2 adds unknown load, Coulomb/stiction friction and ~17 ms encoder delay, varying across five visible seeds. Score penalizes settling time, integrated squared torque, total torque variation and collisions. Santa's Intern Bot is fixed PD, not a live LLM. Scores and stars stay in local storage.

## Isolation and limitations

Python executes in a dedicated worker within an opaque-origin `allow-scripts`-only sandboxed frame, not the app origin or a server. Frame CSP only permits our static runtime; Python AST validation allows a small controller language. Physics remains outside Python. The main thread validates finite outputs, caps torque and terminates on a per-call watchdog. Stop kills the worker/frame. Production adds CSP, MIME-sniffing protection, restrictive permissions, and only serves compiled/runtime files. Replays download local JSON; there is no upload or MCP endpoint.

This is **not anti-cheat infrastructure**. Browser physics, scores and stars can be modified in developer tools. There is no global leaderboard or hidden-seed verifier. Pathological allocation can still exhaust the browser process. Before competitive arbitrary-code submissions, add isolated resource-limited server jobs, authenticated ownership, request/size/rate limits, signed challenge versions, independent hidden-seed grading, and abuse monitoring. Python AST filtering alone is not a security boundary.

The web manifest and icons support home-screen shortcuts. No service worker is registered because Devin's proxy does not support them.

## Design and curriculum

Read `AGENTS.md` and `src/design-system/INDEX.md` before UI changes. Pages compose molecules and primitives; semantic roles live in `src/design-system/tokens.css`. Controls share one height/radius, equations open sourced explanations, and pointer text selection is rounded per line. Every door lives in `src/curriculum/doors/day-NN.ts`; the manifest defines ordering and live state.

## Checks

```sh
npm run build
npm run lint
npm test
```

Physics checks cover pass/fail behavior, determinism, bounds and non-finite outputs. Browser checks exercise actual Python loading, solving, timeout/Stop and persistence.
