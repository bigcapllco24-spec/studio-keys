# UX-32 fix 1 report (studio-ux-dev, 2 Jan 2027)
Pushed preview-ux-32 at c9c8be9 (WIP ac55ad9; before: fe6d0cb). check.sh CHECK OK, SMOKE OK 97, 2 m 45 s. Files: src/daw.js (net ~+55), tests/smoke.mjs (+12), index.html rebuilt.

1. Closing the asked tab (HIGH): each tab keeps its own recovery copy in localStorage `project:<tabId>` ({p: song+bpm, b: base with song id, rev, tab, dirty, time, copyOf}); storeProj() writes it every time (still writes shared project/projectBase for one tab); storeBase() updates after a save; a following tab writes only its own copy. keepLastSong() runs under navigator.locks 'sk-recover', recovers every `project:<tab>` whose tab lock `sk-tab-<id>` is gone via tabRecover() (clean → nothing; same → nothing; same tab saved later → nothing; base rev current → same song; another tab saved since → numbered "(copy)"; deleted elsewhere → new song; unfinished Keep mine → finished), then clears it. Legacy shared key recovered only when it predates per-tab copies. On visibilitychange hidden / pagehide with the bar open, tabLeave() runs tabKeepMine(true) at once (also if asked while hidden); on return a note: "“X” was changed in another tab while this tab had changes too, so your version is saved as “X (copy)”." No beforeunload prompt. A page dying mid-save is finished from its own copy next load.
2. LOW race covered by per-tab copies.
3. "Deleted in another tab" note uses the conflict bar, goes away on Open song / New song / Save a copy (tabNoteOff), hides 12 s after seen (timer starts when visible). The question bar never hides itself.
4. Numbered copies: copyName() "(copy)", "(copy 2)", …; name picked and written in one readwrite transaction (tabCopyPut); newSongId() adds a random suffix.
5. Songs list refresh keeps a half-armed "Confirm delete" and its focus.
Also: songRec(key) factored out of saveNamed; loadNamed/newSong/saveCopy call storeProj(); newSong marks the tab clean.

Tests (headless, file://):
- Tester problem 1 long: "Close flow" drums 0.76, chords, melody; "Close flow B work (copy)" drums 0.9, bass, melody (all of B's), written by B's pagehide. Short: "Close flow (copy)" with B's bass.
- B crashed with bar open (Page.crash), A edits, new tab: "Crash flow (copy)" recovered from B's copy, toast.
- LOW race: RELOAD2 → A's chords in same song, B kept as "Race reload (copy)"; CLOSE4b → "Race close (copy)" with melody at next load; CLOSE4c → "Race close2 (copy)".
- Three tabs within 0.12 s: "Race", "Race (copy)", "Race (copy 2)".
- Deleted note gone with Open song; other one gone after 12.8 s. Confirm delete survives a refresh and deletes on second click.
- One tab: first autosave 1563 ms, next 1518 ms, bar never, reload at 0.2/0.4/1/3 s → 1 song with the edit, no copies. No page errors.
- Note looks right at 1400 Emerald, 390 Velvet, 360 Sapphire.
Smoke lines: closing the asked tab keeps its version as a copy even when the other tab edits after; copies numbered with no repeats.

For tester: a tab asked while hidden now keeps a copy at once instead of showing the bar; two-tab scripts must bringToFront() the page expected to show the bar. Switching away with the bar open saves a copy.
Left: Undo resets after quiet reload; the Save a copy button doesn't number; a close/reload within ~1.5 s while the other edits gets its copy at the next page load (never lost). Merge notes for UX-18/UX-29 still apply; UX-29's store.set('project', …) should call storeProj().
