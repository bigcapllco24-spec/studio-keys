# UX-32 re-check after fix 1 · qa-tester · 2 Jan 2027

Branch `preview-ux-32` at c9c8be9, tested in my clone `/home/claude/sk-qa-ux32` (clean: `git status` was empty after the check). I committed and pushed nothing. I used a local server on port 8791 and a fresh Chrome profile for each case, and closed every Chrome.

## Verdict: READY

I found no way to lose work. My blocking problem 1 is fixed in both versions, long and short, whether the asked tab is hidden, closed, crashed or reloaded. Three of the four LOW findings are fixed. The one still open (Undo after a quiet reload) is a limit the dev listed, and so is the Save a copy naming. One tab on its own behaves as it did before.

## Problems
None blocking.

## Lower findings (one line each)
- LOW · Still open (dev listed it as left): after a quiet reload from the other tab's save, Undo says "Nothing to undo" (L4: B's Chords can't be undone after A's save reloaded B).
- LOW · Still open (dev listed it as left): the **Save a copy** button doesn't number its copies. After Keep mine gave "Race (copy)" and "Race (copy 2)", two Save a copy presses gave two more songs called "Race (copy)", so the list had three songs with that name.
- NOTE · Deleting the song from the asked tab (the bar is open in B, B deletes it in its songs list after two clicks) also deletes the other tab's newer version, which B never loaded. Nothing is stored afterwards. Both versions stay open, "Not saved", and come back if the user changes them. This is the same delete rule as before, and the user confirmed the delete. I'm noting it only because the bar says "changed in another tab" at that moment.
- NOTE · The changed behaviour works as the dev described. In a single window, switching away from a tab with the bar open turns that tab into "‹name› (copy)" at once. On return a note explains it and hides 12 s later. The user can no longer look at the other tab first and then choose Load it. The original song is still there, so nothing is lost.

## What I checked (numbers)

**1. check.sh:** CHECK OK, SMOKE OK 97 checks, 99 PASS lines, no FAIL. It took 167 s, under the 3-minute target (last run 264 s under load). The load average was 0.20 at the start and 1.32 at the end, and nothing else was running.

**2. Problem 1 and the LOW findings**

| Case | Stored afterwards | Result |
|---|---|---|
| P1 long, one window: B asked, adds Melody, Pads, renames to "Close flow B work"; A comes to front, turns drums down; B closed; A adds a pluck; new tab | "Close flow" rev5: Drums 76, Chords, String Pluck · "Close flow B work (copy)" rev1: Drums 90, Bassline, Melody, Warm Pad | fixed (the copy was written the moment B was hidden, with the note shown) |
| P1 long, two windows (B pinned visible, bar still open at close; beforeunload ran, no dialog) | same two songs, the copy written at pagehide | fixed |
| P1 short, one window and two windows: B asked, closed at once, A edits twice, new tab | "Close flow" with A's edits · "Close flow (copy)": Drums, Bassline | fixed in both |
| LOW race RELOAD2: A adds pads, B a pluck 0.1 s later, A reloads at 0.3 s | "Race reload" rev3 with Warm Pad; B then asked with its pluck (kept on Keep mine or hide) | fixed |
| LOW race CLOSE4b: B adds melody, closed at 0.4 s, A adds a pluck, new tab | "Race close": pluck · "Race close (copy)": Melody | fixed |
| LOW "deleted in another tab" note | gone after Open song ("" ), after New song (""), and 12 s after it's seen (gone at 14.5 s) | fixed |
| LOW Confirm delete vs. another tab's save | still "Confirm delete" with focus after B saved; second click deleted it | fixed |
| LOW Undo after quiet reload | "Nothing to undo" | still open (listed as left) |
| LOW three tabs Keep mine (B and C asked, as separate windows) | "Race", "Race (copy)" with Bassline, "Race (copy 2)" with Melody | fixed (Save a copy button not numbered) |

