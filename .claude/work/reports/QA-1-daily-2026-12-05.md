# QA-1 daily session · 5 Dec 2026 · main @ c4e031f (product d18ef74, unchanged since 22 Nov)
(Lead's condensed copy of the tester's final message; its harness blocked report.md. Bugs: QA-1-daily-2026-12-05-bugs.json. No ideas, per brief.)

Verdict: main healthy. check.sh CHECK OK in 2:28 on a fresh machine (93 PASS, 0 FAIL; 91 smoke checks). 0 page errors.

Bugs (2 medium, filed qa-2026-12-05-1/-2):
1 → UX-22: unplugging a MIDI keyboard leaves held notes ringing and sustain latched (Warm Pad -19 dB RMS 10 s after unplug; later computer-key notes ring on; replug doesn't clear). Same on preview-ux-15. src/midi.js refreshInputs/onPrimaryChange, src/play.js active/setSustain.
2 → UX-23: a slow fader/knob move = one Undo step every ~120 ms (15-21 Undos per move: track slider, Mixer fader + EQ dial, controller fader, learned hardware fader); 7 moves fill the 120-step history and push out a chord edit. src/edit.js undoNote 120 ms grouping; handlers in daw.js, mixer.js, controller.js, midi.js.

Checked: Song view by mouse (Bodzin Full track 96 bars: drag/resize/Alt-drag copy/delete/rename/split/Make unique/pattern A/B/loop brace) 13 changes, Undo back matched every snapshot, Redo forward exact, save/new/open identical incl. view. Controller replica (pads, knob drag + reset, octave, A-row 18 notes, transport, hot-plug KeyLab 61 while playing, CC74 auto-map with soft takeover). Hardware MIDI Start/MMC throws on main (LOOP.layers undefined) — fixed on preview-ux-15, not filed. Song-mode export: MP3 39 s render for 31 s song, 33.48 s file, peak -0.54 dBFS, 0 clipped, -7.8 LUFS; MIDI honours pattern B; zip loop-only and stems sum high (known SE-11). 15-min heavy session (~1,100 edits): autosave median 14 ms worst 63 ms, 59 fps median / 48 min, heap flat 73 MB, 0 console errors; tab closed 0.3 s after edit kept it 5/6 (miss not reproduced). Keyboard only: focus rings everywhere, Escape closes Open songs + section menu, Shift+F10 menu.

Low (not filed): Open songs dialog doesn't trap focus; Escape doesn't close FX panel or note editor; ⋯ section button hidden on desktop (only right-click/Shift+F10); controller knobs/pads not focusable or labelled, mixer dials labelled only Low/Mid/High; W zooms to fit instead of playing C#4 with the song area focused; replica keeps the old controller layout after unplug; split/rename numbering not in song order (Drop 4 before Drop 3); undoing a section delete doesn't restore its loop brace; Song-mode MP3 status stuck on "bar 1 of 16"; 120-step undo cap fills in ~2 min of busy editing; playback writes cyc:-1 into note data.
Not testable: real MIDI hardware, real unplug timing, speech, live AI, listening by ear.
Tester files: /home/claude/qa/2026-12-05/ (check.log, session.log, s4.out, js/, shots/, downloads/).
