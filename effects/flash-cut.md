---
id: flash-cut
name: Flash cut
kind: transition
summary: "1–2 кадра белого (или акцентного) поверх, затем экспоненциальный спад альфы за 3–5 кадров; в ffmpeg — `fade=in:st=..:d=0.1:color=white`"
module: transitions.js#flash
code: T2
---
# Flash cut (`flash-cut`)

**How:** 1–2 кадра белого (или акцентного) поверх, затем экспоненциальный спад альфы за 3–5 кадров; в ffmpeg — `fade=in:st=..:d=0.1:color=white`

**Use when:** see the style that lists it; vary duration ±15–20 %, direction and easing inside the ranges above (`mf.py vary`).
