# QA-1 daily session · Sat 2 Jan 2027 · main @ 41b5e64 (product d18ef74, unchanged since 22 Nov)

**Verdict: main is healthy.**
- `check.sh` passed (CHECK OK): 93 PASS, 0 FAIL, in 2:30.
- It ran on a fresh machine (uptime 2 min, load 0.04, 2 cores), alone, before my session scripts.
- There were 0 page errors in any session script. The only console noise is the blocked Google Fonts request.

I filed 2 bugs, both medium. As the brief asked, I filed no ideas. The first low item (Song view by touch) is the one I'd file next.

## Bugs
1. **MEDIUM · assistant: when the AI fails, Keys quietly answers in Basic mode; a half-received answer hangs on "Working on it…" forever.**
   - **Setup:** a local http server with a mocked `/api/assistant`.
   - **Silent fallback:** a 500 error, a 502 HTML page, broken JSON, a dropped connection and an empty answer all fall back to `localBrain()` with no message. The header keeps saying "AI: Llama 3.3 on Cloudflare". The Worker's own "AI unavailable" (502) and "Too many requests" (429, over 30 a minute) answers end up the same way.
   - **What the user gets** during an outage:
     - "can you make the chords more emotional" adds a new Chords track.
     - "give it more of an afterlife feel" gets "I couldn't turn that into a change…".
   - **No answer at all:** 25.3 s of "Working on it…" (the 25 s abort), then the same silent fallback.
   - **Headers sent but the body stalls** (a phone losing signal mid-answer): it never ends. It was still "Working on it…" at 10, 30, 60, 120 and 180 s, because `clearTimeout(to)` runs before `r.json()`.
     - While it hangs, `ASSIST.busy` stays true, so humming into a track is ignored.
     - A new typed request still works.
   - **What's fine:**
     - A slow 20 s answer works and shows its reply at 20.2 s.
     - The typed text is kept in the chat, though a retry means typing it again.
   - Same on all 45 preview branches.
   - Likely file: src/assistant.js `handleRequest`. Owner: assistant-dev.
   - Steps:
     1. Make a beat.
     2. While the AI is down or rate-limited, type "can you make the chords more emotional".
     3. Chords 2 is added, and nothing says the AI failed.
     4. If the connection drops during the answer, the orb spins for good.
2. **MEDIUM · studio: two tabs on the same song overwrite each other's edits without a word.**
   - **Setup:** one Chrome profile. Tab A makes "Two tabs" (Drums, Bassline), and tab B opens the same song from the songs list.

     | Step | Stored song afterwards | Lost |
     |---|---|---|
     | A adds Chords | Drums, Bassline, Chords | |
     | B adds Melody 3 s later | Drums, Bassline, Melody | A's Chords |
     | A turns the drums down | Drums 76, Bassline, Chords | B's Melody |
     | B sets 126 BPM | Drums 90, Bassline, Melody | A's Chords and fader move |

   - **Both tabs say "Saved 9:22 AM"**, there is no warning anywhere, and after a reload each tab reopens whatever was saved last.
   - **Cause:** `saveNamed` writes the whole in-memory song under `PROJ.id` every 1.5 s with no version check.
   - No branch has cross-tab handling (no BroadcastChannel, storage event or locks in src on any of the 45).
   - Likely files: src/daw.js `saveNamed` / `loadNamed` / `keepLastSong`, src/studio.js `saveProject`. Owner: studio-ux-dev.
   - Steps:
     1. Make a beat and name the song.
     2. Open a second tab and open the same song.
     3. Say "add chords" in tab 1 and "add a melody" in tab 2.
     4. Reload: only one of the two parts survived.

