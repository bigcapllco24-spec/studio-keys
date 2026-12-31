# QA-1 daily session · Sat 26 Dec 2026 · main @ bc2206f (product d18ef74, unchanged since 22 Nov)

**Verdict: main is healthy.**
- `check.sh` passed (CHECK OK): 93 PASS, 91 of them smoke checks, 0 FAIL.
  - First run on a fresh machine (uptime 1 min, load 0.04, 2 cores): passed.
  - Timed run on its own: 2:33.
  - A second run that overlapped my session scripts took 3:12.
- No page errors in any session script. The only console noise is the blocked Google Fonts request.

I filed 2 bugs, both medium. As the brief asked, I filed no ideas. A third candidate (Basic-mode follow-ups) is the first low item. It is the one I'd file next.

## Bugs
1. **MEDIUM · engine (plus the ARTISTS row): beats "like Black Coffee" (also Keinemusik, &ME, Adam Port, Rampa) have no real kick.**
   - The row uses the Bongos & Percussion kit. Its "kick" sample is a ~220 Hz bongo: 0.6% of its energy is below 120 Hz, against 80-95% in every other kit.
   - Keys still says "four-to-the-floor kick".
   - **4-bar renders, sub band 30-100 Hz:**

     | Render | Sub level |
     |---|---|
     | Black Coffee drums | -17.9 dB |
     | Fisher / Böhmer drums | -9.1 / -9.2 dB |
     | Black Coffee kick hits only | -15.5 dB |
     | Same 16 kick hits on Studio / 909 / Melodic | -9.0 / -8.3 / -8.5 dB |

   - Plain "afro house drums" uses the 909 kit and is fine. So only the artist references lose the kick.
   - The Amapiano style and the Kabza De Small row use the same kit (sub -17.8 dB). The log-drum bass may cover the low end there, but check it.
   - Same on all 41 preview branches.
   - Likely files:
     - src/groove.js ARTISTS row `Keinemusik|…|Black Coffee` kit:'kitBongos' (assistant-dev).
     - The kitBongos kick sample, or KIT_SAMPLE in src/instruments.js playKit, which could fall back to a real kick (sound-engine-dev).
   - Steps:
     1. New song, then "drums like black coffee".
     2. Press Play: there is no kick, only a bongo tone on 1-2-3-4.
     3. Switch the Drums sound to 909 House Kit: the kick is back.
2. **MEDIUM · assistant: after any mouse edit on the drums, swing and groove words do nothing, and Keys replies as if they worked.**
   - **Swing:** "less swing", "more swing" and "no swing" stay at 59% and reply "Medium swing, about 59%".
   - **Groove:** "make the drums busier", "less busy hats" and "add open hats" change 0 hits but reply "Groove: …" or "Hi-hats: …". On preview-ai-15/ai-16 the reply is "Drums busier (energy 4 of 5)".
   - Only "another one" is honest ("your own part").
   - Undo the mouse edit and "less swing" works again (59% → 54%).
   - **Cause:** edChanged sets gen=false, regenTrack returns null, and ACT.groove / ACT.hats build the reply anyway.
   - The live AI's groove actions use the same executor, so this is not only a Basic-mode problem.
   - It breaks the owner's rule "swing stays adjustable".
   - Same on main, preview-ai-15, preview-ai-16 and preview-se-8. Likely file: src/actions.js (assistant-dev).
   - It also happened on its own in the 21-minute session: 4 painted claps at minute 3, then "less swing" at minute 21 did nothing.
   - Steps:
     1. Type "drums like disclosure".
     2. Click Edit notes and click one empty step.
     3. Type "less swing": nothing changes.
     4. Type "make the drums busier": nothing changes, but the reply describes a groove.

