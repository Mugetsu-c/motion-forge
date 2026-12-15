# Claude Code

- Install: `install.sh` links the skill into `~/.claude/skills/motion-forge` (Claude Code reads only `.claude/skills`).
  Project-only: `install.sh --project <repo>` → `<repo>/.claude/skills/motion-forge`.
- Invoke: say "сделай ролик про …" or `/motion-forge …`.
- Chromium runs directly (no sandbox issue). Use subagents for parallel work if available: one for assets,
  one for voice + words, while you build the hardest beat.
- ElevenLabs: if the ElevenLabs MCP server or plugin is connected, use `--provider elevenlabs-mcp` (see modes/voice).
- Images: if Codex is installed and the user allows it, set `images.provider: codex`; otherwise stock + code.
- To look at frames use the Read tool on PNG/JPG files (contact sheet, `out/frames/*.png`).
