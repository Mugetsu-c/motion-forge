---
id: dolly-zoom
name: Dolly zoom
kind: camera
summary: "Одновременно меняем FOV и дистанцию: `d = H / (2·tan(fov/2))`, чтобы объект держал размер, а фон «плыл»"
module: time-camera.js#dollyDistance
code: C1
---
# Dolly zoom (`dolly-zoom`)

**How:** Одновременно меняем FOV и дистанцию: `d = H / (2·tan(fov/2))`, чтобы объект держал размер, а фон «плыл»

**Use when:** see the style that lists it; vary duration ±15–20 %, direction and easing inside the ranges above (`mf.py vary`).