**3. Trying to lose work with the new code**
- **Crash, no bar** (CR1): one tab, chords added, crashed 0.5 s later before the autosave. The new tab puts it into the same song (rev2 with Chords, no copy), with the toast "“Crash solo” is saved".
- **Crash while another tab follows** (CR1b): A crashes with a pending bassline. B is idle and sees nothing until a page loads. Then the new tab writes it into the same song (rev3), and B reloads quietly with the Bassline.
- **Crash with the bar open** (CR2, pinned and one-window): B is asked, adds a Melody and imports a voice note, then crashes. A turns the drums down, then **two tabs open at the same moment**. Result: exactly 1 "Crash flow (copy)" with Bassline, Melody and the voice note, whose 4.6 s buffer loads when the copy is opened. The toast appears in only one of the two tabs, and "Crash flow" keeps A's drums at 76. The crashed tab's slot was cleared.
- **Crash, two tabs at once, no bar** (CR3): pads land once in the same song (rev2), one toast, no copy.
- **Hidden and crashed in the same instant** (X1): the copy is still recovered at the next load ("Hide crash (copy)" with Bassline and Melody).
- **Reloading the asked tab 3 times** (X2): 1 copy, a toast only after the first reload, and afterwards the 2 slots of the live tabs only.
- **Switching back and forth with the bar open** (SW1): in a single window, 3 rounds of A edits and B returns give 1 copy and 0 piles. B then edits its copy (rev2) and switches again: no new copy. As two windows (SW2), A edits 3 times while B's bar stays open: B is still asked with no extra songs, and Keep mine gives 1 copy.
- **Voice note in the asked tab:** an imported sing.wav (VO1, then B switches away) goes into "Voice ask (copy)", and the 4.6 s buffer plays in a new tab. Keep mine (VO2) keeps it, and it's still there after a reload. A **recorded voice take** in the asked tab (X3, fake mic) gives "Voice note 1" (7.7 s) in the copy after Keep mine. With the tab switched away mid-take, the copy is made at hide and the take lands in the copy when it ends (rev2, buffer ok).
- **Delete in one tab while the other is asked** (DL1): B has the bar open with Bassline and Melody, and A deletes the song. B saves its version as a new song (with a note), and its later edits save there (rev2 with Pads). A keeps its Chords version open, detached and "Not saved". Other delete cases (DL2, DL3) behaved as the delete rule says (see NOTE).
- No page errors in any run.

**4. One tab only**
- Autosave: first edit 1563 ms, next 1538 ms (last time: 1613 / 1553 ms; main 1551-1646 ms). 5 tempo edits 0.4 s apart give one save with the last value.
- Header and toasts: Saving… → Saved; Save gives Saved “Solo”; Save a copy gives “Solo (copy)”; Open gives Opened “Solo”; New song gives "New song"; deleting the open song gives "Not saved" and the delete toast; Save after that puts it back. The bar never appeared.
- Undo removes the added Chords and the undone state is what gets stored.
- Reload 0.2 s, 1 s and 3 s after an edit: the Melody is in the same song each time (1, 2, 3 Melodies), with the same song count and no new copies. Each reload shows the one usual toast ("New song. “Solo” is saved…", same as main) and nothing extra.
- localStorage: 3 `project*` keys before (shared `project`, `projectBase`, this tab's slot), and 3 after 10 reloads. Total size went from 34.9 KB to 0.8 KB, because the new empty song is small. There were 7 keys with 5 tabs open, still 7 right after closing 4 of them, and back to 3 after the next page load. It doesn't grow beyond one slot per open tab plus the closed tabs since the last page load.

## Files
- Scripts: `/home/claude/qa/ux-32-re/js/` (t1-p1, t2-crash, t3-switch, t4-single, t5-lows, t6-newsong, t7-extra; lib.mjs, server.mjs)
- Log: `/home/claude/qa/ux-32-re/session.log`; check output: `/home/claude/qa/ux-32-re/check.log`
- Screenshots: `/home/claude/qa/ux-32-re/shots/`
  - p1-long-onewin-B-bar.png, p1-long-twowin-B-bar.png: B's work with the bar open
  - sw1-B-note.png: the note after switching back ("…your version is saved as “Switch (copy)”")
  - cr2-pinned-C.png, cr2-pinned-D.png: two tabs opened after the crash; only one shows the recovery toast
  - p1-long-*-copy-open.png, vo1-B-voice-bar.png, dl1-B-after-delete.png, l2-note.png, l2-after-open.png, l3-list.png, sw1-B-bar.png
