# AI-17 branch check · preview-ai-17 @ 7483f31 · qa-tester · 26 Dec 2026

## Verdict: READY
Both of this morning's bugs and the "make it 126" slip are fixed. check.sh passes, and nothing from AI-16 regressed. The 16-turn conversation scores 11/16 (preview-ai-16: 10/16). Problem 2 below is new in AI-17. It's small and cheap to fix here. It doesn't block. Problems 1 and 3 were already on preview-ai-16.

## Problems
1. MEDIUM, already on preview-ai-16 (not caused by AI-17). Keys names percussion that doesn't play, and "add congas" then says they're already there.
   - In a 4-bar loop, the reply names 3 percussion pieces (2 for Böhmer), but exactly 1 plays. That was true in 20/20 takes for each of Black Coffee, Keinemusik, Kabza, afro house and Böhmer, on both ai-16 and ai-17.
   - Congas are named in 13-20 of 20 afro takes but play in only 6-8.
   - Cause: makeGroove plays the 2nd and 3rd pieces only in B sections at energy < 4 (src/groove.js line 253), but lists all of them (line 270).
   - On such a beat, "add congas" and "more percussion" reply "The drums already play like that, so nothing changed". There are 0 conga hits (4/4 cases). Same on ai-16.
   - Owners: sound-engine-dev (makeGroove: play what you list, or list what plays) and assistant-dev (the "already" check).
   - Steps:
     1. New song, then "drums like black coffee".
     2. Say "another one" until the reply says "...high toms and rims and congas" (about 2 tries).
     3. Open Edit notes: the Low tom (conga) and High tom rows are empty.
     4. "add congas": Keys says "The drums already play like that, so nothing changed", and still no congas.
2. LOW, new in AI-17. On drums you made yourself, Keys suggests "new drums", then refuses it.
   - Steps:
     1. New song, then click "+ Empty beat" and draw 4 kicks.
     2. "make the drums busier": "Your drums have your own edits, so I kept them. Say "new drums" for a fresh groove."
     3. "new drums": "Beat is your own part, so I kept your notes as you played them. Say "add a new drums" for one of mine next to it."
   - The same happens with "16th hats" and "add a shaker".
   - Fix: when the drums have no Keys recipe, the decline should point to "add drums", which works (it adds a Keys beat next to theirs). Also fix "a new drums". File: src/actions.js ownKept / vary (assistant-dev).
3. LOW, already on preview-ai-16. If the live AI sends [tempo, add_melody] for "make it 126" after the flute, the tempo is set but a "Flute 2" track is also added. The one-part guard keeps the AI's extra add.

## What I checked
### 1. check.sh
CHECK OK: 128 PASS lines (SMOKE OK, 126 checks), 0 FAIL, no page errors. It took 3:09 on a fresh machine, including the first npm install.

### 2. Bug 1: kick on afro/amapiano. 4-bar renders through the Keys box, master chain on, ai-16 -> ai-17
| Request | Kit | Drums sub 30-100 Hz (dB) | Kick hits only, sub (dB) | With bassline, sub (dB) |
|---|---|---|---|---|
| drums like black coffee | Bongos -> Melodic | -17.9 -> -9.0 | -15.5 -> -8.5 | -14.2 -> -9.3 |
| make a beat like keinemusik | Bongos -> Melodic | -17.8 -> -8.9 | -15.5 -> -8.5 | -14.1 -> -9.0 |
| drums like kabza de small | Bongos -> Melodic | -17.7 -> -9.0 | -15.8 -> -8.6 | -13.9 -> -8.9 |
| make an amapiano beat | Bongos -> Melodic | -17.7 -> -9.0 | -15.8 -> -8.6 | -13.8 -> -8.8 |
| afro house drums (control, 909) | same | -8.8 -> -9.0 | -8.3 -> -8.4 | -9.0 -> -9.2 |

- Peaks were -0.5 to -0.8 dBFS, with 0 clipped samples.
- 16 kicks per 4 bars, four on the floor, as the reply says.
- **Still afro house:** the percussion sits where the plain afro house beat sits. Levels relative to the full drums:
  - Black Coffee: shaker -19.9 dB (64 hits), toms -9.2, rim -22.3.
  - Kabza: congas -6.0.
  - afro house on 909 (control): shaker -17.9, toms -9.9, rim -22.5.
  - For contrast, Böhmer's percussion is -17.5 overall, against about -9.5 on these beats.
  - On ai-16, the bongo hats and shaker were as loud as the whole kit (0 dB).
- **Reply wording:** "rolling 16th hats" at 0% swing, and "shuffled ... light swing (about 55%)" on Kabza and Amapiano. Both correct.
- **"another one" x5:** 6/6 different on all 7 references. Most-alike pair 4-7% (Fisher 91%, as before). Kit, tempo and style never changed.

### 3. Bug 2: groove words after a mouse edit
- **Setup:** "drums like disclosure" (59% swing), then bassline, chords and melody. In the drum editor, with real mouse clicks:
  - draw an open hat on an empty odd 16th;
  - erase one closed hat.
- **Checks:** a whole-song diff after each word, then one Undo.
- **28 typed words on the edited part:**
  - The other parts, tempo and key were identical in 28/28. 0 tracks and 0 kicks added.
  - The drawn hit was kept in 26/28. It was replaced only by "another one" and "new drums". Its velocity changed only on "louder hats".
  - The erased hat never came back, except with a fresh groove.
  - Each change was exactly 1 Undo step, and Undo was exact 21/21. Declines left 0 Undo steps.
