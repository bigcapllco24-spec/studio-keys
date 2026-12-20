# QA-1 daily session · Sun 20 Dec 2026 · main @ f063924 (product d18ef74, unchanged since 22 Nov)

**Verdict: main is healthy.** `check.sh` passed (CHECK OK): 93 PASS, 91 of them smoke checks, 0 FAIL, in 2:26 on a fresh machine (uptime 1 min, load 0.05, 2 cores). No page errors in any session script. The only console error is the blocked Google Fonts request from the sandbox.

I filed 2 bugs, both medium. As the brief asked, I filed no ideas.

## Bugs
1. **MEDIUM · assistant: pitch, register and tone comments about one part still add a copy, remake the part, or do nothing.** This happens on main and also on preview-ai-15, which carries AI-14 and AI-9.
   - I tested 35 new one-part comments on a full Böhmer beat in Basic mode and diffed the whole song after each one.

     | Build | Right |
     |---|---|
     | main | 19 of 35 |
     | preview-ai-15 | 24 of 35 |

   - **Still wrong on the branch:**
     - "the melody is too high" and "make the melody higher" add Melody 2.
     - "make the chords darker" and "the chords are too long" add Chords 2.
     - "make the bass deeper", "the bass is too high" and "make the bass sound darker" replace the bassline with a new one (16 → 24 notes).
     - "the open hats are too loud" and "less open hats" change nothing, but the reply lists the groove.
     - "brighter chords" now gives a new progression and changes the bass too. On main it adds +3 dB of highs.
   - Every result is one Undo step, and Undo is exact.
   - Likely files: src/maker.js (plus actions.js for the open-hat level). Owner: assistant-dev.
   - Steps:
     1. Böhmer beat with bass, chords and melody.
     2. Type "the melody is too high": Melody 2 is added.
     3. Type "make the chords darker": Chords 2 is added.
     4. Type "make the bass deeper": a different bassline replaces yours.
     5. Type "the open hats are too loud": nothing changes.
2. **MEDIUM · studio: sung chords turn the 2nd note of a minor key into a diminished chord.**
   - A sung G in F minor becomes G-Bb-Db. Keys' own progressions never use that chord.
   - **Main:** with sing.wav, 3 of 9 chords on Anyma (F minor) and 3 of 8 on Fred again.. were diminished.
   - **preview-ux-14:** with sing.wav the take moves to C major, so there were 0 of 10. With an A-B-C-E-B-A line (file sing-aminor-b.wav), 3 of 8 chords were B diminished. `chordOn` still uses `triad(k,deg)`.
   - Likely files: src/studio.js shapePart / chordOn (UX-14), src/music.js triad. Owner: studio-ux-dev, with sound-engine-dev.
   - Steps:
     1. Ask for an Anyma track.
     2. Say "let me sing the chords" and sing C E G A.
     3. Every sung G is played as G diminished.

## What I checked (numbers)
- **North-star loop, 3 new artists:**

  | Artist | Tempo, key, style | Kit |
  |---|---|---|
  | Anyma | 124, F minor, melodic techno | Deep Techno Kit |
  | Peggy Gou | 120, A minor, nu-disco | Studio Kit |
  | Fred again.. | 134, F minor, UK garage, 59% swing | Studio Kit |

  - **Beats:** "another one" gave a different groove 3 of 3 times and kept the tempo, kit and style.
  - **Singing:** sung bass gave 9-11 notes and sung chords 7-10 chords. Each take took about 11 s and the mic went off after it.
  - **"make it a song":** a full track of 96-104 bars (2:52-3:21).
    - The sung tracks were identical before and after (3/3, every note).
    - Sung bass plays in Build, Drop and Drop 2. Sung chords play in every section from Build to Outro, plus the Intro on 2 of 3 songs.
  - **4-bar render of the first Drop:**

    | Stem | Peak | RMS |
    |---|---|---|
    | Drums | -0.5 to -0.8 dBFS | |
    | Sung bass | | -13.4 / -15.0 |
    | Sung chords | | -21.6 / -23.2 |

  - **Re-singing the bass in Song mode:** it goes to Loop for the take, replaces the bass in the same sections, returns to Song mode, and turns the mic off.
  - **Timing:** the sung bass sits on the 1/16 grid. Against the fixture's note times it is 60-96 ms off on average and 195-287 ms off at worst (a 1/16 is 112-125 ms), and one note split in two. This is main's take recorder and key snap, both known (UX-10/UX-14).
