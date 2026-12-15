# Cursor

- Install: `install.sh` links into `~/.cursor/skills/motion-forge` (and the canonical copy in `~/.agents/skills`).
- Agent mode runs shell commands; allow-list `python3 */mf.py`, `node */render.mjs`, `ffmpeg` to avoid prompts.
- Viewing frames: open the PNG/JPG in the editor or attach it to the chat; the agent must look before calling it done.
- No built-in TTS: Piper (free) or ElevenLabs API key (`ELEVENLABS_API_KEY`) via `mf.py voice`.
