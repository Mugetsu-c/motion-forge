---
id: glass-material
name: Стекло / transmission
kind: 3d
summary: "`MeshPhysicalMaterial({transmission:1, roughness:0.05–0.2, thickness, ior:1.4})` + HDRI"
code: D4
---
# Стекло / transmission (`glass-material`)

**How:** `MeshPhysicalMaterial({transmission:1, roughness:0.05–0.2, thickness, ior:1.4})` + HDRI

**Use when:** see the style that lists it; vary duration ±15–20 %, direction and easing inside the ranges above (`mf.py vary`).

**Gotcha:** transmission glass refracts only what Three.js renders. With `MF.three({alpha: true})` and no 3D backdrop it turns
opaque grey. Give the scene a background plane/HDRI (`scene.background` or a textured plane), or use `alpha: false`.
It is the slowest material on CPU rendering (~2 s per frame): keep 1–3 glass objects and no global `motionBlur`.
