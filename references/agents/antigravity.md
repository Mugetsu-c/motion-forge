# Google Antigravity (app, IDE, CLI `agy`)

- Install: `install.sh` (canonical copy in `~/.agents/skills/motion-forge`, plus a link in `~/.gemini/config/skills/`
  for the IDE). Antigravity loads skills by their description; mention "motion-forge" if it does not trigger.
- Agent terminal runs commands after approval; allow `python3`, `node`, `ffmpeg` for a smooth run.
- The browser subagent is not needed: rendering is headless (render.mjs).
- Gemini 3/4 models can watch the rendered MP4 (picture + sound): use them for the review step.
- If commands run in a restricted sandbox and Chromium fails, use the render queue (codex.md, "Sandbox").

- Inline media limit (~25 MB per turn): look at the contact sheet and 3–6 frames, not a whole `out/frames/` folder of PNGs;
  for a review of the film pass a 540 px copy: `ffmpeg -i out/film-vN.mp4 -vf scale=540:-2 -crf 28 out/review.mp4`.
