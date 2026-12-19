# QA-1 daily session · Sat 19 Dec 2026 · main @ 11114ec (product d18ef74, unchanged since 22 Nov)

**Verdict: main is healthy.** `check.sh` passed (CHECK OK): 93 PASS, 91 of them smoke checks, 0 FAIL, in 2:34 on a fresh machine (uptime 1 min, load 0.03, 2 cores). No page errors in any session script. The only page error I saw came from my own script forcing an empty instrument value.

I filed 2 bugs, both medium. As the brief asked, I filed no ideas.

## Bugs
1. **MEDIUM · engine: picking a sound for the keyboard changes the whole song's effects, and the exports carry the change.** The 8 Effects-page knobs sit on the song bus, and picking a sound loads that sound's knob preset. Tapping Warm Pad gives every track (drums, bass, chords) Reverb 45% and Chorus 30%. Grand Piano gives 22% reverb, and a bass sound sets them back to dry. The knobs are kept for the whole browser, so every song is affected. Adding a Sound Lab sound resets all 8 knobs to neutral.
   - Bodzin loop: RMS went from -6.64 to -6.81 dBFS, and the change was only 9.6 dB below the music, so it is clearly audible.
   - A lofi song opened afterwards still had Reverb 45 and Chorus 30.
   - No waiting branch changes this. SE-11 keeps the knobs in the zip on purpose.
   - Likely files: src/fx.js `applyFxPreset` / `FX.slots`, src/instruments.js `setZone`, src/studio.js `renderGraph`.
   - Steps:
     1. Make a Bodzin beat with bass and chords and press Play.
     2. In Sounds, tap Warm Pad.
     3. Play the song again: the drums and bass now have hall reverb and chorus, and the Effects page shows Reverb 45% and Chorus 30%.
     4. The MP3 and zip exports include the reverb and chorus.
     5. Tap Sub Bass: the song goes dry again.
2. **MEDIUM · studio: deleting a Sound Lab sound silences every track that uses it.** One click on the × deletes it with no confirm and no Undo, and a sampler's audio is erased. The track keeps its notes but renders 100% silent. Until reload its menu still shows the deleted name; after reload the menu is blank. No waiting branch touches `deleteCustom`.
   - Likely files: src/store.js `deleteCustom`, the × handler in src/instruments.js, and the track list in src/daw.js, which has no "sound missing" state.
   - Steps:
     1. Download a beat as an MP3, then in Sound Lab: Bass → Extract element → Add as synth.
     2. Put the new sound on the Bassline track.
     3. Click × on its card in Sounds → My sounds.
     4. The Bassline is now silent.
     5. Reload: its instrument menu is blank (screenshot s4b-01-tracks.png).

## What I checked (numbers)
- **Getting music in and out** (Bodzin loop, 4 bars, 124 BPM):
  - **MIDI only → re-import into an empty song:** tempo 124 and 4 bars came back, as 1 Undo step. All 4 tracks came back with every note and the same lengths and velocities: bass 48/48, chords 20/20, melody 64/64, drums 120/120. Drum timing moved by less than 1/480 of a beat. Instruments were not restored (see low items).
   - **test.mid into a song that already has tracks:** 2 tracks added, the tempo stayed, and Undo removed both.
   - **sing.wav as a voice note:** 4.6 s. Turn into notes gave 6 notes each for bass, chords and melody, on the right roots (36, 40, 43, 45, 48, 43).
   - **Loop MP3:**

     | Length | Took | Size | Audio | Peak | RMS |
     |---|---|---|---|---|---|
     | 1 loop | 33 s | 183 KB | 7.74 s | -0.63 dBFS | -8.1 |
     | 4 loops | 39 s | 727 KB | 30.97 s | -0.51 | -7.3 |
     | About 1 min | 46 s | 1.45 MB | 61.94 s | -0.26 | -7.2 |

     None of them had clipping or silence.
   - **Ableton zip:** 94 s, 10.7 MB, 18 files. The Mix and 7 stems are each 7.7419 s, stereo, 44.1 kHz. There is one MIDI file per track plus "All tracks", plus song.json and a README with the right tempo, key and length. Muted voice-note audio is correctly left out.
   - **Song mode** (Short layout, 16 bars, 0:31): the MP3 took 117 s and is 33.0 s (2 s tail), peak -0.61 dBFS, RMS -7.0, 0 clipped. The song MIDI is 16 bars and re-imports as a 16-bar loop with all 7 tracks.
- **Songs manager with 7 songs** (Böhmer, Bodzin, Trap, Lofi, DnB 174, Afro, Garage): I gave each its own faders, EQ, sends and pan, one with a mute and one with a solo, some in Song mode (Club and Short), and one in D minor. I then made a copy and changed it, and deleted Trap 808 with the two-click confirm.
   - Every song reopened identical: name, tempo, key, mode, sections, every track's level, EQ, FX and notes. It also matched after a page reload and after a full Chrome restart on the same profile.
   - The copy is independent of the original.
   - The list shows tempo, length and track count.
