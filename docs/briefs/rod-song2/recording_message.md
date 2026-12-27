# SONG BATCH (not voices): continue from take r4 of `rod-song`, with a raw human voice

The user picked **r4** (Flow Music title "رد عليا", Heavy Arabic rock, 2:14, the SECOND take of the A/B pair in the r3/r4 side chat). Keep its music and tune; the singer must change: hoarse, screaming, a real human being.
Through Claude in Chrome on the user's Google account: **Google Flow Music** (www.flowmusic.app). Web UI only: no Gemini API, no API key. Buy nothing, no plan or trial, no billing, publish nothing.
Credits: note before and after. Stop if the batch would cost more than 50 credits in total.

- **s1, s2**: open the r4 song itself in Flow Music and work FROM it with the site's own tools (edit / cover / replace vocals / "use this song"), asking to keep the instrumental, melody, tempo and structure and to re-sing it. Put this line first: "Keep this song's music, melody, tempo and structure. Re-sing it with a completely different lead singer and these updated lyrics."
- **s3, s4**: a new chat from text only, as a comparison. Put this line first: "Make this song now, one version, with exactly these lyrics."
- If the site cannot work from r4, say so in the manifest and make all 4 the s3 way. Do not name or imitate any real singer.

## Prompt (paste after the first line)
LEAD VOCAL IS THE MOST IMPORTANT THING: one real human man from Cairo, about 40, a smoker's hoarse, gravelly, torn voice, recorded live in one take with a cheap dynamic microphone in a small rehearsal room. You hear his breaths, his voice cracking and breaking on the high notes, spit and grit, slightly off-pitch emotional notes, words pushed out with anger. In the verse he almost talks, low and rough, close to the mic. In the chorus he SCREAMS at the top of his lungs until his voice tears. Dry vocal, very loud in front. No autotune, no pitch correction, no smooth pop tone, no vocal doubling on the lead, no reverb wash, no melisma.
Style: Egyptian Arabic, Cairo dialect, never Modern Standard Arabic, not Gulf, not Levantine.
Heavy Egyptian rock, live band in a room: heavy distorted guitar chugs, driving real drums, thick bass, oud riff and frame drums. Quiet, tense verse, then the chorus explodes much louder, with a rough crowd of men shouting "رد". Strong guitar solo before the last chorus. Not pop, not polished, not electronic. About 2 minutes 15 seconds. Sing the lyrics exactly as written.

## Lyrics (paste as is)
[Verse 1 - low, rough, almost spoken]
سايبني مستني ليه؟
وإنت شايف رسالتي
دي عاشر مرة أكتبلك
وتعدّي من حكايتي

أنا شاحن على آخري
وإنت خارج الشبكة
لو هتهرب مني اهرب
أنا حافظ السكة

[Chorus - screaming, crowd shouts "رد"]
رد عليّا! رد!
ده أنا مش أي حد
يا حلمي يا مجنّني
أنا جايلك بجد

هصرخ لحد ما تسمع
هجري لحد ما أوصل
وإن الدنيا عملتلي بلوك
هكسره وهكمّل

[Verse 2 - low, rough]
مسحوني من الصورة
رجعت في الخلفية
سكّتوني سنة
وصوتي لسه فيّا

[Chorus - screaming]
رد عليّا! رد!
ده أنا مش أي حد
يا حلمي يا مجنّني
أنا جايلك بجد

[Guitar solo]

[Final Chorus - voice breaking, biggest]
رد عليّا! رد!
ده أنا مش أي حد
يا حلمي يا مجنّني
أنا جايلك بجد

## Save
1. `incoming/rod-song2/s1.mp3` ... `s4.mp3`. Push ALL of them, even weak ones. If the site offers separate stems (vocals / instrumental) for free, also save the best take's as `best_vocals.mp3` and `best_music.mp3`.
2. `incoming/rod-song2/manifest.txt`: per file `<file> <seconds> <site> <model> <credits>` and how it was made (from r4 or from text). Then let Gemini in the AI Studio chat page (web UI) listen to r4 and the new takes, strictly: does the lead sound like a real human or like AI; hoarseness 1-10; does he really scream in the chorus; same tune as r4 or not; wrong or unclear words with their time; words that do not sound Cairene; energy 1-10; does it resemble a known song or singer (name it). End with a ranking.
3. Set `queue/rod-song2.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
