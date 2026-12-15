# Style author: create, refine, save and share styles

A style is a folder `<id>/` with `style.json` (machine: palette, fonts, beats with options, effects, knobs, sound) and
`style.md` (prose: invariants, motion grammar, prompts, example script, don'ts). Optional: `demo.mp4`, `preview.jpg`, `starter/` code.

Where styles live (later overrides earlier): `F/styles/` (built-in library) → `~/.motion-forge/styles/` (the user's) →
`config.styles_dirs` (a team folder) → `<project>/styles/`.

## Create from a description
1. `mf.py styles new <id>` (from the template) or `--from <existing-id>` to fork one.
2. Fill `style.json`. Names: `id` (latin slug), `name` (Russian name), `en` (English name), `aliases` (other words people
   say, unique across styles) — any of them calls the style. Required: `id, name, version, summary, best_for{goals,topics,moods}, energy 0..1, needs, format,
   look{palette,fonts,texture,safe_zone}, structure[{role,seconds,options≥2}], effects{signature,min_signature,pool,pool_pick},
   variation{knobs,notes}, sound`. Topics are lowercase Russian words or short phrases (all words of a phrase must appear in a brief).
3. Effects are ids from `mf.py effects list`. A new effect: add `effects/<id>.md` (frontmatter `id,name,kind,summary,module`) in
   `~/.motion-forge/effects/`, and its code to a JS module there if reusable.
4. Fonts: a bundled one (`modes/build/REFERENCE.md`) or add a Cyrillic OFL font file and load it with `MF.font`.
5. `mf.py styles validate <id>` must say OK.
6. Make a test film with `--style <id>`, look at it, then set `"status": "stable"` (drafts are never auto-picked).

## Create from a reference video
1. Get the file locally (the user supplies it). Extract a contact sheet: `ffmpeg -i ref.mp4 -vf "fps=2,scale=270:-1,tile=8x6" sheet.jpg`
   and dense frames around cuts; measure palette with a few pixel samples.
2. Describe, in style.md, the **mechanics** (camera paths, transition kinds and lengths in frames, how text enters, rhythm,
   what holds still), not the reference's own elements. Never copy logos, characters, footage or exact layouts of another author.
3. Turn each observed sequence into a beat role with 2–3 options; turn each repeated move into a signature effect.
4. Put measured numbers in knobs as ranges (±15–20 %) so films vary.

## Refine
Edit the user copy (`~/.motion-forge/styles/<id>/`), bump `version`, validate. If the user changes a built-in style, fork it
(`--from`) instead of editing `F/styles` — updates of the skill would overwrite it.

## Admin: add to the shared library
`mf.py styles promote <id>` validates and copies the user style into `F/styles/<id>/`. Add `demo.mp4` (≤ 3 MB, 540 px) and
`preview.jpg`, then commit and push the skill repo. Bump the skill version in `SKILL.md` metadata and note it in `CHANGELOG.md`.

## Variety contract (every style)
- Invariants: palette roles, fonts, texture, 1–2 signature moves. Everything else comes from pools and ranges.
- ≥ 2 options per beat, ≥ 3 pool effects, knobs as ranges or lists. `mf.py vary` reseeds until a new film shares < 60 % of its
  free choices with the last 3 films of the same style.
