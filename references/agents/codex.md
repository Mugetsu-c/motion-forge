# OpenAI Codex (CLI / IDE / app)

- Install: `install.sh` puts the canonical copy in `~/.agents/skills/motion-forge` (Codex reads `~/.agents/skills` and
  `.agents/skills` in the repo). Codex lists skills by name only, so call it by name: "use motion-forge to make a video about …".
- **Sandbox:** Codex's default sandbox blocks Chromium (`sandbox_host_linux` / namespace errors). Two ways:
  1. Ask the user to run once, in a normal terminal: `node <skill>/engine/render.mjs serve <project>`.
     Then `mf.py render` drops jobs into `<project>/.mf-queue/` and waits for `.done` files — no browser inside the sandbox.
  2. Or run Codex with a sandbox mode that allows it (`--sandbox danger-full-access`) only if the user agrees.
- Network for `assets search`, `voice` (Piper download) needs `network_access` in the sandbox config; ask the user.
- Images: Codex's built-in `image_gen` tool is the natural provider (`images.provider: codex`). Save results into
  `assets/<slot>/vN.png` and choose by looking.
- To see frames use the image viewing tool (`view_image`) on `out/frames/*.png` and the contact sheet.
