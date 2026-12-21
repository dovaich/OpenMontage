# MUSIC BATCH (not voices): 4 instrumental tracks with Lyria 3.5 (AI Studio)

Same as `doctor-bmw-music3`: **Google AI Studio → Generate music** (aistudio.google.com/new_music) with **Lyria 3.5**, through Claude in Chrome on the user's account.
Instrumental only: NO vocals, NO singing, NO choir words, NO spoken words. If a result has vocals, generate it once more.
Tracks 1-3 sit UNDER a quiet storyteller's voice, so they must stay sparse, low and slow, with NO drums and no sudden loud hits.
If `seat14-batch` is also waiting, record those voices FIRST and push them, then do this one.

## Track 1: h1_dread
"Slow dark horror film underscore for a quiet storyteller: very low sustained cello and double bass drone, distant felt piano playing a few lonely minor notes with long silences, soft breathy ney flute far away in reverb, cold empty Cairo street at 3 AM, sparse, tense, no drums, no loud hits, instrumental, no vocals, about 2 minutes long."

## Track 2: h2_tension
"Suspense horror underscore that slowly tightens: quiet pulsing low synth heartbeat, tremolo violins very soft at the start and gradually rising, detuned music-box notes, uneasy oud harmonics with long reverb, claustrophobic, no drum kit, no jump scare, instrumental, no vocals, about 90 seconds long."

## Track 3: h3_sorrow
"Sad haunting underscore for an old man telling a secret: solo cello and soft felt piano, slow minor melody in maqam hijaz colour, distant river-like ambience, melancholic and eerie, very sparse, no drums, instrumental, no vocals, about 90 seconds long."

## Track 4: c1_maqsum_comedy
"Playful Egyptian comedy cartoon score: light tabla maqsum groove, plucky oud and qanun trading a catchy cheeky melody, pizzicato strings, clarinet, small accordion answers, warm and funny, medium tempo, leaves space for dialogue, instrumental, no vocals, about 90 seconds long."

## After making the tracks
1. Download each as `incoming/seat14-music/h1_dread.mp3`, `h2_tension.mp3`, `h3_sorrow.mp3`, `c1_maqsum_comedy.mp3`.
2. Write `incoming/seat14-music/manifest.txt`: one line per file `<file> <seconds> <model>`.
3. Set `queue/seat14-music.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
