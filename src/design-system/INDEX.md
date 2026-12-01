# Design system

Pages compose molecules and primitives. Molecules import only primitives; primitives have no curriculum, simulation or product state. Use props for variants; `className` is for layout only.

- `primitives/Button`: primary, secondary, ghost, danger, tab, icon, equation. Shared control height and radius.
- `primitives/Select`: same control height and radius as Button.
- `primitives/CodeEditor`: multiline editing, line numbers, Tab indentation, Ctrl/Cmd+Enter.
- `primitives/Dialog`: native focus-trapped dialog, Escape, return focus, named close control.
- `primitives/MathText`: Computer Modern/KaTeX, local fonts, trust disabled.
- `molecules/Equation`: tappable math with In words, Origin, Reference.
- `molecules/MissionDoor`: calendar navigation card with explicit play/preview state.
- `molecules/SleighWorkshop`: generated workshop art and physically placed collectible fittings.

Eight color roles live only in `tokens.css`. Everywhere else uses semantic roles. Maple Mono is self-hosted. `npm run lint` checks import direction, raw colors, primitive use and shared control sizing.