## What I checked (numbers)
- **The AI being slow or down** (9 server modes through the real Keys box):

  | Mode | Result | Time |
  |---|---|---|
  | ok | AI reply | 0.5 s |
  | 500 | silent Basic reply | 0.33 s |
  | 502 HTML page | silent Basic reply | 0.37 s |
  | broken JSON | silent Basic reply | 0.35 s |
  | connection reset | silent Basic reply | 0.38 s |
  | empty answer | "I couldn't turn that into a change" | 0.35 s |
  | 20 s delay | AI reply | 20.2 s |
  | no answer | Basic fallback | 25.3 s |
  | body stalls | stuck on "Working on it…" | still stuck at 180 s |

  - **Two requests typed while the first is pending:** both run, and the history interleaves (user, user, assistant, assistant).
- **Two tabs:** bug 2. Each tab's Undo stays its own. Opening a second tab doesn't touch the first tab's song.
- **Keyboard only** (1366x900, from the top of the page, real Tab presses):

  | Target | Tab presses |
  |---|---|
  | Open song… | 21 |
  | Keys box | 26 |
  | Play | 51 |
  | Mixer tab | 67 |
  | First track control | 74 |

  - **The whole cycle is 322 stops,** 172 of them in Sounds (the instrument grid comes after the studio, so it doesn't block the studio).
  - **Focus ring:** every stop has a visible one (the 2 px `:focus-visible` outline).
  - **No-name stops:** none (no empty names, no 0-size stops).
  - **What works from the keyboard:**
    - I built a 4-track beat by typing, and focus stayed in the box.
    - Enter on Play plays, and Enter on Mute mutes.
    - Arrow keys move the track and mixer faders (90→87, 85→87).
    - Enter on Mixer opens the mixer.
    - In the note editor canvas (Tab-reachable), Ctrl+A selects all and ArrowUp moves the notes.
    - Enter on Open song… opens the list, and Escape closes it.
  - **Contrast** (WCAG):

    | Theme | Main text | Hints | Muted labels |
    |---|---|---|---|
    | Emerald | 15.5 | 7.5 | 8.6 |
    | Velvet | 15.7 | 7.0 | 7.6 |
    | Sapphire | 15.4 | 6.7 | 7.6 |

    Buttons are 14.1. All pass AA.
- **Tablet with touch** (820x1180 portrait with the full flow; 1180x820 landscape for the Song view, editor and note checks; hasTouch, isMobile):
  - **Layout:** no sideways scroll. The Keys box starts at 1,382 px and Play at 1,844 px on a page 8,181 px tall (known UX-4/UX-16).
  - **Keys box:** tap plus typing works.
  - **Tap-drawn note:** lands exactly (beat 14, 1 Undo step).
  - **Double-tap (fast) deletes a note.**
  - **Swiping on the piano strip:** the page doesn't scroll and no note is drawn.
  - **Tapping a part** switches it off.
  - **Long-pressing a section** opens its menu.
  - **Pinching the song area** zooms the song (6.6 → 25.2 px per bar), not the page.
  - **Track fader:** a touch drag moves it (0.55 → 0.25) with no page scroll.
  - **On-screen controller:** 3 key taps and a pad tap played 48, 52, 53 and 36. White keys are 21 px, and the keyboard scrolls 94 px sideways in portrait.
  - **Tap targets:** 91 of 97 studio controls are under 44 px, and 23 are under 24 px (checkboxes 13 px; Edit notes, Copy and Delete 19 px tall). Known since 6 Dec.
- **Long song in Song view by mouse:**

  | Setup | |
  |---|---|
  | Tracks | 8: drums, bass, chords, melody, flute, strings, choir, pad |
  | Layout | "extended club mix", 224 bars, 6 sections |
  | Song layout built in | 0.25 s |
  | Song-view redraw / track-list redraw | 2-9 ms / 14-16 ms |
  | Parts on screen / DOM nodes | 48 / 2.3k |
  | Long tasks in the whole run | 0 |

  - **Zoom and scroll:** + zoom, Shift+wheel scroll to the end, Ctrl+wheel zoom (the page itself doesn't zoom), and Fit all work.
  - **4 section drags while playing:** each landed where dropped, every start on a whole bar. The loop brace on the Drop followed it every time (range 256-384 → 128-256 → back), and the selection was kept.
  - **Resize:** +6 bars snapped to +8 (32→40). Alt+3 gave 43, and the loop range grew to 43 bars.
  - **Alt+drag** to the end made Drop 3.
  - **Undo:** 12 steps went all the way back.
  - **Moving a section while playing:** the playhead keeps its time. With the Drop looped, moving the Intro after it kept playback in the Drop without a jump.
  - **Zoomed in, scrolled right:** clicking the last part toggled the right one (Warm Pad in Outro).

## Low findings (not filed)
- **Song view by touch: sections can't be resized, and only their name drags (I'd file this next).**
  - On a touch screen each section block shows a 44x44 ⋯ in its middle: 40% of a 104-112 px block.
  - Dragging from the ⋯ does nothing, in portrait and in landscape.
  - Dragging from the name (26-32 px) moves it.
  - The 14 px resize edge never works by touch: Chrome's touch adjustment hands the touch to the ⋯ button next to it. The pointer target was `smore`, there was no 'sizing', and Intro stayed 16 bars. The mouse resize works (16 → 24).
  - The section menu has Longer/Shorter but no move.
  - Same CSS and guard on every branch. Likely files: src/head.html `@media (pointer:coarse) .sec .smore`, src/song.js strip pointerdown.
- **Short notes stretch instead of moving when grabbed in the middle.**
  - Rolling Bass notes (0.2 beat): 8 of 8 stretched at 1366, 1920, 1180-touch and 820-touch, because the 7 px resize edge covers more than half of a 15 px note.
  - **Touch is already fixed on preview-ux-4 / ux-6:** 8 of 8 moved there. The mouse case (middle of a 15 px note) still stretches on those branches.
- **Focus is lost after Mute, Solo or an instrument change.** `renderTracks` rebuilds the list, so focus goes to the page. The next Tab starts again at the first track. ArrowDown in a track's instrument menu changes it once, and the next arrow does nothing.
- **Edit notes doesn't move focus into the editor.** It takes 13 Tabs to reach it. Adding a note needs a click (the editor canvas has no add-note key).
- **Mute, Solo and per-track Play read as "M", "S" and "▶" to screen readers.** They have only a title. The zoom −/+ in the controller read "−1" / "+1".
- **The Keys box placeholder** is the browser default grey (#757575) on the dark box: about 3.8:1.
- **Pressing Space with nothing focused scrolls the page** (787 px) instead of playing (known 15 Nov; it plays inside the song area and editor). The songs dialog doesn't take focus and Tab walks behind it (known 5 Dec).
- **Two requests sent while the first is pending** interleave in the AI history (user, user, assistant, assistant).

## Not testable
The live AI (Llama), real speech, Spotify, a real tablet (Safari's touch handling may differ from Chrome's touch adjustment), real MIDI hardware or microphone, screen readers, and listening by ear.

## Files
- check.sh output: /home/claude/qa/2027-01-02/check.log
- Session log: /home/claude/qa/2027-01-02/session.log
- Bugs: /home/claude/qa/2027-01-02/bugs.json
- Results:
  - s3-taborder-*.json, s3b-ax.json (keyboard)
  - s4-port.json (tablet)
  - s5-long.json (long song)
- Scripts: /home/claude/qa/2027-01-02/js/
  - server.mjs (mock AI modes)
  - s1 AI down, s2 two tabs, s3 keyboard, s4 tablet, s5 long song
- Screenshots: /home/claude/qa/2027-01-02/shots/, notably:
  - s1b-stall-180s.png (bug 1)
  - s2-tabA-before-reload.png and s2-tabB-before-reload.png (bug 2)
  - s4d-1180-strip.png (⋯ in the middle of each section)
  - s4-port-03-editor.png
  - s3b-05-songs.png
  - s5-01-long-song.png and s5-03-after-edits.png
