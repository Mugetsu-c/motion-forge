# Архив (`archive-collage`)

Warm hand-made dossier: real photos of objects cut out and printed like a risograph, pinned on paper, sorted
with a typewriter and a red marker. Works for "let's take this apart" topics: myths, prompts, comparisons, rules.

## Invariants
- Paper `#EFE8DA` with fibre texture and gate weave in every frame (`finish.paper`). Ink `#1C1B22`, pencil `#8C8577`.
- Photos are never shown raw: halftone dots or 2-colour riso (red `#F2483B` / blue `#2E56E0`) with 1.5–3 px misregistration
  (`finish.halftone`, `finish.riso`). Each cut-out has a white paper border 6–10 px and a soft shadow.
- Type: titles Rubik Mono One (caps), body PT Serif, labels PT Mono, hand notes Caveat (1–3 words only).

## Motion grammar
- Cut-outs "slap" in: scale 1.12→1 over 3 frames on twos, 2–3 frame camera shake, a paper `pop`. Then they hold (alive by a 0.5° drift).
- Titles type in (`text-fx.typewriter`, 18–24 chars/s, caret), with a `type` SFX per 2–3 chars.
- Marker circles/underlines draw in 0.4–0.6 s with an uneven stroke (`text-fx.marker`, `ui-data.lineDraw`).
- Transitions: torn paper (signature), flash, colour flood in red, match cut on a shape. No more than 4 kinds.
- Rhythm: a new cut-out every 0.6–1.2 s; the key thought holds 2 s.

## Assets (no AI needed)
`python3 scripts/mf.py assets search "card catalog" --kind image --source openverse` → `assets fetch` → `mf.py cutout in.jpg out.png`.
Good queries: typewriter, card catalog, library drawers, archive folders, rotary phone, desk top view, file cabinet, rubber stamp.
Objects and places only, never people. Credits go to `assets/credits.json` automatically.

## Example script (topic «Промпт — это техзадание», ~27 s)
«Многие пишут нейросети так, будто произносят заклинание: пара слов — и ждут чуда. А промпт — это техзадание.
Кто ты в этой задаче? Что уже известно? Что нужно сделать? В каком виде нужен результат? Когда эти четыре пункта пустые,
модель заполняет их догадками. Когда они заполнены, она работает по вашему делу, а не по своим фантазиям.
Напиши в комментариях «ТЗ» — пришлю шаблон техзадания.»

Storyboard: typewriter slaps in, «ПРОМПТ ≠ ЗАКЛИНАНИЕ» types → drawer slides out, cards «роль / контекст / задача / формат» fan and flip →
red marker circles the empty fields of a bad prompt, Caveat notes → papers stack, torn paper reveals the formula → stamp + code word.

## Don't
No glossy gradients, no 3D, no neon. No clean vector icons (everything looks printed). No people in photos.
