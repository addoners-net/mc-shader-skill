# Procedural effects within an existing Minecraft renderer

Use this when adapting mathematical shaders or designing new atmospheric, procedural-material, SDF or water effects. A standalone visual prototype owns its camera, ray, geometry and output; a Minecraft pack does not. Preserve the target stage's inputs, output slots, alpha/depth policy, and color space.

## Route by the visual problem and available data

| Desired result | Appropriate technique | Integration checks |
| --- | --- | --- |
| Terrain, rocks, foliage variation | Continuous position-based noise, filtered multi-octave material masks | Stable world position; obey real geometry and material IDs. Don't raymarch replacement terrain or claim caves from a heightfield. |
| Repeating tiles, checker, emissive trim | Periodic analytic functions, antialiased distance masks | Sample footprint/derivative availability, atlas padding and mip bleed; preserve cutout, lightmap and emissive mask. |
| Water waves | Sum of periodic waves; derivatives for normals; Fresnel reflection, depth-dependent absorption | Surface vs opaque depth, wave direction in world space, camera above/below water, refraction rejection, encoded normal space. Geometry displacement only if vertex stage and topology allow it. |
| Distant fog, localized smoke/clouds | Ray/box or ray/layer intersection, bounded density integration | Limit march to visible segment and scene geometry; transmittance and color accumulation in linear HDR; cheaper lower-tier approximation. |
| Decorative 3D effect | Analytic intersection or bounded signed-distance tracing | Apply only to authorized carrier geometry; clamp ray interval to existing terrain depth; preserve silhouette and hand/entity/GUI rendering. An implicit surface isn't new Minecraft collision geometry. |
| Procedural UI or decals | 2D distance mask and antialias envelope | Ensure render hook actually draws the requested UI; distinguish world vs GUI coordinate systems and blending. |
| Persistent trails, reaction/diffusion, fluid simulation | A state texture, explicit update and read storage | Requires actual initialized persistent buffers and an update mechanism. Do not invent ShaderToy iChannel inputs or use framebuffer feedback; ordinary core resource packs cannot assume arbitrary storage or compute. |

## Implementation patterns

- Noise: start with one octave; add octaves only while the pixel footprint resolves them. Keep world coordinates stable by separating integer cell anchoring and local fractions; wrap only when acceptable. Integer hashing can be portable in supported GLSL versions; it is not a universal substitute for float math in GLSL 120. Avoid driver-dependent huge sine inputs. Test seam continuity, temporal shimmer and scale.
- SDF: distance to real geometry is not available from a depth texture alone. For a sphere distance is length(p-center)-radius. When a warp changes scaling, use a safe lower bound or conservative step; use a finite maximum count and max distance. Handle inside-start, near-zero gradient, and non-convergence. Debug hit/miss, steps, normals and material masks.
- Analytic primitives: choose an explicit interval for the nearest positive hit; reject negative discriminant and near-parallel denominators. Use a slab intersection for boxes with parallel-axis handling; avoid division by zero. Compute segment length only after clipping to scene depth.
- Water optics: use thickness in world/view-length units, not raw depth. Beer-Lambert attenuation is exp(-absorption*distance); per-channel coefficients should be nonnegative. Test total internal reflection when inside water and correct the normal/IOR orientation. For low tiers skip refraction/SSR if buffers aren't available, but retain plausible tint and surface highlights.
- Color: keep material colors, linear scene radiance, display transfer and exposure separate. Do not add fog twice or apply tonemapping/sRGB twice. Multiply ambient occlusion into indirect illumination rather than arbitrary final color.
- Robustness: guard division, normalizing zero vectors, invalid sqrt and pow domains, ambiguous angle at origin. Derivatives are unreliable across non-uniform control flow; compute footprint before branching when valid. Use explicit scalar types, precision and texture call conventions appropriate for the target GLSL.
- Develop the smallest working image first: input coordinates, one effect mask, then lighting, filtering and final blend. Provide temporary debug view for depth, material, opacity, hit count or history validity. Remove or gate debug output before release.

## Primary technical material

Use the source equations rather than copying an unrelated implementation:
- [GPU Gems: Effective Water Simulation from Physical Models](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models)
- [Physically Based Rendering: transmittance](https://pbr-book.org/4ed/Volume_Scattering/Transmittance)
- [Khronos GLSL specifications](https://registry.khronos.org/OpenGL/index_gl.php)
- [Filament material model](https://google.github.io/filament/Filament.html)

See [effect recipes](effect-recipes.md) for pass-specific shading, shadows, SSR, clouds and TAA, and [performance testing](performance-testing.md) for evidence. A prototype that renders in WebGL can still fail in Iris or vanilla Minecraft: validate the minimum wrapper in the actual game before claiming compatibility.