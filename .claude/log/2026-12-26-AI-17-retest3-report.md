# AI-17 re-check 3 after fix 3 · qa-tester · preview-ai-17 @ e4ef932 · 26 Dec 2026

Verdict: NOT READY. One HIGH problem: part of problem 2 is still there.

Fix 3 fixes both things it set out to fix:
- **Genre switch:** all of my old t12/t13/t16 repros now match main (27/27). The 10 one-part comments that use a style word change only the part they name.
- **Played drums:** your played take is kept, and asking for a beat now adds "Drums 2" next to it. The wordings that ask to replace the drums are refused, and the tempo stays put.

What's left: when a genre or artist request contains the word "tune" ("make it a techno tune"), it still goes to a part and loses the tempo. With the AI it is worse than main, because the AI's correct style change gets thrown away.

## Problems
1. HIGH · assistant · A genre request with "tune" in it still goes to a part and keeps the old tempo. "tune" is a melody word to the app, and with the AI the branch now does worse than main.
   Steps: new song → "drums like ben bohmer" → "add some chords" → "make it a techno tune".
   - **Branch:** adds "Melody (new track) on Analog Lead". Tempo stays at 122 and the style doesn't change.
   - **Main:** Techno style at 130, and it also adds the Melody track.
   - **Mocked AI** (real request path, fetch stub), AI sends {style:techno}:
     - Branch: the AI's action is dropped and the offline Melody track is added instead. 122 BPM, reply "Done: Melody (new track) on Analog Lead…".
     - Main: 130 BPM, no new track, reply "Techno at 130."
   - **Other wordings:**
     - "turn this into a dnb tune" after a bassline: branch 122 with a new Melody, offline and AI. Main: 174 offline, and 174 with dnb drums and no new track through the AI.
     - "make it a proper house tune" after a melody: branch adds Melody 2 at 122. Main: 124.
     - "make this a garage tune" after chords: branch adds Melody at 122 offline. Through the AI ({style:ukg}+{add_chords ukg}) it adds "Chords 2" at 122 and replies "Chords 2 on Drawbar Organ in F minor." Main: 132 (UK garage) both ways.
   - Fine: "make it a techno track", "make it a techno song with that groove" and "i want a trap tune" match main.
   - Where it came from: the AI-9 head build does the same, so this is the leftover of problem 2, not something fix 3 caused.
   - Likely files:
     - src/maker.js: `genreSaid` returns null whenever a non-drum role word is present, and ROLE_WORDS melody includes `tune`.
     - src/actions.js: `onePart` / words-first replaces the AI's style action with the offline result.
   - Suggestion: "tune", "track", "song" or "banger" right after a genre or artist means the song, not a melody.
   - Screenshot: /home/claude/qa/2026-12-26-ai17r3/shots/t20-01-techno-tune-ai-melody-added.png (readout "122 BPM · 3 TRACKS").

## Checked (numbers)
- **check.sh alone:**
  - Run 1 (12:39): CHECK FAILED, 2 of 129 smoke fails, 4:26. Both fails are the reload test ("opening the app starts a new empty song…" and "Undo right after opening a song…"): the reopened record was still named "Smoke sing", not "Before reload". It looks like the save had not landed before the reload. Fix 3 didn't touch store or save code.
  - Run 2 (12:58, load 0.7): CHECK OK, 131 PASS, SMOKE OK 129/129, 0 FAIL, 3:50. The new "AI-17 fix 3" smoke line passes.
- **Problem 2, my old repros against main's baselines:**
  - t12, 8 phrases × 2 setups: 16/16 match main on tempo and track list (techno 130, dnb 174, house 124, trap 140, Fisher/Disclosure 122).
  - t13 offline (after bass, chords, flute, chords+bass): 8/8 match main (130 / 174), with no Chords 2, no new bassline and no Melody track.
  - t13 mocked AI: 3/3 match main.
  - t16 "make it techno" on a full song: 130, tracks Drums, Bassline, Chords.
- **8 new genre/artist wordings after different parts (t17):** 7/8 match main offline on tempo, style and tracks, with no part copies:
  - dnb 174 · afro house 118 · Bodzin 124 · trap 140 · Kaytranada 112 · hip hop 90 · Keinemusik 120.
  - The miss is "make this a garage tune" (problem 1).
  - Mocked AI: 5/6 match main or are better. With "change the genre to trap" the branch drops the AI's extra add_bass and says so; main remade the bass. The miss is garage tune (problem 1).
  - The "tune" follow-up (t19) is problem 1: 4 of 5 offline "tune" wordings lose the tempo or style ("make it a disclosure type tune" loses nothing; main also keeps 122 and adds a Melody), and 2/2 fail through the AI.
- **10 one-part comments with a style word (t18), full song:** 10/10 change only the named part; drums untouched, no track added, 1 Undo each.
  - The comments: "make the chords more techno", "a house bassline instead", "make the melody poppier", "make the bass more acid", "give the chords a jazzy feel", "a dnb style bassline please", "make the melody sound more like bodzin", "can the chords be more lofi", "make the bassline more disco", "play the melody on a trance lead instead".
  - Tempo kept on 9/10.
  - Main often added "Chords 2" / "Melody 2" and moved the tempo (techno 130, lofi 80, disco 118, house 124). The branch replaces in place.
  - Mocked AI, 6 cases (add_chords/add_bass/add_melody with a style, and with a style action or extra add_drums): 6/6 touch only the named part. Tempo kept 6/6; main moved it in 2.
