# SONG BATCH (not voices): "يا ضلّي" (My Shadow), 3 takes, Egyptian Arabic alternative rock

Through Claude in Chrome on the user's Google account: **Google Flow Music** (www.flowmusic.app). Web UI only: no Gemini API, no API key. Buy nothing, no plan or trial, no billing, publish nothing.
Credits: note before and after. Stop if the batch would cost more than 50 credits in total.

- **y1, y2, y3**: three separate new chats in a NEW tab, text only, each with this first line: "Make this song now, one version, with exactly these lyrics."
- If a request returns an A/B pair, save both (y1a, y1b, ...).
- Do not name or imitate any real singer, band or song.

## Prompt (paste after the first line)
LEAD VOCAL IS THE MOST IMPORTANT THING: one man only, LOW rough baritone, half speaking and half singing, close to a dry microphone, clear consonants, real breaths, tired but defiant. He stays LOW all the time: verses almost spoken around A2 to C3, chorus sung firmly between C3 and E3, never above F3. One SINGLE lead voice from start to end: no doubling, no stacked harmonies, no choir behind the lead line, no female voice, no falsetto, no autotune, no melisma, no reverb wash. A rough group of men shouts only the short words in brackets, after the lead, never together with him.
Language: Egyptian Arabic, Cairo street dialect, never Modern Standard, not Gulf, not Levantine. Every word clearly pronounced and exactly as written.
Style: dark Egyptian alternative rock, minor key, about 104 BPM, live band: gritty electric guitar riff, thick bass, hard dry drums, a small oud or nay line that answers the voice. Verse 1 only bass, muted guitar and a soft kick. The chorus explodes with full drums and distorted guitars: the energy comes from the band, not from high notes. Simple, memorable chorus that a crowd can chant. Short guitar solo after the bridge. Music leaves room for the voice. About 3 minutes.

## Lyrics (paste as is)
[Intro - voice almost alone, spoken]
يا ضلّي ماشي ورايا
ولا أنا اللي ماشي وراك؟

[Verse 1 - low, almost spoken]
لما النور بينطفي
بدوّر ومش بلقاك
البير مليان مية مالحة
والعطشان واقف يغنّي
والباب مرسوم على حيطة
أخبّط، يبعد عنّي

[Chorus - band explodes, group shouts the words in brackets]
يا ضلّي طوّل (طوّل!)
الشمس قرّبت تغيب
مين فينا الأول؟ (الأول!)
ومين فينا الغريب؟

[Verse 2 - low, rough]
عصفور والقفص مفتوح
قاعد بيحرس بابه
والمفتاح جوه جيبه
وبيسأل مين اللي سابه
وأنا زيّه يا ضلّي
حارس باب مش بابي
كل ما أقول أنا ماشي
ألاقي رجلي في غيابي

[Chorus]
يا ضلّي طوّل (طوّل!)
الشمس قرّبت تغيب
مين فينا الأول؟ (الأول!)
ومين فينا الغريب؟

[Bridge - quiet, bass and nay, then building]
شمعة قالت للضلمة
أنا منّك وإنتي منّي
لو طفيت ماتعيطيش
بكرة النور يسأل عنّي

[Short guitar solo]

[Final Chorus - biggest]
يا ضلّي طوّل (طوّل!)
الشمس قرّبت تغيب
مين فينا الأول؟ (الأول!)
ومين فينا الغريب؟

يا ضلّي طوّل (طوّل!)
الشمس قرّبت تغيب
مين فينا الأول؟ (الأول!)
ومين فينا الغريب؟

[Outro - voice alone, spoken]
يا ضلّي ماشي ورايا
ولا أنا اللي ماشي وراك؟

## Save
1. `incoming/shadow-song/y1.mp3`, `y2.mp3`, `y3.mp3`. Push ALL of them, even weak ones. Then the stems of EVERY take (about 1 credit each, inside the 50 limit), original files: `y1_vocals.m4a`, `y1_bass.m4a`, `y1_drums.m4a`, `y1_other.m4a`, same for y2 and y3. Commit and push after EACH finished take, keeping the status `record` until all are in.
2. `incoming/shadow-song/manifest.txt`: per file `<file> <seconds> <site> <model> <credits>`. Then let Gemini in the AI Studio chat page (web UI) listen to the 3 takes, strictly: is the lead one single low male voice all the way, where is it doubled or harmonized (times); wrong, unclear, missing or repeated words with their time; words that do not sound Cairene; how memorable the chorus is 1-10; does it resemble a known song or singer (name it). End with a ranking.
3. Set `queue/shadow-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
4. If Chrome or the Claude extension does not answer after a few tries, write `incoming/shadow-song/BLOCKED.txt` with the exact message, push it and stop.
