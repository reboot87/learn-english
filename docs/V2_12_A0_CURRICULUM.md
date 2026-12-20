# Little English v2.12 — A0 Curriculum & World Lessons

## Delivered
- Added a structured A0 curriculum tree for age 5+, organized into four progressive stages and eight units.
- Converted all four island destinations into dedicated learning directories: Animal Forest, Story Castle, Yummy Town, Ocean World.
- Each world includes three authored mini-lessons with English model sentence, Chinese meaning, target vocabulary, listening playback, a hint, and a multiple-choice comprehension/listening check.
- Correct and incorrect answers are recorded through the existing `leMaster` mastery engine; correct answers also update learned words, review timestamps, stars, and quiz statistics.
- Home world cards now route to their matching world directory rather than generic lesson/library/practice screens.
- No animation work was added.

## Content scope
The current A0 curriculum metadata defines four stages and eight units. The four world hubs currently ship twelve interactive mini-lessons. This is a starter curriculum, not yet a complete CEFR-aligned course or professionally recorded audio library. Browser speech synthesis remains the sample voice.

## Validation
Run `python tools/verify_release.py` from the project root. Also run `node --check` on extracted inline JavaScript and test the local server. Real iPad Safari and child usability testing remain required.
