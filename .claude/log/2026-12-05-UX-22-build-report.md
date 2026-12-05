# UX-22 build report (studio-ux-dev, 5 Dec 2026) · preview-ux-22 local 69dd03b (on e693b0a, base origin/preview-ux-15) · not pushed (GitHub read-only) · patch: claude.ai project claude/handover/preview-ux-22.patch
Fixed: unplugging a keyboard (or cable/Bluetooth dropout) releases what that keyboard held: keys, sustain pedal, sostenuto. Notes fade with their normal release (no click), lit keys go dark, toast "<name> unplugged: released its notes" (same disconnect toast, new wording), LCD "UNPLUGGED · NOTES RELEASED".
Left alone: notes held on another plugged keyboard, the computer keys or on-screen piano keep playing; another keyboard's pedal still down keeps sustain on; only notes ringing because of the lost pedal fade as on pedal-up. Replug starts clean; Flip/Reversed remembered per keyboard; UX-15 pedal behaviour unchanged (all UX-15 smoke lines pass).
Difference from brief: recording while unplugging ends held notes at the unplug (2.44 beats instead of running to Stop); the take is 2 undo steps, the same as lifting the keys by hand during a take.
Files (vs preview-ux-15, +73/-6): src/midi.js +28/-2 (per-keyboard HELD map, releaseInput(inp), refreshInputs treats state 'disconnected' as gone and releases, toast wording); src/play.js +1/-1 (panic clears HELD); tests/smoke.mjs +15 (1 check, fails on old build); index.html rebuilt. controller.js untouched.
Tests: check.sh CHECK OK, SMOKE OK 88, no page errors.
| Case | Before (ux-15) | After |
| Held Warm Pad chord: RMS held / 1 s / 3 s after unplug | -17.7/-18.6/-19.0 dB, 3 voices, 3 keys lit | -18.4/-40.8/-90.5 dB, 0 voices, 0 lit |
| Pedal + chord, unplug | -17.5/-18.9/-18.8, sustain stuck | -17.3/-40.5/-90.1, sustain off |
| J after unplug, 3 s after release | rings -17.7 dB | -75.6 dB normal fade |
| Replug Flipped pedal | sustain still on | off; Reversed kept |
| Two keyboards, unplug A | - | A's C4 released; B's G4 and computer C5 keep playing |
| Both pedals down, unplug A | - | B's pedal still holds |
| Recording, unplug | notes ran 5.5 beats | 2.40-2.44 beats |
Left: pitch bend / mod wheel held at unplug stays until moved or All notes off (two-line follow-up).
