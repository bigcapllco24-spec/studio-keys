# UX-24 fix 3 (studio-ux-dev) · 6 Dec 2026 · preview-ux-24 head 3508f33 · last check.sh CHECK OK (100 smoke)
1. A pasted note with the same pitch and start beat as an existing note in the open part+pattern is left out (Ctrl+V and Ctrl+D). Toast counts added notes ("Pasted 2 notes (1 was already there)"); 0 new → "Nothing new to paste here: those notes are already there", no Undo step, no growth. edHas compares pitch + start beat.
2. Step right after when half or more of the pasted notes would duplicate.
Smoke: new A → B, Ctrl+V, Up one note, Ctrl+V → {n1:19, n:38, stacked:0}. Old "copy/paste adds 3": setup only changed to pick a chord whose paste spot is empty (20→23→20).
Before → after: tweak-then-paste 18 stacked → 0 (copy at 16-31, 8 bars); delete-then-paste 18 → 0; cut/Undo/paste 1 → 0 (2 pasted, 1 already there); copy bar 1 ×3 2 → 0 (bars 2-4, 4 bars); paste on itself: 5 added → 0 added, no Undo step.
Watch: two song-reload smoke checks ("reopens from the list intact", "Undo right after opening a song") failed in 2 of 3 check.sh runs at 3508f33 (reopened as "Smoke sing"); last run passed; f4d278b 2/2 passed. Dev thinks timing (600 ms reload, known flaky since 15 Nov; QA-2 hardens it), can't rule out the paste toast.
Left: repeating chords: Ctrl+V/Ctrl+D skip forward to the first spot not already there (chord at 0.5 lands at 12.5).
