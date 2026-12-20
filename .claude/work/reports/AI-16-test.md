# AI-16 branch check · qa-tester · 20 Dec 2026
Branch preview-ai-16 @ c307888, compared with main (eec7a98, product d18ef74) and preview-ai-15 (73b928b). Nothing pushed.

## Verdict: NOT READY, but only just
The in-place edit logic is right. These comments now change only the part they name, and each is one exact Undo step:
- register words ("too high", "octave lower");
- tone words ("brighter", "darker");
- length words ("too long", "too short");
- open-hat and hats comments.

Old phrasings went from 16/35 on main to 34/35 on the branch. New wordings went from 9-12/35 to 28/35 on each of 3 vibes. There are no regressions against preview-ai-15.

Two things would make the owner's test fail, though:
- **Brighter chords and a deeper bass sound the same as before.** Keys says "3 dB more highs" or "deeper by tone", but the rendered stem changes by 0.1-0.3 dB.
- **One length wording goes the wrong way.**

Both are small fixes.

## Problems (branch)
1. **MEDIUM · sound: tone changes can't be heard.** "brighter chords", "make the chords darker", and "make the bass deeper" when the bass is already low all move the track's high shelf by ±3 dB. That shelf sits at 6 kHz (src/mixer.js makeStrip). Dark pads, organ and sub bass have almost nothing above it, and the sub bass also has a 4.2 kHz high cut.
   - **Measured** (4-bar stems, seeded Böhmer and Fisher beats):

     | Comment | What Keys says | What changed |
     |---|---|---|
     | "brighter chords" | 3 dB more highs | first-difference high energy -48.2 → -48.1 dB (Böhmer darkpad) and -37.5 → -37.4 (Fisher organ); RMS unchanged |
     | "make the bass deeper" (Böhmer) | 3 dB less highs and 2 dB more low end | low band below 150 Hz -11.1 → -10.8 dB; highs -46.8 → -46.6, which went up instead of down |

   - **Sanity check:** forcing the chords' hi EQ to -12 and then to +12 changes energy above 3 kHz by 0.1 dB. The same test on the bass's hi EQ changes it by 0.0 dB. The bass's lo EQ at -12 / +12 gives -4.4 / +1.1 dB (the compressor eats the boost).
   - **Main is the same:** it also does "brighter chords" as +3 dB at 6 kHz.
   - **Steps:**
     1. Make a track like Ben Böhmer, then add bass, chords and melody.
     2. Render 4 bars of the chords.
     3. Type "brighter chords" and render again: same numbers.
     4. Undo, type "make the bass deeper", render the bass: +0.3 dB in the lows.
   - **Files:**
     - src/maker.js partComment `EQ()`, assistant-dev: e.g. a larger step, or the high cut / a lower shelf for tone words.
     - Or src/mixer.js (6 kHz shelf), sound-engine-dev.
2. **MEDIUM · assistant: "the chords are a bit short and choppy" makes the chords shorter** (LEN ×0.50). The user means they are too short.
   - Main adds Chords 2 instead, which is also wrong. ai16 gives the same result on house, trap and the sung vibe, offline and through handleRequest.
   - The reply is "Chords: shorter, tighter notes, same chords".
   - Steps: any beat with chords → type "the chords are a bit short and choppy" → the notes halve in length.
   - File: src/maker.js. Short + choppy is read as a "shorter" request. "a bit short" / "too short" / "choppy" as a complaint should mean longer.
3. **HIGH, pre-existing (same on main and ai15) · "the chords sound way too high, drop them down" deletes the Chords track.** "drop the chords down an octave" does the same. Reply: "Done: Removed Chords".
   - Undo restores it.
   - Steps: any beat → "drop the chords down an octave" → the Chords track is gone.
   - File: src/maker.js. "drop" is read as remove even with "down" or "octave". It's in the same register code, so it's cheap to fix here.
4. **LOW, pre-existing · Three register wordings are still missed.**

   | Wording | House / trap | Sung vibe |
   |---|---|---|
   | "lift the melody up higher" | Adds Melody 2 | Adds Melody 2 |
   | "can the bassline go lower" | add_bass gives back the same notes; the reply is "Bassline on Moog-style Bass" | localBrain adds a second, generated Bassline next to the sung one. Through handleRequest it declines with the vary message ("your own part … say 'add a new bassline'") instead of moving it down an octave the way "the bass is too high" does |

5. **LOW, pre-existing · Plain hats comments still EQ the whole drum bus.** "the hats are too loud", "make the hats quieter" and "calm the hats down a bit" all take 2-3 dB of highs off the whole Drums track, so claps, snare, rims and cowbell lose their top too.
   - The new open-hat comments are hats-only (velocity), so these are now inconsistent with them.
   - File: src/maker.js (levelFix hats path).
6. **LOW · "add open hats" when the beat already has open hats** gives different results on main and on the branch.

   | | Main | Branch |
   |---|---|---|
   | Undo step | none | one step that only reorders the drum events, no audible change |
   | Offline reply | "It's already like that, so nothing changed" | lists the groove |
   | Mocked-AI reply | same as offline | "Done. Groove: …" |

7. **LOW, inherited from preview-ai-15 (main is fine) · add_bass on an existing bass gives back identical notes.** "add a deeper bassline" (offline and AI {type:'add_bass'}) changes the seed but keeps every note, and replies "Bassline on Moog-style Bass in A minor". On main the notes change.
8. **LOW, pre-existing · "the keys feel a bit dull" brightens the whole mix.** "keys" isn't read as the chords, maybe because it's the assistant's name.

## check.sh
CHECK OK on the first run: 126 PASS (124 smoke checks plus bundle and Worker syntax), 0 FAIL, 2:38. There was no flake, so no rerun. Log: /home/claude/qa/AI-16/check1.log

