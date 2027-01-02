# UX-32 · Build mode (bug fix, no gate 1) · studio-ux-dev · 2 Jan 2027 (Sat 09:13 IST check-in)
Read `.claude/agents/studio-ux-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The lines that matter most here:
- "Quality bar": *Every change is undoable (anything that changes the song goes through `saveProject`).*
- The app keeps people's songs, recordings and sounds in their own browser: never lose a user's work without telling them, and never delete anything the user didn't ask to delete.

## Branch (push as you go)
Build from `main`: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ux32 && cd /home/claude/sk-ux32 && git checkout -b preview-ux-32 origin/main`.
Work only in `/home/claude/sk-ux32`. Rebuild `index.html` with `python3 tools/build.py` before each commit. **Commit and `git push -u origin preview-ux-32` after each step** (WIP commits are fine; never push `main`). Those pushes are how another lead session knows this run is alive.
Many branches wait for the owner. UX-18 (fixed-width save status, 'Saving…') and UX-29 (storage full: 'Storage full' header, `studiokeys.songWait`, saveNamed retries) touch the same save code: keep the change small and local, stay compatible with both, and in the report say exactly which lines they share (`git fetch --unshallow` if `git diff main...<branch>` says "no merge base").

## The bug (tester's 2 Jan daily session; HQ bug qa-2027-01-02-2, medium; full text in `.claude/work/reports/QA-1-daily-2027-01-02-bugs.json`, second entry, and `QA-1-daily-2027-01-02.md`)
With the same song open in two tabs (one Chrome profile), each tab's autosave overwrites the other's edits and both say "Saved". A adds Chords, B adds a Melody 3 s later → A's Chords gone; A turns the drums down → B's Melody gone; B sets 126 BPM → A's Chords and fader move gone. `saveNamed` (`src/daw.js`) writes the whole in-memory song under `PROJ.id` every 1.5 s with no version check; localStorage `project` is shared the same way. No branch has any cross-tab handling.

## What done looks like (lead's decisions; no owner choices)
1. **A save never overwrites a newer save of the same song from another tab without asking.** Give each stored song a revision (e.g. a `rev` counter or `savedAt` plus a per-tab id) and check it before writing.
2. **The other tab finds out at once** (BroadcastChannel where available, the `storage` event as a fallback; both are browser-only, no network). When the song open in this tab was changed in another tab, show a clear bar or toast that stays until answered: "This song was changed in another tab." with **Load it** (load the newer version; this tab's unsaved edits are lost only after this explicit choice) and **Keep mine as a copy** (save this tab's version as a new song, "‹name› (copy)", and keep the other one as it is). While the question is open, this tab does not autosave over the song; the header says "Not saved" (or similar, matching UX-18's style), never "Saved".
3. A tab that only has the song open and made no edits simply reloads the newer version quietly (no question), keeping its playback position if easy.
4. Deleting a song in one tab while another has it open: the other tab says so and its next save keeps the song as a new song (no silent resurrection or loss).
5. One tab alone behaves exactly as today (no extra messages, same autosave timing). Undo stays per tab. Nothing changes in how songs are stored apart from the revision field (old songs without it load fine).

## Files
Yours: `src/daw.js`, `src/studio.js`, `src/store.js`, `src/body.html`/`src/head.html` for the bar (theme variables only, no hard-coded colours). Add smoke lines at the end of `tests/smoke.mjs` (tester's file): two pages in one browser context, edit the same song in both, the second save is refused and shows the bar; Load it gives the other tab's parts; Keep mine as a copy leaves both songs intact; a tab with no edits reloads quietly.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Also rerun the tester's two-tab sequence (A Chords, B Melody, A drums -3 dB, B 126 BPM, reloads): what each tab shows and what is stored after each step, before and after the fix.

## Report back
What changed (plain words), files and line counts, the commit hash pushed on `preview-ux-32`, how you tested with numbers, which waiting branches touch the same lines, and anything left.
