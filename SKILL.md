---
name: motion-forge
description: "Makes motion-design videos (vertical reels, promos, explainers, course ads) from one sentence: writes the voice script, voices it (free Piper voice built in, ElevenLabs if connected), picks or obeys a style from a library, varies effects so no two films look identical, finds free stock photos/3D/HDRI, removes backgrounds, renders 1080x1920 frame-exact in headless Chromium with Three.js, mixes sound to -14 LUFS and checks the result. Six named built-in styles, callable by name: Product Breakdown, Sky Parallax, Archive Collage (Архив), Glass Lab (Стеклянная лаборатория), Manifesto (Манифест), Blueprint (Чертёж); auto-picked when none is named; users create, edit and save their own. Use for: сделай ролик, моушн, анимация, видео про..., рилс, промо, объясняющее видео, в стиле..., повтори стиль, добавь эффекты из..., создай стиль, сохрани стиль, make a video about, motion graphics, animated explainer, new style. Not for editing a talking-head recording."
license: MIT
compatibility: "Python 3.9+, Node 18+, ffmpeg. Works in Claude Code, Codex, Gemini CLI, Antigravity, Cursor and any agent that reads SKILL.md and runs shell commands."
metadata:
  version: "0.2.0"
---

# motion-forge

One request in, one finished vertical film out. You (the agent) make the creative decisions; the CLI does every
deterministic step the same way each time. `F` = this skill's folder. All commands: `python3 F/scripts/mf.py …`
(on Windows `py`). Node: `node F/engine/render.mjs`.

## Gotchas (read first)
- **Run `mf.py doctor` once per machine.** If something is missing it prints the install command; run `doctor --fix`
  only after the user says yes. Never install silently.
- **Sandboxed agents (Codex, some Gemini/Antigravity modes) cannot start Chromium.** Ask the user to run
  `node F/engine/render.mjs serve <project>` in a normal terminal once; then `mf.py render` works through the queue.
  Laptop or several renders at once: set `MF_MAX_WORKERS=2` (default 6 Chromium workers per render).
  See `references/agents/<your agent>.md`.
- **A film page is a pure function of time.** No `Math.random`, `Date`, CSS animation or `requestAnimationFrame` state.
  Use `MF.rng(seed)`. Any frame must render the same alone or in sequence (renders are split across workers).
- **Exact text, numbers, logos and UI are drawn in code**, never generated pixels.
- **No people in generated or stock images** unless the user asks; never women by default (house rule of the library).
- **Style ≠ copy.** A style fixes palette, fonts, texture and 1–2 signature moves; everything else varies (`mf.py vary`).
  Never reuse the previous film's scene code wholesale.
- **ElevenLabs:** prefer the ElevenLabs MCP server if the agent has it (`modes/voice/REFERENCE.md`). Without a key or MCP the
  free Piper voice is used automatically. One take per line; never regenerate "to retry".
- Licences: rembg model `birefnet-general` (MIT) only; stock via `mf.py assets` writes `assets/credits.json` — keep it.

## Atomic workflow (default: user gives only a topic)
Copy this checklist into your notes and tick it off:
1. `mf.py doctor` → fix blockers (ask before installing).
2. `mf.py new <dir> --topic "<topic>" [--goal leads|explain|promo|opinion|wow] [--style <id>|auto] [--borrow style:effect,…] [--cta "<code word>"]`
3. Write `<dir>/script.txt`: ≈2.3 Russian words per second (45 words ≈ 20 s, 65 ≈ 28 s), one idea, hook in the first sentence, CTA last
   (comment a code word). Read the chosen style's example script for tone. No invented facts or numbers.
4. `mf.py vary <dir>` → picks the style if `auto` and writes `plan/variation.json` (effects, knob values, beat options,
   seeded, different from recent films). **Follow it.** Then read `F/styles/<id>/style.md` + `style.json`.
5. Voice: `mf.py voice <dir>` (auto: ElevenLabs if configured, else Piper) → `audio/voice.wav`;
   `mf.py words <dir>` → `audio/voice.words.json` (word times; check `matched` ≥ 0.85).
6. Assets (if the style needs them): `modes/assets/REFERENCE.md`.
7. Build `scenes/film.html` from the template already copied there: `modes/build/REFERENCE.md`. Time every beat to
   word times (`W('слово')`). Hardest beat first; `mf.py render <dir> --frames 30,120,…` stills to look at, then `--preview`.
