# Diagnostic playbooks

Start from a reproduction: target game+loader+GPU+backend, shaderpack commit, dimension, profile and option changes, screenshot or log. Identify whether failure is parse/compile/link, pipeline allocation, input contract, temporal stability, or visual tuning. Preserve original output until the root cause is isolated.

| Symptom | First isolating checks | Next action |
| --- | --- | --- |
| Black screen / white screen | latest.log and shader compile/link errors; bypass final tonemap, output constant color then sample actual previous scene buffer | confirm FSH/VSH varyings, versions, render-target routing and all paths write; bisect changed stage/define, not a full rewrite |
| Purple/missing materials | atlas/custom texture binding, material/lightmap sampler, draw buffers | visualize sampled albedo, atlas UV and material ID; do not fix with saturation |
| Shadow acne / detached shadows | direct compare vs filtered, light projection/distortion, compare direction, receiver bias | test contact edge and slope; bias in shadow-depth units; don't add taps to fix wrong compare |
| Shimmer / flicker | stationary vs motion, quantization, screen/world noise and temporal jitter | lock seed or world coordinates, inspect projection stability, verify history; separately measure aliasing |
| Fog fails at horizon/Nether | distinguish clear/sky depth, view z from true ray length, dimension branch | visualize reconstructed distance, clamp fog and use world altitude if required; check fog applied once |
| Distorted water/halos | opaque vs translucent depth, refraction UV offsets, front geometry rejection | disable reflection then refraction separately; verify blend and underwater state |
| TAA trails | reprojected UV, depth reject, motion vectors, camera cut/resize | force history weight zero to prove temporal cause; repair invalid history before increasing samples |
| Overexposed/dark | HDR ranges, linear vs encoded colors, exposure, tonemap/gamma twice | expose debug intermediate channel; isolate direct/ambient, lightmap and bloom |
| Broken normals | encode/decode, source space, tangent handedness, mirrored side | render normals as unit vector colors; compare flat sRGB texture and valid PBR pack |
| NaN/fireflies | nonzero normalization, positive pow base, denominators, half precision, invalid sample UV | visualize nonfinite or out-of-range output with GLSL-version-safe comparisons; clamp physical inputs, not entire output |
| Bad performance | fixed scene/render resolution, actual frame-time distributions, vsync/fps caps/thermal | toggle one expensive pass group; compare GPU time where available; don't assume FPS change isolates GPU |

## Validation levels
1. Static: inspect all changed stage entries, include graph, compile-time option combinations, output mapping and code style. Static findings are candidates.
2. Offline: if available use glslang or a pack-compatible preprocessor with correct version/defines and loader-injected sources. A vanilla compiler on raw includes is not a faithful Iris build; note unsupported checks.
3. Runtime: load actual pack into matching Minecraft + loader/backend. Capture latest.log relevant errors, shader debug screen and controlled scenes. Current Iris documentation describes debug mode Ctrl+D on the shader selection screen; check version.
4. Visual/regression: static view and motion; Overworld daylight, night, sunrise/sunset/rain, Nether/End, caves, water/underwater, shadows, transparent particles, entities/hand and PBR/no PBR. Repeat for affected profiles; confirm untouched fallbacks.

For a targeted change stop when evidence proves the fix and relevant regressions are checked. If user wants release readiness but a game is unavailable, give exact runnable test checklist and mark runtime untested.
