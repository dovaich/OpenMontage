# SONG BATCH (not voices): 3 full versions of ONE original song, Lyria 4, from our own melody

Through Claude in Chrome on the user's Google account. **Web UI only: no Gemini API, no API key.** Do not buy anything, start a paid plan or trial, or enable billing.

Reference file: `docs/briefs/street-song/song_guide.mp3` (84 s, D minor, 104 BPM, our own composition, NO human voice). The clarinet plays the tune the singer must sing.

## Where
1. **Google AI Studio → Generate music** (aistudio.google.com/new_music). Pick **Lyria 4** explicitly and attach `song_guide.mp3` as the audio reference.
2. If AI Studio can't attach audio, or refuses the file, use **Google Flow Music** (Add → Audio) with the same account.
Never generate without the reference attached: a version made from text alone is useless here.

## Prompt (paste as is, then the lyrics)
Use the attached instrumental as the song itself: keep its melody, chords, tempo (104 BPM), key (D minor), structure and length (about 84 seconds). Replace the clarinet lead with a warm male singer in Egyptian Arabic (Cairo dialect), singing exactly the clarinet melody, note for note. Intimate in the verse, stronger in the chorus. Oud, ney, frame drums, strings, soft choir. No spoken words, no ad-libs, do not add, translate or change any lyrics.

Structure: 0:00 instrumental intro / 0:09 verse / 0:28 chorus / 0:46 ney interlude / 0:55 chorus again / 1:14 instrumental outro.

## Lyrics (Arabic, paste as is; if there is a separate lyrics box, put them there)
[Verse]
سَألت الشارع عن اِسمي
قال لي عَدّى مِن هِنا
وسَألت البحر عن حِلمي
قال لي لِسّه في المينا

[Chorus]
يا طريق طَوِّل عَليّا
أنا لِسّه بَغَنّي
لو تاهِت مِنّي الخَطاوي
صوتي يِوَصَّلني

[Interlude]

[Chorus]
يا طريق طَوِّل عَليّا
أنا لِسّه بَغَنّي
لو تاهِت مِنّي الخَطاوي
صوتي يِوَصَّلني

Egyptian pronunciation: "قال" = 'aal (glottal stop, not q), "طريق" = taree', "لسه" = lessa.

## Takes
Exactly 3 successful generations, same prompt and reference. **Keep and push ALL 3**, even weak ones: the user picks. Do not name any artist or song in the prompt.

## Save
1. `incoming/street-song/v1.mp3`, `v2.mp3`, `v3.mp3` (download the best quality offered; wav is fine too).
2. `incoming/street-song/manifest.txt`: per file `<file> <seconds> <site> <model>`, whether the reference was attached, and one line on what you noticed (missing or wrong words, melody clearly different). Say so if you could not listen.
3. Set `queue/street-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
