# AI-16 re-check after fix 1 · qa-tester · 20 Dec 2026
Branch preview-ai-16 @ 95aab10. Compared with my first check (c307888, saved in /home/claude/qa/AI-16/first/) and main (eec7a98). Nothing pushed.

## Verdict: READY
- All 8 problems from my first check are fixed.
- check.sh passes.
- No regressions.
- The tone comments now measure at 2 dB or more in the band the reply names, and the full mix doesn't clip.
- 2 of the 5 trap wordings fail. Both fail the same way on main, so they don't block this item (problems A and B). "push" and "sit" are now register verbs in this item, so they're cheap to fix here.

## check.sh
CHECK OK on the first run: 127 PASS (125 smoke checks plus bundle and Worker syntax), 0 FAIL. The AI-9 fix-5 flake didn't appear, so I didn't rerun.
Log: /home/claude/qa/AI-16/retest-check1.log

## My 8 problems

| # | Problem | Now |
|---|---|---|
| 1 | Tone changes inaudible | **FIXED** (numbers below) |
| 2 | "a bit short and choppy" made the chords shorter | **FIXED.** They no longer get shorter. Held chords get an honest reply: "already held right up to the next chord… say 'more reverb on the chords' for a longer tail". No change and no undo step. |
| 3 | "drop them down" deleted the Chords track | **FIXED** on all 3 vibes and through handleRequest. The chords move an octave down (TR-12) and the low cut follows (120 → 83-99 Hz). "drop the bass" alone still removes the track, as designed. |
| 4 | "lift the melody up higher" and "can the bassline go lower" missed | **FIXED.** Lift moves the melody up an octave (TR+12). "go lower" moves the bass down an octave when it stays at or above E1. Otherwise it gives the honest E1 reply and deepens by tone. On the sung bass it moves the take down an octave, or does tone when the take already goes down to C2. |
| 5 | Hats comments EQ'd the whole drum bus | **FIXED.** Only the closed, pedal and open hat hits change (velocity ×0.55). Kick, clap, snare, rims and cowbell are byte-identical, and the drum track's fx and EQ are unchanged. |
| 6 | "add open hats" when the beat already has them | **FIXED.** No change, no undo step. Reply: "There are open hats in the beat already (16 hits), so nothing changed. Say 'louder open hats'…". On trap, which has none, it still adds 16. |
| 7 | "add a deeper bassline" gave back the same notes | **FIXED.** Real new notes (24 → 16) and an honest reply: "it already sits at the bottom (lowest note G 1), so it isn't lower. Say 'make the bass deeper'…". |
| 8 | "the keys feel a bit dull" brightened the whole mix | **FIXED.** Only the chords change. |

**My judgement on the two "by design" declines: both are fair.**
- **Held chords:** an honest reply beats a 2% change nobody can hear, and the reply offers a real next step. Idea, not a bug: every chords part here has sidechain (duck 0.55), which is the usual cause of "choppy" pads. The reply could also offer "less sidechain on the chords".
- **Open hats already there:** this matches main, and the reply says what to say instead.

## Suites (my scripts, run.mjs / probe.mjs / probe2.mjs)

| Set | First check | Now (raw) | Now, counting the 2 fair declines as right |
|---|---|---|---|
| 35 old phrasings (Böhmer) | 34/35 | 35/35 | 35/35 |
| 35 new wordings · house (Fisher) | 28/35 | 33/35 | 35/35 |
| 35 new wordings · trap (Metro) | 28/35 | 34/35 | 35/35 |
| 35 new wordings · sung bass (Peggy Gou) | 28/35 | 33/35 | 35/35 |
| Mocked AI, 15 wrong/near-miss outputs | 13/15 | 15/15 | 15/15 |
| Sung bass through handleRequest | 7/8 | 12/12 | 12/12 |

Every result is one undo step (or none for honest declines), and Undo is exact.

