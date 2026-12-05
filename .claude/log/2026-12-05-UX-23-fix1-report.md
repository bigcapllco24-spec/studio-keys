# UX-23 fix 1 (studio-ux-dev, 5 Dec 2026) · preview-ux-23 local 65994d4 · patch claude/handover/preview-ux-23.patch (3 commits)
Ctrl/Cmd+Z, Ctrl+Shift+Z, Ctrl/Cmd+Y work while a range slider has focus (text inputs, SELECT, TEXTAREA still skipped). Added Pan shows its slider at "Centre" and stays at centre; ✕ removes it.
Files: src/edit.js +2/-1, src/daw.js 1 line (fxPanel filter), tests/smoke.mjs +6 (1 check), index.html rebuilt. check.sh CHECK OK, SMOKE OK 97, no page errors.
