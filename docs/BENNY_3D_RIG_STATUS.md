# Benny 3D Character Rig — v1.6 Runtime Milestone

## Delivered GLB asset

`assets/models/benny_rigged.glb` is a glTF 2.0 binary with:
- 18 named joints in a parent hierarchy
- `POSITION`, `NORMAL`, `JOINTS_0`, `WEIGHTS_0`, and `COLOR_0`
- inverse bind matrices and one skin
- six animation clips: Idle, Wave, Point, Jump, Clap, Talk
- independently colored geometry for the fur blockout, eyes, muzzle, nose, mouth, brows, blue outfit, red scarf, and star

## Runtime delivered in v1.6

- GLB JSON/BIN chunk parsing and typed accessor decoding
- node hierarchy evaluation and local TRS pose reset
- animation sampler decoding and linear keyframe sampling; quaternion tracks use slerp
- skin matrix evaluation: `inverse(meshGlobal) * jointGlobal * inverseBindMatrix`
- GPU vertex skinning using `JOINTS_0` and `WEIGHTS_0`
- vertex color support through `COLOR_0`; static Rabbit/Duck/Bird models continue to render using material base colors
- six animation controls in 3D Character Studio
- classroom event mapping: lesson entry → Wave; animal selection → Point; speech synthesis → Talk; reward → Jump; Clap can be previewed and is available to the classroom action controls
- one WebGL canvas is moved between Studio and the Animal Forest Benny avatar; the SVG rig remains underneath as a fallback if WebGL is unavailable

## Verification performed

- GLB header, JSON chunk, one skin, 18 joints, required vertex attributes, and six animation clips checked.
- GLB opened successfully with `trimesh`; mesh contains 4,486 vertices.
- Bind-pose inverse-bind matrices checked against the joint hierarchy (maximum identity error below `2e-8`).
- Runtime logic exercised with a mocked WebGL API: Benny skin loaded, all six clips sampled, generated joint matrices remained finite, and static Rabbit GLB still loaded through the same renderer.
- `node --check` passed for the page's inline JavaScript.

A mocked WebGL test validates parsing, pose evaluation, and draw submission paths; it is not a substitute for a physical-device visual test on iPad Safari. The release must still be visually checked on a real GPU/browser for shader compatibility, framing, touch behavior, and orientation changes.

## Known limitations

- Geometry is a procedural stylized blockout, not final high-detail sculpting or groomed fur.
- Face is not yet a production blend-shape rig. Jaw and brow/ear joints are structural controls; the classroom also has a small overlay for legibility at avatar size.
- No animation crossfade, retargeting, motion graph, or advanced hand/finger controls yet.
- The other three animal models remain static GLBs.
- No Blender project file is included in this milestone; `tools/build_benny_rig.py` builds the prototype GLB using only Python's standard library.

## Blender finishing workflow

Import `benny_rigged.glb` into Blender. Refine the mesh, topology, UVs, fur material, face details, and vertex weights while preserving the existing joint names. Add production facial shape keys (Blink, Smile, MouthOpen, Surprised), polish the six actions, then export glTF 2.0 with Skinning and Animations enabled. Keep the GLB contract and animation names stable so the app runtime remains compatible.
