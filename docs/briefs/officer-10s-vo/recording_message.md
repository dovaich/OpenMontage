Open Google AI Studio → Generate speech (TTS). Model: Gemini 3.8 Flash TTS.
Voice for a 10-second comedy clip: a tough undercover officer on a stakeout, on his earpiece, and then his mother calls.
Make 2 recordings of the SAME text with 2 different voices, so the better one can be picked.
1. Single-speaker mode for both.
2. Paste the Style into the style box and the Text into the text box. Leave the "[short pause]" tags exactly as written (do NOT read them aloud). Don't edit the text.
3. Run, wait until the audio finishes, then download the WAV.
4. LISTEN before saving. Run it again (up to 3 tries per voice) if a word is skipped or cut off, if "short pause" is spoken, or if the change of tone at "أيوه يا ماما" is missing. Each take should be about 8 to 9.5 seconds; if it is longer than 10 seconds, run it again.

STYLE (same for both):
Egyptian Arabic, Cairo dialect, a man around 30. A tough, very important police officer leading a secret operation, talking into his earpiece: low, confident, serious, clipped and tense, like an action movie. Quick pace. Then his phone rings: from "أيوه يا ماما" his voice changes completely to a soft, obedient, slightly embarrassed son.

TEXT (same for both):
كل القوات تسمعني. الهدف قدامي. [short pause] محدش يتحرك... غير بإشارتي. [short pause] أيوه يا ماما؟ [short pause] حاضر... عيش وجبنة، ومش هتأخر.

==================================================
RECORDING 1: Rasalgethi
==================================================
Voice: Rasalgethi. Style and Text as above.

==================================================
RECORDING 2: Iapetus
==================================================
Voice: Iapetus. Style and Text as above.

After recording: save as incoming/officer-10s-vo/r1.wav (Rasalgethi), r2.wav (Iapetus). Write manifest.txt, one line per file: `r<n>.wav <duration s> <voice>`.
Set queue/officer-10s-vo.status to `recorded`, commit and push to ccr-3b18907e-5bki3m.
