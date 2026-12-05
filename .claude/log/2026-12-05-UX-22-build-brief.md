# UX-22 · Build mode (bug fix, no gate 1) · studio-ux-dev · 5 Dec 2026 (Sat 10:13 IST check-in)
Read `.claude/agents/studio-ux-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The sections that matter most here:
- "Owner rules from 19 Nov 2026": *MIDI controllers: sustain and the standard buttons work on every device; knobs map to effects automatically on any controller, not only the Akai, with a manual learn option (UX-15).*
- "Quality bar": no console errors; the page stays responsive; every change that touches the song is undoable.

## GitHub is READ-ONLY right now (important)
Claude can't push to GitHub at the moment. Commit on your local branch as you go (WIP commits fine), but do NOT `git push`. When you're done, write the branch as a patch file: `git format-patch origin/preview-ux-15..preview-ux-22 --stdout > /home/claude/handover/preview-ux-22.patch`. The lead saves it in the claude.ai project so it survives a restart.

## Branch
Build on top of UX-15 (same MIDI code; UX-15 waits for the owner at gate 2):
`git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ux22 && cd /home/claude/sk-ux22 && git checkout -b preview-ux-22 origin/preview-ux-15`.
Work only in `/home/claude/sk-ux22` (another developer works in another folder at the same time). Rebuild `index.html` with `python3 tools/build.py` before each commit.

## The bug (tester's 5 Dec daily session; HQ bug qa-2026-12-05-1, medium)
Unplugging a MIDI keyboard (or a cable or Bluetooth dropout) while keys or the sustain pedal are held leaves those notes ringing forever. The app shows "disconnected" and "No controller" but never releases the held keys or the pedal. Warm Pad chord still at -19 dB RMS 10 s after the unplug; keys stay lit on the on-screen piano. With the pedal down, sustain stays latched: later notes from the computer keys or on-screen piano ring on too, even after plugging back in, until the pedal is pressed and released again. Only "All notes off" stops it. Same on main and preview-ux-15. Tester's pointer: `src/midi.js` refreshInputs / onPrimaryChange, `src/play.js` `active` / setSustain.
Steps: plug in a keyboard, Warm Pad, hold the pedal, hold A3 C4 E4, unplug; then press J on the computer keyboard.

## What done looks like (lead's decisions; no owner choices)
- When a MIDI input goes away (statechange 'disconnected', or it disappears from `inputs` on refresh), every note that input is holding is released (normal release tail, no click), its lit keys go dark, and if the pedal was held by that input, sustain is released (notes held only by the pedal fade as on a normal pedal-up).
- Notes held from other inputs (another keyboard still plugged in), the computer keyboard or the on-screen piano are NOT cut, unless they ring only because of the dead input's latched pedal (then they release like a pedal-up).
- Replugging starts clean: no latched sustain, Flip/Reversed pedal settings from UX-15 still remembered per keyboard.
- If recording MIDI when it happens, the held notes end at the unplug time (no endless note in the take); one undo step as today.
- A short toast is fine ("Keyboard unplugged: released its notes") only if it fits the existing disconnect toast; don't add a second toast.
- Keep UX-15's behaviour intact (the pedal never flips on its own; one Flip / It's fine suggestion).

## Files
Yours: `src/midi.js`, `src/play.js` (and `src/controller.js` only if the replica needs a tiny change; list it). Add smoke lines in `tests/smoke.mjs` (fake Web MIDI input firing a real 'disconnected' statechange): held chord released within ~1 s after unplug (RMS falls / `active` empty), pedal latch cleared, a computer-key note after the unplug doesn't ring on, a second still-plugged fake input keeps its held note.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Also measure: RMS 1 s and 3 s after unplug with a held Warm Pad chord (before vs after), pedal-latch case, two-keyboard case, record-while-unplug case. Check UX-15's own smoke lines still pass.

## Report back
What changed (plain words), files and line counts, the local commit hash on `preview-ux-22` and the patch path, how you tested with numbers, anything left.
