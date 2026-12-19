# UX-25 fix 1 report (studio-ux-dev, 19 Dec 2026) — preview-ux-25 @ d3f340b
CHECK OK, SMOKE OK, 93 checks (new: "two deletes close together keep the second Undo working"), 2:46.
1. Undo is a small list of pending deletes, each with its own 8 s timer; toast only touched while its own span is in #toast; plain toast() clears .act.
2. Another toast during the window: delete stays pending; toastIdle() brings the Undo toast back if ≥1.5 s left; else final and clean.
3. Two quick deletes: "Deleted “B” (and “A”) [Undo]"; Undo B → "“B” is back · Deleted “A” [Undo]" until A's timer ends.
4. Dialog Tab trap (Keep ↔ Delete); after delete focus on Undo ("Undo: bring back “X”"); then next sound's × / search box; after Undo the restored sound's ×.
5. fallbackInstId: track role first (drums/hats/perc → kit, bass → bass, chords → chords, melody/voice → melody); only role-less/free tracks use the one-shot flag.
6. Track menu shows "Missing → Sub Bass"; tooltip and Mixer keep "(was …)".
Files: src/store.js, src/daw.js (1 line), tests/smoke.mjs, index.html; src/core.js 1 line outside its area (toast() clears .act and calls toastIdle) — lead accepted as a small cross-cutting change.
Left: focus not returned to Undo after a plain toast replaces it; Ctrl+Z doesn't undo a delete; dialog buttons 24 px tall on phones.
