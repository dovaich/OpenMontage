# الريموت النووي: vertical 9:16 source
Family comedy with a narrator (Schedar), built from `incoming/remote-batch` (r1 narrator+Ibrahim, r2 Om Hamada+Hamada, r3 Abu Samir+announcer).
- Project made with `docs/briefs/vertical-template/new_episode.sh remote 8799`.
- ep.js = doc-toolkit/common.js + doc-toolkit/cars.js + street.js (the street from doc-toolkit/timemachine.js) + remote.js.
- Audio: `python3 assemble_pair.py remote 0.25` (EP "remote"; L11 is cut inside «هتكمل», followed by 1.0 s of hard silence), then `python3 sfx.py ../assets/audio/dialogue.wav ../assets/audio/final_mix.wav`.
- Runs 62.8 s: the voice takes are longer than the 45 s target. Pauses are squeezed; nothing is sped up.
