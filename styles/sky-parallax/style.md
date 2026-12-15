# Небесный параллакс (`sky-parallax`)

Proven on the reel «Этот ролик целиком собран с помощью ИИ… напиши МОУШН» (29 s, demo.mp4). Mechanics studied from a
motion-studio reel (Autoae): living 3D in a painted sky, a contrast trick that switches motion off, a dark-space flythrough
of effects, then the method and the code word. Copy the mechanics, never the reference's elements.

## Invariants
- A painted turquoise sky `#198396` with clouds; real 3D Greek columns (terracotta `#95423A`, green marble `#1D4039`,
  aged limestone capitals) at 4–5 depths, one upside-down in the foreground with depth blur; a real playing card (thin rounded box, two faces).
- Light: warm key directional + cool fill from the sky + hemisphere; soft shadows where visible; weak bloom; vignette; print grain.
- Dark scenes are `#080609`; UI scenes light grey `#E6EBE4`/`#E2E0E3` with text `#262427`; accents neon `#9A25B1`/`#58D6DB`, yellow `#F6FF2E`.
- Type: Inter Tight SemiBold for everything (one family).

## Motion grammar (measured on the reference)
- Hook: card flies up with a back→face flip; camera pushes in; columns rotate slowly so the light changes on the flutes.
- Motion-off: flash on the word «движение», exact freeze (34 frames) of the close-up, second flash, a static wider frame (17 frames),
  then an accelerating left shift 1 → 6 → 12 → 28 → 69 px per frame. During freezes the frame difference is exactly 0.
- Effects wall: a tilted slab (66–73 % of the frame width) of rounded tiles enters bottom-right over the previous scene;
  camera flies along it, speed peak ~160 px/frame, then a long exponential deceleration; big white words land after the peak.
- Fan: 5 cards at −12°, −8°, 0°, +9°, +9°; chosen card lifts and unfolds.
- CTA button: white, guide lines, ~6 % overshoot, crossfade to a pill. Cards: 11-frame stagger. Outro: shutter to a slit in 8 frames.

## Image prompts (starters; generate 2–3 variants, choose by contact sheet)
- Sky: «Painted vintage sky, saturated turquoise #198396 with soft cumulus clouds, slight print grain, no horizon, no objects, vertical 9:16»
- Card face: «Antique playing card, ace of spades whose spade is an engraved microchip with circuit traces, aged cream paper, red and green ornament border, front view, flat, high detail, no text except A»
- Card back: «Ornate antique playing card back, red and green engraved pattern on aged cream paper, symmetrical, front view, flat»
- Column textures (if you texture the geometry): «Seamless terracotta / green marble / aged limestone texture, fine cracks, matte, tileable»
- Clouds: «Single soft painted cumulus cloud on fully transparent background»
- Effect tiles (8–12): «Abstract motion-design still: <neon infinity loop | chrome liquid blob | glass UI cards | CRT glitch | red silk ribbon |
  paper-cut landscape | isometric neon city | gold particle sphere>, dark background, vibrant, no people, no text, no logos, square»

## Example script (27.4 s)
«Этот ролик целиком собран с помощью искусственного интеллекта. Присмотрись — здесь всё чуть-чуть двигается. А теперь выключаю
движение — и картинка сразу плоская. Так выглядит большинство роликов. Такой моушн я делаю без After Effects: выбираешь эффект,
описываешь его словами — нейросеть пишет код и собирает ролик. Хочешь так же? Подпишись и напиши «МОУШН» в комментариях — пришлю
инструкцию: какие эффекты есть и как писать промпты.»

## Reference code
`starter/stone-v3.js` (procedural columns: LatheGeometry flutes, TubeGeometry volutes, broken ends), `starter/wall-v3.js` (slab of tiles in WebGL),
`starter/hook-v3.js` (camera + card), `starter/common.js`. They were written for the pilot's own page; port the parts you need into the film page.
