# MUSIC BATCH (not voices): 4 more instrumental tracks with Lyria 3.5 (AI Studio)

Same as the last music batch: use **Google AI Studio → Generate music** (aistudio.google.com/new_music) with **Lyria 3.5**, through Claude in Chrome on the user's account.
Instrumental only: NO vocals, NO singing, NO spoken words. Full energy from the FIRST second (no intro, no build-up). About 50-60 seconds each.
If a result has vocals or a slow intro, generate it once more and keep the better one.
It's background music for a punch-cut TikTok montage of powerful BMWs in a service center: it must feel strong, premium and aggressive.

## Track 1: t4_epic_trailer
"Epic cinematic hybrid trailer music for powerful sports cars: huge taiko and orchestral drums, deep brass braams, aggressive staccato strings, pulsing synth bass, relentless driving rhythm, starts at full power on the first second, no intro, instrumental, no vocals."

## Track 2: t5_hard_techno
"Dark German hard techno for a premium car montage: heavy pounding four-on-the-floor kick, rolling distorted bassline, metallic percussion, hypnotic acid synth riff, Autobahn speed energy, full intensity from the first second, no intro, instrumental, no vocals."

## Track 3: t6_arabic_drill
"Dark Arabic drill beat: sliding 808 bass, fast drill hi-hat rolls, hard snares, a menacing oud and string melody in a minor maqam, heavy and aggressive, full energy from the first second, no intro, instrumental, no vocals."

## Track 4: t7_dark_synthwave
"Dark synthwave / cyberpunk night drive music: punchy retro drum machine, driving pulsing bass arpeggio, big analog synth leads, neon city at night, powerful and catchy, full energy from the first second, no intro, instrumental, no vocals."

## After making the tracks
1. Download each as `incoming/doctor-bmw-music2/t4_epic_trailer.mp3`, `t5_hard_techno.mp3`, `t6_arabic_drill.mp3`, `t7_dark_synthwave.mp3`.
2. Write `incoming/doctor-bmw-music2/manifest.txt`: one line per file `<file> <seconds> <model>`.
3. Set `queue/doctor-bmw-music2.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
