---
id: dimension-line
name: Размерная выноска
kind: ui
summary: "Линия от точки детали к полке с двумя косыми засечками. Подпись ставится отдельно."
module: blueprint.js#dimension
---
# Размерная выноска

Укажите начало и конец горизонтальной полки `x1 < x2`, её высоту `y` и размер засечки `tick`.
Без `from` останется только размерная линия. Для подписи используйте typewriter над полкой.

```js
import { dimension } from '/engine/fx/blueprint.js';
dimension(ctx, t, { at: 1, from: [380, 640], x1: 290, x2: 690, y: 480, tick: 14 });
```
