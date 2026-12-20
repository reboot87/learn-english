# V2.2 Release Notes

- Added the five-stage 15-minute daily learning flow.
- Expanded the six themes from 36 to 60 words (10 words per theme).
- Added course selection, pronunciation playback, listening choice, self-confirmed speaking practice, and a short story phrase.
- Added local persistence for daily session progress and a once-per-day completion reward.
- Preserved existing home, library, games, review, parent report, story, rewards, and GLB character studio.

## Validation

- `python tools/verify_release.py` passed.
- Inline JavaScript syntax check passed with Node.js.
- Mocked WebGL regression passed: 18 joints, six animation clips, finite skin matrices.
- Navigation target and 60-word uniqueness checks passed.
- Local HTTP request returned 200.
- ZIP integrity check performed after packaging.

Real iPad Safari touch/visual acceptance and physical-device speech playback were not performed in this environment.
