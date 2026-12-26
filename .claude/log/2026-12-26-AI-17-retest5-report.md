# AI-17 re-check 5 after fix 5 · qa-tester · preview-ai-17 @ 954a908 · 26 Dec 2026

**Verdict: READY.** Nothing is worse than main. Fix 5 fixes all three problems from re-check 4, offline and with the AI. check.sh is OK.

Two non-blocking problems follow (MEDIUM, your call):
- Problem 1 is new in fix 5 compared with the previous build 454fcc2, but main does the same on tempo.
- Problem 2 is older than fix 5.

## Problems (none block)
1. **MEDIUM · assistant · same as main on tempo, but a regression from 454fcc2, and it goes against the AI-9 rule in dev-standards ("a comment about one element changes ONLY that element").** "just/only the <part>, make it <genre>" moves the whole song to the genre's tempo.
   - Steps: new song → "drums like ben bohmer" → "add a bassline" → "add some chords" → "add a melody" → "just the melody, make it more techno".
   - Branch: the melody is replaced in place, but the song goes 122 → 130 and the reply starts "Techno style". 454fcc2: stays at 122. Main: 130, and adds a Melody 2 track.
   - Offline, 3 of 8 such wordings move the song:
     - "only the bass, make it more techno": 130.
     - "just the chords, make them more house": 124. "them" is the chords.
     - "just the melody, make it more techno": 130.
   - With the AI (part action plus the AI's stray style or vibe), 5 of 8 move the song:
     - "just the melody, give it a disclosure feel": 132.
     - "only the bass, make it more techno": 130.
     - "just the chords, make them more house": 124.
     - "the melody only, make it like fisher": 127.
     - "just the melody, make it more techno": 130.
   - 454fcc2 kept 122 on all 8. "leave everything else, make the bass more techno" stays at 122 on the branch, which is right.
   - Likely cause: src/maker.js `songAsked()` counts the clause "make it/them …" or "give it …" as song-level even when another clause narrows the request to one part ("just the melody", "only the bass", "the melody only"), or when the pronoun is "them". src/actions.js `onePart` then lets the style, vibe and tempo through.
2. **MEDIUM · assistant · older than fix 5: 454fcc2 does the same. Main adds a Chords 2 copy at 132 instead.** When the AI sends a plain `add_chords` for a chords comment, nothing changes, but Keys says it did.
   - Steps: the same 4-part song → AI path → "make the chords sound like disclosure". The AI sends [{add_chords, style: ukg}], or [{add_chords},{vibe: disclosure}] for "give the chords a disclosure feel" and "the chords, give them a disclosure feel".
   - Result: the chords keep the same sound and the same notes, and the song stays at 122. There is 1 Undo step, and the reply is "Disclosure chords." (twice with "I only changed what you asked about"). 3/3 cases.
   - Offline these work: the chords are replaced on Drawbar Organ.
   - Likely files: src/actions.js `onePart` / `ACT.add_chords` (an in-place remake with no new instrument or seed), and `honestReply`.

## Low one-liners (same as main or intended)
1. "the bass is boring, make it more techno" and "for the chords, make it more house" move the whole song to 130 / 124. Main does the same. The branch edits the part in place where main adds Chords 2.
2. Offline "add a techno bassline": the song style label becomes techno but the tempo stays 122. Main goes to 130. With the AI it is the same as main. This is in the dev's "Left" list.
3. "make the chords more techno and add a bassline" adds Chords 2, as main does. The branch stays at 122; main goes to 130. Also in the dev's "Left" list.
4. "make it a track like kaytranada" no longer lays out a full track. This is a planned change from main, listed in the fix report.
5. check.sh takes 4:05 (budget 3:00). The known reload pair failed on the first run, then passed on the rerun.
6. Harness note: in screenshots taken right after a scripted run, the Keys box shows the setup step's reply. Main does the same, so it comes from my test timing, not the app.

## Checked (numbers)
- **check.sh alone:**
  - Run 1 (4:30): only the known reload pair failed ("song: opening the app starts a new empty song…" and "Undo right after opening a song…").
  - Rerun (load 2.0): CHECK OK, 133 PASS, SMOKE OK 131/131, 0 FAIL, 4:05. The new "AI-17 fix 5" smoke line passes.
- **t22 (16 cases) vs main and re-check 4:** all three re-check 4 problems are fixed.
  - Adding a part and changing the genre in one request, offline:
    - "add a bassline and make it techno": 130.
    - "make it a techno tune and add a bassline": 130, no extra Melody (main adds a Melody).
    - "add some chords and turn it into a dnb tune": 174, no Melody (main adds a Melody).
    - "add a bassline then make it a house banger": 124.
  - The same requests with the AI: 174 and 130, and the AI's reply is kept.
  - Empty song with the AI: "make me a techno tune / track / song" keeps all the AI's parts. Drums, Bassline and Melody for "tune", the same as main.
  - "make it a tune like kaytranada / stephan bodzin", "turn it into a banger like fisher", "make this a tune like disclosure": vibe only, sections stay "Main", 1 Undo.
- **t21 (28 cases):** 24 the same as main. The 4 differences are all improvements:
  - N6 offline: no stray Melody.
  - "change the tune": the melody is changed in place (main adds Melody 2).
  - "play the tune on a flute": the melody moves to flute (main adds a Flute track).
  - Empty "make me a techno tune" offline: Drums only (main adds a Melody).
- **9 compound wordings of my own (t23), offline and with the AI:** 18/18 right (genre, tempo and the part, 1 Undo):
  - "chuck a bassline in and make it house": 124.
  - "make it dnb and give me some chords": 174.
  - "can you add a melody and turn it into garage": 132.
  - "give me a bassline, and let's go techno": 130.
  - "switch it to afro house and add some chords": 118.
  - "add some chords, then change the genre to trap": 140.
  - "i want it to be techno, add a bass too": 130.
  - "add a melody and make it sound like fisher": 127.
  - "bassline daalo aur isko house bana do": 124.
- **Control requests (part only, so the song should not change):**
  - "add a bassline but keep it melodic house": stays 122, right.
  - "add some chords and make it 126": 126, right.
  - "make the drums techno and add a bassline": 130 offline, 122 with the AI. With the AI it is the same as main.
  - The other two controls are low one-liners 2 and 3.
- **The next request keeps the genre:**
  - "make it techno" → "add a bassline": style stays techno and the bass is Acid Bass, offline (2 setups) and with the AI. Main falls back to melodic house with Sub Bass.
  - "make it a dnb tune" → "add some chords": stays dnb, with no stray Melody (main adds one).
  - "add a bassline and make it techno" → "add a melody": stays techno.
  - Better than main in all 5.
- **AI-9 one-part comments with stray AI actions (t23 O1–O12):**
  - With the AI, 10 of 12 change only the named part, with no tempo, style, key or layout change and 1 Undo. Stray actions tested: techno style, a full-track layout, C major key, tempo 128, an extra add_chords, techno style plus tempo 130, add_drums plus a Fisher vibe, and techno style plus techno drums.
  - On the same 10, main lets the stray action through in 7, for example 130 BPM for "the bass is too loud", a full-track layout for "the chords are too loud", and new drums for "change the bassline".
  - The 2 others ("the bass is boring, make it more techno", "for the chords, make it more house") are low one-liner 1.
  - Offline, 10 of 12 are right. The same 2 are the exceptions, and both are the same as main.
  - "keep the drums, make the bass more acid": right on the branch. Main puts the Drums on Acid Bass.
- **"Only this part" probe (t24, 8 wordings × offline/AI × branch / 454fcc2 / main):** see problem 1.
- **Regression sample, compared with re-check 4 (454fcc2):**
  - t18: 22/22 identical.
  - t12: 16/16 identical.
  - t19: 9/9 identical.
  - s5 16-turn conversation: 16/16 identical.
  - t11 played drums (32 cases: P, PK, U, E × 8):
    - The 8 cases also run in re-check 4 are identical.
    - Played notes kept 16/16.
    - "new drums" and "make it groovier" on a played-only song change nothing (0 Undo). The rest add Drums 2 with 1 exact Undo.
  - t10b groovier, 2 runs: one Drums track, the drawn hit is kept. Böhmer 56% (76 and 72 hits re-timed), Disclosure 63% (42).
  - Black Coffee kick render: full mix peak −0.5, RMS −6.8, sub −9.5; drums+bass sub −9.2. Afro house sub −9.5. 0 clipped.
  - Sung bass: the smoke lines pass ("sing the bassline → bass track · 13 notes" with the fake mic, plus the sing/voice-note lines).
- 0 page errors in every script (branch, main, 454fcc2).

## Files
- /home/claude/qa/2026-12-26-ai17r5/: check.log, check2.log, t21/t22/t23 branch+main .json/.out, t24-{branch,454f,main}.json, j8-*.out, t18/t12/t19/t11/s5/t2 branch .json, t10b.out, t2s.out
- Builds: /home/claude/qa/2026-12-26-ai17r5/builds/ (branch.html, main.html, 454f.html)
- Scripts: /home/claude/qa/2026-12-26-ai17r5/js/ (new t23-r5.mjs, t24-only.mjs, j8.mjs)
- Screenshots: /home/claude/qa/2026-12-26-ai17r5/shots/
  - t23-branch-01-c1-bass-house.png: 124 BPM, 3 tracks.
  - t22-branch-01-tune-like-kaytranada.png: 112 BPM, 2 tracks, "Song ready · 4 bars" (no layout).
  - t21-branch-02-empty-techno-tune.png
  - t18/t19/t11/s5/t2 end shots.