## What I checked (numbers)
- **Voice notes** (WAV, MP3, M4A; sing.wav plus synthesized hums at 124 BPM: legato line, repeated notes, low bass):
  - **Import:** each import is 1 Undo step. Each "Turn into notes" is 1 Undo step and Undo is exact (12/12). The audio is muted after the conversion.
  - **Pitch:** a realistic memo (0.8 s silence before, 1 s after):

    | Hum | Notes right |
    |---|---|
    | Legato | 7/7 in WAV, MP3 and M4A |
    | Repeated notes | 11/11, every re-attack kept |
    | Bass | 3/4 (my two legato A2s had no re-attack) |

    sing.mp3 gave 6 bass notes and sing.m4a gave 6 chords.
  - **Over a 124 BPM Black Coffee beat, by voice** ("turn it into a melody / a bassline", "turn the voice note into notes", "make the voice note a melody"): every note is exactly on the beat relative to the recording (offsets 0.00 beats). The parts were on Flute (melody) and Sub Bass (bass).
  - **Leading silence:** it stays in, so the part starts 1.65 beats late until you drag it (Keys says to). The key was set to A minor from the melody.
  - **In an empty song the tempo stays 120,** so a 124 BPM hum is ¼ beat off by bar 2. That is design, not filed.
  - A pure legato hum with less than 20% silence still gives 0 notes (known, UX-10).
- **New vibes** ("another one" ×5 each, drums only):

  | Vibe | Tempo, style | Kit | Swing | Different grooves | Most alike pair | Notes |
  |---|---|---|---|---|---|---|
  | Netsky | 172, liquid, two-step | Studio Kit | 0% | 6/6 | 95% | |
  | Liquid dnb | 172, liquid | Studio Kit | 0% | 5/6 | | 1 exact repeat; 11/11 on preview-se-8, so not filed |
  | Black Coffee | 120, afro | Bongos | 0% | 6/6 | | no kick (bug 1) |
  | Afro house at 122 | 122, afro | 909 | | 6/6 | | |
  | Fisher | 127, tech house | 909 | 53% | 6/6 | 90% | mean 73% |
  | Typed taste "Kaytranada, Disclosure" (panel) → "make a beat" | 112, Kaytranada / deep house | Hip-hop Kit | 57% | 6/6 | | |
  | "i like kaytranada and disclosure, make me a beat" | 132, Disclosure UKG | Studio Kit | 59% | 6/6 | 83% | |

  Tempo, kit and style never changed on "another one".
- **Drum editor by mouse** (Disclosure beat, 132 BPM):
  - Click add, a drag that paints 8 steps, click erase and Shift soft hit (0.55): each is 1 Undo step. A 5-step Undo walk was exact, and Redo was exact.
  - **Playback follows at once:** a hit drawn 1.5 beats ahead played in the same pass (0.60 s later). A kick erased ahead didn't play.
  - **Undo/Redo ×4 while playing:** 106 notes scheduled, 1 doubled (close to the known cyc / tempo doubling).
  - There is no per-drum mute/solo and no swing control in the editor.
- **Long session:** 21.3 minutes of continuous Loop playback (Böhmer, 8 bars at 122 BPM, 6 → 8 tracks incl. 2 voice notes), with 22 edits about one a minute (mouse, Keys, mixer, theme, import, undo/redo, save, quantize).

  | Measure | Start | End / overall |
  |---|---|---|
  | JS heap | 65 MB | 67-70 MB, 67 MB after GC |
  | DOM nodes | 6.2k | 7.6k (2 more tracks) |
  | Live voices | | 28-53, never growing |
  | Notes scheduled | | 41,381 (532 per pass), 0 doubled |
  | Late notes | | 11, max 45 ms, all at "turn into notes" (235 ms on the main thread) and Delete |
  | Frames | | median about 57 fps, worst window 44 fps |
  | Long tasks | | 138 (about 6.5 a minute, max 112 ms), steady from start to end |
  | UI open editor + redraw | 20-49 ms | 20-40 ms |

  0 page errors.
