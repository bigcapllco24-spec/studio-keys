# QA-1 daily session · 28 Nov 2026 · main @ 09caf93 (product d18ef74, unchanged since 22 Nov)
(Lead's condensed copy of the tester's final message; its harness blocked report.md. Bugs: QA-1-daily-2026-11-28-bugs.json; idea: QA-1-daily-2026-11-28-ideas.json.)

Verdict: main healthy. check.sh CHECK OK, 91 checks, 0 page errors, 186 s on a fresh machine (6 s over the 3-min target; QA-2 trims should fix).
Covered this time: genres by artist (Pendulum dnb 174, Netsky liquid 172, Fred again.. garage 134, Metro Boomin trap 142, Nujabes lo-fi 88, lofi 80, Black Coffee afro 120, Disclosure garage 132, Kendrick boom bap 92, Central Cee drill 142): tempo/kit/genre kept on every "another one" (overlap 63-96%, SE-8 territory), 0 clipped. Full tracks trap 72 bars 2:02, dnb 144 bars 3:19. MIDI recording (8/8 on grid, sustain, velocity, overdub, Song-mode switch toast). Imports (MIDI 2 tracks 1 undo; voice memo to bassline 6 notes; to chords 6). Mixer view (fader undo exact, EQ dial, solo). Songs list (rename, copy independent, delete with confirm). Sound Lab (extract 1.2-1.4 s each, resynth, "Mine" menu). Phone 390/360 no sideways scroll; Keys alone works. Core flow no regressions (sung bass 9 notes, save/reopen identical, MP3 21 s, zip 24.8 s).

Bugs (2 medium, filed qa-2026-11-28-1/-2 → AI-15):
1 "make it half time" turns dnb/trap into Dubstep at 140 (STYLE_WORDS maker.js:8 maps half time to dubstep; resolveVibe accepts it).
2 "make the hats faster" always gives 8th hats (maker.js:145 hatsKind fallback), so hats usually get slower and trap rolls go.

Low (not filed): drill reply says snare on 2 and 4 (groove.js:264); Basic doesn't know "add hat rolls" (singular hat), "make the 808 slide", "make it darker", "vinyl crackle", "dustier", "amen break", "put the piano on <Lab sound>"; "add a log drum" on afro house remakes the groove (AI-9 territory); suggestion chips always offer Böhmer/Bodzin drums and "Sing the bassline" even when a bassline exists; Songs list fills with identical "Untitled song" rows; Mixer view has no sends/FX/pan/meters (UX-16); drums+808 loop ~4 dB under the sum (limiter; SE-12/master chain); 14 undo steps for 12 recorded notes (known); pitch bend not recorded.
Idea: imported loops follow the song tempo (warp) — duplicate of request qa-2026-11-17-tempo-match, not filed again.
Not testable: live AI, real speech, Spotify, real MIDI hardware, real phone, listening by ear.
Tester files: /home/claude/qa/2026-11-28/ (session.log, check.log, *.out, js/, shots/).
