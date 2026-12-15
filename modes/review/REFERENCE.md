# Review: the gate before "done"

## Automatic
`mf.py check <dir> [film.mp4]` → `out/<film>.check.json` + `out/<film>-sheet.jpg`:
size and fps, duration, integrated loudness (target −14 ±1 LUFS, true peak ≤ −1 dBTP; fps checked), freezes > 1.2 s (intended holds
are listed so you can tell), voice end vs film end (problem if the film stops < 0.3 s after the last word or runs > 2 s after it —
"dead tail"), a contact sheet every 0.5 s. Read `problems` in the JSON: the exit code alone does not fail on them.

## Looking (always)
Open the contact sheet and at least 6 full frames: the hook (0.3 s), each beat's landing, the CTA, the last frame. Check:
1. Every beat changes something visible; no two adjacent beats look the same.
2. Text is readable at phone size (open a frame at 30 % size), inside the safe zone, no clipped Cyrillic.
3. The style's invariants hold (palette, fonts, texture); the variation plan was followed.
4. Transitions land on the spoken word (compare `audio/voice.words.json` times with frames: `--frames` at those times).
5. No people/women in images unless asked; no foreign logos; credits present for stock.
6. The last phrase (the promise after the code word) is on screen while it is said; the last frame still shows the code word,
   where to write it ("в комментариях") and the promise — someone who pauses there must know what to do; the end card moves; no dead tail.
7. No glyph soup from scramble/decode effects; no line wraps mid-word; smallest text still readable at 30 % size.

The four demo reviews (Gemini 4 Carbon, 2026-12-15) found the same three faults in every film: late scene changes
(0.4–0.7 s after the phrase starts), a static end card with an unshown promise, and noisy SFX over words. Check these first.

## Listening (audio check)
- Free, automatic: `mf.py check` loudness + `mf.py words` match ratio (≥ 0.85 = the voice says the script).
- SFX sit 10–14 dB under the voice: `ffmpeg -i out/film-vN.mp4 -af ebur128 -f null -` around cue times, or listen.
- Optional listening by a model: if the agent has a model that hears audio, give it the MP4 and ask for: mispronounced words,
  clipped starts/ends, SFX masking speech, music too loud, unreadable text. Verified 2026-12-15: Antigravity CLI
  `agy -p "Посмотри и послушай out/film-v1.mp4 …" --model gemini-4-carbon-high --add-dir <project> --dangerously-skip-permissions`
  quotes the narration word for word and describes frames with timecodes. Treat its verdict as evidence, not as approval.
- If nothing can listen, say so in the report: "audio checked by numbers only, not listened to".

## Fix loop
Fix the page, `mf.py render` (new version file), re-check only what changed plus its neighbours. After 3 rounds on the same
problem, change the approach (another beat option from the style) instead of polishing.

## Report to the user
File path, duration, style (auto-picked or requested, and why), effects borrowed, voice provider, licences/credits,
and what was not verified.