- **Typed conversation, Basic mode, 16 turns** through the real Keys box (Fisher tech house): 9/16 right on main.
  - **Right:** drums, bassline, bass louder, chords, different chords, undo that, mute drums, flute melody, 126.
  - **Wrong:** see the first low items.
  - **On preview-ai-16:** 10/16. "ok bring them back" is fixed and "no, the other one" now asks which part. But "make it 126" broke (see low items).

## Low findings (not filed)
- **Follow-ups in Basic mode change the wrong thing (I'd file this next).**
  - "and the same for the drums", "same for the drums" and "the drums too" after "make the bass a bit louder" replace the drum groove with a new one.
  - "and the bass" after "turn the chords down a bit" writes a new bassline.
  - "same on the melody" after "more reverb on the chords" adds Melody 2 on main and replaces the melody on the branches.
  - "do the same to the drums" works on AI-9/15/16 (it only describes them). Everything else is the same on preview-ai-9/15/16 (src/maker.js).
- **Branch regression on preview-ai-9/15/16:** "make it 126" right after "add a melody on a flute" adds a "Melody 2" track instead of setting the tempo. Main sets 126. "make it 126 bpm" works. Worth fixing before AI-9 is approved.
- **More conversation misses on main:**
  - "no, the other one" (after undo) makes new drums.
  - "a bit more" (after "put some reverb on the chords"), "ok bring them back" (after a mute) and "too fast, go back to what it was" get the can't-do reply.
  - "save it as sunday groove" saves as "Untitled song" and remakes the drums (the known 'save the beat' class).
- **"put some reverb on the chords" moves 24% → 25%** (inaudible), and the reply says "Reverb on Chords: 25%".
- **Drawn drum hits ignore the groove's swing.** A clicked or painted odd 16th lands straight while the beat's own odd 16ths sit 0.18 of a 16th late. That is about 20 ms early at 132 BPM and 59% swing. Same on every branch (daw.js paintStep).
- **Drum velocity lane:** hits on the same step share one bar position, and a drag picks the first one (here the closed hat, not the clap I meant) unless you select first.
- **Drum editor labels:** congas show as "Low tom", and Keys' groove reply says congas.
- **Black Coffee reply:** says "shuffled 16th hats" but the swing is 0 (measured 50%).
- **"I like Kaytranada and Disclosure, make me a beat"** uses only the last name. Disclosure maps to UKG at 132 BPM with a reese bass (most of their house tracks are 120-128).
- **Running "Turn into notes" again** on the same voice note adds a second identical "→ notes" track.
- **Leading silence** in an imported voice note isn't trimmed (the part starts 1.65 beats late until dragged). In an empty song the voice note's tempo isn't used.

## Not testable
The live AI (Llama), real speech, Spotify, real MIDI hardware or microphone, a real phone, and listening by ear.

## Files
- check.sh output:
  - /home/claude/qa/2026-12-26/check.log (fresh-machine run)
  - /home/claude/qa/2026-12-26/check3.log (timed alone, 153 s)
  - /home/claude/qa/2026-12-26/check2.log (overlapped, 192 s)
- Session log: /home/claude/qa/2026-12-26/session.log
- Results:
  - s1.json (voice), s2.json (vibes), s2b.json (kick), s3.json (drum editor), s4.json (long session), s4.out
  - s5-main.json / s5-ai16.json (conversation), s5b.out (follow-ups on main / ai-9 / ai-15 / ai-16)
- Bugs: /home/claude/qa/2026-12-26/bugs.json
- Scripts: /home/claude/qa/2026-12-26/js/
- Test audio: /home/claude/qa/2026-12-26/audio/ (memo-legato/repeats/bass-124 WAV, MP3, M4A; mk.py) and kit samples in /home/claude/qa/2026-12-26/kits/
- Screenshots: /home/claude/qa/2026-12-26/shots/, notably:
  - s2-03-Black_Coffee.png
  - s3-02-after-draw.png
  - s1-02-beat-lead-notes.png
  - s4-02-mixer.png
  - s4-06-end.png
  - s5-01-end.png
