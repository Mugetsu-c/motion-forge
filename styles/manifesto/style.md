# Манифест (`manifesto`)

A slogan film. Only type, grid and one signal colour. Fast, on the beat, and the landed text is still.
For opinion pieces, "3 rules", myths, course CTAs and announcements.

## Invariants
- Paper `#F3F0E8`, ink `#111111`, signal `#FF3D00` (one thing per beat), grid lines `#D6D0C2` 1 px. One inverted (black) beat per film.
- Display: Sofia Sans Extra Condensed 800–900, a key word set to the full frame width (`text-fx.fitSize`). Body Golos Text. Numbers/labels IBM Plex Mono.
- No images, no icons, no 3D.

## Motion grammar
- Word on screen 0.3–0.6 s; a thesis holds 0.5 s + 0.3 s per word; the final line ≥ 2 s. Cut at the fastest frame.
- Rotate entrances: word stagger (60–110 ms), grey→ink on spoken words, slot machine for the last noun, mask-rise for list items, slam (1.25–1.5 → 1).
- Grid lines draw at the start (`ui-data.lineDraw`), then stay as structure; text snaps to columns.
- Transitions: colour flood in signal, dip to black, blinds, iris. Never the same twice in a row.

## Example script (topic «Учитесь ставить задачи», ~25 s)
«Хватит коллекционировать нейросети. Новые сервисы выходят постоянно, и за всеми не угнаться. Но у всех них одна слабость:
они делают ровно то, что вы попросили. Поэтому главный навык — не знать все инструменты, а уметь ставить задачу.
Назвать цель. Дать контекст. Проверить результат. Напиши в комментариях «ЗАДАЧА» — пришлю чек-лист постановки задачи.»

Storyboard: grid draws, «ХВАТИТ» full width → «…КОЛЛЕКЦИОНИРОВАТЬ» + slot machine НЕЙРОСЕТИ / ПРОМПТЫ / СЕРВИСЫ →
inverted: «УЧИТЕСЬ СТАВИТЬ ЗАДАЧИ» word by word, signal underline under ЗАДАЧИ → 01 ЦЕЛЬ / 02 КОНТЕКСТ / 03 ПРОВЕРКА, mask-rise →
signal flood, code word.

## Don't
No fade+slide-up entrances. No more than 5 words at once (except the list). No decorative shapes that are not the grid.
