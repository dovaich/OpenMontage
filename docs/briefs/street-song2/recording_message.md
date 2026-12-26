# SONG BATCH 2 (not voices): same song, 3 new versions with real Cairo pronunciation, Lyria 4

The user heard the first batch: the pronunciation is not Egyptian enough. If `street-song` is still `record`, finish and push that one FIRST.
Same method and rules as `docs/briefs/street-song/recording_message.md`: Claude in Chrome, web UI only, no API, buy nothing, no plan or trial.
Same reference file, always attached: `docs/briefs/street-song/song_guide.mp3`. Use the site that accepted it last time (AI Studio with Lyria 4, else Google Flow Music).
Start a NEW session/chat so the old lyrics are not reused.

## Prompt (paste as is, then the lyrics)
Use the attached instrumental as the song itself: keep its melody, chords, tempo (104 BPM), key (D minor), structure and length (about 84 seconds). Replace the clarinet lead with a warm male singer, singing exactly the clarinet melody, note for note. Native Cairo street accent, like a modern Egyptian pop singer. NOT Modern Standard Arabic, NOT Gulf or Levantine. Never pronounce ق as "q": it is a glottal stop. Relaxed, conversational diction. Intimate in the verse, stronger in the chorus. Oud, ney, frame drums, strings, soft choir. No spoken words, no ad-libs. The lyrics are spelled the way they sound: sing them exactly as written, do not correct, translate or change them.

Structure: 0:00 instrumental intro / 0:09 verse / 0:28 chorus / 0:46 ney interlude / 0:55 chorus again / 1:14 instrumental outro.

## Lyrics (the odd spelling is deliberate: do NOT fix it and do NOT add diacritics)
[Verse]
سألت إشّارع عن إسمي
آلّي عدّى من هنا
وسألت البحر عن حلمي
آلّي لسّه فـ المينا

[Chorus]
يا طريء طوّل عليّا
أنا لسّه بغنّي
لو تاهت منّي الخطاوي
صوتي يوصّلني

[Interlude]

[Chorus]
يا طريء طوّل عليّا
أنا لسّه بغنّي
لو تاهت منّي الخطاوي
صوتي يوصّلني

## Takes
Exactly 3 successful generations. Keep and push ALL 3; the user picks. No artist or song names in the prompt.

## Save
1. `incoming/street-song2/v4.mp3`, `v5.mp3`, `v6.mp3` (best quality offered; wav is fine too).
2. `incoming/street-song2/manifest.txt`: per file `<file> <seconds> <site> <model>`, whether the reference was attached, and one line on what you noticed. Say so if you could not listen.
3. Set `queue/street-song2.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
