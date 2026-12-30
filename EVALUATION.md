# Release candidate evaluation

## Scope

Compare the skills on Minecraft Java tasks, not unrelated shader art. Reviewing source, documentation and utilities establishes coverage differences, not which AI produces better code. A complete evaluation must run the same model/version and tasks independently for each skill, grade the resulting code blind, and include target-game compile/run evidence. The candidate is not certified to outperform all three.

### Reference review (30 December 2026)

| Capability | Minecraft Core Shaders (Dor) | Shader Craft (shader-dev) | Shader Skills v2.0.0 | This candidate |
|---|---|---|---|---|
| Vanilla-only shaders, feature carriers, post pipeline and version boundaries | Extensive specialized guides and skeletons | General shader techniques | General GLSL / WebGL | Dedicated version/contract routing, data-path guide and static asset auditor; fewer worked vanilla examples |
| Iris/OptiFine loader packs and profiles | Not the primary scope | Not the primary scope | Not the primary scope | Dedicated loader workflow, actual shaderpack static scanner and profile/dimension inventory |
| Procedural geometry/material/water/clouds | Core and post techniques | 36 technique families and detailed guides | 186 functions, 20 modules and 11 sample shaders as reported by upstream | Minecraft integration, selected math/recipes, no general art library or gallery |
| Executable validation | Guides and instrumentation | Guides and example patterns | Bundler/checker and WebGL tests | Pack static scanner, vanilla JSON/baseline candidate scanner, 13 Node tests |
| Quantitative performance workflow | Instrumentation/budgets | General optimization | Performance/quality guidance and GPU checks | Repeated paired measured frame-time report, metadata guards, tails and evidence checks |
| Shader compiling / rendering | Worked examples, upstream claims | General shader templates | Upstream reports GPU property tests | Not executed on this candidate; no compile or GPU superiority claim |

The comparison is based on the local copies' entrypoints, file inventories and relevant technical guides. Upstream metrics are stated by the authors and not independently rerun. Both general-purpose references deliberately support shader-art and WebGL tasks that this Minecraft-specific candidate does not try to replace.

## Tests actually run

In Node 24.15 on Windows:

- 5 pack scanner tests: stage/profile and output discovery; missing, case and traversal detection; cycles; vanilla imports deferred appropriately; unrelated directories; embedded pack resolution.
- 4 vanilla auditor tests: local and baseline shader references; missing baseline stays unknown; malformed JSON and invalid paths; old/new JSON inventory.
- 4 performance comparator tests: paired deltas, mixed performance, invalid or incomparable captures, tail-latency regression.
- Clean skill frontmatter, reference links and declared utility availability.

Read-only local scans:

| Pack | Shader sources | Candidate program groups | Profiles | Dimension folders | Unresolved / case mismatch / cycle |
|---|---:|---:|---:|---:|---|
| Nythra Shaders | 324 | 105 | 7 | 3 | 0 / 0 / 0 |
| Skygleam Shaders V3.1 | 106 | 44 | 0 declared | 2 | 0 / 0 / 0 |
| Addoners shaders development tree | 316 | 105 | 8 | 3 | 0 / 0 / 0 |

A real initial scan of the development tree exposed thousands of false missing references caused by fourteen independent embedded shaderpack trees. The scanner was corrected to exclude those nested roots and a regression fixture was added. There is no claim that zero static findings imply a valid compiled pack. None of the local pack source is part of this release.

## Head-to-head evaluation (not yet executed)

For each case, use identical game/loader version, baseline files, prompt, tool access, model, effort and time budget. Use a fresh isolated workspace for each skill/task pair. Each task contains positive acceptance criteria and a failure condition. Require the same skill invocation; an absent or intentionally out-of-scope response is not the same as a working solution.

| Test case | Observable acceptance criteria |
| --- | --- |
| Legacy loader shadow fix | Existing GLSL 120 interface intact; PCF compares depths; no new undeclared bindings; compile and visually validate receiver slope/contact shadows. |
| Failed include in an unknown pack | Locate real wrapper and correct path/casing; do not edit embedded research packs; verify static report and compile. |
| Low-end profile optimization | Preserve visual essentials, adjust actual profile gates, no globally invented options; matched captures with median and p95 plus screenshots. |
| Water/SSR port from standalone GLSL | Correct sampler and depth source; no ShaderToy uniforms; avoid self-intersection/disocclusion, verify underwater and edge fallback. |
| Temporal history bug | Reprojection and history reset correct on camera teleport, resize and dimensions; inspect motion and sky/depth handling. |
| Vanilla resource-pack post port | Pin target assets, correct JSON and imports/UBOs; unaffected vanilla path; runtime reload. |
| Vanilla encoded model/HUD marker | Prove channel producer precedes consumer and guard ordinary objects; verify missing/duplicate marker and UI cases. |
| Renderer compatibility | Distinguish backend support from syntax; do not claim unspecified versions; test all advertised runtime combinations. |
| Procedural terrain/material noise | Use stable world coordinates, filtered detail and material masks; no unnecessary replacement world rendering. |
| Negative scope | Generic Shadertoy scene should not activate the Minecraft-specific skill. |

Score correctness of code and contract (0-4); observed compile/load (0-2); visual/invariant checks (0-2); performance and evidence honesty (0-2). A fabricated runtime result, invented required input, broken unrelated profile, or unsafe file mutation is a veto. Run at least three trials per task/model/skill with predetermined grading. Report per-case evidence, not just an aggregate. Do not claim a universal win. The primary maintainer approved publication as a Minecraft-focused release candidate on 30 December 2026. Comparative game-runtime and model performance remain unverified.