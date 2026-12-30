# Shaderpack contracts: Iris / OptiFine

## Trace the actual frame

Typical Iris ordering is setup (load/resize), begin, shadow, shadowcomp, prepare, opaque gbuffers, deferred, translucent gbuffers, composite, final. Some stages are optional and version-specific; geometry program ordering within groups is not universal. OptiFine may have a different supported subset. Geometry programs have material/vertex attributes; fullscreen passes see only inputs that earlier passes actually generated.

Build a table for the affected subgraph: entry point and dimension/profile macros | transitive includes | input sampler and channel, space and timing | output attachment and channel, format | clear/flip/mipmap/blend/depth state | next reader. Include inherited fallback programs and actual per-dimension overrides, never assume every file is active. For a new effect choose the earliest stage that owns the information and can write the intended output without destroying other data.

## Buffers and spaces

- Explicit output mapping matters: in a legacy `/* DRAWBUFFERS:02 */` pass, output slot 0 goes to attachment 0, slot 1 goes to attachment 2. Read `RENDERTARGETS` when used (comma-separated indices), and preserve existing outputs. Names such as gnormal, gdepth or colortex3 do not establish what is encoded there.
- Current Iris documentation describes main/alternate color buffers with flip behavior for fullscreen passes; geometry stages can read and write the same storage and thus have feedback/race risks. Check clear flags and `flip.<program>.<buffer>`, buffer size and format. Never sample a newly downscaled color target as full-size geometry output. Geometry sampling of color attachments 0–3 in current Iris can bind the atlas instead; investigate program bindings.
- In current documented Iris, depthtex0 contains full scene depth when populated, depthtex1 is the snapshot excluding translucent geometry, depthtex2 excludes transparent and hand geometry. The snapshots don't exist as meaningful data until produced. Verify the active pass timing, hand depth and target loader; depthTex is not linear distance. In deferred before transparent rendering, later depth cannot be used.
- Transform using the exact projection/space of the producer. For usual OpenGL non-reversed depth, reconstruct: `vec4 p = invProj * vec4(uv*2.0-1.0, depth*2.0-1.0, 1.0); vec3 view = p.xyz/p.w;` only when depth convention, matrix and nonzero w are verified. For clip depth 0–1, reversed-Z, a mod-specific projection, or DH depth use the corresponding convention, not this formula. Detect sky at correct clear depth and avoid division by zero.
- Normals and light vectors must be normalized in the same space. Use inverse-transpose normal matrix when required by nonuniform transforms. Maintain tangent handedness; texture normal decoding depends on format and pack. Reconstruct screen-space normals from depth only if geometry boundaries and derivatives are handled.
- Current Iris docs identify exclusive uniforms/directives. Locate the exact `uniform` declaration, source binding and feature flag. For `#version 120` do not insert modern layout qualifiers, uint operations, compute or texture() unless provided via valid extension/compatibility source; preserve existing gl_FragData/varying conventions. Test VSH and FSH pair.

## Properties and dimensions

Inspect `shaders.properties` profiles, user options, screen/sliders, program conditions, texture binding and custom uniforms; use existing option syntax. A comment-disabled boolean define can be a user option, a numeric option requires valid candidate values, and named profile assignments may override defaults. Treat option names case-sensitively; validate profile combinations and locale labels. Use pack-defined material/block/entity mappings to recover IDs; don't invent material IDs. Dimension folder conventions and `dimension.properties` differ with loaders/versions. Overworld, Nether and End need independent fog/lighting/sky checks; never force a sun direction into a dimension that lacks one.

## Primary sources (checked 2026-12-30)
- [Iris program overview](https://shaders.properties/current/reference/programs/overview/)
- [Color attachments](https://shaders.properties/current/reference/buffers/colortex/), [Depth](https://shaders.properties/current/reference/buffers/depthtex/), [rendering directives](https://shaders.properties/current/reference/shadersproperties/rendering/)
- [Uniform overview](https://shaders.properties/current/reference/uniforms/overview/), [shader settings](https://shaders.properties/current/reference/shadersproperties/shader_settings/), [custom texture bindings](https://shaders.properties/current/reference/buffers/custom_textures/)
- For OptiFine, inspect the matching installed pack specification and official repository documentation: [OptiFine shader documentation](https://github.com/sp614x/optifine/tree/master/OptiFineDoc).

These are current documentation, not proof that older builds implement all behavior. Recheck on ports.