## Listen by numbers
Setup: 4 bars, seeds 1601-1604. Bands are FFT brick-wall (the dev's method): above 2 kHz, above 4 kHz, below 120 Hz. dBFS. Raw data: retest-render3-*.json and retest-render-*.json.

| Comment | Ben Böhmer 122 F minor (darkpad, subbass) | Fisher 127 A minor (organ, moog) |
|---|---|---|
| "brighter chords" | >2k -52.0 → -47.8 (**+4.2**). EQ alone (drive set back to 0) only +0.5; the rest is the drive. Stem RMS -26.5 → -23.7 (**+2.8 dB louder**) | >2k -33.25 → -30.45 (**+2.8**). EQ alone +1.0, drive +1.8. RMS +0.3 |
| "make the chords darker" | >2k -52.0 → -54.6 / -54.7 (**-2.6**, two renders) | >2k -33.25 → -36.66 (**-3.4**); >4k -17.5 |
| "make the bass deeper" (already below E1+12, so tone) | <120 -10.27 → -8.22 (**+2.05**); RMS +1.9 | <120 -13.49 → -11.28 (**+2.2**); RMS +1.9; >2k -37.1 → -52.6 |
| "the hats are too loud" | hats stem -18.8 → -22.4 (**-3.7**); rest of drums -6.35 → -6.35 | **-2.7**; rest -6.81 → -6.80 |
| "louder hats" | +1.4 (reply says about 1 dB) | +0.9 |
| Full mix, all applied | peak ≤ -0.36, **0 clipped**, RMS -6.7 → -6.2 | peak ≤ -0.44, **0 clipped**, RMS -7.6 → -7.2 |

**Drive (+0.45 on "brighter"), measured on the chords stem with the drive on vs. set back to 0:**
- No clipping, and peaks don't jump. Crest factor drops 1.3 dB (Fisher) and 1.7 dB (Böhmer), so it is slightly squashed.
- On a sustained C-E-G triad, the organ's energy above 4 kHz rises from -68.5 to -51.9 dB (+16.6). That is new harmonic and intermod content, but it sits about 33 dB under the part. On the darkpad the same test gives +2.1 dB.
- My read: it's mild saturation, not ugly grit. On a clean organ it adds a little edge.
- What a producer would notice is the **level jump on dark pads**. On Böhmer, "brighter" is mostly "2.8 dB louder" rather than a tilt toward the top (highs relative to RMS rise only +0.4). A second "brighter" adds almost nothing, because the drive caps at 0.5 and the 6 kHz shelf has little to lift. This is low severity (problem C).

**"make the bass deeper":** the +2 dB in the lows is essentially the +2 dB fader. Lows relative to the stem's RMS change by only +0.1 to +0.2 dB. So the "6 dB more low end" in the reply isn't really there, and the 1 kHz high cut makes the moog bass much darker (15 dB less above 2 kHz). It does pass the 2 dB bar.

**Filter caveat:** with a gentler filter (4th-order Butterworth at 2 kHz) instead of brick-wall bands, Böhmer "darker" measures only -0.2 dB, because the pad has almost nothing above 1.8 kHz. On that pad "darker" is subtle, but it isn't wrong.

## 14 fresh wordings (fresh.mjs: Fisher full song with 6 sections, and Metro loop; localBrain, plus handleRequest for 4 of them)

| Wording | Result | Verdict |
|---|---|---|
| "drop the chords in the break" | Break: chords out, nothing else touched, 1 undo step. On a loop with no sections it says to make a full track first. | ok |
| "the drop needs more bass" | Bass +2.8 dB (to full), same notes, never moved or removed | ok (whole song, not only the drop; same as main) |
| **"push the kick"** | **rewrites the whole drum pattern** (add_drums, new seed: snare 11 → 27, rims 8 → 0, toms 0 → 16) | **WRONG, pre-existing (main same): problem A** |
| **"make the melody sit back in the mix"** | localBrain: adds Melody 2. handleRequest: "Melody (replaced) on Analog Lead", a whole new melody | **WRONG, pre-existing (main adds a new Melody track): problem B** |
| "go back to the old chords" | After "new chords": restored exactly, "back to the previous version (the bassline follows it)". With nothing earlier: "There's no earlier chords this session to go back to", no change | ok |
| "raise the chords up an octave" | TR+12 (main adds Chords 2) | ok |
| "nudge the bass down a bit" | -3 dB | ok |
| "the melody sounds clipped" | longer ×1.07 | ok |
| "the chords are smeared together" | shorter ×0.50 | ok |
| "the pads are too washy" | reverb 24 → 9% | ok |
| "take the melody down an octave" | TR-12, low cut follows | ok |
| "make the chords choppy" | shorter ×0.50 | ok |
| "drop the bass" | removes the Bassline, as designed | ok |
| "can the hats go quieter" | hat hits only ×0.55 | ok |

Nothing was deleted or moved wrongly by the new word lists. Main gets 6 of these 14 wrong; the branch gets 2 wrong.

## Regressions vs my first check
| Set | Identical | What differs |
|---|---|---|
| AI-15 (half time, hats), house + trap | 21/22 | "half time and add an open hat" on house: the reply is shorter; the change is the same |
| AI-9/AI-14 one-part comments, house + trap | 22/22 | Same changes. The "(were …)" text in "make the chords sadder" names a different old progression; that label differs between runs from the same start state (pre-existing, see note) |
| Old and new sets | | Every difference is one of the 8 fixes |
| Mocked AI | | "change the bassline" now gives 16 notes instead of 24 (other takes, intended) |
| Sung take | | Its lowest note varies between runs with the fake mic, so "the bass is too high" gives an octave down or tone depending on the take. Both are right under the E1 rule |

No page errors in any run.

## Problems (none block AI-16)
**A. MEDIUM, pre-existing (main same) · "push the kick" rewrites the whole drum pattern.**
1. Make a beat like Fisher, then add bass, chords and melody.
2. Type "push the kick".
3. The drums are replaced: "Fisher-style drums on 909 House Kit…", with new snare, rims and toms. Undo restores them.

The user meant kick louder. Likely file: src/maker.js (assistant-dev); "push it" / "more drive" are read as energy and become add_drums.

**B. MEDIUM, pre-existing · "make the melody sit back in the mix" makes a new melody.**
1. Same beat as A.
2. Type "make the melody sit back in the mix".
3. handleRequest replaces the melody ("Melody (replaced) on Analog Lead"); localBrain adds Melody 2. On main it adds a new Melody track.

The user meant the melody's level down. Likely file: src/maker.js. "sit back / sit behind / sit lower in the mix" should be a level change.

**C. LOW · "brighter" on dark pads is mostly a level jump.**
1. Make a beat like Ben Böhmer, then add bass, chords and melody.
2. Type "brighter chords".
3. The chords stem is +2.8 dB louder, and above 2 kHz is +4.2 dB, of which the EQ gives only +0.5.

Also, "could you please make the bass a touch brighter" gives the full +12 dB shelf and bass drive 0.18 → 0.5; "a touch" is ignored. Possible fix (src/maker.js, sound-engine-dev for the gain): bring the strip's output down a little when drive goes up, and use a smaller step for "a touch / a bit".

**Note:** the "(were …)" old progression named in "new chords" replies is not stable across runs from the same start state. It's text only, the notes are right, and it's pre-existing.

## Files
- Scripts: /home/claude/qa/AI-16/js/
  - run.mjs, probe.mjs, probe2.mjs, score.mjs (unchanged from my first check)
  - new: render2.mjs, render3.mjs, fresh.mjs, mkfresh.mjs, probe3.mjs, cmp.mjs
- Results:
  - /home/claude/qa/AI-16/res-*-ai16.json and probe*-ai16.json (now)
  - /home/claude/qa/AI-16/first/ (first check)
  - retest-render-*.json, retest-render3-*.json
  - retest-fresh-{song,loop}.json
  - o2-*.txt logs
- Screenshots:
  - /home/claude/qa/AI-16/shots/retest-chat.png (the "sit back" reply visible: "Melody (replaced)")
  - /home/claude/qa/AI-16/shots/retest-tracks.png
