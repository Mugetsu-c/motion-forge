---
id: glass-studio
name: Студия для стекла
kind: 3d
summary: "Тёмный радиальный фон, отражения студийных софтбоксов, стекло и хром в одной сцене Three.js."
module: glass3d.js#glassStudio
---
# Студия для стекла (`glass-studio`)

Создайте студию один раз в `setup`. В странице нужен import map для `three` и `three/addons/`. Окружение строится из `RoomEnvironment` через PMREM, без загрузки HDRI.

```js
import { glassStudio } from '/engine/fx/glass3d.js';
const G = await glassStudio({width: 540, height: 960, fov: 36,
  ior: 1.48, thickness: .9, roughness: .08, resolution: .7});
G.camera.position.z = 12;
G.scene.add(new G.THREE.Mesh(new G.THREE.SphereGeometry(2, 48, 32), G.glass));
```

В каждом кадре вызовите `G.light(t, 1)`, затем `G.backdrop(ctx)` и `G.draw(ctx)`. Для вывода в другом размере используйте `G.renderer.render(G.scene, G.camera)` и `ctx.drawImage(G.renderer.domElement, x, y, w, h)`. Сохраняйте пропорции буфера.

`resolution` задаёт масштаб прохода преломления. При мелком тексте за стеклом приближайте его к 1. Радиальный фон рисуется на 2D-холсте. Предметы, которые должны преломляться, размещайте в самой 3D-сцене. Для окантовки есть материал `G.chrome`, для настройки цвета — `tint` и `accent`.
