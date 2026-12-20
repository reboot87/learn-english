# Little English v2.11 — Learning Intelligence

## What changed

- Listening recognition attempts are now recorded per word from the daily listen-and-find game and the general listen game.
- Daily story answers record a separate comprehension dimension; correct and incorrect answers both count as evidence.
- Hearing a new word records an exposure event, distinct from comprehension or pronunciation assessment.
- Spelling game answers are recorded separately from listening evidence.
- Vocabulary status is derived as `认识中`, `熟悉`, or `掌握`; the status is evidence-based and does not treat a single correct answer as mastery.
- The review queue and daily welcome step prioritize due words and words with weaker listening, comprehension, or pronunciation evidence. Review outcomes explicitly update the Leitner box and next due time.
- Parent report summarizes vocabulary stages, listening coverage/accuracy, pronunciation coverage/average, seven-day completed sessions, and suggested review words.

## Data compatibility

All evidence is added to the existing `le_mastery_v27` per-word record. Existing mastery box, streak, due date, pronunciation history, curriculum, and content-pack data are retained. New dimensions are optional fields and old records continue to work.

Dimensions:

- `exposure`: heard during new-word introduction.
- `listening`: selected the matching picture after hearing a word.
- `comprehension`: answered a story comprehension question.
- `spelling`: completed a letter-order challenge.
- `pronunciation`: existing Azure pronunciation assessment history.

## Important limitations

- Browser speech synthesis is still used for sample audio; voice quality depends on the device's installed voices.
- A vocabulary stage is a product heuristic, not a formal language-proficiency score.
- Listening accuracy is based on in-app multiple-choice responses, not an independent standardized listening test.
- Azure credentials and iPad Safari microphone/HTTPS behavior still require real-device configuration and acceptance testing.
- Character animation remains intentionally out of scope for this release.

## Status thresholds

- `认识中`: fewer than two total exposure/assessment events.
- `熟悉`: at least two exposure/assessment events.
- `掌握`: at least three assessment events and five total events, with available listening/comprehension/pronunciation dimensions meeting the configured thresholds. Repeatedly hearing a word alone can never mark it mastered.
