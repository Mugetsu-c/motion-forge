---
id: camera-shake
name: Тряска камеры
kind: camera
summary: "Сумма 2–3 синусов разной частоты с seeded фазой, амплитуда 2–8 px, затухание `exp(-k·t)`"
module: time-camera.js#shake
code: C4
---
# Тряска камеры (`camera-shake`)

**How:** Сумма 2–3 синусов разной частоты с seeded фазой, амплитуда 2–8 px, затухание `exp(-k·t)`

**Use when:** see the style that lists it; vary duration ±15–20 %, direction and easing inside the ranges above (`mf.py vary`).
