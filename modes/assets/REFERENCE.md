# Assets: real photos, video, 3D, HDRI, cut-outs

Search: `mf.py assets search "<english query>" --kind image|video|model|hdri|texture|sfx|gif [--source …]`
prints candidates with licence, author, preview URL and page. Fetch: `mf.py assets fetch <dir> <url> --name <slot>
--license "<lic>" --credit "<author>" --page <url>` saves into `assets/` and appends to `assets/credits.json`.

| Source | Kinds | Key | Licence notes |
|---|---|---|---|
| Openverse (`openverse`) | images, audio | none | filter `license_type=commercial` is applied; still read each licence (CC BY needs credit) |
| Wikimedia Commons (`wikimedia`) | images, some video | none | per-file licence; many need attribution |
| Pexels (`pexels`) | photos, video | `PEXELS_API_KEY` (free) | Pexels licence, no credit required but give it |
| Pixabay (`pixabay`) | photos, video, illustrations | `PIXABAY_API_KEY` (free) | Pixabay content licence |
| Poly Haven (`polyhaven`) | HDRI, textures, models (glTF) | none | CC0; send a descriptive User-Agent (done) and credit "Powered by Poly Haven" |
| Noto Animated Emoji / Fluent Emoji | GIF-like animated stickers | none | CC BY 4.0 / MIT — use instead of GIPHY/Tenor (closed or unsuitable APIs) |

Rules:
- Query in English, concrete nouns: "card catalog drawer", "rotary phone top view", "server room corridor".
- **No people** unless the user asks (and never women by default). Prefer objects, places, textures.
- Check each candidate's preview before fetching (download the thumbnail and look at it).
- Keep `credits.json`; put credits in the post description when the licence requires it.

## Cut-outs
`mf.py cutout in.jpg out.png` (rembg with `birefnet-general`, MIT). Check the edge on a dark and a light background.
Other rembg models (`bria-rmbg`) are non-commercial: do not use.

## Video clips → frames
`mf.py frames clip.mp4 assets/clip --fps 30` → JPG sequence; in the page `MF.sequence('/project/assets/clip', count)`.

## 3D
- Procedural Three.js first (columns, glass, slabs, point clouds — see styles sky-parallax and glass-lab).
- glTF/GLB from Poly Haven (`--kind model`) → `MF.gltf('/project/assets/model.glb')`.
- Image → 3D (optional, online): Hugging Face Space TRELLIS.2 (MIT) with the agent's HF tools; check the licence of the output model.
- Depth for 2.5D parallax from a photo: Depth Anything V2 Small (Apache-2.0) on Hugging Face.

## AI images (optional)
`config.images.provider`: `codex` (Codex `image_gen`, on a ChatGPT plan), `gemini` (Gemini API image models are paid),
`external` (the agent's own image tool), `none` (stock + code only — every built-in style except product-breakdown and
sky-parallax works fully without AI images). Generate 2–3 variants per slot and choose by looking.