- **One-part comments:** 35 new phrasings on main and on preview-ai-15, with whole-song diffs (bug 1).
  - Right on both: kick too loud, snare too quiet, hats quieter, kick needs more low end, chords too loud/bright, pads too quiet, lead too harsh/bright, more reverb on the melody, more delay on the chords, chords wider, bass needs more punch, melody too low (+5 dB).
  - Fixed on the branch only: shorter bass notes, more staccato, octave lower, melody needs more space, bass too busy, warmer bass, pads warmer.
- **Looper and live play** (fake 49-key MIDI keyboard, Peggy Gou 120):
  - Overdub without the pedal: 4 of 4 notes, exact on the 1/16 grid.
  - With sustain (CC64):
    - On main, a repeated key under the pedal loses the earlier hit. C4 E4 C4 G4 under one pedal recorded 3 notes, and G3 three times recorded 1.
    - Already fixed on preview-ux-15 / ux-22: 4 of 4 and 3 of 3 notes, the length held to the pedal-up. **So I didn't file it.**
  - With the pedal held while not recording, pedal-up releases everything (0 voices left).
  - Undoing 3 takes (11 notes) took 9 Undo presses (known: one step per note).
  - Playing live over Song playback added 0 notes.
  - Rec while the song plays switches to Loop with a count-in. The take landed 4 of 4 notes and plays in the Drop (by design).
- **Song view by keyboard** (Anyma, 104 bars, playing the whole time):
  - 15 key steps: arrows, Ctrl+D ×3, Alt+arrows ×6, Delete ×3, Shift+F10 → Rename → "Hook", Ctrl+L, Home. That gave 10 changes plus 2 in-between moves.
  - Undo walked back through every state to the start, and Redo went forward exactly to the final state.
  - Playback: 163 notes scheduled, 0 double hits, 0 stuck voices. The playhead followed the looped section when it moved (beat 353 → 258).
- **Tempo and key on a full song** (Peggy Gou with sung bass and chords, Keys melody, Short layout):
  - **Tempo:** 4 typed changes while playing (126, 118, 132, 120). The playhead was continuous and each change was 1 Undo step. 3 notes were doubled (known since 6 Dec).
  - **Key:** A minor → C minor moved every pitched track, sung ones included, by +3 (drums 0). C minor → A major moved them by -3.
  - **Loop MP3 afterwards:** 16.000 s for 2 loops (exact), peak -0.59 dBFS, RMS -8.7, 0 clipped, first hit at 0 ms, made in 13 s.
  - **Song MP3** (16 bars at 128): 32.0 s (exact, including the 2 s tail), peak -0.57 dBFS, made in 44 s.

## Low findings (not filed)
- **Key menu mode change.** Switching A minor → A major keeps the notes minor (this is UX-19's design, "mode alone keeps the tonic"). But the next "add a melody" follows the A major label: 9 minor-2nd clashes with the sung chords (C# over A-C-E, F# over G-B-E).
- **New song right after "sing the bassline".** Pressing New song in the moment between the request and the mic opening (with speech on, that is the length of Keys' spoken line) still starts the take in the new empty song and saves a "Sung bassline" there (TAKE.start / newSong).
- **Undoing the duplicate of the section you are looping stops playback.** The playhead lands on the new song end (352/352). Ableton keeps playing.
- **"less busy hats" / "fewer hats" regenerate the whole drum part.** Kick, clap and snare keep their places in the bar but all get new micro-timing (16 of 16 kicks moved). This is the same on preview-ai-15.
- **The mod wheel (CC1) isn't recorded into takes.** It only moves the live vibrato, like pitch bend (known).

## Not testable
The live AI (Llama), real speech, Spotify, real MIDI hardware or a real microphone, a real phone, and listening by ear.

## Files
- check.sh output: /home/claude/qa/2026-12-20/check.log
- Session log: /home/claude/qa/2026-12-20/session.log
- Bugs to file: /home/claude/qa/2026-12-20/bugs.json
- Scripts: /home/claude/qa/2026-12-20/js/ (s1 north-star loop, s2/s2b/s2c comments, s3 looper/MIDI, s4 Song view by keyboard, s5 tempo/key, s6 recording into a song + song MP3, s7 sung chords)
- Test tone: /home/claude/qa/2026-12-20/sing-aminor-b.wav
- Screenshots: /home/claude/qa/2026-12-20/shots/, notably:
  - s1-Anyma-2-song.png
  - s4-01-edited.png
  - s5-01-key.png
  - s7-sung-chords-main.png and s7-sung-chords-branch.png
