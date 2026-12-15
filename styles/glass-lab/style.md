# Стеклянная лаборатория (`glass-lab`)

Calm, precise, premium. Abstract glass objects in a dark studio make invisible AI mechanics visible: tokens,
context, prediction. All geometry is procedural Three.js; optionally a CC0 studio HDRI from Poly Haven for reflections.

## Invariants
- Background `#0A0C11` with a radial glow `#16202E` behind the hero. Glass tint `#9FE6FF`, one accent per film (lime `#C6FF3D` or warm `#FF9A62`), text `#F2F5F8`.
- Glass = `MeshPhysicalMaterial({ transmission: 1, roughness: 0.04–0.16, thickness: 0.6–1.2, ior: 1.35–1.55 })` + environment map
  (HDRI or `RoomEnvironment` from three/addons). Chrome = metalness 1, roughness 0.08.
- Type: titles Unbounded 700, body Manrope, labels Martian Mono (small, tracked +4 %).
- Bloom 0.6–0.9 (2D `finish.bloom` over the rendered 3D layer is enough), grain 3 %, slight RGB split only at frame edges.

## Motion grammar
- Camera moves in families: orbit 3–5°/s, crane-up, side-track, push-through. Never the same family twice in a row.
- Moves take 0.4–0.6 s with a smear or streak on the moving glass (global `motionBlur` is too slow with transmission glass), then slow drift.
- Rack focus: blur the out-of-focus layer in 2D (draw the 3D layer twice: blurred back, sharp front) or move a DOF plane.
- Words blur in one by one (`text-fx.wordStagger` mode `blur`, 70–110 ms stagger); landed titles are still.
- One 0.5 s "breath" (nothing new) before the conclusion.

## Example script (topic «Как модель читает ваш текст», ~27 s)
«Нейросеть не читает слова так, как мы. Сначала текст режется на кусочки — токены. Иногда это целое слово, иногда часть
слова или знак. Потом модель шаг за шагом предсказывает, какой кусочек поставить следующим. Поэтому формулировка так важна:
каждое ваше слово меняет то, из чего она собирает ответ. Напиши в комментариях «ТОКЕН» — пришлю разбор, как писать запросы точнее.»

Storyboard: glass capsule with a phrase inside, «НЕЙРОСЕТЬ НЕ ЧИТАЕТ СЛОВА» → capsule explodes into slabs labelled as tokens →
slabs line up into a ribbon, orbit, focus walks slab to slab → slabs burst into a point cloud that forms the answer →
the answer floods the frame with the accent, code word.

## Don't
No sky, no columns, no UI phones (those belong to other styles). No linear gradients. No fast whip cuts.
