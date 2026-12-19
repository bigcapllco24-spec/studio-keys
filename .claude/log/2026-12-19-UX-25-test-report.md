# UX-25 branch check · preview-ux-25 @ 251d125 · qa-tester · 19 Dec 2026

## Verdict: NOT READY (one medium bug in the new Undo toast; the main fix itself works)

The bug I reported this morning is fixed. Deleting a used Lab sound now asks first. Keep keeps the sound. After Delete, the track plays a built-in sound and is never silent: live, in stems, in the MP3, in the zip and in the MIDI. This still holds after a reload. One new bug in the Undo toast should go back to studio-ux-dev before the owner tries the branch. It is a small fix.

## Problems

1. **MEDIUM · studio: after two deletes close together, the second toast's Undo button stops working, and the click lands on whatever is underneath.**
   1. In Sound Lab › My sounds, have 2 unused Lab sounds (A and B).
   2. Click × on A, then click × on B about 4 s later. The toast shows "Deleted “B” [Undo]".
   3. About 9 s after deleting A (B's 8 s window is still open), click Undo.
   4. Result: B is not restored and is gone for good. The click goes through the toast to the K4 "Learn" button behind it, which shows "Connect a controller first, then press Learn." (screenshot t2-04).
   - Cause: in `toastUndo` (src/store.js), A's timer `setTimeout(end, ms+250)` removes the `.act` class from the shared `#toast`. B's toast is showing by then, so it gets `pointer-events: none`, and its layout also drops to inline. Measured at 9 s: `show:true, act:false, pointer-events:none`.
   - Suggested fix: in `end()`, only remove `act` while this toast's own span is still in `#toast` (e.g. `if (sp.isConnected)`). Also make plain `toast()` remove `act`.
   - The Undo window for the second delete shrinks to whatever is left of the first one's 8 s. With deletes 7 s apart, it is about 1 s.
2. **LOW · studio: keyboard focus leaves the dialog.** Focus starts on Keep. Tab goes to the page behind (Run MIDI test, Connect MIDI, Your name, Adjust layout…). Only Shift+Tab reaches Delete. After Delete, focus drops to `<body>`, and there is no keyboard path to the toast's Undo. Escape, Enter on Keep, and Shift+Tab then Enter on Delete all work.
3. **LOW · studio: any other toast during the 8 s window removes the Undo button.** The delete is then final. The toast keeps `.act`, so it can be clicked but does nothing. Steps: delete an unused sound, then trigger any toast (e.g. `toast('Saved')`).
4. **LOW · engine/studio: a one-shot Lab hit used on a melody track falls back to a drum kit.** Steps: put a percussive (one-shot) Lab sampler on a Melody track (notes 72, 68, 65, 77…), then delete it. The dialog says it will switch to "Melodic House Kit". The melody notes then trigger random kit pieces (stem peak −6.9 dBFS, not silent, but not musical). `fallbackInstId` puts `g.percussive` ahead of the track role. For a non-drum role, the role's sound (pluck or lead) would sound better.
5. **LOW nit:** two quick deletes: only the last one can be undone. The first is gone with no notice, though Undo does bring back the right sound (the last one).
6. **LOW nit:** the track header select cuts off the new label ("Missing → Sub Bass (was Ba…" on desktop, "(was P…" at 390 px). The full text is in the tooltip.
7. **LOW nit (known, in the dev report):** Ctrl+Z right after a delete undoes the previous song edit (it put the chords back on the earlier sound) and does not bring the Lab sound back.
8. **LOW nit:** on the phone, Delete and Keep are 57×24 and 49×24 px, below a comfortable touch size. They use the same `btn small` style as the other modals.

## What I checked (numbers)

**check.sh:** CHECK OK, SMOKE OK, 92 checks (the new UX-25 line passes), no page errors. It took 2 min 37 s, under the 3-minute budget but close.

**Original steps** (Lab bass made from a real MP3 via Extract → Add as synth, put on the Böhmer Bassline):
- Bassline stem on built-in Sub Bass: peak −1.65 dBFS, RMS −9.75. On the Lab bass: −4.06 / −12.36.
- Dialog: "“Bass · IO Bodzin 124bpm” is used in 1 song (“Lab song”). Delete it? Those tracks will switch to Sub Bass." Focus starts on Keep. The text is clear and names the song and the replacement sound.
- Keep: the sound stays in the rack and in INST, the toast says "Kept …", and focus goes back to the ×.
- Delete: the stem is peak −1.97 dBFS, RMS −10.05, 0 % silent, 0 clipped. That is about 2.3 dB louder than the Lab bass (the dev already noted this).
  - The menu reads "Missing → Sub Bass (was Bass · IO Bodzin 124bpm)", with a dashed outline and a tooltip.
  - The Mixer view shows the same label.
  - Live play scheduled 5 bass notes in 2.5 s.
  - Full mix: peak −0.61, RMS −6.43, 0 clipped.
- After reload: identical numbers and label.
- Picking Reese Bass from the menu clears the missing state (stem −2.48 / −10.4). The track name stays "Bassline", and the choice survives a reload.

**Unused sounds:**
- Synth (real resynth): one click, no dialog, toast with Undo. Mouse-click Undo puts it back in the same rack position and it plays (−14.65 dBFS test note).
- Sampler (real kick extract): × deletes its IndexedDB entry. Undo writes back 6,832 samples. After reload, both sounds are there and play.
- After letting the toast expire (10 s): both are gone from the rack and INST, the sampler is gone from IndexedDB, and they stay gone after reload.

**Sounds on keys or pads:**
- Deleting the pads sound switches the pads to Acoustic Kit; Undo puts it back on the pads.
- The same works for the keys (Grand Piano, then back).
- Neither one asks, which is right because no song uses them.

**Sound used in 3 saved songs, not the open one:**
- Dialog: "used in 3 songs (“Night drive”, “Sunrise edit”…) … switch to Melodic Pluck".
- Escape, a backdrop click and Enter on Keep all keep the sound.
- When I then opened "Sunrise edit", the Melody track read "Missing → Melodic Pluck (was QA shared lead)" and its stem was peak −5.25, RMS −25.3, 0 % silent.

**Undo of a used sound:**
- Before: the Bassline stem on the Lab bass was −1.67 / −10.44.
- Delete: it switches to Sub Bass (−1.64 / −9.75).
- Undo: it is back on the Lab sound with identical numbers and the missing state is cleared. This survives a reload.

**Exports with a missing sound** ("Sunrise edit"):
- MP3: 7.87 s, peak −0.80, RMS −8.04, 0 clipped, 0 % silent.
- Ableton zip, from the real button:
  - Melody stem: −5.25 / −25.31, 0 % silent.
  - Drums stem: −0.76 / −6.60.
  - Mix: −0.64 / −6.76.
  - 0 clipped in all three.
  - song.json keeps the old Lab id, as designed.
- MIDI: Melody, 26 notes, program 81 (Melodic Pluck's GM program) on channel 1.

**Sound from another browser** (unknown custom id): "Missing → Deep Pad (was a sound from another browser)", stem −11.0 / −26.5, not silent.

**Phone 390×844 (touch):**
- The dialog card is 350 px wide at top 306 and fits with no sideways scroll. Delete and Keep are reachable and a tap on Delete works.
- The toast and its Undo fit on screen.
- The missing label shows on the track (select is 199 px wide).

**Nothing else changed:**
- The songs list opens.
- Sound Lab Extract → Add as sampler works (lands on the keys).
- Keys and pads sound picks work (Electric Piano, 909 House Kit, back to Grand Piano and Acoustic Kit).
- The test notes render.
- No page errors in any run.
- One older bug is still there and already filed this morning: a new Lab sound doesn't appear in the track menus until the tracks redraw.

## Files
- Scripts: /home/claude/qa/ux-25/js/ (t1-original, t2-unused, t3-dialog, t4-phone-more, t5-misc)
- Log: /home/claude/qa/ux-25/session.log
- check.sh output: /home/claude/qa/ux-25/check.log
- Zip export: /home/claude/qa/ux-25/downloads/t3/
- Screenshots (/home/claude/qa/ux-25/shots/):
  - t1-01-dialog.png, t1-02-after-keep.png, t1-03-tracks-missing.png, t1-04-mixer.png, t1-05-after-reload.png, t1-06-after-pick.png
  - t2-01-synth-deleted-toast.png, t2-02-pads-sound-deleted.png, t2-03-two-deletes.png, t2-04-second-toast-at-9s.png (bug 1)
  - t3-01-dialog-3-songs.png, t3-02-saved-song-missing.png
  - t4p-01-phone-dialog.png, t4p-02-phone-toast.png, t4p-03-phone-tracks-missing.png
  - t4-01-oneshot-missing.png, t4-02-songs-list.png, t4-03-rack-after.png
