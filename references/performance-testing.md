# Performance, quality tiers and test matrix

## Performance is a budget, not an FPS promise
Record scene seed/location, resolution, render/simulation/shadow distance, graphics backend, Minecraft/Java/loader versions, resource packs, GPU/driver, settings/profile, CPU/GPU clocks and thermal state if available, vsync/FPS limiter. Warm up until shader compilation/chunk loading settles. Test identical camera path and weather. Report frame time in milliseconds (median, p95/p99 and sample count or 1% lows with method) and GPU profiler timings where available. Compare baseline vs changed build A/B with repeated runs. No extrapolating a single RTX 3050 test to integrated GPUs or claiming measured FPS based on code. Screen resolution, mod conflicts and CPU/chunk bottlenecks matter.

## Choose inexpensive paths before tuning loops
- Reduce work structurally: omit an inactive pass/feature, use profile compile-time gates, avoid full-resolution multi-pass effects on low tier; lower target resolution where the loader permits and avoid geometry outputs into mismatched-size attachments.
- Bound sampling/loops, cache shared samples, eliminate repeated matrix transforms and unnecessary texture lookups; LUT/analytic/cheap fallback where true. Prefer early-out after valid ray intersection/transmittance tests; measure divergent branches and bandwidth rather than assume.
- Low/Potato: stable lighting/readability, fewer or disabled shadow samples, cheap fog/sky, environment water reflection, no expensive SSR/volumetric/DOF/blur by default if that matches pack design.
- Balanced: bounded PCF, moderate AO/reflections/cloud steps, optional temporal/post effects with correct fallback.
- Cinematic: richer filtering, clouds, volumetrics and optional post. Keep semantics and colors consistent; reduce noise/aliasing deliberately. Not every max setting needs to be on.
- Test profile switching/reload, custom settings, resolution change, dimension transfer, shader toggle and low-tier fallback. Profile option definitions, aliases, menus and language labels must match actual code. Never hardcode universal profile names.

## Minimal release matrix
| Environment | Scene/test | Evidence |
| --- | --- | --- |
| Target Iris/OpenGL | Compile all affected profiles and dimensions | exact version and log |
| Target OptiFine | Only if supported/claimed: same features, fallback | exact version and log |
| Vulkan/new backend | Only if loader/version explicitly supports it | actual backend + runtime evidence |
| Integrated/low GPU | low profile, dense forest/village, water, weather | repeated frame-time results |
| Mainstream/high GPU | high/cinematic; shaders + resource pack; motion/cuts | repeated frame-time and screenshots |
| Cross-platform | driver/OS-specific syntax/precision | report untested if unavailable |

Use user-approved existing benchmark app/tool (for example Addoners Labs when available) rather than inventing results. A controlled synthetic benchmark complements but never replaces actual Minecraft scene rendering.

## Pair measured captures

Export actual measured frame durations in milliseconds, not estimated FPS. For each baseline and candidate build, create separate JSON files:

    {
      "environment": {
        "minecraft": "exact build", "loader": "exact loader build",
        "backend": "actual backend", "gpu": "actual GPU", "driver": "actual driver",
        "resolution": [1920, 1080], "scene": "fixed scene/camera path",
        "profile": "actual profile", "settings": {"renderDistance": 12},
        "captureMethod": "named profiler or frame-time capture"
      },
      "runs": [
        {"id": "pair-1", "warmedUp": true, "frameMs": []},
        {"id": "pair-2", "warmedUp": true, "frameMs": []},
        {"id": "pair-3", "warmedUp": true, "frameMs": []}
      ]
    }

Fill each array with at least 120 real positive durations, using the same settings and paired capture order. Run node scripts/compare-runs.mjs baseline.json candidate.json 3. It rejects incompatible metadata and computes matched median/p95/p99 frame-time deltas; negative is faster. The default 3% noise threshold is a screening rule, not statistical significance. Keep a visual A/B gate and longer real runs before deciding a release.