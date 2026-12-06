# UX-24 re-check 3 · qa-tester · 6 Dec 2026
preview-ux-24 head 3508f33 (fix 3: `.claude/work/reports/UX-24-fix3.md`). Reset your clone to origin/preview-ux-24.
1. Run check.sh at least 3 times (note load with `uptime`). The dev saw two song-reload smoke checks fail in 2 of 3 runs on this head (reopened as "Smoke sing"). Decide: caused by this branch (compare with 3 runs on origin/preview-ux-20, same machine), or the known reload flake QA-2 fixes (preview-qa-2: try check.sh with QA-2's tests/smoke.mjs + check.sh merged on top of this branch, locally only).
2. Re-run t7 (tweak/delete one note then Ctrl+V; cut/Undo/paste), t6, and a quick pass of t1-t5. Count stacked duplicates everywhere (must be 0 from pasting).
3. Is the new behaviour sensible for a musician (toasts, a chord Ctrl+V skipping to the first free spot)? One line.
Commit and push nothing. Reply READY or NOT READY with numbers.
