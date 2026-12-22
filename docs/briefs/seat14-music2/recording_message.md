# MUSIC BATCH 2 (not voices): 3 REAL HORROR tracks with Lyria 3.5 (AI Studio)

The user heard the first batch playing and said it is **not horror at all**. These three replace h1/h2/h3 in the episode.
Same method as `seat14-music`: Google AI Studio → Generate music, **Lyria 3.5**, instrumental only, no vocals, no words.
They must sound like a horror FILM: dissonant and atonal, no pretty melody, no beat, no warm chords. If a result sounds sad-pretty, romantic, relaxing, oriental-tourist or upbeat, generate it again (up to 3 tries each) and keep the darkest one.

Lesson from batch 1: "heartbeat"/"pulsing" made it add a trap beat, and softening words made it dreamy. Keep the harsh words, only add "no percussion" lines.

## Track 1: x1_dread
"Terrifying horror movie score, dark ambient, atonal: deep sub bass rumble, low bowed double bass growls, dissonant minor second string clusters, slow metallic scrapes and distant groans in a huge cold reverb, long unsettling silences, no melody, no beat, no drums, no piano, instrumental, evil and suffocating, about 2 minutes."

## Track 2: x2_tension
"Extreme suspense horror film cue, atonal: high screeching violin harmonics and sul ponticello tremolo clusters rising slowly over a low breathing sub drone, detuned strings sliding upward, scraping metal, constantly tightening, absolutely no drums, no percussion, no 808, no beat, no drop, no melody, no resolution, instrumental, panic and fear, about 90 seconds."

## Track 3: x3_ghost
"Haunted ghost story horror score, atonal: a broken out-of-tune music box playing three wrong notes far apart, underwater muffled drones, bowed waterphone and glass, cold reversed swells, dissonant low strings, drowned dead atmosphere, no pretty melody, no beat, no drums, instrumental, deeply creepy, about 90 seconds."

## After making the tracks
1. Download as `incoming/seat14-music2/x1_dread.mp3`, `x2_tension.mp3`, `x3_ghost.mp3`.
2. Write `incoming/seat14-music2/manifest.txt`: one line per file `<file> <seconds> <model> <tries>`.
3. Set `queue/seat14-music2.status` to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
