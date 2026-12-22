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
2. **Our own z-buffer rasterizer** (numpy + numba) draws it on a *low* grid -> depth, normal, material and rest-pose
   position per pixel. All texture is a function of the rest-pose position, so it sticks to the surface when things move.
3. **Light (this is most of the realism).** One warm point lamp with **cast shadows** (`Shadow`: the same rasterizer seen
   from the lamp, soft-edged), a weak camera-side fill, a cool rim, warm tint where lit and cool tint where not.
   Flat bright light is what made the first versions look cheap.
4. **Pixel-art colour:** hand-picked ramps per material (`R`), refined with `fine()`, quantized with light 4x4 Bayer dither,
   dark silhouette outline, softer lines where depth jumps.
5. **Details painted in code, in rest-pose coordinates:** brows (an arch, `browp`), lips, blush, beard with density that fades
   at the cheeks and neck, hair strands fanning from the crown, ribbed/cabled knit, shirt placket + buttons + pocket,
   eyes (round eyeball shading, iris, lid shadow, crease), mouth (teeth, tongue) between the projected lip corners.
6. **Sculpting in numpy:** `face_shape()` (rest-pose tweaks, softer face for `female`), `smile_push()` (`smile=0..1`), `brow_up`.
7. **Hijab tailored in code** (`build_hijab`): a radial height map of the head and shoulders, smoothed, with fold ridges, cut on
   the exact curve (`clip_tris`) so the hem and face edge are clean, plus an underscarf band.
8. **Real skeleton** (`pixrig.py`): the MPFB .glb already holds joints and skin weights. `arms={'Left': dict(wrist=, pole=,
   fingers=, palm=, curl=), 'Right': ...}` = two-bone IK + curled fingers, in character space (+x = the character's left).
   Never bend arms by hand-made falloffs: it tears the armpits and puffs the shoulders.

## Run
```bash
pip install numpy pillow numba      # numba is optional (24x faster)
python3 .claude/skills/pixel-portrait/pixmesh.py out.png                # Mariam + Youssef presets
python3 .claude/skills/pixel-portrait/pixmesh.py out.png \
   --glb path/char.glb --skin skin_fair --cloth knit --iris "#5a3a22" --yaw -0.3   # any MPFB model
python3 .claude/skills/pixel-portrait/pixmesh.py out.png --glb a.glb --glb b.glb --beard "#2a1c16"   # side by side
```
- The preset model folder is `$PIXMESH_MODELS`, which defaults to `docs/briefs/characters/youssef-mariam/`.
- To make a new character: build it with MPFB once and export a `.glb`
  (see `docs/briefs/characters/youssef-mariam/` in the OpenMontage repo for the build and export scripts).

## Animation / video (fast path)
- `prepare(key)` loads a character once. `frame(ch, W, H, blink, head_yaw, head_pitch, jaw, breath, smile, brow_up, arms)`
  renders one posed frame.
- `pixanim.py` renders a 10 s, 24 fps two-character idle video on all CPU cores. It opens with the pixels flying in
  and assembling the characters, then breathing, blinks, look-at and a nod. Measured: about 2 minutes on 4 cores.
  ```bash
  python3 .claude/skills/pixel-portrait/pixanim.py out.mp4 --fps 24 --sec 10 --scale 5
  ```
  To change what happens and when, edit `pose_at()`.

## Speed + smooth motion
- `pip install numba` turns on the compiled kernels. Without it everything still runs, slowly and without cast shadows.
- Measured: 0.45 s per 270x480 frame (set + 2 characters), 996 frames in about 2:20 on 4 cores. Keep `OMP_NUM_THREADS=1` in
  the workers, save small PNGs and let ffmpeg enlarge them (`scale=...:flags=neighbor`).
- Share one shadow map per frame: `parts = posed(ch, world, ...)` for everybody, `sh = Shadow(all parts + table props, lamp, look)`,
  then `frame(..., parts=parts, shadow=sh)` with `ch['lamp']` set.
- Motion: never drive the head from the raw loudness (it jitters on every syllable); average it over about 0.9 s.
- Video that should feel smooth: 24 fps, a 270x480 grid upscaled x4 to 1080x1920, and `pm.DITHER = 0.16`
  (screen-locked dither shimmers when things move). Stubble noise is anchored to the skin, not the screen.
- `pixenv.py`: sets built in code (box, cylinder, sphere, quad) with the same pixel shading; `cafe()` is a
  ready-made night cafe; `render_env(blur=1)` = out-of-focus background for close-ups; `composite()` depth-merges,
  `finish()` adds lamp halos, bokeh, steam and vignette.
  `frame(..., world=(yaw, x, y, z), cam=, target=, fov=, ret_z=True)` places a character in the set.
- Full example: `docs/briefs/pixel-duo-voice/make_video.py`. (41 s dialogue).

## Use in another repo
Copy the whole `pixel-portrait/` folder into that repo's `.claude/skills/` (or into `~/.claude/skills/`).
It is self-contained (`pixmesh.py`, `pixrig.py`, `pixenv.py`). Bring the `.glb` models along, and point to them
with `--glb` or `PIXMESH_MODELS`.

## Tuning knobs (in pixmesh.py)
- `R`: colour ramps. Add a new ramp for a new skin, cloth or scarf colour.
- `CHARS`: presets (file, skin, cloth, iris, yaw, beard).
- Per character: `key`, `fill`, `candle` (light amounts), `lamp`/`L`, `rimL`, `browp`, `lip_a`, `beard_a`, `flush`, `smile0`.
