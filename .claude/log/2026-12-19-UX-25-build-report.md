# UX-25 build report (studio-ux-dev, 19 Dec 2026) — preview-ux-25 @ 251d125 (from main 0319692)
CHECK OK, 92 smoke checks (+1 UX-25 line), no page errors.
- Deleting a Lab sound a song uses asks first (Delete / Keep, Keep focused; Escape/backdrop = Keep).
- Unused sound: one click, toast "Deleted … [Undo]" for 8 s; Undo restores it (sampler audio back in IndexedDB, back on keys/pads).
- Missing sound never silent: track plays the built-in default for its role (artist/style sound first, else Sub Bass / Pad / Grand Piano / Acoustic Kit) in live play, preview, stems, MP3, MIDI. Saved song keeps old id until a new sound is picked.
- Track menu: "Missing → Sub Bass (was …)" with dashed outline; deleted names remembered (localStorage customGone, ≤60).
Files: src/store.js +80/−8, src/daw.js 6 lines, src/studio.js 4 lines (trackInst), src/body.html +8 (#sndDelModal), src/head.html +2, tests/smoke.mjs +12. instruments.js unchanged.
Numbers: Bassline stem after deleting its Lab bass: main 100% silent → branch peak −1.47 dBFS, RMS −9.98 (Sub Bass), same after reload; full mix MP3 peak −0.68. Unused sampler Undo: 14,941 samples restored, survives reload.
Merge notes: preview-se-11 renderAudio conflict (keep SE-11 block, use trackInst(tr)); smoke.mjs end-of-block lines with 11 branches (keep both).
Left: assistant.js:57 summary sends instrument undefined for a missing sound (assistant-dev, harmless); looper.js layers on a deleted Lab sound stay silent (not saved with the song); fallback ~2.5 dB louder than the Lab bass; delete not in Ctrl+Z history (toast Undo instead).
