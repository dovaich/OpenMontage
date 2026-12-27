# SONG BATCH (not voices): 4 takes of a new Egyptian ROCK song, Lyria 4

Through Claude in Chrome on the user's Google account: **Google Flow Music** (www.flowmusic.app), exactly as in `nafas-song`. A NEW chat for every take.
Web UI only: no Gemini API, no API key. Buy nothing, no plan or trial, no billing, publish nothing.
Credits: note before and after. Stop if the batch would cost more than 50 credits in total.

- **r1, r2**: text only, NO attachment.
- **r3, r4**: attach `docs/briefs/rod-song/mood_ref.mp3` (our own instrumental, no vocals) and add this line first: "Use the attached track only for its mood, groove and instruments. Compose a new melody and make it heavier and more explosive."

## Prompt (paste as is, then the lyrics)
Style: Egyptian Arabic, Cairo dialect, a male rock singer from Cairo in his thirties, raspy and passionate. He talks to someone who is ignoring him: half reproach, half challenge. Never Modern Standard Arabic, not Gulf, not Levantine.
Egyptian rock song, 108 BPM, D minor. Real rock band: crunchy distorted electric guitars with a strong repeating riff, driving live drums, thick electric bass, with frame drums and an oud riff on top. The verse is tense and tight, almost spoken, palm-muted guitar. Then the chorus EXPLODES: the singer goes high and shouts, full guitars, a crowd shouts "رد" with him. Simple, huge, stadium melody that everyone can shout along. Guitar solo before the last chorus. Not a ballad, not soft pop, not electronic, not cheerful. No long intro: the riff starts on the first second. About 2 minutes 15 seconds. Sing the lyrics exactly as written, do not change, add or translate words.

## Lyrics (paste as is)
[Verse 1]
سايبني على السين ليه؟
وإنت شايف رسالتي
دي عاشر مرة أكتبلك
وتعدّي من حكايتي

أنا شاحن على آخري
وإنت خارج الشبكة
لو هتهرب مني اهرب
أنا حافظ السكة

[Chorus - explosive, crowd shouts "رد"]
رد عليّا! رد!
ده أنا مش أي حد
يا حلمي يا مجنّني
أنا جايلك بجد

هزعّق لحد ما تسمع
هجري لحد ما أوصل
وإن الدنيا عملتلي بلوك
هكسر باب وأدخل

[Verse 2]
مسحوني من الصورة
رجعت في الخلفية
عملولي ميوت سنة
وصوتي لسه فيّا

[Chorus]
رد عليّا! رد!
ده أنا مش أي حد
يا حلمي يا مجنّني
أنا جايلك بجد

[Guitar solo]

[Final Chorus - biggest]
رد عليّا! رد!
ده أنا مش أي حد
يا حلمي يا مجنّني
أنا جايلك بجد

Notes: "السين" is the English word "seen" (es-seen), "بلوك" = block, "ميوت" = mute.

## Save
1. `incoming/rod-song/r1.mp3` ... `r4.mp3`. Push ALL 4, even weak ones.
2. `incoming/rod-song/manifest.txt`: per file `<file> <seconds> <site> <model> <credits>`. Then let Gemini in the AI Studio chat page (web UI) listen, and note per take, strictly and honestly: wrong or unclear words with their time; words that do not sound Cairene; is it really rock; energy 1-10; does the chorus explode; does it resemble a known song (name it). End with a ranking.
3. Set `queue/rod-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
