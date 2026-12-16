Open Google AI Studio → Generate speech (TTS). Model: Gemini 3.8 Flash TTS.
VOICE-OVER for a real Doctor BMW TikTok (battery advice, MINI Countryman JCW). Make 4 recordings of the SAME text with 4 different voices, so the user can choose.
1. Single-speaker mode for all four.
2. Paste the Style into the style box and the Text into the text box. Leave the "[short pause]" tags exactly as written. Don't edit the text.
3. LISTEN before saving. Run again (up to 3 tries per voice) if a word is skipped or cut off, there is a gap over ~1 s, the read sounds flat, or "JCW" is not said as the English letters "J C W". Keep the best take. About 22-30 seconds each.

STYLE (same for all four):
Egyptian Arabic, Cairo dialect, male. He speaks like a senior BMW engineer giving expert advice: calm, precise and authoritative, quietly confident, clear articulation, measured pace with deliberate pauses, never salesy and never shouting. A thoughtful, slightly intriguing tone on the opening question; matter-of-fact on the diagnosis; a subtle, knowing confidence on the last line. Say "JCW" as the English letters J C W.

TEXT (same for all four):
تعرف بطارية عربيتك عمرها كام؟ [short pause] لو مش متأكد… يبقى ممكن تفاجئك في أي لحظة. [short pause] البطارية مش بتقف فجأة… هي بتضعف واحدة واحدة، لحد ما ييجي يوم ومتدوّرش. [short pause] وده اللي حصل مع الميني كونتري مان JCW دي. [short pause] فحصناها بالملتيميتر الأول… واتأكدنا إن البطارية القديمة خلصت. [short pause] ركّبنا بطارية جديدة، وراجعنا التوصيلات كلها… [short pause] ودارت من أول لفّة. [short pause] اعرف عمر بطاريتك… قبل ما هي تعرّفك.

==================================================
RECORDING 1: Algenib
==================================================
Voice: Algenib. Style and Text as above.

==================================================
RECORDING 2: Charon
==================================================
Voice: Charon. Style and Text as above.

==================================================
RECORDING 3: Sadaltager
==================================================
Voice: Sadaltager. Style and Text as above.

==================================================
RECORDING 4: Iapetus
==================================================
Voice: Iapetus. Style and Text as above.

After recording: save as incoming/doctor-bmw-mini-vo2/r1.wav (Algenib), r2.wav (Charon), r3.wav (Sadaltager), r4.wav (Iapetus).
Write manifest.txt, one line per file: `r<n>.wav <duration s> <voice>`. Set queue/doctor-bmw-mini-vo2.status to `recorded`, commit and push to ccr-3b18907e-5bki3m.
