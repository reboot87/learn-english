# Little English v1.6 — Benny 3D Animation Runtime

## What changed

1. Added a skinned Benny GLB with an 18-joint hierarchy and vertex colors for the face and signature outfit.
2. Added WebGL1 GPU skinning using `JOINTS_0`, `WEIGHTS_0`, and inverse bind matrices.
3. Added glTF animation sampling for Idle, Wave, Point, Jump, Clap, and Talk.
4. Added manual animation preview controls to 3D Character Studio.
5. Reused the Studio WebGL canvas in the Animal Forest teacher avatar so the lesson uses the actual animated 3D model instead of a separate static SVG character. The SVG and face overlay remain as visual fallback/legibility support.
6. Connected lesson entry, animal selection, speech synthesis, and rewards to the corresponding animation clips.
7. Kept Rabbit, Duck, and Bird on the existing static GLB renderer.
8. Reworked the Windows launcher server to bind the local network interface, so the printed Wi-Fi address is reachable from an iPad on the same network.
9. Added `tools/verify_release.py` and a dependency-free mocked-WebGL runtime test to validate packaged assets, GLB skin/animation structure, offline references, bind-pose matrices, and inline JavaScript syntax.

## Validation

- `python tools/verify_release.py` passed.
- Runtime harness loaded Benny's skin, sampled all six clips, checked finite joint matrices, and loaded the static Rabbit GLB afterward.
- Local HTTP server returned HTTP 200 for the app, Benny rig, Rabbit/Duck/Bird models, and lesson background.
- GLB parsed successfully with `trimesh` and contains 4,486 vertices.

## Still outstanding

This is a runtime milestone, not final character art. The procedural mesh needs Blender sculpting/retopology and polished weights; fur grooming, facial blend shapes, animation crossfades, and physical iPad Safari visual checks remain outstanding.
