# Om Hamada / Ibrahim series: standing notes

- **No episode numbers.** Future episodes must not mention an episode number anywhere: not in the title card, not in the end card
  ("EPISODE n"), and not in the script. Use the episode's own name only.
- Production pattern (episodes "Jet Dishwasher 3000", "Shibshib Final Boss", "Nuclear Wi-Fi Booster"):
  - Claude writes the script with a single-voice style block for Google AI Studio. The voice changes tone per character, with
    bracketed cues per line.
  - The user records one WAV and uploads it. Claude splits the lines by silence and pitch.
  - The video is a low-poly Three.js PS2-style cutscene (see `*-src/`). The HUD is in Arabic and English, the music and SFX are synthesised locally,
    and the CRT finishing chain is the same each time.

## Generating the voices directly (no manual upload)
- The Default environment has a network secret for `generativelanguage.googleapis.com`, sent as the `x-goog-api-key` header. Scripts send a placeholder key
  and the proxy replaces it.
- **Model: `gemini-3.8-flash-tts`** (the user's choice). It works through `generateContent` only. The Interactions API returns 404, and `systemInstruction` is rejected.
- **Style field:** use `docs/briefs/tools/gemini38_line.py`. It sends `# AUDIO PROFILE\n<style>\n\n## TRANSCRIPT\n<line>`, the same thing AI Studio's
  style box does: the profile is performed, not read. A plain `"<style>: <line>"` prefix, or the style as a separate part, gets read aloud on 3.8.
- **A different voice per character.** There are native Egyptian Arabic voices (`ar-eg-*`), for example: mom `ar-eg-advisor-9` or `ar-eg-assistant-12`,
  Ibrahim `ar-eg-assistant-11` or `ar-eg-advisor-7`, Hamada `ar-eg-advisor-8` or `ar-001-commercial-3`, Abu Samir `ar-eg-assistant-3`,
  and the announcer `algenib` (English).
  Final picks: see the casting decision below once the user chooses.
- **Quota:** the free tier allows only **10 requests per day per model** on 3.8 flash TTS. One call per line does not fit an episode (13+ lines)
  unless billing is enabled on the key.

### Casting decision (final, picked by measured expressiveness; the user delegated the choice)
| Character | Voice ID | Why |
|---|---|---|
| Om Hamada | `ar-eg-advisor-9` | Egyptian female; when shouting, f0 ≈ 312 Hz with a 218 Hz range (the other candidate's range was 113 Hz) |
| Ibrahim | `ar-eg-advisor-7` | Egyptian male, low (≈117 Hz) and "witty"; range 204 Hz (the other candidate's was 67 Hz, which sounds flat) |
| Hamada | `ar-eg-advisor-8` | Egyptian male, high (≈186 Hz, clearly above Ibrahim); range 157 Hz (the MSA alternative's was 49 Hz) |
| Abu Samir | `ar-eg-assistant-3` | The only elderly Egyptian male (64, deep). Give him a shaky, raspy old-man style to separate him from Ibrahim |
| Announcer | `algenib` | English, gravelly and low; range 304 Hz |

### Free-tier workflow (user chose to stay free: 10 requests/day on 3.8)
- Send several lines per request, never one request per line. 3.8 multi-speaker takes **2 speakers per request**, so group lines in script order into
  about 3 requests (for example mom + Hamada, Ibrahim + Abu Samir, announcer alone). Use the audio-profile/transcript layout with one style note per
  speaker. Leave a clear pause between lines, then split on silence and assign the pieces by order and pitch.
- Count the lines in each result; if one is missing, regenerate only that line. Keep the remaining requests as retry budget.

## Recording in Google AI Studio through the Claude-in-Chrome extension (current route)
- Claude writes the episode, then hands the user one copy-paste message for the extension. The extension records in AI Studio and downloads the WAVs,
  the user uploads them to the session, and Claude builds the video.
- What the free AI Studio account offers (checked by the extension):
  - Gemini 3.8 Flash TTS is selectable.
  - **No Egyptian/Arabic voices** are listed, and the language filter has no Arabic. Native `ar-eg-*` voices need a paid API key linked in AI Studio.
  - The page uses **speech blocks**, each with its own Style. Speakers **alternate automatically** (1, 2, 1, 2...) and a block's speaker cannot be chosen.
    So two consecutive lines by the same character must be merged into one block, with a long pause written between them.
  - Two speakers per recording, so split scenes into runs of two speakers, plus a single-speaker run for the announcer.
- Voices used for this route (standard Gemini voices; the style prefix asks for an Egyptian Cairene dialect):
  - Hooda «حودة» (young tuk-tuk driver, male — NOT «هدى»): **Fenrir**
  - Uncle Sayed (old doorman): **Enceladus**
  - Ibrahim: **Orus**
  - Announcer: **Algenib**
  - Om Hamada: **Kore**
  - Shehata (market fruit seller): **Charon**
  - Hamada: **Puck**
- Splitting the runs: segment on silence and assign speakers by pitch. Hooda's lines sit around 250–410 Hz, while Sayed and Ibrahim sit around 85–140 Hz.

## Characters so far
- Main: Om Hamada, Ibrahim (the inventor), Hamada (16, gamer).
- Recurring: Abu Samir (upstairs neighbour, Wi-Fi owner), Hooda «حودة» (tuk-tuk driver, owns the flying Tuk-Tuk 3000), Uncle Sayed (doorman), Shehata (market fruit seller).
- Running gags: the Jet Dishwasher 3000 tuk-tuk engine, the balcony as punishment, game-HUD overlays, and endings with an achievement or unlock screen.

## Dialogue text must follow the voice (standing rule since "The Market Run")
- For every line, measure the voiced segments inside its audio (`vox` in `lines.json`) and type the Arabic text against them.
  Use phrase-per-segment when the counts match, and word-by-voiced-time otherwise. The reference is `revealCount()` and `drawDialogue()` in
  `docs/briefs/mishwar-el-souq-src/ep7.js`. Don't go back to fixed-speed typing.
- Normalise every line to the median voiced RMS when assembling the dialogue track, clamping the gain to 0.6–3.0 (see `docs/briefs/el-diouf-gayeen-src`).
  The announcer takes from AI Studio usually come in quiet.
- AI Studio downloads use their own file names (`Generated_Audio_<date>.wav`). Identify the runs by line count, pitch and the English announcer, not by name.

## Mapping takes to lines: use a transcript, not pitch
- Pitch-based speaker guesses failed on the Lie Detector take: Kore read at about 125 Hz in places, and Orus and Puck overlap.
  Transcribe each take first with `docs/briefs/tools/gemini_transcribe.py <wav> gemini-3.5-flash`. If that returns 503 (busy), use `gemini-3.5-flash-lite`.
  This uses the same `generativelanguage.googleapis.com` secret, and these text models have their own free quota, separate from TTS.
  Then snap the transcript's line boundaries to the measured silence gaps.
- `gemini-2.5-flash` is no longer offered to new keys. `gemini-3.5-transcribe` rejects JSON mode. `gemini-3.8-flash` often returns 503.

## Invention cards (page posts)
- `docs/briefs/invention-cards-src/` makes the collectible cards and the "collect them all" cover. When Ibrahim builds a new invention in an episode,
  add a card for it there, so the set keeps growing with the series.

## Service-center cast (introduced in "The Service Center")
| Character | Age | Traits | AI Studio voice |
|---|---|---|---|
| Bestem (بستم) | 29 | Technicians' foreman. Always shouting someone's name, understands nothing about technology | Sadachbia |
| El-Alamy (العالمي) | 28 | Center manager. Handles the computer, tuning and admin. Everyone loves him, but he thinks nobody understands anything | Rasalgethi |

**El-Alamy's look (user request, applies to every episode after "The Service Center"):** NO glasses. A handsome, sharp-dressed young man:
black moto leather jacket (band collar with a snap, quilted shoulders) worn open over a black turtleneck, slim grey trousers, polished black shoes, short black hair all one colour (no beard, no moustache, no bow tie). Model: docs/briefs/characters/el-alamy/alamy.js.
He is a genius: confident, calm, smart eyes (not the tired face). Drop the `glasses` face option and the plain polo model used in "The Service Center".
| El-Asly (الأصلي) | 43 | Heavy electrician. Always shouting and wants to hit someone | Alnilam |
| El-Gazzar (الجزار) | 30 | Brilliant mechanic, always "spaced out". Keep it implicit: no drug imagery, for platform safety | Umbriel |
- Running gag: Ibrahim calls himself "the world-famous inventor" (المخترع العالمي), which clashes with El-Alamy's name.
- More characters will be added later. Record each new one here with their voice.

## News cast (introduced in «عاجل!»)
| Character | Traits | AI Studio voice |
|---|---|---|
| Nashwa (نشوى) | News anchor of the local channel «عاجل جدًا». Calm and formal, but loses it with every story. Red blazer, white blouse, dark bob | Despina |
- The channel «عاجل جدًا» can come back: field reporter interviews, archive recaps, the weather map, NO SIGNAL gags.


## TikTok format rules (standing, from the «مقوّي الواي فاي النووي» analytics, Nov 2026)
Data for that episode:
- 3,837 views, 97.1% from For You and 0% from Following. The algorithm gave it one push on day 1, then views stopped.
- The biggest drop-off is at 0:02; only 54% are left at 0:05.
- Average watch time 18.9 s of 47.5 s (40%), and 13.4% watched to the end.
- 102 likes, 21 saves, 13 new followers.

Rules for every episode from now on:
1. **Vertical 9:16 (1080×1920) is the main delivery.**
   - The 4:3 frame shown small in the middle of black bars loses people in the first 2 s.
   - Frame the scene so it fills most of the height (zoomed/re-framed cameras, not a letterbox).
   - Put a large dialogue box at the bottom.
   - Keep the 4:3 version only as an extra.
2. **Hook text, first 3 s:** a large Egyptian-Arabic line on screen that states the situation, readable with the sound off. Example: «لما النت يفصل قبل امتحان الأونلاين بـ٥ دقايق 😭».
3. **Cold open:** start with the funniest or biggest moment, then go back to the start of the story (REWIND).
   The cold-open line must be **complete**, never cut mid-sentence (user feedback on «مقوّي الواي فاي النووي ٢»).
   Plan about 2.5–4 s for it: use the whole voiced line, or a short line that ends on its own. UPDATE Nov 2026: the user dropped the hook card AND the rewind — episodes are now linear; line 1 of the story must grab on its own (no flash-forward).
4. **Length target 30–45 s.** Cut dead air and long pauses between lines.
5. **No episode numbers anywhere, the cover included.** The cover shows the hook line plus Ibrahim's face or the invention, never «الحلقة N».
6. **Content that worked:**
   - An everyday Egyptian problem anyone recognises.
   - Ibrahim's invention with «نووي» or «٣٠٠٠» in the name.
   - The core family only (Om Hamada, Ibrahim, Hamada).
   - A disaster ending.
   - The episode works on its own, without having seen any other.
   - Side characters (Bestem, El-Alamy, Hooda...) appear briefly inside family episodes instead of carrying whole episodes.
7. **Ideas in that vein:**
   - «مقوّي الواي فاي النووي ٢» (Abu Samir changes the password).
   - The water heater breaks in winter.
   - The AC in a heat wave, and the electricity bill.
   - The results website crashes on results day.
   - The phone falls in the toilet.
- Abu Samir's AI Studio voice: **Algieba** (male). Gacrux came out female in «مولّد أصوات الشغل النووي»; don't use it for him.
- The vertical template is `docs/briefs/wifi-booster-2-src/`: engine8 at W = 540, H = 960, `drawDialogueV`, and the 1080×1920 ffmpeg chain.

## Posting schedule (user decision)
- **Two NEW episodes every day:** one at 7 PM and one at 12 AM (midnight), Cairo time. No reposts or remasters of old episodes.
- Produce them in pairs. Write both scripts at once, and record both in one AI Studio batch: share recordings by speaker pair across the two episodes, and merge the single-speaker lines with [long pause].
- Keep each one to the vertical format rules above, 30–45 s, family core cast, works on its own.
- **Abu Samir's car** (recurring, introduced in «عربية أبو سمير»): the mustard 1980 «١٢٨». Model: `docs/briefs/characters/samir-car/samir_car.js`. The car is "sad" and "needs love", so future car episodes can build on that.
- Teta (Ibrahim's mother, introduced in «حكاية المخترع العالمي»): AI Studio voice **Aoede**. Young/baby versions of the cast: see `life-story-src/ep.js` (`woman()`, `kid()`).

## Standing rules from the «حصلت إزاي؟» documentary episodes (Nov 2026)
- Any NEW character (sailors, captains, crowds, extras) must be built with `makeChar` like the cast: big head, painted face texture via `setFace`, mitten hands, poses via `applyPose`. No plain box people.
- Vehicles (cars, ships, trucks) must be detailed: glass, lights with glow sprites, wheels with rims, trim; ships with hull shape, deck, rails, masts, rigging, funnels with smoke.
- Lighting must be FIXED per scene (hemisphere + directional). No light that follows the camera (the engine's `fill` light, moved by `cam()`, made the asphalt flicker in «حادث الطريق الدائري»). Set `fill.intensity = 0` outside the home sets.
- Documentary episodes open like the Ring Road video (title over an establishing shot, narrator Schedar starts at once). Ibrahim pops in mid-story, either inside the action or on a frozen PAUSE frame, and closes with the CTA.
- Abu Samir's voice is Algieba (male). The narrator for serious/documentary episodes is Schedar.
- Ibrahim's frozen PAUSE pop-in is drawn as a separate overlay pass (`renderOverlay`: own scene + lights, depth cleared), so he can never cut into the set. For in-scene pop-ins (standing inside the action), hide any extra that stands between him and the camera.
- Before every render, check stills at the start, middle and end of EVERY Ibrahim pop-in and every new camera move: nothing may cut through a character or block a face.
- Look upgrade (Nov 2026, same style): real sun shadows, gradient skies and the v2 detailed cars live in `docs/briefs/doc-toolkit/`. Every new vehicle is checked from six angles (front 3/4, side, rear, top, close front, distance) before it goes into an episode.

## Cars v3 (doc-toolkit/cars.js) — Nov 2026
- See-through glass (transparent, opacity ~0.42; SUV tinted 0.62) and a full interior: dark floor, dashboard, gauges + center screen, steering wheel, front seats + rear bench with headrests, rear-view mirror with prayer beads. Taxi gets a red fur dash.
- 7 kinds: `carMesh(col, undefined, undefined, undefined, kind, {seat, sunroof, cargo})`, kind = sedan | hatch | suv | taxi | wagon | pickup | coupe. `carOfKind(i, col)` cycles kinds for traffic variety; use it instead of plain carMesh(c) for traffic.
- Per kind: SUV (roof rails, spare wheel, cladding, big wheels), Cairo white taxi (checker strip + TAXI sign), wagon (roof rack), pickup (bed liner + orange crates), coupe (spoiler, twin exhaust, gold rims). Rim styles: alloy / multi / steel / sport.
- The body is extruded only up to the beltline (bevel lifts its top by 0.04, so belt = base + 0.72); the greenhouse is a roof slab + pillars + glass so the interior is visible.
- Check sheet: doc-toolkit/cars_v3_check.png (projects/cartest renders all 7 + van + truck).
