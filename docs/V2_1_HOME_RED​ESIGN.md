# V2.1 Home Redesign

## Product goal
Replace the old concept-board/map hotspot home with a real navigation dashboard. The home screen must lead into working learning flows and clearly surface today's 15-minute learning task.

## Implemented
- Responsive home shell with a clear hierarchy: daily greeting, featured lesson, learning worlds, Benny welcome, mission progress and quick actions.
- Removed the full-screen concept-board image dependency from the home screen. Artwork is composed from CSS illustration elements, emoji learning cues and the bundled Benny character image.
- Existing navigation IDs are reused: lesson, story, library, practice, review, rewards, parent and studio.
- Daily progress remains bound to the existing missionText and missionBar elements, preserving the existing updateUI() logic.
- Start mission keeps the existing beginLesson handler.

## Verification
- `python tools/verify_release.py` passes: JS syntax, 6 curriculum themes / 36 starter words, required assets, GLB skin/animation structure, offline hooks and mocked WebGL runtime.
- Local HTTP server returns 200 for the page.
- Desktop and mobile CSS breakpoints are included.
- Real iPad Safari visual/touch acceptance remains a device-level test and is not claimed as completed.
