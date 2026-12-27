# QA-1 daily session · Sun 27 Dec 2026 · main @ 34136d4 (product d18ef74, unchanged since 22 Nov)

**Verdict: main is healthy.**
- `check.sh` passed (CHECK OK): 93 PASS, 91 of them smoke checks, 0 FAIL.
- It took 2:07 on a fresh machine (uptime 1 min, load 0.04, 2 cores), the fastest run so far. It ran alone, before my session scripts.
- There were 0 page errors in any session script. The only console noise is the blocked Google Fonts request.

I filed 2 bugs, both medium. As the brief asked, I filed no ideas. The first low item ("play the beat" remakes the drums) is the one I'd file next.

## Bugs
1. **MEDIUM · studio: near the storage limit, a voice note's recording is lost with no message, and the app still says "Saved".**
   - **How it's stored:** voice-note audio is kept apart from the song, as raw 32-bit samples (about 10.6 MB per minute). The write ends in `.catch(()=>{})`, so a full store fails silently.
   - **What the user sees:** the toast says "Added hum30 (30.0 s)" and the header says "Saved 9:30 AM". After a restart the track is there but silent (render peak -inf), and its lane says "loading audio…" forever.
   - **Deleting doesn't free space:** deleting a song or a voice-note track never deletes its audio. Deleting the song with a 3-minute memo left usage at 43.9 MB before and after, with the memo still stored. A user who deletes old songs to make room still loses the next take.
   - **Repro with a 20 MB quota:** sing.wav plus three 30 s hums saved (16.4 MB). The 4th hum showed "Added" and "Saved", with SAVE_FAIL empty. After a restart it was "hum30 NO AUDIO". The other 4 came back.
   - Same on all 42 preview branches (the edit.js line is unchanged).
   - Likely files: src/edit.js importFile, src/studio.js TAKE.finish, src/daw.js (Delete song `data-pdel`, track delete/copy, loadAudioFor with no "missing audio" state). Owner: studio-ux-dev.
   - Steps:
     1. Nearly full browser storage: Import audio / MIDI → a voice memo. It says "Added" and "Saved".
     2. Reload and open the song: the track says "loading audio…" and plays nothing.
     3. Delete an old song with a memo: storage doesn't go down.