- **Mixer and FX:**
   - **Default effects:** bass has sidechain 0.75, chords 0.55, melody 0.30.
   - **Chords reverb send** at 0, 0.4 and 0.8: RMS -26.5, -26.1, -25.2 dB; side-to-mid -13.2, -9.9, -6.4 dB.
   - **Sidechain on a held bass note:** the bass dips by -15 dB about 20 ms after each kick and recovers in about 150 ms. A pad dips by -14 dB.
   - **Track FX panel:** add Drive, remove it, Clear, then Studio preset brings back the exact role preset. Each change is 1 Undo step, and Undo is exact.
   - **Live solo/mute while playing** (master RMS):

     | State | Master RMS |
     |---|---|
     | Everything playing | -6.7 dB |
     | Solo bass | -11.8 |
     | Solo bass + chords | -11.3 |
     | Both soloed, bass muted | -24.6 (only chords play) |
     | Solo and mute cleared | -7.2 |
     | Every track muted | -33 to -74, metronome clicks only (the metronome is on by default) |

   - **Levels after reload:** faders, EQ, pan, sends and the master fader all came back identical, including in the Mixer view.
- **Sound Lab** (source: my own MP3):
   - Extract times: Bass 1.9 s (G1, triangle-like), Kick 1.5 s, Lead 1.6 s (C3, saw).
   - With the Lab sounds on tracks: Lab bass stem peak -4.1 dBFS, Lab kick -1.0, 0 clipped.
   - After a reload they are still in "Mine", and the song plays with them.
   - MP3 with Lab sounds: peak -0.57 dBFS, RMS -8.1. In the MIDI the Lab kick stays off the drum channel.
- **"Another one" variety in Basic mode** (10 per vibe):
   - Böhmer: only 6 different drum grooves out of 11, with 11 pairs that are exact repeats on the 1/16 grid.
   - Metro Boomin (trap) and Nujabes (lofi): 11 out of 11 different. Most similar pair: 98% (trap) and 94% (lofi).
   - Tempo, kit and key never changed.
   - On preview-se-8 all three vibes give 11 out of 11, with the most similar pair at 73-81%. **The Böhmer repeats are already fixed on SE-8, so I didn't file them.**
- **Phone 390x844 with touch:**
   - No sideways scroll.
   - Typing to Keys gave a Böhmer beat in 3.2 s.
   - The "Sing the bassline" chip gave 11 sung notes, and the mic turned off after the take.
   - Touch-dragging a 39 px note moved it up 2 semitones in 1 Undo step.
   - Save → New song → Open song → Open gave back an identical song.

## Low findings (not filed)
- **Exports are a little off the beat grid.** The Ableton zip WAVs (Mix and stems) come out 12 ms late: the master glue compressor and limiter each add a 6 ms look-ahead, and the loop wraps around that. The loop MP3 is about 5 ms early on main and about 21 ms late on preview-se-9. MIDI is exact. This matters when you layer the stems on Ableton's grid; I'd have filed it as a third bug. It's the same on preview-se-11, so check it in SE-9/SE-11 (src/studio.js `renderAudio`/`renderGraph`).
- **MIDI re-import loses instruments.** Program changes are written on export but ignored on import, so Deep Pad and plucks come back as Grand Piano, Deep Techno Kit as Acoustic Kit, and Chords get role "melody" (src/edit.js `importFile`).
- **MIDI import garbles non-English track names.** Names are read as Latin-1, so "sing → notes" comes back as "sing â notes". This affects accents, Hindi and arrows (src/edit.js `parseMidi`).
- **A new Lab sound doesn't show in existing tracks' instrument menus** until the track list redraws (src/daw.js `instOptions` cache).
- **"Another one" after "add chords" redoes the drums, not the chords.** Bass and chords never changed in 30 tries (`ACT.vary` defaults to drums). This is close to the known 16 Nov follow-up.
- **The phone note editor is cramped.** The 4-bar editor is 400 px wide in a 390 px screen. A 1/16 note is 8.7 px wide, and grabbing the first sung note by touch selected it but didn't move it. Its hint still says right-click / Alt (known; UX-4 territory).
- **Exports are slow on this 2-core machine.** The loop MP3 takes 33-46 s, the zip 94 s, and the 16-bar song MP3 117 s (known since 17 Nov).

## Not testable
Real microphone and voice, live AI, Spotify, real MIDI hardware, a real phone, and listening by ear.

## Files
- Session log: /home/claude/qa/2026-12-19/session.log
- check.sh output: /home/claude/qa/2026-12-19/check.log
- Bugs to file: /home/claude/qa/2026-12-19/bugs.json
- Session scripts: /home/claude/qa/2026-12-19/js/
- Screenshots: /home/claude/qa/2026-12-19/shots/
- Exported files: /home/claude/qa/2026-12-19/downloads/s1/
- Key screenshots:
  - s3-03-effects-page.png (bug 1)
  - s4b-01-tracks.png (bug 2)
  - s2-01-songs-list.png
  - s6-06-note-edited.png and s6b-06-note-edited.png (phone)
