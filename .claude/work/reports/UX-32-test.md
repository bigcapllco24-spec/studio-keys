# UX-32 branch check · qa-tester · 2 Jan 2027

Branch `preview-ux-32` at fe6d0cb, tested in my own clone `/home/claude/sk-qa-ux32`. I committed and pushed nothing. Local server ports 8781 (branch) and 8782 (main, for comparison). Every Chrome was closed.

## Verdict: NOT READY (1 blocking problem)

The fix works for this morning's bug and for almost every case I tried. One way to lose work is left, and it's in exactly the state this fix creates: a tab with the bar open has autosave switched off. If that tab is closed and the other tab edits the song afterwards, the closed tab's parts are gone. There's no prompt when closing and no copy is kept. The fix is small: keep the asked tab's version as "‹name› (copy)" on close, or give that tab its own recovery slot, or show a beforeunload prompt while the bar is open.

## Problems

1. **HIGH · studio · Closing a tab while "This song was changed in another tab" is showing loses that tab's work once the other tab edits.** (likely `src/daw.js` tabAsk / keepLastSong / storeProj, `src/studio.js` pagehide; owner studio-ux-dev)
   1. Tab A: make a song (drums) and let it save. Tab B: Open song, then pick the same song.
   2. Within a moment, say "add chords" in A and "add a bassline" in B. B shows the bar and its header says "Not saved".
   3. Keep working in B: add a melody, add pads, rename the song to "Close flow B work".
   4. Go to A and turn the drums down.
   5. Close B. No "leave page?" prompt appears (I closed it with beforeunload running: no dialog).
   6. Open a new tab and open the songs list. Only "Close flow" is there, with drums at 76 and Chords. B's Bassline, Melody, Pads and its name appear in no song. The same happens with only step 2 then step 5, as long as A edits before a new tab is opened (CLOSE2: B's Melody was lost).
   - Why: both tabs write the one shared localStorage `project` key, so A's next edit overwrites B's recovery copy. The dev's "tab closed with question open keeps a (copy)" case only works when no other tab edits before a new page loads (I reproduced that too: CLOSE1 kept "(copy)").

## Lower findings (one line each)
- LOW · A reload or close within about 1.5 s of an edit loses that edit if the other tab on the same song changes something in the same fraction of a second. The cause is the same shared `project` key. RELOAD2: A added pads, B added a pluck 0.1 s later, A reloaded at 0.3 s, and the pads are gone with no copy. CLOSE4b: B's Melody was lost the same way. This race was already on main; it's narrow.
- LOW · The note "‹song› was deleted in another tab. Your version here is saved as a new song." with its OK button stays up after Open song… and New song. It then talks about a song that isn't open (see note-2-other-song.png), and it covers the top nav (Sounds/Effects/Sing/Sound Lab) until OK is pressed.
- LOW · Any save in another tab refreshes an open songs list, and a half-armed "Confirm delete" goes back to "Delete". In DEL1c my second click only re-armed the button and nothing was deleted, with no message. This is a known limit in the dev's report; it happens on any other-tab save, not only while the bar is open.
- LOW · After a quiet reload (or Load it) Undo says "Nothing to undo", so a tab loses Undo for its own earlier, already-saved edits. This is a known limit in the dev's report.
- LOW · Keep mine as a copy from three tabs gives several songs all called "Race (copy)"; numbering them "(copy 2)" would help.
- NOTE · check.sh took 264 s, over the 3-minute target. The AI-18 check was running on the same machine at the same time, so it's probably load; I'll re-time it alone at the next upkeep.

## What I checked (numbers)

**1. check.sh:** CHECK OK, SMOKE OK 95 checks, no FAIL, 264 s. This includes the 4 new two-tab smoke lines.

**2. This morning's two-tab sequence** (tab A makes "Two tabs" with Drums and Bassline, tab B opens it):

| Step | Stored afterwards | Tab A shows | Tab B shows | On main this morning |
|---|---|---|---|---|
| A adds Chords | D, B, C (rev 2) | D, B, C | D, B, C (quiet reload) | stored D, B, C |
| B adds Melody | D, B, C, M (rev 3) | all 4 | all 4 | A's Chords gone |
| A turns drums down | drums 76, all 4 (rev 4) | same | same | B's Melody gone |
| A reloads and reopens | unchanged | all 4, drums 76 | same | no Melody |
| B sets 126 BPM | 126, drums 76, all 4 (rev 5) | 126, all 4 | same | A's Chords and fader gone |
| B reloads and reopens | unchanged | same | 126, all 4, drums 76 | D, B, M, 126, drums 90 |

No bar appeared because neither tab had unsaved edits when the other saved. Both headers said "Saved 10:10 AM". No page errors.

