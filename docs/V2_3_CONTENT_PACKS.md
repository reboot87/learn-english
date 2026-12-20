# V2.3 Content Packs

Added parent-center import/export for portable JSON learning content packs. The v1 schema supports themed vocabulary courses and bilingual story pages. Packs are stored separately in localStorage and merged into the course library without replacing built-in courses or progress. Re-importing the same pack ID asks before replacement.

Sample: `data/content-packs/first-phrases.json`.

Not included in v1: image/audio/video assets, recorded voice, animation, interactive branching, assessment logic, or speech scoring. Those require a future asset manifest and package installer.
