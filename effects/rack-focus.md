---
id: rack-focus
name: Перевод фокуса
kind: camera
summary: "Резкость переходит с ближнего плана на дальний (или наоборот) за 0,4–0,7 с; второй план размыт фильтром blur 6–14 px"
module: "runtime#withT + ctx.filter='blur(px)' (2D layers) | three: draw layer twice, blurred back + sharp front"
---
# Перевод фокуса (`rack-focus`)

**How:** draw the back layer with `ctx.filter = blur(b)` and the front sharp; animate b_back 0→12 while b_front 12→0 with `ease.inOutCubic`.
In Three.js render near and far objects to separate canvases (or layers) and blur in 2D. Good for "look here now" on the spoken word.

**With glass:** do the two passes inside one Three.js scene (blur the far layer as a plane texture), not two canvases with
`alpha: true` — transmission needs real geometry behind it (see `glass-material`).
