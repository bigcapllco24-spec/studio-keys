# UX-24 build report (studio-ux-dev, agent a43231ae9d490bab5) · 6 Dec 2026
Branch preview-ux-24 (on preview-ux-20), head e3ad2c2. check.sh CHECK OK (96 smoke checks, no page errors). main untouched.

What changed:
1. Ctrl+V: clipboard remembers its part+pattern. Into another part or pattern → same bar and beat (pattern into empty pattern never grows the song, no "doubled" toast). Ctrl+X then Ctrl+V → back where cut. Ctrl+C then Ctrl+V in the same part+pattern and Ctrl+D → right after (only cases that can grow the loop). After any paste the clipboard moves to where it was pasted, so Ctrl+V again lays the next copy right after (Ableton).
2. Quantize: a note rounding onto the loop end wraps to beat 0 (like loop recording), unless the same pitch already starts there (then last grid step). Lengths trimmed to the loop end. Also rescues notes already at/past the end.
3. Arrows: Right skips a move that would push a note's end past the loop; Up/Down (and Shift) skip a move that would take any selected note outside MIDI 0-127 (whole move skipped so chords keep shape). Editor transpose buttons got the same limit.
One Ctrl+V / one Quantize = one Undo (UX-20 kept).
Files: src/daw.js +18/-6; tests/smoke.mjs +22 (4 checks, after the UX-20 check at the end); index.html rebuilt.

Tests (before → after): A → empty B: loop 4→8 + toast → 4→4, 19 notes match A, 1 Undo, smoke 96→96 bars. Bar 2 melody → chords: bar 3 → bar 2. Ctrl+X beats 1-2 + Ctrl+V: 3/4/4.5 → 0/1/1.5, 1 Undo. Ctrl+D bar 1: beat 4 (unchanged). Note at 15.75 quantize 1/4: beat 16 (18/19 visible) → beat 0, 19/19. Same pitch on beat 0: stays 15. Note 13.9 len 4: start 14, trimmed 2. Note 120 Shift+Up + Right at end 16: 132/16.25 → 120/16.
Left: pasted note lengths near the end can still run past the loop end (start inside, stays visible); mouse drag up/down in the piano roll has no 0-127 limit (one-line follow-up). No Worker change.
