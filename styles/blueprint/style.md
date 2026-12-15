# Чертёж (`blueprint`)

"Let me draw it." An engineering explanation on blueprint paper: every part of the diagram appears the moment the
voice names it. For how agents, automations, RAG and tool chains are built.

## Invariants
- Blueprint `#0D3B6E` with a radial glow `#164C86`; graph paper (5 mm minor + 25 mm major lines in `#7FC8FF` at 15/30 %).
- Lines `#E8F1FF` 3–5 px; secondary lines `#7FC8FF`; mark `#FFD23F` for one thing at a time; warn `#FF6B5A` only for warnings.
- Type: titles Tektur 600, labels IBM Plex Mono caps tracked +6 %, body IBM Plex Sans, hand notes Caveat 700 (1–3 words).
- Finish: scanlines 6 %, grain 4 %. No filled shapes except light hatching.

## Motion grammar
- `ui-data.lineDraw` for every stroke, 0.3–0.7 s, ease-out; arrows get their head at the end.
- Iso blocks "extrude": outline first, then the side faces grow by 18–34 px.
- `ui-data.pulse` runs a bright dot along graph edges; the node it reaches blinks once.
- Labels type in (`text-fx.typewriter`), dimension callouts (`ui-data.callout`) with end ticks.
- One punch-in on the key node; iris out of a node for the final transition. Graph paper has slight parallax under the diagram.

## Example script (topic «Что такое ИИ-агент», ~28 s)
«Что такое ИИ-агент? Нарисуем. В центре — языковая модель: она умеет рассуждать и писать текст. Сама по себе она ничего
не делает в мире. Добавим инструменты: поиск, таблицу, почту. И замкнём цикл: модель составляет план, выполняет шаг,
проверяет результат и решает, что дальше. Вот и вся схема агента. Напиши в комментариях «АГЕНТ» — пришлю схему в хорошем качестве.»

Storyboard: circle «МОДЕЛЬ» draws, «АГЕНТ = ?» → lines to blocks «поиск / таблица / почта», label «инструменты» →
loop «план → действие → проверка», pulse runs twice → Caveat «результат», punch-in on «проверка» → iris to a clean sheet, code word.

## Don't
No photos, no 3D renders, no gradients other than the radial glow. Never show a part before the voice names it.
