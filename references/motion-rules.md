# Motion rules (house defaults; a style may override)

Sources: HyperFrames motion guides, Remotion docs, Emil Kowalski's design-engineering notes, measurements of the two
pilot reels. Numbers are starting points, not laws.

## Timing
- 30 fps. A beat = a visible state change; 1.5–4 s per beat in reels, holds up to 7–10 s only for demos.
- Alternate dense passages (cuts 0.13–0.8 s) with holds (1.8–3 s). Pause 0.3–0.75 s before the payoff; final line ≥ 2 s.
- Exits are 40–50 % shorter than entrances. A landed title is dead still (no idle wobble on text).
- Transitions 4–8 frames for energetic styles, 10–18 for calm ones. Cut at the fastest frame of a move, not at rest.
- 3–5 transition types per film; never the same one twice in a row; hard cuts ≤ 1/3 of beat changes.
- On a music bed: frames per beat = fps·60/BPM, computed from the beat index (no accumulated rounding).
- **Sync to the spoken phrase.** A scene change lands on the first word of its phrase (−0.1…+0.1 s of `W('word')`); the old
  screen never stays while the narrator already says the next thought. A late cut by 0.4 s reads as broken.
- **The CTA beat shows the promise.** After the code word the voice says what the viewer gets ("пришлю чек-лист"): put it
  on screen while it is said, and keep the action on the last frame (code word + "в комментариях" + promise), not the code word
  alone. The end card keeps moving (drift, pulse, draw-on); aim 1–1.5 s after the voice ends, then stop (`check` flags > 2 s).

## Easing
- Entrances: `outExpo`, `outQuint` or a spring with damping 0.7–0.85 (reads premium); overshoot 3–8 % for buttons and chips.
- Exits: `inCubic`/`inQuad`. Camera moves: `inOutCubic`, or a speed ramp (fast middle, long deceleration).
- Never linear for anything that starts or stops in frame (except tickers and continuous drift).

## Stagger
- Words 60–120 ms, letters 20–40 ms, list items 40–80 ms, cards 3–4 frames.
- Vary the entrance type inside a film: blur-in by words, grey→ink, line blur, per letter, from behind an object,
  slot machine, mask rise. Never "fade + slide up" for everything.

## Layout
- 1080×1920. Safe zone for key text: y 288–1248 (top-safe for UI overlays: y ≥ 220; bottom UI of the app covers y > 1550),
  x 120–960. Captions/subtitles, if any, in y 1250–1500.
- Hero scale contrast ≥ 3:1 (big thing vs small labels). Composition changes every beat; same layout never twice in a row.
- Max 5–7 words of display text at once on a phone.
- Smallest text ≥ 44 px x-height at 1080×1920 (labels, «подпишись», hints); nothing important right of x 960 in y 850–1650 (app buttons).
- No scrambled glyph soup (`+//—`) in place of a word: decode/scramble effects resolve within 0.15 s and never wrap the line.

## Type
- Avoid the "generated design" defaults for display type: Inter, Space Grotesk, Geist, JetBrains Mono. (Inter Tight is
  allowed in the two pilot styles because it is part of their measured look.)
- Every bundled font has Cyrillic. Cyrillic sets ~10–15 % wider than Latin: measure, never guess.

## Variety
- Invariants: palette roles, fonts, texture, 1–2 signature moves. Variables: everything else, from pools and ranges.
- Seeded randomness only (`MF.rng`); the seed comes from `plan/variation.json`.
- Choose camera paths from 3–4 families per 3D style (fly-through, orbit, crane, side track); not the same family twice in a row.

## Sound
- Voice at −16 LUFS before the mix, final film −14 LUFS integrated, true peak ≤ −1 dBTP.
- SFX 10–14 dB under the voice, on animation events (±1 frame), never on every event: 1 sound per 0.5–1 s at most.
- A low "impact" on the 3–5 biggest moments only.
