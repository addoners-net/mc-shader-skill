# Minecraft Shader Engineering

A Minecraft Java-specific AI coding skill for Iris and OptiFine shaderpacks, vanilla core/post-effect resource packs, GLSL effect integration, optimization and compatibility. The goal is correct changes to real packs, not generic ShaderToy code.

## Install

On Windows, from this release folder:

    .\install.ps1

Then invoke $mc-shader-engineering in Codex. On other platforms, copy SKILL.md, LICENSE, CREDITS.md, agents/, references/ and the seven maintained script files to ~/.codex/skills/mc-shader-engineering. If an existing skill is present, back it up and replace only that skill. Node 18+ is needed for helper utilities; guidance works without it.

## What it adds

- Minecraft loader/version and pass-contract routing; material, dimension, profile and fallback design.
- Original guidance on procedural effects, vanilla data carriers and composing resource-pack shader features.
- Read-only shaderpack scanner (includes, stages, properties, mappings and candidate diagnostics).
- Vanilla asset auditor (metadata, JSON, import and baseline candidate resolution).
- Paired measured frame-time comparison (median, p95, p99; match capture conditions).
- Regression tests, evidence gates and attribution.

## Run checks

    node scripts/validate-skill.mjs
    node --test scripts/inspect-pack.test.mjs scripts/audit-vanilla.test.mjs scripts/compare-runs.test.mjs
    node scripts/inspect-pack.mjs path/to/pack --details
    node scripts/audit-vanilla.mjs path/to/resource-pack --baseline path/to/extracted/client
    node scripts/compare-runs.mjs baseline.json candidate.json

Utilities are static or operate on user-supplied measurements. They do not compile, launch Minecraft, infer runtime pass activation, measure the GPU, or certify a version, and no universal superiority claim is made. Check [evaluation](EVALUATION.md) and [credits](CREDITS.md).

MIT licensed original files. Nothing from the separate reference skill source trees or Minecraft client assets is included.
## Maintainer

An Addoners project. Primary maintainer: [Harmanpreet Singh (@devharmanpreet)](https://github.com/devharmanpreet).
