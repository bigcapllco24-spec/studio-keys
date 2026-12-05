# Handover: work saved while GitHub was read-only (since 28 Nov 2026)
Claude's GitHub access is read-only (push: false). Work is saved as patches in the claude.ai project "Studio Keys" under claude/handover/. When write access is back, in this order:
1. main housekeeping: `git am` claude/handover/main-housekeeping-2026-12-05.patch (09:13 IST check-in: board mirror + QA-1 5 Dec), then main-housekeeping-2026-12-05b.patch (10:13 IST check-in: UX-22/UX-23 reports, RES-8). Push main (.claude/ only).
2. preview-ai-15: `git checkout -b preview-ai-15 origin/preview-ai-14 && git am preview-ai-15.patch`; push; tester READY (re-checked 5 Dec); post test link (gate 2).
3. preview-ux-22: `git checkout -b preview-ux-22 origin/preview-ux-15 && git am preview-ux-22.patch` (3 commits, head a4598ce locally); push; tester READY + fix 1 (smoke 89); post test link.
4. preview-ux-23: `git checkout -b preview-ux-23 origin/main && git am preview-ux-23.patch` (3 commits, head 65994d4 locally, base c4e031f); push; tester READY + fix 1 (smoke 97); post test link.
Merge notes: UX-23 × UX-15 conflict on the CC vol: line in src/midi.js (take UX-15's line, add `if(typeof undoHoldSettle==='function') undoHoldSettle();` before chSet); UX-23 × UX-20 only smoke.mjs end blocks (keep both). Rebuild index.html after merges.

DONE 5 Dec 2026, 17:13 IST check-in: write access back (push: true). Main housekeeping (28 Nov logs, 5 Dec a + b) pushed; preview-ai-15 (73b928b), preview-ux-22 (809ede1), preview-ux-23 (c7d50d4) restored from the patches, check OK on each, pushed, posted to HQ for gate 2. The project patches were removed.
