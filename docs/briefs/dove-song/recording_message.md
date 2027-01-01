# SONG BATCH (not voices): "Dove in the Shadows" (حمامة في الضل), 3 takes, Arabic + English

Through Claude in Chrome on the user's Google account: **Google Flow Music** (www.flowmusic.app). Web UI only: no Gemini API, no API key. Buy nothing, no plan or trial, no billing, publish nothing.
Credits: note before and after. Stop if the batch would cost more than 50 credits in total.

- **d1, d2, d3**: three separate new chats, text only, each with this first line: "Make this song now, one version, with exactly these lyrics."
- If a request returns an A/B pair, save both (d1a, d1b, ...).
- Do not name or imitate any real singer or song.

## Restarted run (read first)
An earlier run of this task started at 04:15 on 2027-01-01 and may have hung: Chrome was still showing the previous task's page.
- Open Flow Music in a NEW tab. Leave the other open tabs as they are, and do not continue the previous task.
- First look in the Flow Music library for songs this task already made ("Dove in the Shadows", made on 2027-01-01). Use them as d1, d2, d3 and only make the missing ones, so no credits are spent twice. The 50-credit limit covers both runs together.
- Commit and push after EACH finished take (keep the status `record` until all are in), so nothing is lost if the laptop stops.
- If Chrome or the Claude extension does not answer after a few tries, write `incoming/dove-song/BLOCKED.txt` with the exact message, push it and stop.

## Prompt (paste after the first line)
LEAD VOCAL IS THE MOST IMPORTANT THING: one man only, warm LOW baritone, close to the microphone, sincere, a little rough, real breaths. He sings LOW: verses between about A2 and D3, chorus never higher than about G3. The chorus gets its energy from the drums, the bass and the crowd, NOT from high notes. One single dry lead voice, loud and in front, very little reverb, no harmonies or doubling on the lead, no female voice, no falsetto.
Language: the lyrics switch between Egyptian Arabic (Cairo dialect, never Modern Standard, not Gulf, not Levantine) and English. Sing both clearly with natural pronunciation, words exactly as written.
Style: dark, mysterious modern Egyptian pop with a shaabi/electronic beat, minor key, about 100 BPM. Verses: sparse soft piano, breathy nay flute, deep sub bass, almost no drums. Pre-chorus: darbuka and tension build up. Chorus: beat drops, darbuka maqsoum groove with claps, heavy 808 bass, dark synth; a group of men sings only the "Oh-oh-oh". A simple, memorable chorus melody. Bridge: only soft piano and the voice, then the beat drops back in for the biggest chorus. Outro: nay and voice fade out. About 3 minutes 30 seconds.

## Lyrics (paste as is)
[Verse 1 - low, intimate]
الدنيا هنا سكات، والليل طويل عليا
الكل لابس وش، مفيش ولا نظرة حية
I'm trying to find the light, beneath the heavy grey
بجري ورا حلمي وببني بيت من ورق, and it blows away
They put me in a cage, they tried to clip my wings
وأنا جوايا صوت, even caged, it sings

[Pre-Chorus - building]
حتى لو الضلمة بتزيد، مش هخاف من السقوط
I'm learning how to fly, وسط كل الخوف والموت
Just give me one more breath, just give me one more spark
عشان أطلع من هنا، وألمع في الـ dark

[Chorus - beat drops]
I'm a dove in the shadows, trying to catch the breeze
حمامة وسط الضل، بتدور على peace
You can break my feathers, you can lock the door
بس أنا مش هسكت, I'm rising from the floor
Oh-oh-oh, flying in the night
Oh-oh-oh, chasing down the light
Dove in the shadows, still learning how to shine
والدنيا دي بكرة، هتبقى كلها mine

[Verse 2 - low]
كل كلمة قالوها، كانت زي السكاكين
قالوا مستحيل تطير، وإنت لوحدك مين؟
But I turned all the pain into a melody
وكل جرح فيا، بقى هو الـ energy
مبقتش أستنى حد، ييجي ينقذني خلاص
I'm my own hero now, وسط زحمة الناس

[Pre-Chorus - building]
حتى لو الضلمة بتزيد، مش هخاف من السقوط
I'm learning how to fly, وسط كل الخوف والموت
Just give me one more breath, just give me one more spark
عشان أطلع من هنا، وألمع في الـ dark

[Chorus]
I'm a dove in the shadows, trying to catch the breeze
حمامة وسط الضل، بتدور على peace
You can break my feathers, you can lock the door
بس أنا مش هسكت, I'm rising from the floor
Oh-oh-oh, flying in the night
Oh-oh-oh, chasing down the light
Dove in the shadows, still learning how to shine
والدنيا دي بكرة، هتبقى كلها mine

[Bridge - only soft piano and voice]
No more hiding, no more crying
الضل ده كان بس بداية
No more falling, I'm done trying
دي قصتي، وأنا اللي هكتب النهاية

[Final Chorus - beat drops back in, biggest]
I'm a dove in the shadows, trying to catch the breeze
حمامة وسط الضل، بتدور على peace
You can break my feathers, you can lock the door
بس أنا مش هسكت, I'm rising from the floor
Oh-oh-oh, flying in the night
Oh-oh-oh, chasing down the light
Dove in the shadows, still learning how to shine
والدنيا دي بكرة، هتبقى كلها mine

[Outro - fade out]
Just a dove in the shadows
بطير فوق السحاب
Yeah, I'm finally free

## Save
1. `incoming/dove-song/d1.mp3`, `d2.mp3`, `d3.mp3`. Push ALL of them, even weak ones. Then download the stems of EVERY take (about 1 credit each, inside the 50 limit) as the original files: `d1_vocals.m4a`, `d1_bass.m4a`, `d1_drums.m4a`, `d1_other.m4a`, and the same for d2 and d3.
2. `incoming/dove-song/manifest.txt`: per file `<file> <seconds> <site> <model> <credits>`. Then let Gemini in the AI Studio chat page (web UI) listen to the 3 takes, strictly: is the lead a low male voice all the way; wrong or unclear words with their time; words that do not sound Cairene; missing or repeated lines; how memorable the chorus is 1-10; does it resemble a known song or singer (name it). End with a ranking.
3. Set `queue/dove-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
