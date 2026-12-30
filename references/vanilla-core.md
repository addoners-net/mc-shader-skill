# Vanilla Java core and post-effect resource packs

This is a separate workflow from Iris/OptiFine shaderpacks. Recognize `pack.mcmeta` and `assets/<namespace>/shaders/` plus post-effect JSON. A resource pack may replace version-specific vanilla shader assets and what the vanilla renderer already binds; it does not automatically expose the loader's custom sampler/uniform registry, arbitrary scene data, extra render passes or GPU readback.

1. Establish exact Minecraft version, resource pack schema and graphics API. Read `pack.mcmeta` and current version metadata; do not guess pack format from a table. Extract or use user-provided licensed local vanilla template for that exact version; inspect the active shader, JSON/post schema and includes rather than reconstruct missing vendor source. Never download or redistribute an entire game jar as part of this workflow.
2. Decide whether existing shader stage receives necessary attributes/textures/uniforms. If not, explain limits and choose permitted data carrier or a separate mod/plugin design with user approval. Keep vanilla rendering correct for non-target objects, GUI, hand and other resources.
3. Match exact generation: uniform definitions vs uniform blocks, included fog/lighting API, declaration/interface names, namespace import syntax, JSON schema, vertex identifiers, shader entry filenames and supported renderer backend. `#moj_import` resolves through vanilla's include system; not the same as Iris `#include`. Avoid hard-coded unverified values.
4. Design minimal complete override from target-version baseline; avoid colliding with unrelated effects/other packs or fabricating API. If a datapack/server half is required, explicitly state it; no fake custom shader uniforms from server.
5. Inspect shader compilation, in-game reload with target vanilla client and graphics options, vanilla appearance outside feature, GUI/hand where affected, resource pack priority and compatibility.

Relevant external primary sources:
- [Minecraft Java 26.4 release notes](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4) (verify current exact release/hotfix). The 26.4 change to Vulkan by default and OpenGL fallback is a backend boundary, not a simple GLSL rename; test each target.
- [Minecraft feedback release notes](https://feedback.minecraft.net/hc/en-us/categories/360001186971-Release-Changelogs) and exact installed client assets.


For data routing, feature composition, UI, model carriers and static asset comparison, use [vanilla data paths](vanilla-data-paths.md).