**3. Trying to lose work**
- **Both tabs edit 0.2 s apart:** A's save wins, B gets the bar and "Not saved". In B, Save returns false with "First choose: Load it, or Keep mine as a copy.", and New song and Open song are blocked with the same toast. A saved again while B was asking, and B still asked. Keep mine as a copy: "Race" keeps A's parts, "Race (copy)" keeps B's, and B moves to the copy. Tab C (idle) quietly followed every save.
- **Three tabs:** two tabs edit at once, one is asked, and Load it gives the newest version. All three edit within 0.16 s: A saves, B and C are both asked, and both Keep mine: 4 songs, every part present.
- **Sleeping tab** (CDP freeze): frozen with no edits while A saved twice, then on waking it reloaded quietly with both of A's parts. Edited, then frozen before its autosave while A saved, then on waking it was asked and A's version was never overwritten.
- **Closing a tab with the bar open:** kept as "(copy)" if a new tab opens next (CLOSE1); lost if the other tab edits first (problem 1).
- **Delete in one tab:**
  - B edited 0.2 s earlier: B's version saved as a new song with the Melody, note shown.
  - B idle: "stays open here… saved again only if you change it", nothing written. After B's edit it saved under a new id.
  - B had the bar open: saved as a new song at once.
  - The deleted id never came back from B. A's own detached song re-saves under its old id only after A changes it (as before).
- **Save a copy:** the copy is independent of the original and edits don't cross. Save a copy from the asked tab works like Keep mine and clears the bar.
- **Rename:** the idle tab picks up the new name, in the name field too. Both rename at once: the second is asked, and Keep mine gives "Night drive B (copy)".
- **Voice note:** sing.wav imported in A; idle B reloads with the audio buffer loaded (4.6 s). A adds a 2nd voice note while B adds chords: B asked, Load it shows both voice notes, both buffers ok.
- **Reload within a second:** A reloads 0.3 s after an edit while B is idle: the edit is saved into the same song and B shows it. The two-tab variant is the low finding above.
- **Non-edits** (play, open the editor, change theme, open the songs list) don't cause a question: B reloaded quietly while still playing, and the editor stayed open.
- **Songs saved before revisions existed** (no rev/tab): they open, save as rev 1, and the conflict check works on them.

**4. One tab alone, branch against main** (same script on both):

| | branch | main |
|---|---|---|
| first autosave (edit to stored and "Saved") | 1613 ms | 1581-1646 ms |
| next autosave | 1553 ms | 1551-1582 ms |
| 5 tempo edits 0.4 s apart | one save, last value | same |

- Header sequence: Saving… → Saved h:mm; New song → "New song"; delete the open song → "Not saved" plus the same toast; Save after delete puts it back. All identical on both.
- Toasts: identical on both (Saved “Solo”, Saved “Solo (copy)”, Opened “Solo”, delete toast, reload toast "New song. “Solo” is saved…").
- Bar: none ever appeared with one tab.
- Reload 0.2 s, 1 s and 3 s after an edit: the edit is in the same song, no extra copy, same song count (same on main).
- Undo: removes the added part and the undone state is what gets stored (same on main).

**Look:** the bar at 1366, 390 and 360 px in Emerald, Velvet and Sapphire. It uses theme colours (Emerald: panel rgb(15,32,25), signal left border) with no hard-coded colours, no horizontal scroll (scrollWidth = viewport), and buttons 24 px tall. On phones it spans the width over the title and nav. The header tooltip explains the choice. Matte, nothing ugly. One pre-existing thing: at 390 px the "Not saved" header is far below the fold (y = 1634), so on a phone the bar is the only visible sign.

Not tested: a quiet reload arriving in the middle of a note drag in the idle tab.

## Files
- Scripts: `/home/claude/qa/ux-32/js/` (t1-seq, t2-race, t3-sleep-close-del, t4-misc, t5-close, t6-single, t7-look, t8-old, t9-noedit; lib.mjs, server.mjs)
- Log: `/home/claude/qa/ux-32/session.log`, check output `/home/claude/qa/ux-32/check.log`
- Screenshots: `/home/claude/qa/ux-32/shots/`
  - The bar in themes and sizes: bar-1366-emerald.png, bar-1366-velvet.png, bar-1366-sapphire.png, bar-390-*.png, bar-360-*.png
  - Problem 1: close3-B-bar-with-work.png
  - Note that stays up: note-2-other-song.png, note-390-emerald.png
  - Two-tab sequence: t1-*.png
  - Conflict and Keep mine: s1-bar-B.png, s1-after-keep.png
  - Delete cases: del1b-B.png, delete2-B-detached.png
  - Quiet reload while playing: noedit-B-after-quiet-reload.png
