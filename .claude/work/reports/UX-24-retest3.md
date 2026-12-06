# UX-24 re-check 3 (qa-tester) · 6 Dec 2026 · preview-ux-24 3508f33 · NOT READY (test only)
Product fine: 0 stacked duplicates from pasting in every test (t7 tweak 56→112, delete 55→111, cut/Undo/paste, Redo/paste: all 0 stacked; t6, t1-t5 as before; drum quantize stacks = main; toasts OK; save/reopen identical; 0 page errors).
Blocking: the branch's own smoke check "bar 2 of one part pasted into another lands in bar 2" fails at random (2 of 6 runs): it hard-codes the expected set, and fix 3 correctly leaves out a note the generated chords already have (want 4.5:65,… got without 4.5:65). Fix: clear bar 2 of the chords before the paste in tests/smoke.mjs (~line 444).
Not this branch: song-reload smoke failures ("Smoke sing") — preview-ux-24 2/3, preview-ux-20 0/3, ux-24 + QA-2 tests 0/3 (incl. load 3.8); reload step alone at CPU x4 lost the save 1/5 on BOTH ux-24 and ux-20. Known reload timing flake, QA-2 fixes it.
Musician: toasts clear; skipping to the first free spot can surprise (Ctrl+C bar 1, Ctrl+V ×3 → 4-7.5, 8.25-11.75, bar 5 doubling); add "at bar N" to the toast (low).
Logs /home/claude/qa/ux24/runs/.
