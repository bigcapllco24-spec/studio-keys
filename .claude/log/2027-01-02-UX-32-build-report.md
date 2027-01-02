# UX-32 build report (studio-ux-dev, 2 Jan 2027): same song open in two tabs

Branch `preview-ux-32` pushed, head fe6d0cb (WIP 143b69f, 7c30cf5), from main c267917. `bash .claude/tools/check.sh`: CHECK OK (SMOKE OK 95).

## What changed
- **Every save checks before it writes.** Each stored song has a revision number and the id of the tab that saved it (old songs load/save normally, start at rev 1). Check + write in one IndexedDB transaction. A save is refused when another tab saved the song since this tab last loaded/saved it (same content goes through).
- **Other tabs find out at once.** Saves and deletes announced via BroadcastChannel, `storage` event as fallback (repeats ignored, nothing leaves the browser). A tab coming back into view re-checks. Works on file:// in headless Chrome.
- **A tab with no edits reloads quietly** (music keeps playing, position kept, open editor stays; header shows the other tab's save time).
- **Edits on both sides:** bar that stays until answered: "This song was changed in another tab." with **Load it** / **Keep mine as a copy**. While open: autosave off, header "Not saved"; Save / New song / Open song give "First choose: Load it, or Keep mine as a copy."; the assistant's Save reply gives the reason (SAVE_FAIL set). Theme variables only (checked Emerald, Velvet 1400 px, Sapphire 390 px).
- **Deleted in another tab:** bar says so. No edits → existing "detached" behaviour (header "Not saved", nothing written back, a later change saves as a new song). Unsaved edits → saved as a new song at once. The deleted song never returns under its old id.
- **Page-load safety net (`keepLastSong`).** localStorage `project` gets a partner `projectBase` (which saved version the edits started from). On load: if the writing tab is still open (`navigator.locks`), left alone; if the song was saved/deleted elsewhere since, the edits are kept as "‹name› (copy)" or a new song with a toast, never overwriting; otherwise as today.
- **One tab alone as before:** first autosave at 1526 ms, no bar, no extra toast; edit + reload within 0.4 s keeps the edit in the same song; old `project` without `projectBase` goes into the songs list as today.

## Files (vs main)
- `src/daw.js` +112: new block at the end (TAB, tabPut, tabSwap, storeProj, bar actions, message and tabCheck code); hooks in autoSaveNamed, saveNamed (one line), loadNamed, newSong, delete handler; keepLastSong rewritten.
- `src/studio.js` 2 lines (saveProject timer and pagehide call storeProj()).
- `src/body.html` 1 line (#tabBar). `src/head.html` 4 lines .tabbar CSS after .toast.
- `tests/smoke.mjs` +22: 4 checks with a second page (quiet reload; second save refused + bar; Load it; Keep mine as a copy leaves both songs).
- index.html rebuilt.

## Tester's sequence
| Step | Before (main) | After |
|---|---|---|
| A adds Chords | stored D, B, C; B shows no Chords | stored D, B, C (rev 2); B reloads quietly, shows Chords |
| B adds Melody | D, B, M: A's Chords gone | D, B, C, M (rev 3); both show all 4 |
| A drums −3 dB | D 76, B, C: B's Melody gone | D 76, B, C, M (rev 4) |
| A reloads | C, no Melody | all 4, drums 76 |
| B 126 BPM | 126, drums 90, M, no Chords | 126, drums 76, all 4 (rev 5); A follows |
| B reloads | D, B, M, 126, drums 90 | all 4, 126, drums 76 |
No page errors.

## Other scenarios
- Both edit within 0.3 s: B asked, "Not saved", manual Save false; stored is A's. Load it → B has A's. Keep mine as a copy → original keeps A's, "(copy)" has B's; B now in the copy.
- Delete while other tab has no edits: nothing written back after 2 s; after a change, new id. With unsaved edits: new song at once.
- B playing while A adds chords: playback kept running, picked up the chords.
- Tab closed with question open, new tab opened: "(copy)" keeps the closed tab's Melody, original keeps the other's Chords.

Screenshots/scripts: scratchpad shots/bar-*.png, twotab.mjs, conflict.mjs, single.mjs, before.txt, after.txt.

## Shared lines with waiting branches
- UX-18: one daw.js conflict in saveNamed: keep UX-18's empty-song line, then `try{ if(!await tabPut(key,rec,quiet)) return false; … SAVE_FAIL=''; …`.
- UX-29: two daw.js conflicts: (1) saveNamed: `try{ if(!await tabPut(key,rec,quiet)) return false; SAVE_FAIL=''; }`; `if(tabBusy()) return;` at the start of loadNamed and newSong; `tabOpened(key,r);` before undoReset() in loadNamed. (2) delete handler: keep UX-29's line, add `tabForget(k);` after IDB.del. **Important:** UX-29's songWaitRun / songWaitRestore write with plain IDB.put after a savedAt check, skipping the revision check: whoever merges second must route them through tabSwap and skip when another tab saved a newer revision. UX-29's store.js onabort fix is copied into tabSwap.
- smoke.mjs: keep both blocks; index.html: rebuild.

## Limits
- Undo history resets when a tab reloads the other's version (as when opening a song).
- Without navigator.locks (very old browsers) a tab opened within ~1 s of an edit elsewhere may get a needless question; no work lost.
- While the question is open the Songs list refreshes on other-tab saves, cancelling a half-armed "Confirm delete".
