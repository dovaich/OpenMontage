# SONG BATCH (not voices): "Sans Pitié (No Mercy)", 3 takes, French + English

Through Claude in Chrome on the user's Google account: **Google Flow Music** (www.flowmusic.app). Web UI only: no Gemini API, no API key. Buy nothing, no plan or trial, no billing, publish nothing.
Credits: note before and after. Stop if the batch would cost more than 50 credits in total.

- **m1, m2, m3**: three separate new chats in a NEW tab, text only, each with this first line: "Make this song now, one version, with exactly these lyrics."
- If a request returns an A/B pair, save both (m1a, m1b, ...).
- Do not name or imitate any real singer or song.

## Prompt (paste after the first line)
French R&B and urban pop, 95 BPM, confident and emotional MALE vocals, subtle North African/oriental string riff blended with modern 808 bass and crisp trap hi-hats, dramatic dark melody, powerful catchy chorus, sleek European urban production.
LEAD VOCAL IS THE MOST IMPORTANT THING: one man only, warm low baritone, close to the microphone, real breaths, rhythmic confident delivery. One SINGLE lead voice from start to end, also in the choruses: no doubling, no stacked harmonies, no choir behind the lead, no female voice, no falsetto, no heavy autotune, very little reverb. Verses low (about A2 to D3), chorus a little higher but never above G3; the chorus gets its power from the drums, the 808 and the strings.
Language: French and English exactly as written, clear natural pronunciation in both.
Structure: verse 1, pre-chorus, chorus, verse 2, pre-chorus, chorus, bridge (music slows down: oriental string melody and heavy 808 only), beat drops back in hard for the final chorus, outro fades out with an eastern synth riff. About 3 minutes 20 seconds.

## Lyrics (paste as is)
[Verse 1]
Ils parlent dans mon dos, mais j'entends rien du tout
J'ai grandi dans l'ombre, maintenant je brille partout
They tried to break my heart, they tried to steal my crown
Mais j'ai gardé la tête haute quand ils m'ont mis down
Toujours le même scénario, les mêmes faux amis
Aujourd'hui je ferme la porte, c'est fini, merci

[Pre-Chorus]
Ne viens pas pleurer, il est beaucoup trop tard
J'ai brûlé les ponts, j'ai tourné le regard
You thought I was weak, you thought I would fall
Regarde-moi maintenant, I'm standing tall

[Chorus]
No mercy, sans pitié, je trace ma route
J'ai laissé la peur derrière, j'ai effacé le doute
Tu voulais me voir tomber, mais je sais voler
C'est moi qui décide, personne peut m'arrêter
Oh-oh, laisse-les parler
Oh-oh, je vais tout casser
Sans pitié, yeah, I run the game
Souviens-toi bien de mon name

[Verse 2]
Chaque cicatrice est une leçon que j'ai apprise
Fini les promesses vides et les belles surprises
I'm moving in silence, letting the results talk
Tout le monde se retourne dès que je commence à walk
Pas besoin de leur validation, j'ai tout ce qu'il me faut
Je pars de zéro et je vise toujours plus haut

[Pre-Chorus]
Ne viens pas pleurer, il est beaucoup trop tard
J'ai brûlé les ponts, j'ai tourné le regard
You thought I was weak, you thought I would fall
Regarde-moi maintenant, I'm standing tall

[Chorus]
No mercy, sans pitié, je trace ma route
J'ai laissé la peur derrière, j'ai effacé le doute
Tu voulais me voir tomber, mais je sais voler
C'est moi qui décide, personne peut m'arrêter
Oh-oh, laisse-les parler
Oh-oh, je vais tout casser
Sans pitié, yeah, I run the game
Souviens-toi bien de mon name

[Bridge - slow, oriental strings and heavy 808 only]
Trop de larmes, trop de temps perdu
Mais la personne d'avant, tu ne la verras plus
I found my fire inside the dark
And now I'm turning into a spark

[Final Chorus - beat drops back in hard]
No mercy, sans pitié, je trace ma route
J'ai laissé la peur derrière, j'ai effacé le doute
Tu voulais me voir tomber, mais je sais voler
C'est moi qui décide, personne peut m'arrêter
Oh-oh, laisse-les parler
Oh-oh, je vais tout casser
Sans pitié, yeah, I run the game
Souviens-toi bien de mon name

[Outro - fade out with eastern synth riff]
Sans pitié
No mercy
Just watch me go

## Save
1. `incoming/mercy-song/m1.mp3`, `m2.mp3`, `m3.mp3`. Push ALL of them, even weak ones. Then the stems of EVERY take (about 1 credit each, inside the 50 limit), original files: `m1_vocals.m4a`, `m1_bass.m4a`, `m1_drums.m4a`, `m1_other.m4a`, same for m2 and m3. Commit and push after EACH finished take, keeping the status `record` until all are in.
2. `incoming/mercy-song/manifest.txt`: per file `<file> <seconds> <site> <model> <credits>`. Then let Gemini in the AI Studio chat page (web UI) listen to the 3 takes, strictly: is the lead one single male voice all the way, where is it doubled or harmonized (times); wrong, unclear, missing or repeated words with their time; French pronunciation; how memorable the chorus is 1-10; does it resemble a known song or singer (name it). End with a ranking.
3. Set `queue/mercy-song.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
4. If Chrome or the Claude extension does not answer after a few tries, write `incoming/mercy-song/BLOCKED.txt` with the exact message, push it and stop.