- **Focus comments with a style word, no part named:** behave like main.
  - "make it pop", "give it more funk" and "make it more house-y" switch the song style.
  - "chill it out a bit" makes the drums simpler.
  - "make it more trance" after chords puts the chords on Super Saw. Main can't do this one.
- **Problem 1, played drums (t11 P/PK, 16 cases, plus 8 refusal/artist wordings on played drums):**
  - Played notes kept 24/24, and Undo restores exactly every time.
  - **Adds Drums 2 next to the take (1 Undo), reply "Done: Drums 2, next to your played drums: …":** "add drums", "drums like disclosure", "give me a techno beat" (120→130), "drums like ben bohmer", "house drums" (124), "add some drums like kaytranada".
  - **Refused, 0 Undo, tempo unchanged:** "new drums", "new techno drums", "replace the drums", "different beat", "new drums like disclosure", "swap the drums for a house beat".
  - The layer wordings give "A second drum track (Drums 2)". With Keys' beat plus a played take, "add another drum track" is now named Drums 2 and the reply matches (last run's low item 1 is fixed).
  - t14/t15 mocked AI on played drums, 6/6:
    - add_drums with a ref, and style+add_drums techno, add Drums 2 and keep the played notes.
    - The reply gets "Your played drums stay; mute them to hear only mine."
    - Techno goes to 130 with the beat actually added (last run: refused).
- **Regression sample, nothing worse than last run:**
  - **t10b groovier (3 runs):** one Drums track; your drawn hit kept every time. Böhmer 56% (64 and 72 hits re-timed), Disclosure 63% (42).
  - **t14 groovier ×3:** 56 → 60 → 64%, one track.
  - **t4 tempo/length:** 15/15 identical to the earlier t4 baseline.
  - **t6b2 hats-out reply:** 16/16 true.
  - **t8 focus:** 14/14 identical to last run.
  - **Kick renders, all 0 clipped:**
    - Black Coffee all: peak -0.8 dB, RMS -6.6, sub -9.1. Kick only: sub -8.5.
    - Kabza all: sub -9.0. Kick only: -8.6.
    - Full mixes: Black Coffee sub -9.3, afro house -9.5 (measured this time).
  - **Sung bass over Black Coffee:** 13 notes C2-C3 (A C G E), mic off afterwards. "softer" keeps the notes.
  - **t5 one-part:** 10/12, same as before.
  - **16-turn conversation:** 16/16 same as last run (only the random chord pick differs).
  - **AI {add_drums, perc:true} on edited drums:** now adds 32 hits on empty steps and keeps your hit (last run's low item 3 is fixed).
  - 0 page errors in every script.

## Low one-liners
1. "a dnb style bassline please" moves the whole song to 174 (and the song style to dnb) although only the bassline changes. Main does the same. "a house bassline instead" keeps 122.
2. One-part style comments still switch the song's style (melodic house → techno/house/lofi/nudisco/melodic techno) while keeping the tempo, so the next new part follows it. Main does the same.
3. "make it pop" / "make it pop more" right after a melody gives Pop style at 110 BPM (main the same). A producer often means "make it stand out".
4. Offline "switch to trap" / "change the genre to trap": 140 BPM, but the Böhmer melodic-house drums stay (main the same).
5. Offline, "tune" adds a Melody track even on main ("make it a techno tune" → new Melody). Part of problem 1's cause.
6. "hi-hats out" on a Disclosure beat with a hat roll leaves 12 closed hats. The reply says "the open hats and closed hats still play", so it's honest.
7. "save it as sunday groove" saves “Untitled song” (16-turn conversation, turn 16). Same as last run.
8. AI drum_pattern on edited drums: nothing changes, but the AI's "Kick on every beat, claps on 2 and 4." reply stays. Same as main and last run.
9. The check.sh reload test flaked once (see Checked). It's in tests/smoke.mjs, my file: I'll make it wait for the save to land. Not changed in this run. check.sh takes 3:50 (budget 3:00).

Files: /home/claude/qa/2026-12-26-ai17r3/ (check.log, check2.log, t11-branch, t11-refuse, t12, t13, t14, t15, t16, t17 branch/main, t18 branch/main, t19 branch/main/ai9, t2s, t4, t5, t6b2, t8, t10b, s5, js/, shots/)
Screenshots: shots/t20-01-techno-tune-ai-melody-added.png (problem 1), shots/t11-branch-01-P-end.png and shots/t11-branch-02-PK-end.png (played drums with Drums 2), shots/t14-branch-01-played-ai-end.png, shots/t17-branch-01-end.png, shots/t18-branch-01-end.png, shots/t16-01-make-it-techno-chords2.png (now "Drums, Bassline, Chords" at 130)
