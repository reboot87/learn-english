# V2.2 Daily Learning — Current v2.13.3 behavior

## 15-minute session

| Stage | Duration | Current interaction |
|---|---:|---|
| Welcome & review | 2 min | Listen to familiar words or greet Benny |
| New words | 4 min | Play each of the three target words; all three are required before continuing |
| Listening | 3 min | Hear a target word and choose the matching picture; three correct answers are required |
| Speaking | 3 min | Complete real pronunciation assessment for all three target words; no manual “I tried” bypass |
| Story | 3 min | Hear the story and answer two different comprehension questions correctly |

The five durations are target allocations, not a blocking countdown. The actual elapsed time is recorded.

## Persistence and timing

- Session state is stored under `little_english_daily_v22`; curriculum progress remains in `little_english_product_v2`.
- The six starter themes contain ten words each (60 total). The daily session uses the first three words of the selected theme.
- Elapsed time is tracked per selected course. Switching courses preserves the previous course's accumulated time.
- Leaving the daily screen, hiding the page, or locking the device pauses the timer; returning resumes it.
- A page reload clears a stale active timestamp so time while the app is closed is not counted.
- A new local calendar date resets the previous day's unfinished session timer.
- Parent reports include both completed history and currently unrecorded partial session time.

## Speech and device limitations

Speech playback depends on browser SpeechSynthesis and installed English voices. Real pronunciation scores require microphone permission, network access, and server-side Azure Speech configuration. If those are unavailable, the app does not fabricate scores or bypass the speaking gate.

Learning records are stored in the current browser's localStorage. Clearing site data or changing browser profiles can remove them; export content packs and keep backups before migrating devices.
