---
name: mc-shader-engineering
description: Build, debug, optimize, port, and release Minecraft Java shaderpacks for Iris/OptiFine, or vanilla core/post-processing shader resource packs. Use for shader passes, GLSL, lighting, shadows, PBR, fog, clouds, reflections, temporal effects, dimension and loader compatibility, profiles, or shaderpack performance; not generic WebGL, HLSL, Bedrock RenderDragon, or unrelated resource-pack edits.
---

# Minecraft Shader Engineering

Work from the target Minecraft renderer and actual pack, not generic ShaderToy examples. Preserve the pack's visual identity, quality tiers, licenses, and existing user edits. A static scan is not a shader compilation, in-game validation, or evidence of performance.

## Choose the pipeline first

- **Iris/OptiFine shaderpack:** root `shaders/`, `shaders.properties`, `gbuffers_*`, `shadow`, `deferred`, `composite` or `final`. Read [shaderpack contracts](references/shaderpack-contracts.md).
- **Vanilla core/post resource pack:** `pack.mcmeta`, `assets/<namespace>/shaders/` or `post_effect/`, `#moj_import`, `rendertype_*`. Read [vanilla core shaders](references/vanilla-core.md) and [vanilla data paths](references/vanilla-data-paths.md) for custom data, GUI, models and post effects. Use audit-vanilla.mjs for static asset comparisons. Do not assume loader uniforms or shaderpack buffers exist.
- **Renderer port/new Minecraft update:** establish Minecraft version, loader/version, graphics backend and GPU; read [compatibility and releases](references/compatibility-release.md). Java 26.4 defaults to Vulkan with OpenGL fallback; that does NOT establish Iris/OptiFine compatibility with Vulkan or any pack.
- **Addoners packs:** read [Nythra and project-specific workflow](references/addoners.md) if working on Nythra, Skygleam, Seraphic, Ethereal, Skylumine or related packs. Never apply Nythra-specific names universally.

## Work in this order

1. Inspect git status and repository instructions; protect uncommitted work. Locate the pack, actual active dimension, profile, loader version, backend and relevant crash/compile log. If the version or loader is essential and cannot be inferred from local files or logs, ask. Do not request details already present.
2. Discover stage wrappers and includes, profile options, read/write targets, formats, clear and flip behavior, draw-buffer mapping, alpha/blend/depth state, coordinate spaces and producers/consumers. For directory trees use `node <skill-dir>/scripts/inspect-pack.mjs "<pack-root>" --details`; it is read-only and reports static candidates. Use targeted search/read if Node is unavailable. For ZIPs validate archive paths first and inspect an authorized extracted copy, never execute bundled code.
3. Choose a minimal root-cause fix or new effect in the pass with the necessary data. For debugging, compare a known-good state and change one cause at a time. Follow [diagnostic playbooks](references/diagnostics.md). For actual algorithms and illustrative GLSL (not universal paste-ins) use [effect recipes](references/effect-recipes.md). For noise, SDF, procedural materials, water optics or porting a standalone shader, read [procedural integration](references/procedural-integration.md).
4. Respect the exact source GLSL version, syntax and wrapper macro contracts. Verify any new sampler/uniform/define against the pack and official loader docs; trace includes and actual usage. Avoid changing unrelated shaders, globally increasing samples, or copying code from unlicensed packs. Don't presume the pack needs a deferred rewrite if a narrow forward fix will work.
5. Keep low-end, balanced and cinematic variants coherent. Use [performance and evaluation](references/performance-testing.md) to separate CPU/GPU limitations, choose fallbacks, measure frame times and regressions. Compare actual matched captures with scripts/compare-runs.mjs.
6. Validate changed entrypoints, all configured profiles and affected dimensions. Run the pack's existing checks first; inspect missing includes, options and mapped outputs. When the game/loader can be launched safely, test minimal scene then edge-case scenes, compile/link logs and screenshots; do not claim a live test merely from a regex, offline compiler, or success in another API.
7. For release requests use [compatibility and release checklist](references/compatibility-release.md). Record tested vs untested versions, changes, pack ZIP layout and SHA-256. Do not publish or tag without explicit authorization.

## Scope, confidence and evidence

- **VERIFIED:** observed with stated code, compiler, game/log, screenshot or measurement; specify which.
- **VERSION-SPECIFIC:** documented for a named game/loader/backend version; confirm target.
- **IMPLEMENTATION-DEPENDENT:** valid for a particular pack contract.
- **INFERRED:** plausible hypothesis not yet proven.
- **UNKNOWN:** unresolved; state what would establish it.

Prefer runnable code and focused changes over long generic explanations. If a change is not runtime-tested, say exactly what was checked and what remains. Practical acceptance: no regression in unchanged profile behavior; expected material/shadow/sky/water output; explicit fallback when data is absent; loader and driver targets truthfully reported.

