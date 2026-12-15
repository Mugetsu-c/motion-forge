# Build: writing `scenes/film.html`

The page is plain HTML + ES modules. The renderer serves:
- `/engine/runtime/mf.js` — the runtime (`import * as MF from '/engine/runtime/mf.js'`)
- `/engine/fx/<file>.js` — effect modules from `F/effects/` (user effects in `~/.motion-forge/effects/` are served too)
- `/engine/fonts/…`, `three` and `three/addons/…` via the import map in the template
- `/project/…` — the project folder (assets, audio, plan)

Skeleton (already in the template):
```js
import * as MF from '/engine/runtime/mf.js';
import * as TX from '/engine/fx/text-fx.js';      // text effects
import * as TR from '/engine/fx/transitions.js';  // transitions
const V = await (await fetch('/project/plan/variation.json')).json();   // seeded choices: V.knobs, V.beats, V.effects
let W, hero;
MF.film({ width: 1080, height: 1920, fps: 30, duration: 28,
  async setup() { await MF.fonts(['Unbounded', 'Manrope']); W = await MF.words('/project/audio/voice.words.json'); hero = await MF.image('/project/assets/hero.png'); },
  render(t, ctx) { /* draw the whole frame for time t */ } });
```
`duration` = voice end + 1.5–2.5 s. `motionBlur: 4` (or `{samples, shutter}`) applies to the whole film and renders N sub-frames: very slow with Three.js glass,
so use it on 2D films; for one fast move draw a smear/streak instead. Set `background` to the style's page colour: transparent
pixels (fades in `blurSwap`, `dip`, unpainted areas) land on it; the default is white.

## Runtime `MF` (engine/runtime/mf.js)
- Timing: `clamp, lerp, seg(t,a,b)` 0..1 progress, `remap, win(t,a,b,fadeIn,fadeOut)`, `ease.{linear,inQuad,outQuad,inOutQuad,…Cubic,…Expo,…Quint,outBack(k,s),outElastic}`,
  `spring(t,t0,freq,damp)`, `stagger(t,at,i,step,dur[,ease])` → 0..1, `rng(seed)` → `r()`, `r.range(a,b)`, `r.pick(arr)`, `r.int(a,b)`; `noise(x,seed)`, `drift(t,seed,amp)`.
- Voice: `W = await MF.words(url)`; `W('слово')` → start time of the first match, `W('слово', 2)` → 2nd match, `W.end(q)` → end time of that word; `W.list` → all words (last `.end` = voice end).
- Loading: `image(url)`, `sequence(dir,count,ext)` (video frames from `mf.py frames`), `fonts([...])`, `font(family,url,desc)`.
- Drawing: `rrect`, `cover(ctx,img,x,y,w,h,{zoom,ox,oy})`, `withT(ctx,{x,y,cx,cy,s,sx,sy,r,a,blend},fn)`,
  `text(ctx,str,{x,y,size,weight,family,color,align,tracking,lineHeight,maxWidth,stroke,italic,reveal,revealMode})` → `{width,height,lines}`.
- Finish: `grain(ctx,t,amount)`, `vignette(ctx,amount)`, `flash(ctx,a,color)`, `rgbSplit(ctx,px)`.
- 3D: `const G = await MF.three({width,height,fov,shadows,alpha})` → `{THREE, scene, camera, renderer, loadTex, draw(ctx)}`; build the scene in `setup`,
  move things in `render`, then `G.draw(ctx)` paints the WebGL frame onto the 2D canvas (draw 2D text after it). `MF.gltf(url)` loads .glb.
- Bundled fonts (all with Cyrillic, OFL): Inter Tight, Unbounded, Montserrat, Onest, Oswald, JetBrains Mono, Playfair Display, Rubik Mono One,
  PT Serif, Caveat, PT Mono, Manrope, Martian Mono, Sofia Sans Extra Condensed, Golos Text, IBM Plex Sans, IBM Plex Mono, Tektur.

## Effect modules (`F/effects/*.js`) — signatures
Each effect md says where its code lives: `mf.py effects show <id>` → `module: transitions.js#whip`. `runtime#x` = `MF.x`.
A module without code (only md) is a recipe: implement it in the page, and if it is reusable, add it to a module.
- **text-fx.js**: `wordStagger(ctx,t,{text,at,x,y,size,family,weight,color,align,maxWidth,mode:'blur'|'rise'|'scale',step,accent:{words,color},out})`,
  `greyToInk(ctx,t,{text,at,step | times:[s…],…})`, `typewriter(ctx,t,{text,at,cps,caret,caretUntil,…})`, `slotMachine(ctx,t,{words,at,step,…})`,
  `fitSize(ctx,word,width,{family,weight})`, `maskRise`, `decode`, `underline`, `marker`, `layout`.
- **transitions.js** (`A`/`B` are draw functions `(ctx)=>{}`): `whip, flash, dip, iris, wipe, colorFlood, blurSwap, glitch, blinds, tornPaper, pixelWave, grow`.
- **time-camera.js**: `freeze(t,[[t0,t1],…])` → `{t,frozen}` (motion-off trick), `ramp(t,keys)`, `onTwos`, `shake`, `punch`, `crash`, `camera(ctx,cam,fn)`, `parallax`, `dollyDistance`.
- **finish.js**: `halftone(ctx,src,{…})`, `riso(ctx,src,{inks,shift})`, `scanlines`, `paper`, `lightLeak`, `dust`, `duotone`, `bloom`.
- **ui-data.js**: `chip, press, promptBox, callout, cursor, brackets, phone, bubble, lineDraw, pulse, bars, donut, beforeAfter, odometer, cardFan`.
Open the file for the exact options; every function documents them in a one-line comment.

## Working order
1. Read `plan/variation.json`: use its beat options (`V.beats[i].use`), effects and knob values. Do not swap them for favourites.
2. Map beats to word times from `audio/voice.words.json`. A beat starts on its key word (±2 frames) and ends at the next.
3. Build the hardest beat first. Check stills: `mf.py render <dir> --frames 45,90,135` (PNG in `out/frames/`). Look at them.
4. Then `mf.py render <dir> --preview` (540 px) for timing; fix; then the full render.
5. Record animation events you want sounds on (`plan/cues.json`: `[{"t": 3.2, "sfx": "whoosh", "gain_db": -12}]`). Built-in SFX share one average level (−18 dB), so `gain_db` −8…−14 sits the same way under the voice for every sound.

## Rules that keep it fast and deterministic
- Draw everything every frame from `t`; cache static layers (`_kit.js` → `buf(key,w,h)`, `snap`).
- Big blurs (`ctx.filter`) cost: blur a downscaled buffer and scale up.
- Only `MF.rng(seed)` for randomness. Seed with something stable (beat index + `V.seed`).
- Text: Cyrillic is wider — measure with `MF.text` (`maxWidth`) or `TX.fitSize`. Keep it inside the style's safe zone.
- If a frame differs between a sequential and a single-frame render, some state leaks between frames: find it (canvas
  state left set, cached object mutated, time-dependent accumulation).
