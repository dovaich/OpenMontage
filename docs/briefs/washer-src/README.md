# «الغسالة النووية» (76.5 s, vertical, linear)

Odd socks → Ibrahim's Nuclear Washer 3000 → it walks, swallows him → Lost Sock Land (Abu Samir, there since Tuesday) → Om Hamada pulls them out → sock avalanche → balcony night 49.

First episode with the **look 2** kit (`doc-toolkit/kit2.js`):
- 1080×1920 render with antialias at 30 fps (was 540×960 at 15 fps); `build.py` patches engine8 for this (`PX = 2`).
- Faces on a finer grid: gaze, blinks, brows, five mouth openings driven by the voice envelope. Hands have fingers.
- `act()` adds breath, weight shift and a gesture beat on every voiced phrase. `dolly()` eases every camera move.
- Fixed key light with soft shadows + hemisphere per scene (comfortable brightness), sock instancing (`Socks`), dialogue box v2.
- `encode2.sh`: light glow only, no scanlines, no extra darkening.

Order: `new_episode.sh washer 8811` → copy these files to build/ → `assemble_pair.py washer 0` → `cues.py` → `build.py` → `marks.cjs > marks.json` → `sfx.py` (needs scipy) → `render_par.cjs st 30 4 t1,t2,` (stills) → `render_par.cjs frames 30 4` → `encode2.sh`.
`stills.cjs` writes the cover and the invention card; `compare.sh` makes the before/after reel.
