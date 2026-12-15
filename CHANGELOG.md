# Changelog

## 0.2.0 — 2026-12-15
- Named styles: every style has a Russian `name`, an English `en` name and `aliases`. Any of them (or the id) works in
  `--style`, `--borrow`, `styles show|validate`; "в стиле Чертёж" / "style: Glass Lab" in the topic is detected by `mf.py new`.
- `styles validate` refuses names and aliases already used by another style; `styles new --from` starts with fresh names.
- `styles list` prints id, English and Russian names and aliases.
- GitHub release: README with style previews and the install prompt, CREDITS.md.

## 0.1.0 — 2026-12-14
- First release: render engine (headless Chromium + Three.js, frame-exact, parallel workers, render queue for sandboxed agents).
- `mf.py` CLI: doctor, new, styles (list/show/pick/validate/new/promote), effects, vary (seeded variety, < 60 % overlap with
  recent films), voice (ElevenLabs MCP/API, Piper, Edge, file), words (faster-whisper aligned to the script), assets
  (Openverse, Wikimedia, Pexels, Pixabay, Poly Haven), cutout (BiRefNet), frames, sfx (11 synthesized sounds), mix, render, check, record.
- 6 styles: product-breakdown, sky-parallax (from two produced reels), archive-collage, glass-lab, manifesto, blueprint.
- ~90 effects with code modules: text-fx, transitions, time-camera, finish, ui-data.
- 18 bundled Cyrillic fonts (OFL).

### Fixed (review before 0.1.0 release)
- Renderer: works through a symlinked install; static server rejects sibling-folder traversal and bad `%` URLs;
  queue checks every path incl. `--audio`, refuses `--project`, keeps the heartbeat during long renders, survives rename races;
  empty frame ranges fail clearly; temp files removed on failure; `MF_MAX_WORKERS` caps Chromium workers.
- CLI: queued jobs use absolute paths and are written atomically; the wait stops when the service dies;
  mix length follows the voice (never cuts the last words); `doctor --fix` commands run (quoted paths, Windows `.exe`);
  word gaps split evenly; `check` handles a missing film, empty words, checks fps, LUFS window is −14 ±1;
  `vary` tolerates draft styles; `styles validate <typo>` fails; `frames` clears old frames.
- From the Antigravity/Gemini test: numeric `motionBlur` no longer renders black frames; `MF.film({background})` replaces the
  white JPEG flattening (dark styles had grey flashes in `blurSwap`); `W()` prefers the exact word; mix length follows the voice;
  `doctor` creates `~/.motion-forge/config.json`; built-in SFX levelled to one average, softer `ding`; `greyToInk` takes `times`;
  docs fixed (`stagger`, `await MF.three`, words key `text`, 2.3 words/s, glass + `alpha` gotcha, Antigravity 25 MB media limit).
