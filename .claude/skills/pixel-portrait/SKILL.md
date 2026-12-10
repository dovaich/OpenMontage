---
name: pixel-portrait
description: Draw realistic HD pixel-art characters (Detroit / Cyberpunk style portraits) from a MakeHuman/MPFB .glb with our own numpy rasterizer — no Blender at render time, no AI images, no image conversion. Use when the user asks for pixel-art characters, "شخصيات بيكسل", HD pixel portraits, or pixel versions of existing 3D characters.
---

# Pixel portrait (the "بيكسل واقعي" method)

The user's chosen way to make pixel characters. **Do not** go back to:
- building faces from spheres/ellipsoids (SDF): it always looks like a mannequin, and the user rejected it;
- generating an image with AI and pixelizing it: the user rejected this ("مش عايزين صور ونحولها");
- rendering in Blender or a game engine.

## The idea
1. **Anatomy comes from a human mesh.** A MakeHuman/MPFB character exported to `.glb` once.
   Material names are used to know what each triangle is: `body` = skin, `high-poly` = eyes, `eyebrow*`,
   `hijab`, `short*`/`hair*` = hair, anything else = clothes, `teeth`/`tongue` = used for landmarks only.
2. **Our own z-buffer rasterizer (numpy)** draws it at a *low* grid (120×150 per character) → depth,
   normal, material, and world position per pixel.
3. **Pixel-art shading, every colour chosen by us:**
   - hand-picked ramps per material (`R` dict), with shadows leaning cool/violet and lights leaning warm;
   - wrapped Lambert key light from front-left-top, posterized into the ramp with light 4×4 Bayer dither;
   - depth-based AO, a small specular on skin/hair, a cool blue rim from back-right;
   - a dark silhouette outline, plus half-dark lines where depth jumps.
4. **Hand-painted pixel details (the things a pixel artist places by hand):**
   - eyes: the opening widened by 1 px, a 2-px iris at the projected eye front, pupil, catch light,
     and a dark lid line above, with an outer-corner flick;
   - stubble beard: dithered dark skin in world-space zones (chin, jaw, moustache, cheek line)
     taken from landmarks (eye height from the eye mesh, mouth from the teeth);
   - hijab: vertices are reshaped in numpy (crown lowered, back bump flattened, drape widened over
     the shoulders, normals recomputed), the skull under it is culled, and folds are added in shading.
5. Upscale ×4 with nearest-neighbour.

## Run
```bash
pip install numpy pillow numba      # numba is optional (24x faster)
python3 .claude/skills/pixel-portrait/pixmesh.py out.png                # Mariam + Youssef presets
python3 .claude/skills/pixel-portrait/pixmesh.py out.png \
   --glb path/char.glb --skin skin_fair --cloth cream --iris "#5a3a22" --yaw -0.3   # any MPFB model
python3 .claude/skills/pixel-portrait/pixmesh.py out.png --glb a.glb --glb b.glb --beard "#2a1c16"   # side by side
```
- Each frame takes about 1 s, so it can render animation frames: change `yaw` or the camera per frame,
  then join the frames with ffmpeg.
- The preset model folder is `$PIXMESH_MODELS`, which defaults to `docs/briefs/characters/youssef-mariam/`.
- To make a new character: build it with MPFB once and export a `.glb`
  (see `docs/briefs/characters/youssef-mariam/` in the OpenMontage repo for the build and export scripts).

## Animation / video (fast path)
- `prepare(key)` loads a character once (about 0.04 s). `frame(ch, W, H, blink, head_yaw, head_pitch, jaw, breath)`
  renders one posed frame in about 0.6 s. The head turns on the neck with a smooth blend into the shoulders, and the
  blink and posed eyes are handled for you.
- `pixanim.py` renders a 10 s, 24 fps two-character idle video on all CPU cores. It opens with the pixels flying in
  and assembling the characters, then breathing, blinks, look-at and a nod. Measured: about 2 minutes on 4 cores.
  ```bash
  python3 .claude/skills/pixel-portrait/pixanim.py out.mp4 --fps 24 --sec 10 --scale 5
  ```
  To change what happens and when, edit `pose_at()`.

## Speed + smooth motion
- `pip install numba` turns on the compiled rasterizer (`_tri_fill`): about 0.25 s for a 270x480 frame with the set and
  2 characters, 24x faster than the numpy fallback, with identical pixels. Without numba it still works, only slower.
- Video that should feel smooth: 24 fps, a 270x480 grid upscaled x4 to 1080x1920, and `pm.DITHER = 0.16`
  (screen-locked dither shimmers when things move). Stubble noise is anchored to the skin, not the screen.
- `pixenv.py`: sets built in code (box, cylinder, sphere, quad) with the same pixel shading; `cafe()` is a
  ready-made night cafe; `composite()` depth-merges the set and the characters.
  `frame(..., world=(yaw, x, y, z), cam=, target=, fov=, ret_z=True)` places a character in the set.
- Full example: `docs/briefs/pixel-duo-voice/make_video.py`. A 41 s dialogue video, 996 frames, renders in about 1:45 on 4 cores.

## Use in another repo
Copy the whole `pixel-portrait/` folder into that repo's `.claude/skills/` (or into `~/.claude/skills/`).
It is self-contained (`SKILL.md` and `pixmesh.py`). Bring the `.glb` models along, and point to them
with `--glb` or `PIXMESH_MODELS`.

## Tuning knobs (in pixmesh.py)
- `R`: colour ramps. Add a new ramp for a new skin, cloth or scarf colour.
- `CHARS`: presets (file, skin, cloth, iris, yaw, beard).
- `portrait(W, H, fov, d)`: framing. The head should fill about 40% of the frame width,
  like the reference portraits.
- In `shade()`: light directions `L` and `rimL`, the dither amplitude (0.35), and the outline thresholds.
