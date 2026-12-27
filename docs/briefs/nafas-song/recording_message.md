# SONG BATCH (not voices): 3 versions of a NEW energetic Egyptian song, Lyria 4

Through Claude in Chrome on the user's Google account: **Google AI Studio → Generate music** (aistudio.google.com/new_music), pick **Lyria 4** explicitly.
**Web UI only: no Gemini API, no API key.** Do not buy anything, start a paid plan or trial, or enable billing.
**No audio reference this time**: do NOT attach `song_guide.mp3` or any other file. Lyria composes the melody itself. Start a NEW session for each take.

## Prompt (paste as is, then the lyrics)
Style: Egyptian Arabic, Cairo dialect, a male singer from Cairo. He sings the way Cairenes talk, never Modern Standard Arabic, not Gulf, not Levantine. Never pronounce ق as "q": it is a glottal stop.
Original, energetic, uplifting Egyptian pop-rock anthem, 118 BPM, minor key. Driving maqsum on tabla and frame drums, live drum kit, hand claps, electric bass, rhythmic oud riff, electric guitar, strings. Raw, passionate lead vocal. Big crowd singing the chorus together. Starts strong, builds, last chorus is the biggest. About 2 minutes. The lyrics are spelled the way they sound: sing them exactly as written, do not correct, translate, add or change any words.

## Lyrics (the odd spelling is deliberate: do NOT fix it and do NOT add diacritics)
[Verse 1]
آلولي اؤعد مكانك
ألت لأ مش آعد
ده أنا لو وئعت ميت مرة
برضه هأوم وأعاند

[Chorus]
لسه فيّا نفس، لسه فيّا صوت
واللي زيّي يا صاحبي حلمه عمره ما يموت
أوم معايا أوم، دلوأتي مش بكرة
ده أنا اللي من مفيش عملت ألف فكرة

[Verse 2]
كام باب اتأفل في وشّي
وأنا برضه بخبّط
واللي ضحك عليّا زمان
بكرة ييجي يسأّف

[Chorus]
لسه فيّا نفس، لسه فيّا صوت
واللي زيّي يا صاحبي حلمه عمره ما يموت
أوم معايا أوم، دلوأتي مش بكرة
ده أنا اللي من مفيش عملت ألف فكرة

[Final Chorus, crowd]
لسه فيّا نفس، لسه فيّا صوت
واللي زيّي يا صاحبي حلمه عمره ما يموت
أوم معايا أوم، دلوأتي مش بكرة
ده أنا اللي من مفيش عملت ألف فكرة

## Takes
Exactly 3 successful generations with the same prompt. Keep and push ALL 3; the user picks. No artist or song names in the prompt.

## Save
1. `incoming/nafas-song/n1.mp3`, `n2.mp3`, `n3.mp3` (best quality offered).
2. `incoming/nafas-song/manifest.txt`: per file `<file> <seconds> <site> <model>`. Then, as in `street-song`, let Gemini in the AI Studio chat page (web UI) listen to the 3 takes and note per take: missing, added or wrong words; words that do not sound Cairene; energy 1-10; whether it resembles a known song. Say so if this check was not possible.
3. Set `queue/nafas-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
