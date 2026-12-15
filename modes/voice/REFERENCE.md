# Voice

`mf.py voice <dir> [--provider auto|elevenlabs-mcp|elevenlabs-api|piper|edge|file] [--in take.mp3]` reads
`script.txt` and writes `audio/voice.wav` (48 kHz mono, loudness-normalised to −16 LUFS for the mix).

| Provider | When | Cost / licence |
|---|---|---|
| `elevenlabs-mcp` | the agent has the ElevenLabs MCP server (best quality, voice clones) | user's ElevenLabs credits |
| `elevenlabs-api` | `ELEVENLABS_API_KEY` is set and `voice.elevenlabs_voice_id` in config | user's credits |
| `piper` (default free) | nothing else configured; offline after the first download | free; voices `ru_RU-denis-medium` / `ru_RU-dmitri-medium` (CC0 data). Do not use `ruslan` for commercial work (non-commercial) |
| `edge` | user explicitly asks for Microsoft Edge voices | free but terms unclear: personal use only |
| `file` | user recorded their own voice or you got a take from MCP | — |

`auto` = ElevenLabs API if key + voice id exist, otherwise Piper. It never spends credits on its own when the key is missing.

## ElevenLabs through MCP (recommended when available)
1. Setup once: connect the hosted MCP server `https://api.elevenlabs.io/v1/mcp` in the agent (Claude Code:
   `claude mcp add --transport http elevenlabs https://api.elevenlabs.io/v1/mcp`; others: see their MCP docs) or install
   the ElevenLabs plugin. Put the voice id in `~/.motion-forge/config.json` → `voice.elevenlabs_voice_id`.
2. `mf.py voice <dir> --provider elevenlabs-mcp` prints the exact text, voice id and model, and exits with code 3.
3. Call the MCP speech tool with that text, the voice id, model `eleven_v4` (or the config model), **one generation**.
   Download the result (the MCP returns a URL) to `audio/take.mp3`.
4. `mf.py voice <dir> --provider file --in audio/take.mp3`.
Never call generation again "to retry": each call is a paid take. Ask the user before a batch of many films.

## Word times
`mf.py words <dir> [--model small|medium]` runs faster-whisper locally (free) and aligns to `script.txt`, so the
words are spelled as in the script. Output `audio/voice.words.json`: `{"words":[{"text","start","end"}], "matched": 0.97}`.
`matched` below 0.85 means the voice did not say the script (wrong take, numbers read differently): fix before building.

## Pace
Russian voice ≈ 2.2–2.6 words/s. 60–70 words ≈ 26–29 s. Piper `piper_speed` < 1 is faster (length scale).
For a calmer style (glass-lab, blueprint) keep 2.2 w/s; for manifesto 2.6.