8. Sound: `mf.py sfx <dir>`, write `plan/cues.json` from your animation events, `mf.py mix <dir>`.
9. `mf.py render <dir>` → `out/film-vN.mp4` (never overwrites). `mf.py check <dir>` → loudness, freezes, contact sheet.
   **Look at the contact sheet and a few frames yourself** (`modes/review/REFERENCE.md`). Fix and re-render.
10. `mf.py record <dir>` (variety memory), then report: file, duration, style, what you did not verify.

## Styles (call by id, English or Russian name, or alias)
| id | Name | Русское имя | Best for |
|---|---|---|---|
| `product-breakdown` | Product Breakdown | Брейкдаун продукта | photo → ad shot, product and AI-tool demos |
| `sky-parallax` | Sky Parallax | Небесный параллакс | course/offer promos, big ideas, 3D objects in a painted sky |
| `archive-collage` | Archive Collage | Архив | how-to and structure topics: collage of real stock objects |
| `glass-lab` | Glass Lab | Стеклянная лаборатория | how AI works inside: tokens, models, data (Three.js glass) |
| `manifesto` | Manifesto | Манифест | opinions, rules, announcements: pure typography |
| `blueprint` | Blueprint | Чертёж | systems and architectures: agents, pipelines, schemes |

`mf.py styles list` prints all styles with aliases (user styles too). "В стиле Чертёж" inside the topic is detected by
`mf.py new` automatically; `--style "Glass Lab"` / `--style стекло` work the same as `--style glass-lab`.

## Specific requests
| User says | Do |
|---|---|
| "in style X" / "как в стиле X" | `--style X`; follow its invariants exactly, still run `vary` |
| "repeat the last film's style" | style from `~/.motion-forge/history.json` last entry; new seed |
| "style X but with effect Y from Z" | `--style X --borrow Z:Y` (or plain effect id); `vary` adds it |
| "no style named" | `--style auto` (default): `mf.py styles pick <dir>` shows why |
| "more like this reference video" / "create a style" / "save this as a style" | `modes/style-author/REFERENCE.md` |
| "change/improve style X" | user styles live in `~/.motion-forge/styles/`; `mf.py styles new X2 --from X`, edit, `validate` |
| admin: "add style to the library" | `mf.py styles promote <id>` copies it into `F/styles/` (commit to share) |
| "use my voice/recording" | `mf.py voice <dir> --provider file --in take.mp3` |
| "check / listen to the audio" | `modes/review/REFERENCE.md` (loudness, word timing, optional listening model) |
| "list effects" / "what can it do" | `mf.py effects list [--kind transition|text|camera|finish|3d|ui|data]`, `mf.py styles list` |

## Files
| Need | Read |
|---|---|
| Writing the film page: runtime API, effect modules, 3D | `modes/build/REFERENCE.md` |
| Voice providers, ElevenLabs MCP/API, Piper, word times | `modes/voice/REFERENCE.md` |
| Free photos, video, 3D models, HDRI, GIF-like emoji, cut-outs | `modes/assets/REFERENCE.md` |
| New style from a reference video or a description | `modes/style-author/REFERENCE.md` |
| Review gate, audio check, what "done" means | `modes/review/REFERENCE.md` |
| Motion rules (timing, easing, stagger, safe zone) | `references/motion-rules.md` |
| Agent-specific notes | `references/agents/{claude-code,codex,gemini-cli,antigravity,cursor}.md` |
| A style | `styles/<id>/style.md` (prose) + `style.json` (machine) + `demo.mp4`/`preview.jpg` (540 px reference render; all six styles have one) |
| One effect | `mf.py effects show <id>` |

## Settings
`~/.motion-forge/config.json` (created by `doctor` from `config.default.json`): language, voice provider and ids,
image provider (`none | codex | gemini | external`), content rules, extra style folders, offline mode.
Keys come from the environment only: `ELEVENLABS_API_KEY`, `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `GEMINI_API_KEY`.

## Done means
`mf.py check` passes (1080×1920, 30 fps, −14 ±1 LUFS, no unintended freeze > 1.2 s, the film ends 0.3–2 s after the voice;
aim 1–1.5 s), you looked at the contact sheet and at least 6 frames, every beat changes something visible, each scene change
lands on the first word of its phrase (±0.1 s), the last frame shows the code word, where to write it and the promise,
text is inside the safe zone and readable, and the report says honestly what was not checked (e.g. "did not listen", "other agents untested").
