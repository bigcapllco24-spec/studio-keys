# UX-24 fix 2 (studio-ux-dev) · 6 Dec 2026 · preview-ux-24 head f4d278b · check.sh CHECK OK (99 smoke)
1. Last paste remembered as pitch/beat/length; "still there" compared by value (edHas, 1e-6), so it survives Undo/Redo.
2. Safety net: if every pasted note would land on an identical note in the open part+pattern, the paste steps right after (one copy-length at a time, up to twice the loop length; then fix-1 rule: grow once or "No room").
Smoke: A → B Ctrl+V, Ctrl+Z, Ctrl+Shift+Z, Ctrl+V → {nA:18, redone:18, n:36, stacked:0}.
Before → after: A → B paste/Undo/Redo/paste: 19 stacked → 0 stacked, second copy at 16-31 (8 bars, 1 Undo, same as Ctrl+V twice). After undoing a later edit: 19 stacked → 0. Ctrl+X/Ctrl+Z/Ctrl+V: 3 stacked → right after (3-4.5). All fix-1 cases unchanged.
Left: partial overlaps (only some pasted notes duplicate) still paste in place, like main's Ctrl+C/Ctrl+V; dropping single duplicates would quietly lose repeating chord notes. Files: src/daw.js +9/-5, tests/smoke.mjs +10.
