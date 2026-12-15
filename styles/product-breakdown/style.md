# Брейкдаун продукта (`product-breakdown`)

Proven on the reel «рекламный кадр из фото кружки» (27 s, demo.mp4). The viewer sees a boring phone photo become an
ad shot step by step, and gets the code word at the end. Approved brand look: Five AI mint palette.

## Invariants (what makes it this style)
- Palette by role: mint `#19D3B5` = everything "AI did this" (chips, brackets, pixel wave dots, 3D layer edges, wipe handle,
  check mark, «✦ Создать», CTA plate). Yellow `#FFD23F` = problems and highlighted prompt words only. Dark `#07212A`
  between scenes with a soft `#0487A4` radial glow (≤35 %). Text on mint/yellow is `#07212A`. Red `#F73933` only for "no".
- Type: headlines Unbounded 700–800 or Inter Tight 800, chips and labels Inter Tight 600–700. Chips: radius 18–24 px,
  dark text on mint, small icon on the left.
- Photos stay clean (no grain on the product). Everything exact (text, UI, numbers, phone body) is drawn in code.

## Motion grammar
- Transitions 4–8 frames: camera fly-out/fly-in, swipe with motion blur, pixel wave, flash frame. Never the same twice in a row.
- Chips: spring in (damping ~0.72), leave 40 % faster. Brackets converge with a small overshoot.
- Pixel wave: square dots in mint travel from the object outward; behind the front the next state shows.
- Prompt typing 22–26 chars/s, highlighted words turn yellow as they appear, cursor moves on a curve and presses at a word time.
- Fan: 3 cards from the press point, 3-frame stagger, active highlight walks 1→2→3 on the words, chosen gets a check, the rest swipe off with blur, chosen grows to full frame.
- 3D layers: final splits into 3 tilted planes (rotateY 14–24°) with thin mint edges; chips land on their areas; planes collapse back.
- Before/after: vertical wipe with a round mint handle «‹›»; the object must sit at the same place and scale in both images.

## Beats (see style.json → structure; `mf.py vary` picks one option per beat)
hook → problem → step 1 (cut-out) → step 2 (describe) → options → explain (light/shadow/reflection) → compare → CTA.

## Image prompts that worked (Codex image_gen / any image model)
- Source photo: «Casual amateur smartphone photo, vertical 9:16, a handmade ceramic coffee mug … on a cluttered home kitchen table,
  crumbs, a dish towel, a jar and a phone charger in the background, flat dull overhead kitchen light, slightly tilted framing, mild noise,
  unremarkable everyday snapshot, no people, no text, no logos»
- Cut-out: «Exactly this … mug from the reference photo, isolated product cutout on fully transparent background, same angle, same shape,
  same glaze and speckles, clean edges, no shadow, no background» (or `mf.py cutout`)
- Ad locations (pass the cut-out/photo as reference): «Premium vertical 9:16 advertising product photo of exactly this … from the reference
  (same shape, glaze, handle), on <surface>, <light>, <mood>, commercial still life, no text, no logos». Three moods that read differently:
  dark walnut + low-key side light; white linen on travertine + morning window light; glossy podium + warm seamless backdrop + hard sun.
- CTA icon: «Glossy chrome 3D speech bubble icon with three dots inside, liquid metal reflections, slight three-quarter tilt, isolated on fully transparent background»

## Example script (27 s, 61 words)
«Это рекламный кадр. Ни фотографа, ни студии, только фото кружки с телефона. Вот исходник. Кухня, плохой свет. Шаг первый.
Вырезаю кружку. Фон больше не нужен. Шаг второй. Описываю сцену словами. Прошу три места. Беру третье. Свет, тень и отражение
нейросеть ставит сама. Сравни. Было, стало. Напиши КАДР в комментариях. Пришлю промпт целиком.»

## Don't
- No lime/other accent: mint is the brand. No posed stock people. No subtitles-style text. No static holds > 0.6 s before the CTA.

`starter/render-reference.py` is the original Python/Pillow build (all timings in the dict `C`) and `starter/original-brief.md`
the exact brief it was built from: read them for numbers, build new films on the motion-forge engine.
