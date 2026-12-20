# 3D Character Models — v1.6

This folder contains four glTF Binary (`.glb`) character assets:

- `benny_rigged.glb` — Benny's skinned 18-joint model with six animation clips and vertex colors.
- `benny.glb` — earlier static Benny blockout retained for comparison/compatibility.
- `rabbit.glb`, `duck.glb`, `bird.glb` — static animal character models.

## In-app renderer

The app uses its own local WebGL1 renderer. It does not load Google's model-viewer, Three.js, Babylon.js, or any other runtime from a CDN. Benny's skinned GLB is evaluated by the in-app skinning and animation controller; the three animal GLBs use the static mesh path.

## Asset quality boundary

Benny's 3D rig and runtime are integrated, but the model is still a procedural art blockout rather than a production sculpt. It has colored fur/body regions, eyes, muzzle, nose, mouth, brows, overalls, scarf, and star as simple geometry. It still needs Blender sculpting/retopology, polished weights, groomed fur, facial blend shapes, and refined animation timing. See `docs/BENNY_3D_RIG_STATUS.md`.
