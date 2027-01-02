# VIDEO BATCH (not voices): "The Top Floor", Scene 1 (elevator), 12 shots in Google Flow

This batch is **video clips, not TTS**. Use **Google Flow** (labs.google/flow) through Claude in Chrome, logged in to the user's account (Google AI Pro). Don't use any API.
Needs the start frames from `incoming/top-floor-s1-img/`. If they are missing, follow the watcher's BLOCKED.txt rule.

## Settings for every clip
- Create a new Flow project named `top-floor-s1-flow`.
- Mode: **Frames to Video**. The start frame has the same name as the shot, in `incoming/top-floor-s1-img/`.
- Model: **Omni 1.2 Flash** (Flow default). If it can't do Frames to Video with a start image, use **Veo 3.1 Lite**.
  Aspect ratio: **9:16 portrait**. Length: **8 seconds**. One output per prompt. The builder trims each clip to its "Cut to" length.
- If Flow's agent asks for confirmation before generating, confirm.
- Everyone stays fully clothed, in the same wardrobe. Regenerate once if a face, wardrobe or hand breaks, or if the contact goes beyond what the prompt describes.
- If Flow refuses a prompt, don't try to work around it. Skip it and write the reason in the manifest.
- The Audio/SFX line is for the edit. Don't paste it into Flow.

## The 12 shots (total after trimming: 47 seconds)

### 1. f01_strangers
- **Framing:** Medium-Wide, two-shot, frontal
- **Camera:** Locked-off
- **Lighting & mood:** Warm tungsten ceiling light, soft shadows, polished bronze reflections
- **Start frame:** `f01_strangers` | **Cut to:** 4 s
- **Flow prompt:** "Medium-Wide, two-shot, frontal. Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, and Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, stand at opposite sides of a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back, both facing forward, avoiding each other's eyes. They stand in silence. She glances at him in the mirror; he is already looking. She looks away. The ceiling light flickers twice and goes out. No dialogue. Camera: locked-off. Warm tungsten ceiling light, soft shadows, polished bronze reflections. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Elevator hum, soft cable creak, electrical flicker, hum cuts out

### 2. f02_panel
- **Framing:** Extreme Close-Up, insert
- **Camera:** Locked-off
- **Lighting & mood:** Warm panel light dying, then dim red emergency glow
- **Start frame:** `f02_panel` | **Cut to:** 3 s
- **Flow prompt:** "Extreme Close-Up, insert. The illuminated bronze button panel and floor indicator of a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back. No people, no readable text. The button lights fade out one after another, then a dim red emergency glow rises across the metal. No dialogue. Camera: locked-off. Warm panel light dying, then dim red emergency glow. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Power-down whine, heavy mechanical clunk, silence, distant rain

### 3. f03_adam_afraid
- **Framing:** Medium Close-Up, single
- **Camera:** Slow dolly in
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f03_adam_afraid` | **Cut to:** 3 s
- **Flow prompt:** "Medium Close-Up, single. Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, stands still in a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back, looking at someone just off camera with a calm, unreadable face. He turns his head slowly toward her and asks quietly. Adam says in Egyptian Arabic: \"خايفة؟\" Only Adam speaks, mouth clearly moving. Camera: slow dolly in. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Distant rain, low electrical hum

### 4. f04_layla_dark
- **Framing:** Medium Close-Up, single
- **Camera:** Slow dolly in, matching the previous shot
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f04_layla_dark` | **Cut to:** 3 s
- **Flow prompt:** "Medium Close-Up, single. Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, stands with her back near the wall of a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back, chin raised, looking at someone just off camera. She holds his gaze and answers coolly, with the trace of a smile. Layla says in Egyptian Arabic: \"من الضلمة؟ لأ.\" Only Layla speaks, mouth clearly moving. Camera: slow dolly in, matching the previous shot. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Distant rain, fabric rustle

### 5. f05_adam_ots
- **Framing:** Over-the-Shoulder, past Layla onto Adam
- **Camera:** Subtle handheld
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f05_adam_ots` | **Cut to:** 4 s
- **Flow prompt:** "Over-the-Shoulder, past Layla onto Adam. Over the softly blurred shoulder of Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, we see Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, in focus, in a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back. He tilts his head slightly, his eyes never leaving her, and speaks softly. Adam says in Egyptian Arabic: \"ما سألتش عن الضلمة.\" Only Adam speaks, mouth clearly moving. Camera: subtle handheld. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Room tone drops, one low heartbeat bass pulse

### 6. f06_layla_ots
- **Framing:** Over-the-Shoulder, past Adam onto Layla
- **Camera:** Subtle handheld
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f06_layla_ots` | **Cut to:** 4 s
- **Flow prompt:** "Over-the-Shoulder, past Adam onto Layla. Over the softly blurred shoulder of Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, we see Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, in focus, in a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back. She raises one eyebrow, hiding her unease, and speaks with dry irony. Layla says in Egyptian Arabic: \"إنت بتعمل كده مع كل النزلا؟\" Only Layla speaks, mouth clearly moving. Camera: subtle handheld. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Distant rain, quiet metallic creak