## Scores (my own diffing: whole-song snapshot before and after, per-track and per-drum-piece classification, then undo)

| Set | main | preview-ai-15 | preview-ai-16 |
|---|---|---|---|
| My 35 phrasings (Böhmer) | 16/35 | 20/35 | **34/35** |
| 35 new wordings · house (Fisher 127) | 10/35 | – | **28/35** |
| 35 new wordings · trap (Metro Boomin 142, no open hats) | 12/35 | – | **28/35** |
| 35 new wordings · sung bassline (Peggy Gou, sing.wav) | 9/35 | – | **28/35** |
| Mocked AI, 15 wrong/near-miss AI outputs through handleRequest | ~6/15 | – | **13/15** |
| Sung bass through handleRequest, 8 comments | 0/8 (all add a 2nd bassline) | – | 7/8 |

- The only old miss on ai16 is "make the hats quieter" (problem 5). "the melody needs more space" now adds reverb, which I count as right.
- The 7 new-wording misses on ai16 are the same on every vibe:
  - drop them down (3)
  - bassline go lower, lift the melody up higher (4)
  - keys dull (8)
  - short and choppy (2)
  - calm the hats down, the hats are too loud (5)
- Mocked-AI misses on ai16: "add a deeper bassline" (7) and "add open hats" (6).
- Sung-bass miss on ai16: "can the bassline go lower" (4).

**Near-misses are all right on ai16.**
- Adds a track: "add another melody", "add a new melody", "add a higher melody", "add new chords".
- New progression, same melody, bass follows: "new chords", "a darker progression", "give me darker chords, a new progression".
- "change the bassline" gives a new bassline.
- "add open hats" on trap adds 16 open hats and leaves the rest of the kit exactly as it was.

**Open-hat comments, trap (no open hats):** "There are no open hats in the drums, so nothing changed." No change and no undo step.

**Sung bass:**
- These are kept as sung, with "Sung bassline is your own part, so I kept your notes as you sang them":
  - "the bass is too long"
  - "shorter bass notes"
  - "the bass notes are way too long"
  - "change the bassline"
- "the bass is too high" moves the sung part down an octave with the same notes.
- "make the bass darker" is -3 dB of highs only.

**Every result is one undo step and Undo is exact** (all sets, all builds).

## Regressions vs preview-ai-15
- **AI-15 words, 11 wordings × house and trap:** half time, double time, back to normal, faster/busier/slower hats, hat rolls, double up the hats, half time and add an open hat.
  - Identical to ai15 in 6/11 on each vibe.
  - Every difference is the AI-16 improvement. On ai15 a hats change slightly altered every other drum piece (velocity ×0.93-1.05) and on trap cut closed hats 39 → 23. On ai16 only the hats change, and kick, clap, snare, toms, rims and cowbell are byte-identical.
  - Half-time results are identical, including the honest answer on trap.
- **AI-9/AI-14 one-part comments, 11 wordings × 2 vibes:** 22/22 identical to ai15.
  - Wordings: bass softer, chords up, pan melody left, reverb on chords, melody simpler, bass on sub bass, mute drums, clap too loud, drums punchier, melody too loud, chords sadder.
- No page errors in any run. The only console noise is the blocked Google Fonts request.

## Listen by numbers (branch, 4 bars, seeded beats; peak / RMS dBFS)

| Comment | Ben Böhmer 122 F minor | Fisher 127 A minor |
|---|---|---|
| "the melody is too high" | octave down, low cut follows to 148 Hz. Melody -5.1/-25.4 → -5.0/-24.4; zero-crossings 2278 → 1213 (pitch halved); lows +5.9 dB | Melody -6.4/-23.9 → -6.4/-23.0; ZC 1781 → 819 |
| "make the bass deeper" | bass already at C#2, so tone instead. -1.5/-9.9 → -1.3/-9.7; lows +0.3 dB (problem 1) | -1.2/-12.3 → -1.5/-12.0; lows +0.4 dB |
| "the open hats are too loud" | open hats alone -0.9/-20.3 → -1.3/-24.0 (-3.7 dB); rest of drums identical notes, -6.5 → -6.5 | -17.5 → -20.8 (-3.3 dB); rest identical |
| "brighter chords" | chords -12.2/-26.4 → -11.7/-26.4; highs +0.1 dB (problem 1) | -4.7/-18.3 → same; highs +0.1 dB |
| Full mix with all 4 applied | -0.5/-6.7 → -0.5/-6.5, 0 clipped samples, 0% silence | -0.4/-7.6 → -0.3/-7.5, 0 clipped, 0% silence |

## Files
- Report: /home/claude/qa/AI-16/report.md
- Scripts: /home/claude/qa/AI-16/js/
  - lib.js (snapshot, diff, phrase runner)
  - run.mjs
  - mk.mjs (phrasings and expectations)
  - score.mjs
  - probe.mjs, probe2.mjs (handleRequest, mocked AI, sung bass)
  - render.mjs
  - eqtest.mjs
  - chatshot.mjs
- Raw results:
  - /home/claude/qa/AI-16/res-*.json
  - /home/claude/qa/AI-16/o-*.txt
  - /home/claude/qa/AI-16/probe*-{main,ai16}.json
  - /home/claude/qa/AI-16/render-ai16-*.json
- Screenshots:
  - /home/claude/qa/AI-16/shots/chat-ai16.png (chat after 5 comments; shows the wrong "shorter" reply)
  - /home/claude/qa/AI-16/shots/tracks-ai16.png
  - /home/claude/qa/AI-16/shots/probe-ai16.png, probe-main.png, probe2-ai16.png, probe2-main.png
