# SONG BATCH (not voices): "ولّعها" (Light It Up), 3 takes, Egyptian mahraganat

Through Claude in Chrome on the user's Google account: **Google Flow Music** (www.flowmusic.app). Web UI only: no Gemini API, no API key. Buy nothing, no plan or trial, no billing, publish nothing.
Credits: note before and after. Stop if the batch would cost more than 50 credits in total.

- **w1, w2, w3**: three separate new chats in a NEW tab, text only, each with this first line: "Make this song now, one version, with exactly these lyrics."
- If a request returns an A/B pair, save both (w1a, w1b, ...).
- Do not name or imitate any real singer, band or song.

## Prompt (paste after the first line)
Extremely energetic Egyptian mahraganat (Cairo street electro shaabi) for a packed street wedding. 138 BPM, minor key with a shaabi maqam colour. The energy never drops: pounding distorted kick, fast tabla and darbuka rolls, loud claps, fat bouncing bass, and a WILD, catchy synth mizmar riff that answers every vocal line. Big drum fills, risers and a hard drop before every chorus.
MELODY IS VERY IMPORTANT: a very active, bouncy, memorable tune. Short fast notes, clear jumps, every line ends on a hook. It must be really SUNG, never a flat one-note chant.
LEAD VOCAL: one man only, young, shouting with a huge smile, maximum energy, full chest voice, rhythmic and tight on the beat, clear consonants. Verses around C3 to G3, chorus around F3 to C4, never above D4. One SINGLE dry lead from start to end: no doubling, no stacked harmonies, no female voice, no heavy autotune, no long reverb. A rowdy group of men shouts ONLY the short words in brackets, after the lead, never together with him.
Language: Egyptian Arabic, Cairo street dialect, never Modern Standard, not Gulf, not Levantine. Every word exactly as written and clearly pronounced. About 2:45 minutes.

## Lyrics (paste as is)
[Intro - mizmar riff, then shouts]
علّي الصوت! (علّي!)
ولّعها! (ولّعها!)

[Verse 1 - fast, bouncy]
داخل عليكم زي القطر
ما بقفش في محطات
قالولي اهدى قلت لأ
ده الهدوء للي مات
وقعت مرة قمت عشرة
وضحكت على اللي فات
واللي راهن إني أقع
خسر كل الرهانات

[Build - claps, rising]
واحد اتنين (واحد اتنين!)
كله يسمعني
اللي تعبان من الدنيا
ييجي ويتبعني

[Chorus - hard drop, biggest energy]
ولّعها ولّعها (ولّعها!)
الليلة دي ليلتنا
واللي فاكرنا وقعنا (لأ!)
يسأل على ضحكتنا
نطّ نطّ (نطّ!)
فوق الحزن ودوس
ده اللي قلبه جامد
أغلى من الفلوس

[Mizmar solo - 8 bars]

[Verse 2 - fast, bouncy]
صاحبي اللي باعني بدري
اشتراني متأخر
قلتله خلاص يا صاحبي
القطر ده مسافر
ماشي وجيبي فاضي
بس راسي مرفوعة
والكلمة اللي بقولها
في كل حتة مسموعة

[Build - claps, rising]
واحد اتنين (واحد اتنين!)
كله يسمعني
اللي تعبان من الدنيا
ييجي ويتبعني

[Chorus - hard drop]
ولّعها ولّعها (ولّعها!)
الليلة دي ليلتنا
واللي فاكرنا وقعنا (لأ!)
يسأل على ضحكتنا
نطّ نطّ (نطّ!)
فوق الحزن ودوس
ده اللي قلبه جامد
أغلى من الفلوس

[Break - only tabla and voice, then a long riser]
الضلمة لما تيجي
إحنا اللي بننوّر
والدنيا لو لفّت بينا
إحنا اللي بندوّر

[Final Chorus - twice, maximum energy]
ولّعها ولّعها (ولّعها!)
الليلة دي ليلتنا
واللي فاكرنا وقعنا (لأ!)
يسأل على ضحكتنا
نطّ نطّ (نطّ!)
فوق الحزن ودوس
ده اللي قلبه جامد
أغلى من الفلوس

[Outro - mizmar riff, one last shout]
ولّعها! (ولّعها!)

## Save
1. `incoming/walla3-song/w1.mp3`, `w2.mp3`, `w3.mp3`. Push ALL of them, even weak ones. Then the stems of EVERY take (about 1 credit each, inside the 50 limit), original files: `w1_vocals.m4a`, `w1_bass.m4a`, `w1_drums.m4a`, `w1_other.m4a`, same for w2 and w3. Commit and push after EACH finished take, keeping the status `record` until all are in.
2. `incoming/walla3-song/manifest.txt`: per file `<file> <seconds> <site> <model> <credits>`. Then let Gemini in the AI Studio chat page (web UI) listen to the 3 takes, strictly: energy 1-10; how catchy and active the melody is 1-10; is the lead one single male voice, where is it doubled (times); wrong, unclear, missing or repeated words with their time; words that do not sound Cairene; does it resemble a known song (name it). End with a ranking.
3. Set `queue/walla3-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
4. If Chrome or the Claude extension does not answer after a few tries, write `incoming/walla3-song/BLOCKED.txt` with the exact message, push it and stop.
