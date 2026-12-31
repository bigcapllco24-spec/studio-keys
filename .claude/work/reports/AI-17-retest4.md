# AI-17 re-check 4 after fix 4 · qa-tester · preview-ai-17 @ 454fcc2 · 26 Dec 2026

Verdict: NOT READY. One HIGH problem and two MEDIUM problems.

Fix 4 does what it set out to do. Every "tune" case from last run now matches main on tempo and style, offline and with the AI, and adds no stray Melody or Chords 2. The melody meanings of "tune" still work.

What still blocks: a genre change and an added part in the same sentence ("add a bassline and make it techno") loses the genre. With the AI this is worse than main, because the AI's correct style action is thrown away. Fix 4 didn't cause it: the fix 3 build e4ef932 does the same. My earlier runs didn't test this wording.

## Problems
1. HIGH · assistant · **When a request adds a part and changes the genre, only the part is added. The genre change is dropped, offline and with the AI.**
   Steps: new song → "drums like ben bohmer" → "add some chords" → "add a bassline and make it techno".
   - **Branch:** adds the bassline. Tempo stays at 122, style stays melodic house, and the reply is "Bassline on Sub Bass in F minor."
   - **Main:** adds the bassline, goes to Techno at 130.
   - **Mocked AI** (real request path), AI sends [{add_bass},{style:techno}]:
     - Branch: drops the style. 122 BPM, and the AI's reply "Bassline, and techno at 130." becomes "Bassline on Sub Bass in F minor."
     - Main: 130 BPM, with the AI's reply.
   - **Same result with other wordings:**
     - "add a bassline and make it a techno tune": branch 122, offline and AI. Main: 130, plus an extra Melody offline.
     - "add some chords and turn it into a dnb tune": branch 122. With the AI, the branch replies "Chords, and dnb at 174. I only changed what you asked about…" but plays at 122, so the reply is wrong. Main: 174.
     - "add a bassline then make it a house banger": branch 122. Main: 124 House.
     - "make it a techno tune and add a bassline": branch 122. Main: 130.
   - Fix 3 build e4ef932: the same on all of these.
   - Likely files:
     - src/actions.js: `onePart` sees a named part (bass/chords) and keeps only that part's actions, dropping style/tempo.
     - src/maker.js: `genreSaid` returns null when a non-drum role word is present. `songNoun` also skips any "tune" that has "add" in the 7 words before it, so "add a bassline and make it a techno tune" stays a melody word.
2. MEDIUM · assistant · **On an empty song, "make me a techno tune / track / song" through the AI keeps only the drums. The bass and lead the AI sent are dropped.**
   Steps: new song (empty) → "make me a techno tune". AI sends [{style:techno},{add_drums techno},{add_bass},{add_melody techno}].
   - **Branch:** 130, Drums only. The reply becomes "Techno style. Techno drums on Deep Techno Kit.", and it doesn't say that it dropped the bass and lead.
   - **Main:** Drums, Bassline and Melody, with the AI's reply.
   - **e4ef932:** kept all three for "tune" but dropped them for "track" and "song". Fix 4 makes "tune" act like "track", so for "tune" this is new in fix 4.
   - **Producer view** (the brief asks about this):
     - Offline, drums first and then "Bassline next?" is fine. It's how "make me a techno track" already works, and nothing is lost.
     - Through the AI it isn't fine. "make me a techno tune" means "start me a track", and if the AI builds drums, bass and a lead, a producer expects to hear all three. The words-first guard should not remove parts from an empty song.
3. MEDIUM · assistant · **Offline, "make it a tune like <artist>" now also lays out a 6-section full track.** It sets the artist's vibe and also arranges Intro · Build · Drop · Break · Drop 2 · Outro (96 bars, 3:26). The user didn't ask for an arrangement.
   Steps: new song → "drums like ben bohmer" → "add a bassline" → "make it a tune like kaytranada".
   - The readout shows "Song ready · 96 bars · 3:26", and the reply ends "…, Full track: Intro 16 · Build 16 · Dr…".
   - **Same with:** "make it a tune like stephan bodzin", "turn it into a banger like fisher", "make this a tune like disclosure".
   - **Main:** vibe only, no arrangement.
   - **e4ef932:** "couldn't turn that into a change" on 3 of the 4, so the vibe itself is an improvement.
   - **Through the AI** ({vibe:kaytranada}): fine, vibe only, no arrangement.
   - **Cause:** `songNoun` turns "tune" into "track", and "make it a track" / "make this a track" matches the `fullW` arrange rule in src/maker.js (line ~598). Main also arranges "make it a track like kaytranada", so the arranging is older behaviour; fix 4 now sends "tune" there too.
   - Screenshot: shots/t22-branch-01-tune-like-kaytranada.png

## Checked (numbers)
- **check.sh alone (13:29 to 13:33, load 0.6):** CHECK OK, 132 PASS, SMOKE OK 130/130, 0 FAIL, 3:48.
  - The reload pair did not flake this time.
  - The new "AI-17 fix 4" smoke line passes.
  - Still over the 3:00 budget.
