# جوابات شقة ٧: vertical 9:16 source
Horror-mystery «true story» episode told by a narrator (Schedar), built from `incoming/flat7-batch` (r1 narrator+Ibrahim, r2 Uncle Sayed+Om Hamada, r3 Hamada+Abu Samir).
- Project made with `docs/briefs/vertical-template/new_episode.sh flat7 8800`.
- ep.js = doc-toolkit/common.js + doc-toolkit/cars.js + street.js + flat7.js. Sets: stairwell/mailbox (x 6000), roof + room ٧ with bricks (x 8000), Ibrahim's door at 3 AM (x 10000), lift shaft 2008 (x 12000).
- Audio: `python3 assemble_pair.py flat7 0` (no squeezing; the narrator's block 8 and block 11 are split to leave the knocks gap and 2 s of silence), then `python3 sfx.py ../assets/audio/dialogue.wav ../assets/audio/final_mix.wav`.
- Narrator lines use the documentary subtitle style (drawNarr), characters use drawDialogueV.
- Hook (no voice): envelope under the door + 3 knocks; the end repeats the same 3 knocks for a seamless loop. Runs 217.4 s, nothing sped up.
- Cover: `window.renderCover()`.
