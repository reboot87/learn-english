# Little English — Stages 1–5 Completion Update

This update prioritizes product functionality and intentionally does not change Benny's animation, rig, GLB clips, or character motion.

## Stage 1 — Daily 15-minute learning

- Retains the five-part sequence: review (2m), new words (4m), game (3m), speaking (3m), story challenge (3m).
- Daily step progress and selected course persist locally.
- The session records elapsed time without forcing a child to wait for a countdown.
- Due review words are surfaced in the opening review step.
- Incorrect answers in the daily listening and story checks can be retried; they do not consume the round.
- Completion history is stored locally for the parent report.

## Stage 2 — Mini-game system

The game center has six playable modes:

1. Listen and find — listen to the target word and choose its picture.
2. Word match — identify the picture for the displayed English word.
3. Memory cards — find three matching pairs.
4. Letter spelling — arrange letters to form the target word.
5. Odd one out — find the word outside the displayed course category.
6. Sentence order — arrange a short sentence.

Each mode has a round/result flow and writes attempts to the local learning history and mastery scheduler.

## Stage 3 — Content and authoring

- Keeps v1/v2 content pack import/export and the local authoring workshop.
- Adds a minimum three-word course rule for courses used by the daily flow.
- Handles tuple-style v1 words when validating course uniqueness.
- Imported courses remain in the course registry and daily course selector.
- Existing asset size/type restrictions remain in place.

## Stage 4 — Four learning worlds

- Animal Forest, Story Castle, Yummy Town, and Ocean World have dedicated world hubs.
- Built-in world vocabulary is available without importing a starter pack.
- World missions contain a listening action and three-choice challenge; correct answers update mastery and stars.
- Imported stories open as page-by-page bilingual readers.

## Stage 5 — Learning and review

- Retains the Leitner-style 0/1/2/4/7/14-day review intervals.
- Tracks streak, attempts, last result, retention percentage, and due time per word.
- Three consecutive correct answers mark a word mastered; a miss resets its streak.
- Review screen prioritizes due words and supports listen, remember, and practice-again actions.
- Parent report shows completed daily sessions, measured minutes, due review count, and quiz accuracy.

## Persistence and limitations

- Learning records, mastery, content packs, and daily history are stored in browser localStorage on the device.
- Clearing site data or changing browser profiles can remove local records; export/backup should be used before device migration.
- Speech playback uses the browser/device SpeechSynthesis voice. This update does not claim phoneme-level child pronunciation scoring.
- The 15-minute segment lengths are target allocations, not a blocking countdown. Actual elapsed time is recorded.
- Browser/iPad Safari hands-on interaction and audio verification remain a release acceptance task; static/Node validation is not a substitute for device testing.