2. **MEDIUM · engine: the sounds aren't level-matched; changing sound jumps the level by up to 27 dB.** The standards ask for "matched levels".
   - **Live keys path:** I held C4 (C2 for basses) through the real keys zone and master. The median sound is -13.5 dBFS.

     | Sound | Level | vs median |
     |---|---|---|
     | Deep Pad | -31.3 | -17.8 |
     | Super Saw ("for big chords") | -25.0 | -11.5 |
     | String Pluck | -23.3 | -9.8 |
     | Warm Pad / Clean Electric Guitar | -20.4 / -20.3 | about -7 |
     | Sub Bass | -8.2 | +5.3 |
     | 808 Bass | -4.7 | +8.8 |

   - **Raw presets** (no FX, no master): 808 Bass -3.5 vs Deep Pad -30.4.
   - **In a song** (stem level vs the drums; the track strips squeeze it, but it's still clearly audible):

     | Change | Before | After |
     |---|---|---|
     | Bodzin chords: Deep Pad → Electric Piano / Strings | -21.2 | -13.0 / -13.1 |
     | Bodzin chords: Deep Pad → Super Saw / Grand Piano | -21.2 | -17.1 |
     | Bodzin bass: Rolling Bass → 808 Bass | -5.5 | -1.5 |
     | Trap bass: 808 Bass → Rolling Bass | -0.3 | -4.4 |

   - The track menu only sets `t.inst`, and there is no per-sound trim. Sampled sets are normalised in loadSet; synths are not.
   - No waiting branch touches synth.js, synth2.js or instruments.js.
   - Likely files: src/synth2.js playDarkPad / play808 / playSubBass, src/synth.js playSuperSaw / playPluck, or a per-sound trim in src/instruments.js. Owner: sound-engine-dev.
   - Steps:
     1. Load Grand Piano on the keys and play A D G on the computer keys.
     2. Load Deep Pad or Super Saw and play the same chord: much quieter.
     3. Load 808 Bass and play C2: much louder.
     4. In a Bodzin beat, set the Chords track to Electric Piano: +8 dB, and the chords cover the melody.

## What I checked (numbers)
- **First visit, fresh browser profile:**

  | | Laptop 1366x768 | Phone 390x844, touch |
  |---|---|---|
  | Page height | 5,852 px | 14,732 px |
  | Keys box starts at | 974 px | 2,066 px |
  | Play button at | 1,320 px | 2,786 px |
  | Typing → hearing beat + bass | 10.0 s | 10.2 s |

  - **Above the fold** there is only the controller and the top bar (known: 17 Nov follow-up and UX-4/UX-16).
  - **Empty states:** clear ("No tracks yet. Ask the assistant…"). Play is greyed out until there is a track.
  - **"make a beat":** House 124 on the 909 kit. "add a bass": Pluck Bass in A minor. Each reply suggests the next step.
  - **Playing:** the loop doesn't start by itself, so you press Play. The metronome is on over the beat (known).
  - **Pressing A on the computer keyboard first** on a fresh visit (no autoplay flag) starts the sound and plays the note.
  - No sideways scroll on either size, and 0 errors.
  - **Basic-mode replies:** "hi", "help" and "what can you do" get the robotic can't-do reply (known).
- **Slow device** (CDP CPU throttling; 8-track Böhmer song at 124: drums, bass, chords, melody, flute, strings, choir, pad), 16 s per case:

  | CPU | Mode | Late notes | Worst late | Main-thread gap max | Long tasks | Open editor / mixer | Click |
  |---|---|---|---|---|---|---|---|
  | 1x | Loop | 0 of 711 | | 75 ms | 0 | 5 / 1 ms | 13 ms |
  | 1x | Song | 0 of 481 | | 38 ms | 0 | 3 / 1 ms | 8 ms |
  | 4x | Loop | 24 of 715 | 21 ms | 109 ms | 4 (max 61 ms) | 8 / 3 ms | 24 ms |
  | 4x | Song | 0 | | 109 ms | 2 | 9 / 5 ms | 30 ms |
  | 6x | Loop | 28 | 42 ms | 139 ms | 10 (max 94 ms) | 10 / 6 ms | 36 ms |
  | 6x | Song | 22 | 7 ms | 157 ms | 3 | 13 / 7 ms | 51 ms |

  - **Where the late notes are:** at 4x all 24 sit in the first 100 ms after Play, the downbeat of the held parts (see low items). At 6x they come in pairs at the long tasks.
  - **Dropped notes:** none. The note count per second stayed the same at every speed.
  - **"Make it a song":** 54 ms at 1x, 61 ms at 4x, 43 ms at 6x (6 sections, 448 beats).
  - **Sung bassline** (fake mic, 7.7 s loop): 10.2 s and 9 notes at 1x; 11.5 s and 10 notes at 6x (one note split, close to the known UX-10).
  - I couldn't measure audio callback gaps headless: `playoutStats` isn't exposed.
- **Instrument sweep** (all 36 sounds and 15 kits, offline):
  - **Phrase:** 3 notes plus a held triad, release, 7 s render.
  - **Stuck or never-ending notes:** none. The tail at 5-7 s was below -76 dB for all (Warm Pad -85, Deep Pad -77 by design: 2.2 s release).
  - **Silent presets:** none.
  - **Release clicks:** no clear ones. The after/before release spike ratio is ≤1.5 for all but 808 Bass (1.9-3.0) and Pluck Bass (0.8-2.6). Both are low sines with a short release, a slight thump, not filed.
  - **Onset spikes:** only on Drawbar Organ and String Pluck (organ keys and pluck noise, by design).
  - **Velocity:** all samplers give 12 dB between velocity 0.25 and 1.0. Most synths give 0-4 dB: Drawbar Organ, Melodic Pluck, Rolling Bass, Moog, Reese, Pluck Bass and Acid ignore velocity.
  - **Kits:** every piece sounds on all 15 kits. Groove RMS ranges from -3.4 (Trap) to -15.2 dB (Stark Kit). The Bongos kick has 41.5% sub energy against 58-81% elsewhere (known, AI-17).
  - **Level spread** is bug 2.
- **Computer keyboard:**
  - **Playing:** chords A+D+G gave 3 voices, all released. Z/Z took it to C2 and A then played note 36.
  - **Latency:** keydown → noteOn median 2.2 ms (max 2.6). Audio base latency 10 ms + output 32 ms (headless). Velocity is fixed at 100.
  - **12 stuck-note traps on Strings** (it loops while held): every one released, 0 voices left. The traps were:
    - window blur while held
    - switching tab and back
    - Shift+K released in either order
    - X (octave up) while held
    - 2 (switch sound) while held
    - focusing the Keys box while held
    - Ctrl+Z while held
    - key auto-repeat
    - the same note on keyboard and mouse
    - holding a key across Stop (it rings until key-up, then releases)
    - plus the two Shift + ; / ' cases, which passed with Chrome's own key events. With real browser key values they stick (see low items).
  - **Recording over a beat** (count-in, 1/16 quantize, 2 passes, notes played up to 25 ms early or late):
    - All 8 notes landed exactly on 0, 1, 2, 3 (chord) and 4.5, 5.5, all on one "Electric Piano" track.
    - Quantize off kept the real timing (0.034 / 0.963 / 2.055).
    - The editor's Quantize snapped them to 0 / 1 / 2 / 3 in 1 Undo step.
    - Recording undo: 7 steps for 8 notes (known: one per note).
- **Storage over time** (http origin, fresh profile):
  - **13 songs saved:** loops, 16-bar loops, Song layouts (Bodzin song, Fred again.. short, Anyma full track 104 bars 3:21), mixes with pan/EQ/sends/mute/solo, D minor.
  - **Voice notes:** 5 voice notes in 4 songs (4.6 s, 30 s ×2 and 3 min), plus one turned into notes.
  - **Usage:** 43.9 MB, and the list shows all 13.
  - **Round trip:** after a page reload, 13/13 reopened identical (tempo, key, bars, mode, sections, every track's notes, mix, FX, and voice-note audio lengths). After a full Chrome restart, also 13/13.
  - **Near the quota:** bug 1.

## Low findings (not filed)
- **"play the beat" replaces your drums with a new groove (I'd file this next).** It is Basic mode, add_drums + transport. Undo restores. It is the same class as the known "save the beat", but this is a very natural first-visit phrase. It does the same on preview-ai-17 (the whole AI stack). "play it", "play the song", "press play" and "let me hear it" are fine.
- **"play it" while the loop is already playing** gets "I couldn't turn that into a change…" instead of "It's playing".
- **On a slow CPU (4x), the first downbeat after Play is late.** Chords, strings, choir and pad come 15-24 ms late (drums 7-9 ms), because loopPlay starts only 60 ms ahead (studio.js trStart(c.currentTime+0.06)). At 1x there were 0 late notes.
- **Computer keys get stuck with Shift + ; or '.** Holding ; or ' and then pressing Shift releases as ":" / '"', so the note sticks (on Strings it rings until you press the same key again, blur the window, or press All notes off). play.js keys the held map on e.key, not e.code.
- **Voice-note storage size.** Voice notes are kept as raw Float32 for the whole file even though at most 16 bars play: a 3-min memo is about 32 MB.
- **Open hats on the sampled kits** (Studio, Hip-hop, Acoustic, …) are the synth stand-in, 10 dB under the closed-hat sample. In Disclosure and Fred again.. beats (Studio Kit), the open hat sits at -25 dB vs the kick (-17 on 909), and 10 dB under the closed hats. It is the same for claps (-13 vs snare -1 to -3).
- **Synth velocity.** Most synths barely respond to velocity (0-4 dB; samplers 12 dB), so playing softer on a controller doesn't change Rolling Bass, Reese, Moog, Acid, Melodic Pluck or Organ.
- **"something chill" on an existing house beat** regrooves the 909 house drums ("Groove: four-to-the-floor…") instead of moving toward a chill vibe (Basic mode).
- **"detected A minor"** shows next to Key: auto in a brand-new empty song (SE-7 territory: "no key yet").

## Not testable
The live AI (Llama), real speech, Spotify, real MIDI hardware or microphone, a real phone or slow laptop (CPU throttling only affects the page's main thread, not the audio thread), audio dropouts, and listening by ear.

## Files
- check.sh output: /home/claude/qa/2026-12-27/check.log
- Session log: /home/claude/qa/2026-12-27/session.log
- Bugs: /home/claude/qa/2026-12-27/bugs.json
- Results:
  - s1-firstvisit.json
  - s2-slow.json
  - s3-instruments.json (sweep), s3b-loudness.json (held + as track), s3c-swap.json (in a song), s3d-kitpieces.json, s3e-live.json (live keys)
  - s4-qwerty.json
  - s5-storage.json, s5b-quota.json
- Scripts: /home/claude/qa/2026-12-27/js/
- Test audio: /home/claude/qa/2026-12-27/audio/ (hum30.wav, memo180.wav)
- Screenshots: /home/claude/qa/2026-12-27/shots/, notably:
  - laptop-01-first-view.png, phone-01-first-view.png
  - laptop-06-playing.png, phone-06-playing.png
  - s4-02-quantized.png
  - s5-01-songs-list.png
  - s5b-02-after-restart.png (bug 1: "loading audio…" on the lost voice note)
