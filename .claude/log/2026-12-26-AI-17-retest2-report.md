# AI-17 re-check 2 after fix 2 · qa-tester · preview-ai-17 @ a06fc2b · 26 Dec 2026
Verdict: NOT READY. One medium problem, and fix 2 caused it: drums you played on the keyboard now block every beat request. Fix 2's target is fixed everywhere I tried it. "make it groovier" / "make it funkier" after a drums edit keeps one Drums track and your drawn hit, takes 1 Undo and gives a true reply, offline and through the mocked AI. Problem 2 is separate: it has been in the branch stack since AI-9, not in AI-17, but it will ship with the stack.

## Problems
1. MEDIUM · assistant · drums you played yourself now refuse every beat request, and "give me a techno beat" still changes the tempo.
   Steps: new song → record 2 bars on the pads (MIDI channel 10; kick, snare, hats) → type "drums like disclosure" (or "add drums", or "give me a techno beat").
   Result: "Acoustic Kit is your own part, so I kept your notes as you played them. Say “add another drum track” for one of mine next to it." Nothing is added. "give me a techno beat" still moves the tempo 120→130 (1 Undo step) and the reply starts "Done: Techno style." With the live AI the reply is "Techno beat at 130." followed by the refusal, so it says a beat was made when none was.
   Main: all 3 add Keys' beat next to the played take, and the played notes are kept (offline 3/3, mocked AI 2/2). "new drums" is refused on main too.
   Producer view: keeping the played notes is right. Refusing is not. Someone who finger-drums a kick and then asks for "drums like Disclosure" wants Keys' beat with it, and having to learn "add another drum track" is friction this flow didn't have before. Suggestion: for played drums (no Keys recipe), an artist, a style or "add drums" puts Keys' beat in as "Drums 2" next to the take, with the played notes untouched, one Undo, and a reply like "your played drums stay; mute them to hear only mine". Refuse only "new/replace drums". Never apply the tempo half of a request whose beat half is refused.
   Likely file: src/actions.js (drumsGuard: `if(!t.recipe) return {r:ownKept(t)}`, and the style/tempo action that runs before it).