- **t19, the last run's "tune" cases, 9 cases** (7 offline + 2 mocked AI): 9/9 right.
  - Offline:
    - techno tune: 130, no new track.
    - dnb tune: 174.
    - proper house tune: 124, no Melody 2.
    - trap tune: 140.
    - disclosure type tune: Disclosure vibe at 132 (main: 122 + Melody).
    - techno track / techno song: same as main.
  - Main still adds a Melody track on 4 of these.
  - Mocked AI:
    - techno tune: 130 "Techno at 130.", no new track.
    - dnb tune: 174 with dnb drums.
  - Both AI cases are identical to main.
- **t20 (last run's problem screenshot case) through the AI:** 130, tracks Drums and Chords, reply "Techno at 130." (last run: 122 + Melody). Screenshot: shots/t20-01-techno-tune-ai-melody-added.png
- **t17, 8 offline + 6 AI genre/artist wordings:** 14/14 right.
  - "make this a garage tune" is now 132 with no extra part, offline and AI. Main adds a Melody offline and Chords 2 through the AI.
  - The other 13 are identical to main, except the AI "change the genre to trap" case, where the branch keeps the bass and main remade it (as last run).
- **6 of my own new wordings, plus 1 extra (t21), offline and AI:**
  - Right on 6/7 (offline and AI, same as main, no new track, 1 Undo):
    - "turn it into a house banger": 124.
    - "this needs to be a dnb record": 174.
    - "can we make this tune sound more like fisher": Fisher vibe, tech house 127.
    - "i want it to be a proper afro house anthem": 118.
    - "garage banger please": 132.
    - "make it a tune like kaytranada": 112. Offline it also arranges, see problem 3.
  - Wrong: "add a bassline and make it a techno tune" (problem 1).
- **Melody meanings of "tune"** (offline and AI): 5/5 still mean the melody.
  - "add a techno tune on top": new Melody. Offline techno 130, AI 122. Same as main.
  - "the tune is too loud": only the melody gets quieter (offline −5 dB, AI −3 dB), 1 Undo. Same as main.
  - "make the tune more techno": adds Melody 2 and goes to 130 offline. Same as main (low 1).
  - "change the tune": offline, a new melody in place. Main adds a Melody 2, so the branch is better. AI: same as main.
  - "play the tune on a flute": offline, the melody moves to Flute with the same notes. Main adds a Flute track, so the branch is better. AI: same as main.
- **Empty song:**
  - Offline "make me a techno tune": 130, Drums only (main adds a Melody). Screenshot shots/t21-branch-02-empty-techno-tune.png.
  - Offline "make me a dnb banger": 174, Drums. Same as main.
  - AI: see problem 2.
- **Regression sample, nothing worse than last run:**
  - **t18 one-part style comments:** 22/22 identical to last run (bpm, tracks, changed part, Undo).
  - **t12 genre switch:** 16/16 identical to last run.
  - **t11 played drums** (P and PK × "add drums", "drums like disclosure", "new drums", "give me a techno beat"):
    - Played notes kept 8/8, and Undo is exact.
    - "new drums" on a played-only song is refused (0 Undo). The others add Drums 2.
    - Same as last run. The P tempo is 120 instead of 122 only because P ran first in the page this time.
  - **t10b groovier, 2 runs:** one Drums track, drawn hit kept, Böhmer 56% (68/72/64 hits re-timed), Disclosure 63% (42/50).
  - **Kick renders, 0 clipped:**
    - Black Coffee all: peak −0.6, RMS −6.5, sub −8.9. Kick only: sub −8.5.
    - Kabza all: sub −8.9. Kick only: −8.6.
    - Full mixes: Black Coffee sub −9.4, afro house −9.6.
  - **16-turn conversation:** 16/16 same changes and Undo steps as last run.
  - 0 page errors in every script (branch, main, e4ef).

## Low one-liners
1. "make the tune more techno" (offline and AI) adds Melody 2 instead of changing the melody in place, the way "make the melody more techno" does. Offline it also moves the song to 130. Main does the same.
2. "add a techno tune on top" switches the song style to techno (offline also 130 BPM), though only a melody was asked for. Main does the same.
3. On an empty song with one track, the readout says "1 TRACKS".
4. check.sh takes 3:48 (budget 3:00).

## Files
/home/claude/qa/2026-12-26-ai17r4/ (check.log, t17/t19/t21/t22 branch+main .json/.out, t22-e4ef.out, t18/t12/t11 branch .json, t10b-1/2.out, t2s.out, s5-branch.json, js/ including new t21-tune-new.mjs and t22-probe.mjs, builds/e4ef.html)
Screenshots: shots/t22-branch-01-tune-like-kaytranada.png (problem 3, "96 bars · 3:26"), shots/t21-branch-02-empty-techno-tune.png (empty song, Drums only), shots/t21-branch-01-house-banger.png, shots/t20-01-techno-tune-ai-melody-added.png (now fixed: 130, 2 tracks), shots/t19-branch-01-end.png, shots/t17-branch-01-end.png
