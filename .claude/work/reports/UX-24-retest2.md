# UX-24 re-check 2 (qa-tester) · 6 Dec 2026 · preview-ux-24 f4d278b · NOT READY
check.sh CHECK OK 2:14 (99 smoke). Fix 2 works: Redo/undo-later-edit then Ctrl+V → 0 stacked. All t1-t5 checks as before.
1 (medium): after pasting A into B, change or delete ONE note, Ctrl+V again → lands on top: 56 → 112 notes, 55 hidden duplicates (delete case 55 → 111). Cut/Undo/paste: safety net steps past full matches then pastes at 8-9.75 with 5 hidden duplicates. On main a second Ctrl+V goes after the range, never on top. Suggested: leave out pasted notes that exactly match an existing note (pitch + beat).
2 (low, by design): safety net can skip a matching bar (Ctrl+C bar 1 ×3 Ctrl+V → 8-11.75, 12-15.75, 16-19.75, doubles to 8 bars).
Files /home/claude/qa/ux24/ (check3.log, t7_fix2.mjs, shots/t7-*.png).