2. HIGH for the stack (been there since AI-9, not AI-17; file it separately) · assistant · after you add any part, a genre switch goes to that part.
   Steps: new song → "drums like ben bohmer" → "add some chords" → "make it techno".
   Result: adds "Chords 2 (new track) on Super Saw", and the tempo stays 122. After a bassline you get "A new bassline on Acid Bass" instead; after a flute you get a new "Melody" track. "make a dnb beat" gives dnb drums at 122 BPM (main: 174). "give me a techno beat" / "techno drums" stay at 122 (main 130), and "make a house beat" stays at 122 (main 124). It happens with the mocked AI too, through the real request path: {style:techno} → Chords 2. {style:dnb}+{add_drums dnb} stays at 122 while the reply says "Drum and bass at 174. I only changed what you asked about", which is untrue.
   Bisect (index.html at each commit, same script): pre-AI-9 (1306c9f^) behaves like main. AI-9 head 5210af0, AI-16 head 95aab10, AI-17 steps 1/2/4, fix 1 and fix 2 all have the bug.
   Likely files: src/maker.js / src/assistant.js (AI-9's rule that the part just added becomes the focus turns "make it techno" into "make the chords techno"), and src/actions.js (one-part guard on the style action).
   Screenshot: shots/t16-01-make-it-techno-chords2.png

## Checked (numbers)
- check.sh alone (nothing else running, load 0.6): CHECK OK, 130 PASS, SMOKE OK 128/128, 0 FAIL, 3:53. The new "AI-17 fix 2" line passes.
- Fix 2 target, t10b (real mouse click, Böhmer ×2 and Disclosure): 3/3 one Drums track (last run 0/3). Replies: "Light swing, about 56% (72/76 off-beat hits re-timed, your own hits kept)" and Disclosure "Strong swing, about 63% (50 …)". t10c track list: Drums, Bassline, Chords (readout "3 TRACKS"; last run "4 TRACKS").
- t9 (Böhmer and Disclosure, 7 phrases each, real mouse click): 14/14 one Drums track, same track, drawn hit kept. 1 Undo on 12. "make it simpler" refuses honestly with 0 Undo (2/14). groovier/funkier: Böhmer 56% (64-72 re-timed), Disclosure 63% (42-46). more swing 66%. busier/harder +16 to +24 hits on empty steps.
- groovier ×3 on the same edited beat: 56% → 60% → 64%. Always one track, drawn hit kept.
- Behaves like main (t9b, main vs branch): untouched drums "make the drums groovier" gives a new take on the same track. After chords with no edit, "make it groovier" is can't-do with no track added (main the same). Edited drums on main: "make the drums groovier" adds a 2nd Drums track. Fixed on the branch.
- Mocked AI through the real request path (fetch stub + handleRequest), edited drums: add_drums{ref, swing .2}, groove{swing .2} and add_drums{ref} for "funkier" all give one track, drawn hit kept, swing changed, 1 Undo (main: a 2nd Drums track ×2, "already like that" ×1). add_drums{Disclosure} replaces the beat on the same track (1 Undo). "add another drum track" {add_drums house} → Drums 2.
- add_drums guard, t11 (4 setups × 8 phrases, branch vs main; Undo checked byte-exact after each):
  - Untouched Keys beat: add drums / drums like disclosure / new drums / techno beat give a new take on the same track, like main. "add another drum track" / "add a second drum track" / "layer some more drums on top" → "Drums 2", and the reply starts "A second drum track:" (main: these replaced the drums).
  - Edited Keys beat: "add drums" refuses honestly ("Your drums have your own edits, so I kept them. Say “new drums”…"; main: 2nd Drums track). "drums like disclosure" / "new drums" / "techno beat" replace the beat on the same track, with "(a fresh groove in place of your edited one; Undo brings yours back)" (main: 2nd track or refusal). groovier gives swing. Layer words → Drums 2 with the drawn hit kept.
  - Played drums only: see problem 1. Layer words → Drums 2, played notes kept. groovier is can't-do (main too).
  - Keys beat + played overdub: Keys' track changes in place and the played take is kept in 8/8 (same as main except the layer words).
  - All 32 branch cases: played notes kept, 1 Undo restores exactly, 0 page errors.
- Regression sample, nothing worse than last run:
  - t4 tempo/length (8): same as last run, 8/8.
  - t6b2 hats-out reply: 16/16 true.
  - t8 focus (14): same as last run except "make it groovier", which now gives swing on one track (the fix).
  - Kick renders: Black Coffee all peak -0.5 dB, RMS -6.7, sub -9.2, kick only sub -8.5, 0 clipped. Kabza sub -8.9, kick only -8.6, 0 clipped. Black Coffee full mix sub -9.5, 0 clipped. Same as AI-17 test 1.
  - Sung bass over Black Coffee: 11 notes E2-C3 (A C G E), mic off afterwards; softer keeps the notes.
  - t5 one-part: 10/12, as before.
  - 16-turn conversation: 16/16 identical to last run.
  - 0 page errors.

## Low one-liners
1. Keys beat + played take, then "add another drum track": the new track is named "Drums 3" (the played "Acoustic Kit" counts) but the reply says "A second drum track".
2. AI drum_pattern on edited drums: nothing changes but the AI's "Kick on every beat, claps on 2 and 4." stays (main the same; the dev left drum_pattern unguarded).
3. AI {add_drums, perc:true} for "add some percussion" on edited drums refuses ("Say “new drums”"), but offline "add some percussion" / "add congas" adds 24 hits on empty steps and keeps yours.
4. "make it simpler" on edited drums refuses, where a producer expects sparser (could thin out only Keys' hits). Same as last run.
5. check.sh 3:53 alone (budget 3:00).
6. Last run's low items 1-3 and 5-7 are unchanged. #4 is fixed: the chords refusal now says "add some more chords" (smoke chordsSay passes).
7. My harness: the afro-house mix row of the kick script crashed (script edit), so it was not measured. The Black Coffee mix row was measured.

Files: /home/claude/qa/2026-12-26-ai17r2/ (check.log, t9/t9b/t10b/t10c, t11 guard branch/main, t12-t13 style bisect (builds/), t14, t15 mocked AI branch/main, t16, t4/t6b2/t8/t2s/t5/s5, js/, shots/)
Screenshots: shots/t16-01-make-it-techno-chords2.png (problem 2), shots/t11-branch-01-P-end.png and shots/t14-branch-01-played-ai-end.png (played drums), shots/t11-branch-02-PK-end.png (layer words), shots/t10c-01-groovier-track-list.png ("3 TRACKS"), shots/t5-branch-01-sung-bass.png, shots/t8-branch-01-end.png
