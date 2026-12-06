# QA-1 daily session · 6 Dec 2026 · full report from qa-tester (agent a5ed898e988cd9b1e)
See `.claude/work/reports/QA-1-daily-2026-12-06.md` (condensed) and `QA-1-daily-2026-12-06-bugs.json` (the two bugs, verbatim).

Verdict: main healthy. check.sh CHECK OK 2:21 fresh machine, 91 smoke checks, 0 failed; no page errors.
Bug 1 (medium, studio): paste never lands where you copied from; A → empty B doubles the song loop (src/daw.js edCopy/edPaste, base = clip.at + clip.span). No waiting branch fixes it (preview-ux-20 only makes it one Undo step).
Bug 2 (medium, studio): Quantize pushes late notes onto the loop end; invisible but still playing (src/daw.js #edQuant, no limit).
Checked: note editor in depth; long 16-bar part (no zoom); singing melody/chords/re-sing with fake mic; count-in, metronome, tempo changes, play/stop spam, loop brace moves while playing; tablets 768x1024 and 1024x768 with touch; reload mid sung take / overdub / first MIDI loop recording.
Low (not filed): tempo change while playing doubles queued notes (studio.js setTempo TR.schedT=now); reload during first MIDI loop recording loses the 8-bar length + stray raw field; Shift+Up no top limit, ArrowRight past loop end; sung-take reply mentions count-in when off; touch editor hint says Right-click/Alt+drag; no sideways zoom in note editor.
Not testable: real mic/voice, live AI, real MIDI hardware, real tablet, listening.
Files: /home/claude/qa/2026-12-06/ (bugs.json, session.log, check.log, js/, shots/).
