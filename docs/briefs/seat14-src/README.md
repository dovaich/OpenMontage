# «الراكب رقم ١٤» sources
Copy into `projects/seat14/build` (after `new_episode.sh`). Order: cuts.py, asm.py, build.py, marks.cjs > marks.json, sfx.py, render_par.cjs frames 30 4, encode2.sh. `asm.py fake` gives placeholder timing; `chk.sh a,b` renders two stills per named scene.
The laptop WAVs have a wrong header: read the data chunk directly (never pipe them through ffmpeg, it dropped the first 2 s).
