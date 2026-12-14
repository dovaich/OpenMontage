# MUSIC BATCH (not voices): 3 instrumental tracks with Lyria (Google's music model)

This batch is **music, not TTS**. Use the user's Google account (AI Pro) through Claude in Chrome. The Gemini API is out of free quota, so use the web UI:
1. First try **Google AI Studio** (aistudio.google.com) → the music generation page (Lyria 3 / "Generate music"). Pick the best Lyria model offered (Lyria 3 Pro / 3.5 if available).
2. If AI Studio has no music page for this account, use the **Gemini app** (gemini.google.com) music creation ("Create music" / Lyria) instead.
Make each track about 40-60 seconds (or the longest available). Instrumental only, NO vocals, NO singing, NO spoken words.
If a result has vocals, a slow intro, or a long fade-out, generate it once more and keep the better one.

It's background music for a fast, punchy car-workshop TikTok montage (BMW service center in Egypt). The music must grab attention from the FIRST second: no intro, no build-up.

## Track 1: t1_arabic_trap
"Energetic modern Arabic trap beat for a fast car-workshop TikTok montage. Punchy 808 bass, hard claps, rolling hi-hats, a catchy oud and synth hook in Hijaz maqam that repeats, full energy from the very first second, no intro, about 140 BPM half-time feel, instrumental only, no vocals."

## Track 2: t2_phonk
"Aggressive drift phonk instrumental for a car montage: heavy distorted 808s, cowbell melody, fast hi-hats, dark and catchy, full energy from the first second, no intro, no vocals."

## Track 3: t3_mahraganat
"Egyptian mahraganat-style electronic instrumental, very catchy and bouncy, fast tabla/darbuka groove with electronic kick, bright synth lead hook in Hijaz, festive street energy, full energy from the first second, no intro, no vocals."

## After making the tracks
1. Download each one (mp3 or wav) as `incoming/doctor-bmw-music/t1_arabic_trap.<ext>`, `t2_phonk.<ext>`, `t3_mahraganat.<ext>`.
2. Write `incoming/doctor-bmw-music/manifest.txt`: one line per file `<file> <seconds> <where made (AI Studio / Gemini app) and model name>`.
3. Set `queue/doctor-bmw-music.status` to `recorded`, then commit and push to `ccr-3b18907e-5bki3m`.
4. If neither AI Studio nor the Gemini app can make music for this account, write that reason in manifest.txt, still set the status to `recorded`, and push.