- **Swing:**
  - less: 59 -> 54%. The drawn hit moved +0.08 of a 16th, which is exactly the new swing.
  - more 66%, a bit more 63%, no swing / straight 50%, bouncier 66%.
  - 39-52 hits re-timed. The count in the reply matched the measured count every time.
- **Counts in replies matched the measured counts every time:**
  - busier +16, more energy +16, add a shaker +64, hat rolls +6, faster hats +4
  - 8th / slower / less busy hats: +12 / -44..45
  - more percussion +2, add congas +8
- **Honest declines:** add open hats (17 already there), 16th hats (same steps), simpler, less busy drums, half time, add a clap.
- **Other ways of editing:** a drag that paints 4 claps, a Shift soft hit, and moving a kick. In each case "less swing" works (59 -> 54%) and "busier" adds hits with 0 lost.
- **Edited Fisher and Black Coffee:** 10 words. All right, drawn hit kept 10/10.
- **Undo / Redo:** Undo then Redo after "less swing" is exact. "less swing" x3 steps 54 -> 50 -> "already like that".
- **The live AI's actions** (11 groove / hats / vary shapes) on the edited part: 0 false claims, Undo exact 7/7. ai-16: 11/11 did nothing.
- **False claims, ai-16 -> ai-17:**
  - edited part, typed: 5 -> 0
  - live AI's actions: 11 -> 0
  - untouched beats (Disclosure, Fisher, Black Coffee x 28 words = 84): 4 -> 0
- **The dev's choice ("another one" / "new drums" replace an edited Keys beat):** it feels right to me as a producer. "new drums" clearly means start over. "another one" means a new take, as everywhere else in the app. The reply says your edits went ("a fresh groove in place of your edited one; Undo brings yours back"), and one Undo brought the edited beat back exactly, 2/2.

### 4. "make it 126" and the conversation
- **Tempo after "add a melody on a flute":** 9/9 tempo wordings set the tempo with no new track. ai-16 got 3/9.
  - The wordings: make it 126, make it 126 please, set it to 128, take it down to 118, make it 126 bpm, can you make it 124, 126 bpm, tempo 126, make it 110.
  - The AI's lone tempo action now works too (ai-16 added "Melody").
- **"make it ..." words still go to the flute:** 6/6. Softer -5 dB, louder +5, higher, brighter, 2 octaves higher, and "8 bars" (which sets the loop length).
- **16-turn conversation:** ai-17 11/16, ai-16 10/16.
  - Gained: "make it 126" (Tempo 126 BPM).
  - Still wrong on both: "and the same for the drums" (makes new drums), reverb 24 -> 25%, "a bit more", "too fast, go back to what it was" and "save it as sunday groove" (known, maker.js).

### 5. AI-16 regression
- **11 one-part comments on a full Böhmer song:** all right, with the other parts identical, 1 Undo each and Undo exact (11/11):
  - "the melody is too high"
  - "make the chords darker"
  - "make the bass deeper"
  - "brighter chords"
  - "the open hats are too loud"
  - "less busy hats"
  - "drop the chords down an octave"
  - "the keys feel a bit dull"
  - "make the bass a bit softer"
  - "lift the melody up higher"
  - "the hats are too loud"
- **Real sung bass with the fake mic** (Peggy Gou beat plus chords):
  - Only the drums played during the take.
  - The result was 10 notes on "Sung bassline". No audio track was added, and the mic was off after.
- **7 comments after the take** (louder +2.8 dB, muddy, go lower, deeper, another one, less swing, busier): the sung notes and rhythm were kept 7/7, and Undo was exact.

## Low one-liners
- "add congas" on edited Disclosure or Fisher adds rims (it says so; the dev already lists this).
- Typed "shuffle the hats" gives straight 8th hats, also on untouched beats. Same on ai-16 (maker.js).
- Typed "no hats" gives 8th hats, and "add ghost notes" gets the can't-do reply. Both known.
- "make it 50% wetter" after the flute adds a Melody track. Same on ai-16.
- In the drum editor the Melodic kit's shaker shows as "Pedal hat".
- Afro beats have a clap under the rim on 2 and 4 that the reply doesn't name. Same on ai-16.
- Right after a real sung take, "less swing" on straight drums says "Done: Already straight" and leaves an empty Undo step. Same on ai-16.
- Idea: "add a clap" on edited drums could layer a clap on 2 and 4 instead of declining.
- check.sh took 3:09 on a fresh machine, over my 3:00 target. The morning's run on its own took 2:33.

## Files (/home/claude/qa/2026-12-26-ai17/)
- Logs and results: check.log, s2b-ai16/ai17.json (renders), s2c-*.json (percussion shares), s2d-*.json (named vs played), s3-ai16/ai17.json (groove words), s3b-ai17.json (edge cases), s4-*.json (tempo), s5-*.json (conversation), s6-ai17.json (regression and sung bass).
- Scripts: js/.
- Screenshots: shots/
  - s2b-drums_like_black_coffee.png
  - s3-01-edited.png
  - s3b-drag4claps.png
  - s5-sk-qa17.png
  - s6-sung.png
  - s7-empty-beat.png
