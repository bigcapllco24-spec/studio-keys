# UX-25 re-check after fix 1 · preview-ux-25 @ d3f340b · qa-tester · 19 Dec 2026

## Verdict: READY

Bug 1 (the medium one) is fixed. I ran the exact steps from my first check. Undo on the second toast works at 9 s, the click no longer goes through to the page behind, and the first sound stays deleted. Lows 2 to 6 are fixed too. The original flow still behaves exactly as before, with the same numbers. Ordinary toasts across the app still show and fade normally after the one-line change in `core.js`. check.sh passes. No page errors in any run.

## Problems

No new bugs. Three small things are left. None of them blocks the release:

1. **LOW, known (in the dev's "Left"): keyboard focus is lost when another toast covers the Undo toast.**
   1. With the keyboard, delete a sound. Focus moves to Undo.
   2. Some other toast appears, for example "Saved".
   3. Focus drops to `<body>`. When the Undo toast comes back about 3.2 s later, it is clickable again, but focus doesn't return to it.

   Mouse and touch users are fine.
2. **LOW, by design: a toast that arrives late can still end the Undo window with no notice.**
   1. Delete a sound.
   2. Trigger another toast at about 5.5 s.
   3. The delete becomes final at 8 s while "Saved" is still showing. The Undo toast doesn't come back, because less than 1.5 s is left.

   This matches the dev's design and is rare.
3. **LOW, known (from the first check): two older items are still open.** Ctrl+Z doesn't undo a sound delete, and the dialog buttons on the phone are still 57×24 and 49×24 px.

Test harness note (my harness, not the app): my harness sometimes wiped localStorage on a page reload. It clears storage on a fresh start, and on `file://` that check sometimes ran again on a reload. In one run, T2b's sounds disappeared after a reload. With the clear turned off they survived 3 runs out of 3, and the app never clears localStorage itself. I fixed it in the retest copy of `h.mjs`.

## What I checked (numbers)

**check.sh:** CHECK OK, SMOKE OK, 93 checks, including the new line "two deletes close together keep the second Undo working". It took 2 min 35 s, under the 3-minute budget. No page errors.

**Bug 1, exact steps.** I clicked × on A, clicked × on B 4 s later, then clicked Undo with the mouse at 9 s:
- At 9 s the toast reads "Deleted “QA B” [Undo]": `show:true, act:true, pointer-events:auto`.
- After the click, B is back in the rack and in INST, and its IndexedDB sample is back (44,100 samples).
- A stays deleted, and its IndexedDB entry stays gone.
- No "Connect a controller first" message appeared, so the click didn't reach the Learn button behind the toast.

Variants:
- **Deletes 7 s apart:** B keeps its full 8 s. Undo at B+7.3 s still works (in the first check this window was about 1 s).
- **B left alone:** at 8.6 s the toast still offers B, with 3.4 s left. At 12.6 s both sounds are gone and the toast is hidden.
- **The original t2 script (T2f), run again:** at 9 s `act:true, pe:auto`, and Undo brings back "QA fourth".

**Low 3, another toast during the window:**
- **"Saved" at 1 s:** the toast switches to "Saved", non-clickable (`act:false, pe:none`). At 4.7 s the Undo toast is back and clickable, and Undo restores the sound.
- **Real app toast, picking Electric Piano on the keys at 0.8 s:** same result. The Undo toast is back at 4.5 s, and Undo works.
- **"Saved" at 5.5 s:** the delete is final at 8 s, and nothing comes back by 12 s. This is item 2 above.

**Low 5, two quick deletes 0.7 s apart:**
- The toast reads "Deleted “QA D” (and “QA C”) [Undo]".
- Undo #1 restores D, and the toast becomes "“QA D” is back · Deleted “QA C” [Undo]".
- Undo #2 restores C.
- If I undo only D, C becomes final at 8.4 s and the toast hides.

**Low 2, keyboard path:**
- **Used sound:**
  - The dialog opens with focus on Keep.
  - Tab ×5 and Shift+Tab ×3 keep focus on Keep and Delete; it never leaves the dialog.
  - Enter on Delete moves focus to the Undo button ("Undo: bring back “QA used lead”").
  - Enter on Undo brings the sound back on the track, and focus returns to that sound's ×.
- **Unused sound:** Enter on × moves focus to Undo, and Enter restores the sound.
- **Undo toast left to expire:** focus goes to the next sound's ×.
- Escape still keeps the sound.
- Melody stem:

  | State | Sound | Peak | RMS | Clipped | Silent |
  |---|---|---|---|---|---|
  | While missing | Melodic Pluck | −6.04 dBFS | −24.98 | 0 | 0 % |
  | After Undo | QA used lead | −7.19 | −20.34 | 0 | 0 % |

**Low 4, one-shot Lab hit on a Melody track** (notes 65, 72, 68, 77…):
- The dialog now says "…will switch to Melodic Pluck" (before the fix it said "Melodic House Kit").
- Melody stem after the delete: Melodic Pluck, peak −6.04 / RMS −24.98, 0 % silent. In t4 it was −5.63 / −24.9.
- The fallback follows the notes. Autocorrelation on single notes gave:

  | Note | Measured | Expected |
  |---|---|---|
  | 60 | 261 Hz | 262 Hz |
  | 65 | 350 Hz | 349 Hz |
  | 72 | 525 Hz | 523 Hz |

- Fallback by role for a lost one-shot: drums → Melodic House Kit, bass → Sub Bass, chords → Deep Pad, melody and voice → Melodic Pluck, no role → kit (as designed).

**Low 6, short label:**
- **Desktop:** "Missing → Melodic Pluck" (147 px of text in a 206 px menu) fits, and so does "Missing → Sub Bass". The tooltip and the Mixer keep "(was …)".
- **Phone 390 px:** "Missing → Sub Bass" is 120 px of text in a 197 px menu and fits, with no sideways scroll.

**Ordinary toasts (the `core.js` change):**

| Toast | Shown at 0.25 s | Hidden by 3.6–3.9 s | Clickable |
|---|---|---|---|
| Save button: "Saved “Retest song”" | yes | yes | no |
| Keys pick: "Electric Piano loaded on the keys" | yes | yes | no |
| Pads pick: "909 House Kit loaded on the pads" | yes | yes | no |
| Duplicate track: "Duplicated “Drums”" | yes | yes | no |

- After any of these fade, no Undo toast reappears when nothing is pending.
- Two `toast()` calls 2 s apart: the second still shows 2 s later and is hidden at 3.5 s.
- Export MP3 from the real button: "Downloaded Toast song 122bpm.mp3 (1 min 3 s, 1.4 MB)" in 23 s. This flow uses the export status line, not a toast; that part of the code didn't change.

**Regression, original steps** (Lab bass made from the IO Bodzin MP3, on the Bassline). Bass stem numbers:

| State | Sound | Peak (dBFS) | RMS | First check (peak / RMS) |
|---|---|---|---|---|
| Built-in sound | Sub Bass | −1.65 | −9.76 | same |
| On the Lab bass | Lab bass | −4.06 | −12.55 | −4.06 / −12.36 |
| After Delete | Missing → Sub Bass | −2.08 | −10.11 | −1.97 / −10.05 |

- The dialog text, Keep and focus on Keep are unchanged.
- After Delete, live play scheduled 5 bass notes in 2.5 s.
- Full mix after Delete: peak −0.61, RMS −6.64, 0 clipped.
- The Mixer shows "Missing → Sub Bass (was Bass · IO Bodzin 124bpm)".
- After a reload, the numbers and the label are identical.
- Picking Reese Bass gives −3.1 / −10.54 and survives a reload.

**Regression, unused sounds (T2, second run):**
- **Synth:** Undo puts it back in the same rack position and it plays (−14.65 dBFS).
- **Sampler:** Undo writes back 6,832 samples to IndexedDB. Both sounds are there after a reload.
- **Toast left to expire:** both sounds are gone, the sampler is gone from IndexedDB, and they stay gone after a reload.
- **Sounds on the pads and keys:** they switch to Acoustic Kit and Grand Piano, and Undo puts them back.

**Regression, used sampler with Undo then reload (T4):**

| Step | Sound | Peak | RMS |
|---|---|---|---|
| On the Lab sound | QA used bass | −1.68 | −10.48 |
| Deleted | Sub Bass | −1.66 | −9.75 |
| After Undo, and again after a reload | QA used bass | −1.68 | −10.48 |

**Regression, exports with a missing sound** ("Sunrise edit"):
- **MP3:** 7.87 s, peak −0.71, RMS −8.03, 0 clipped, 0 % silent.
- **Zip from the real button,** stems read back from the WAVs:

  | Stem | Peak | RMS | Silent |
  |---|---|---|---|
  | Melody | −5.19 | −25.77 | 0 % |
  | Drums | −0.52 | −6.60 | 0 % |
  | Mix | −0.58 | −6.75 | 0 % |

  - 0 clipped in all three.
  - song.json keeps the Lab id.
- **MIDI:** Melody has 24 notes, with program 81 (Melodic Pluck) on channel 1.
- **Dialog with 3 saved songs:** Escape, a backdrop click and Enter on Keep all keep the sound. Shift+Tab to Delete, then Enter, deletes it and puts focus on Undo.

**Phone 390×844:**
- The dialog card is 350 px wide and fits.
- Tapping Delete works.
- The toast's Undo button is 51×24 at (306, 781).

**No change elsewhere:**
- The songs list opens.
- Lab Extract → Add as sampler lands on the keys.
- Keys and pads picks work.
- Known older bug, already filed: a new Lab sound doesn't appear in the track menus until the tracks redraw (`inMenu:false`).

## Files
- Scripts: /home/claude/qa/ux-25/retest/js/
  - New: t6-fix.mjs, t7-tail.mjs, t8-pitch.mjs, t9-reload.mjs
  - Re-runs: t1 to t4
  - Outputs: t*.out
- Log: /home/claude/qa/ux-25/retest/session.log
- check.sh output: /home/claude/qa/ux-25/retest/check.log
- Zip and MP3: /home/claude/qa/ux-25/retest/downloads/t3/, /home/claude/qa/ux-25/retest/downloads/t7/
- Screenshots (/home/claude/qa/ux-25/retest/shots/):
  - Bug 1: t6-01-bug1-at-9s.png, t6-02-bug1-after-undo.png
  - Low 3: t6-03-low3-plain-toast.png, t6-04-low3-undo-back.png
  - Low 5: t6-05-low5-two-pending.png, t6-06-low5-after-first-undo.png
  - Low 2: t6-07-low2-dialog-focus.png, t6-08-low2-undo-focused.png
  - Lows 4 and 6: t6-09-low4-6-tracks.png, t7p-01-phone-label.png
  - Toasts: t6-10-toast-save.png, t7-02-toast-duplicate.png, t7-01-export-mp3.png
  - Regression: t1-*, t3-*, t4-*, t4p-*
  - t2-02-fail.png is from the harness run that wiped storage (not an app bug)
