# Gemini CLI

- Install: `install.sh` (canonical copy in `~/.agents/skills/motion-forge`; Gemini CLI reads `~/.agents/skills` and
  `~/.gemini/skills`). Check with `/skills list`.
- Shell commands need approval unless the user enables auto-approval for `python3`/`node`/`ffmpeg`.
- Gemini models can watch video and listen to audio: after `mf.py render`, ask the model to review `out/film-vN.mp4`
  for pronunciation, timing and SFX balance (modes/review).
- Images: `images.provider: gemini` needs a paid `GEMINI_API_KEY` (image models are not on the free tier);
  otherwise use stock + code.
- If the sandbox (`--sandbox`) is on, use the render queue (see codex.md, "Sandbox").