### 7. f07_one_step
- **Framing:** Medium, two-shot in profile
- **Camera:** Slow dolly in
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f07_one_step` | **Cut to:** 5 s
- **Flow prompt:** "Medium, two-shot in profile. In profile, Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, on the left faces Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, on the right, about an arm's length apart in a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back. He shifts half a step closer and stops, still leaving clear space between them. She stands her ground. He speaks quietly. Adam says in Egyptian Arabic: \"النزلا بيقولولي أساميهم الحقيقية.\" Only Adam speaks, mouth clearly moving. Camera: slow dolly in. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** One footstep, heartbeat bass begins, rain fades under

### 8. f08_clutch
- **Framing:** Extreme Close-Up, insert
- **Camera:** Locked-off
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f08_clutch` | **Cut to:** 3 s
- **Flow prompt:** "Extreme Close-Up, insert. A woman's hand in a black wool coat sleeve with an emerald satin cuff holds a small black clutch bag at waist height, bronze elevator wall soft behind. Her fingers slowly tighten around the clutch until the leather creases. No dialogue. Camera: locked-off. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Leather creak, heartbeat bass

### 9. f09_layla_bluff
- **Framing:** Close-Up, single
- **Camera:** Very slow dolly in
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f09_layla_bluff` | **Cut to:** 4 s
- **Flow prompt:** "Close-Up, single. Close on the face of Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, in a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back, guarded and vulnerable at once, red light along her cheek. She draws a quiet breath, decides to bluff, and speaks almost in a whisper. Layla says in Egyptian Arabic: \"ولو قلتلك إني ماعنديش اسم تاني؟\" Only Layla speaks, mouth clearly moving. Camera: very slow dolly in. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** One quiet breath, heartbeat bass

### 10. f10_problem
- **Framing:** Medium Close-Up, tight two-shot in profile
- **Camera:** Slow dolly in, then hold
- **Lighting & mood:** Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls
- **Start frame:** `f10_problem` | **Cut to:** 5 s
- **Flow prompt:** "Medium Close-Up, tight two-shot in profile. In profile, Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, and Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, stand face to face in a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back, a small gap of light between them, looking into each other's eyes. He gently brushes one loose strand of hair back from her temple, then lowers his hand. She does not look away. He speaks with regret. Adam says in Egyptian Arabic: \"هصدقك. ودي المشكلة.\" Only Adam speaks, mouth clearly moving. Camera: slow dolly in, then hold. Dim red emergency light from above, soft shadows, faint warm reflections in the bronze walls. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Fabric rustle, heartbeat bass stops on the last word

### 11. f11_nadine
- **Framing:** Medium-Wide, from the back of the elevator
- **Camera:** Locked-off
- **Lighting & mood:** Warm tungsten light snaps on, bright corridor light through the opening doors
- **Start frame:** `f11_nadine` | **Cut to:** 4 s
- **Flow prompt:** "Medium-Wide, from the back of the elevator. From the back of a luxury hotel elevator with brushed-bronze walls, dark wood panels and a smoked mirror at the back, Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, on the left and Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, on the right have just stepped apart. Between them the doors stand open on a bright hotel corridor, where Nadine, a fictional 35-year-old Egyptian woman with a sleek black chin-length bob, wearing an ivory tailored trouser suit buttoned over a black high-neck top, waits. The lights are steady and warm. Adam and Layla straighten up. Nadine looks from one to the other with a thin smile and speaks. Nadine says in Egyptian Arabic: \"قطعت عليكم حاجة؟\" Only Nadine speaks, mouth clearly moving. Camera: locked-off. Warm tungsten light snaps on, bright corridor light through the opening doors. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Power surge, elevator chime, doors sliding, tension bass cut dead

### 12. f12_salma
- **Framing:** Close-Up on Layla, Adam soft in the background
- **Camera:** Locked-off, slow pull focus from Layla to Adam
- **Lighting & mood:** Soft warm corridor sconces, cooler shadow behind
- **Start frame:** `f12_salma` | **Cut to:** 5 s
- **Flow prompt:** "Close-Up on Layla, Adam soft in the background. In a hotel corridor, Layla, a fictional 32-year-old Egyptian woman with an oval face, warm olive skin, dark brown eyes and shoulder-length wavy dark brown hair, wearing a high-neck, long-sleeved emerald satin evening gown under a tailored black wool coat and holding a small black clutch bag, is in the foreground facing the camera, walking away. Behind her, out of focus, Adam, a fictional 38-year-old Egyptian man with a lean face, olive skin, short black hair greying at the temples and neat short stubble, wearing a charcoal three-piece suit, white shirt and dark burgundy tie, stands in the corridor in front of the closed elevator doors. She walks two steps toward the camera, relieved. Behind her he speaks in a low voice. She freezes and her eyes widen. Focus pulls slowly to him, standing still and watching her. Adam says in Egyptian Arabic: \"تصبحي على خير... يا سلمى.\" Only Adam speaks, mouth clearly moving. Camera: locked-off, slow pull focus from Layla to Adam. Soft warm corridor sconces, cooler shadow behind. Photorealistic cinematic romantic thriller, restrained natural acting, 50mm lens, shallow depth of field, subtle film grain. Consistent faces, hands and wardrobe. No on-screen text, no subtitles, no music."
- **Audio/SFX (edit only):** Heels on carpet stop, low sub drop, cut to silence

## After generating
1. Download each clip (with its audio) as `incoming/top-floor-s1-flow/<shot name>.mp4`.
2. Write `incoming/top-floor-s1-flow/manifest.txt`, one line per file: `<file> <seconds> <short note>`. Also note how many Flow credits are left.
3. Set `queue/top-floor-s1-flow.status` to `recorded`, then commit and push to `ccr-3b18907e-5bki3m`.
