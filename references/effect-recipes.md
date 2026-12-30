# Effect recipes and practical GLSL

The snippets are **algorithmic patterns**, not stand-alone shader programs. Bind inputs using the target pack's real functions and GLSL version; trace the producer before integrating. All colors below are linear unless the pack explicitly uses another convention.

## Direct lighting, materials, PBR

Geometry or deferred lighting depending on pack. Normalize normal and light direction in same space. Lambert diffuse uses max(dot(N,L),0); use material albedo, lightmap and ambient separately. Do not multiply lightmap twice. For microfacet specular choose roughness convention (often alpha=roughness²), NDF GGX, Smith masking-shadowing and Schlick Fresnel; guard BRDF denominator and clamp roughness away from zero. Metallic response mixes dielectric F0 and albedo; conserve diffuse energy. Use verified resource-pack standard (LabPBR vs other) and actual channels for normals, roughness, metalness, emissive/height; fallback neutral materials on missing maps. Render a matte block, glossy block, emissive, foliage and player hand; compare vanilla/no resource-pack and known PBR pack.

## Shadows

Shadow map is light projection of caster geometry; project receiver position using the matching light-space matrices and matching distortions. After perspective divide, apply map UV conversion and reject out-of-bounds; compare depth with convention-specific bias. PCF averages *depth comparison results*, not normals or color responses:

~~~glsl
// Standard less-depth comparison; raw shadow depth sampler; adjust for actual depth convention.
float pcf3x3(sampler2D depthMap, vec2 uv, float receiver, vec2 texel, float bias) {
    float sum=0.0;
    for(int y=-1; y<=1; ++y)
      for(int x=-1; x<=1; ++x) {
        vec2 q=uv+vec2(float(x),float(y))*texel;
        if(any(lessThan(q,vec2(0.0))) || any(greaterThan(q,vec2(1.0)))) sum+=1.0;
        else sum+=step(receiver-bias, texture2D(depthMap,q).r);
      }
    return sum/9.0;
}
~~~

Use `texture` for core versions if appropriate; hardware comparison samplers require different calls. Use slope/normal bias in verified units, not an arbitrary constant increase. PCSS: bounded blocker search, estimate penumbra from blocker/receiver geometry, then filtered comparisons; budget both loops. Stable sampling/jitter and texel-snapped projection can reduce shimmer; test slopes, contact points, sun low angle, shadow distance, translucent colored shadows separately.

## AO, screen-space reflections and depth

SSAO requires a depth source and compatible normals/positions. Reconstruct view position; sample a bounded hemisphere or disk, compare view-depth occlusion with bias, discard sky/out-of-bounds, and bilateral filter across depth and normal edges. AO is indirect-light attenuation, not a full-scene darkening multiplier. SSR marches reflection ray in view space, projects each step to screen UV, compares reconstructed depth with thickness; refine hit, reject own surface/hidden/out-of-bounds rays, fade edges and use environment/sky fallback. It cannot reflect offscreen geometry or absent translucent layers. Use front/opaque depth correctly. Low tiers use cheaper environment or simple specular.

## Sky, fog, clouds and water

Sky/atmosphere: world/light-space sun direction, normalized viewing direction and horizon gradient. Approximate Rayleigh/Mie scattering with an analytic phase term only with explicit sign conventions; don't apply sky fog twice. Select dimensions and weather independently, preserve readable night, caves and underwater.

Fog: optical depth = density * length for homogeneous medium. Use linear distance, not raw depth:
~~~glsl
float T = exp(-max(density,0.0)*max(distanceToSurface,0.0));
vec3 result = sceneColor*T + fogColor*(1.0-T);
~~~
Height-dependent integration must use consistent world altitude; avoid negative density, explosions at grazing rays, double blending or fogging UI.

Clouds/volumetrics: intersect ray with layer/volume, march only inside it using world-space noise and bounded step counts. Accumulate transmittance and inscattered light from front to back:
~~~glsl
float stepT = exp(-max(density,0.0)*stepLength);
scatter += transmittance*(1.0-stepT)*litDensityColor;
transmittance *= stepT;
~~~
Terminate when contribution negligible; preserve alpha/transmittance semantics when compositing. Low fallback: flat/cheap cloud layer or fewer steps; higher tiers use scaled buffers, temporal accumulation and edge-aware upsampling if history is valid. Test stationary camera, rapid pan, horizon, camera above/below cloud layer, rain and dimensions. Use world-relative noise for stable motion.

Water: locate translucent water pass, distinguish water surface depth from opaque background, form consistent tangent/world normal, compute Schlick Fresnel `F0 + (1-F0)*pow(1-max(dot(N,V),0),5)`. Refraction offset UV in correct projection; reject offsets that hit geometry in front of surface. Fog/absorption uses nonnegative water thickness; fallback if no valid opaque depth. Keep alpha and blend ordering consistent. Test shore, shallow/deep, underwater transition, rain, glass, horizon, moving camera, water crossing sky edges.

## Temporal, post and color

TAA: reconstruct position from verified current depth, previous view/projection and camera delta; reproject to last-frame UV, account for jitter exactly once. Reject out-of-frame, disocclusions, camera cuts, resize/dimension/profile changes, invalid history, or differing surface depth; clamp to current neighborhood (color space consistent), then blend. Camera-only reprojection will not fully handle moving geometry; mark limitations. History storage requires verified persistent buffer and ping-pong semantics. Debug with reprojection vector, history validity and history weight overlays; stationary/panning/teleport/moving entities tests.

Bloom: linear HDR threshold with optional soft knee, downsample and separable blur, add before tone mapping; avoid aliasing and excess glare around UI. Tonemap and gamma/display transfer exactly once in the correct output stage. Validate exposure under night/cave, daylight and emissive highlights. Motion blur/DOF use depth and verified motion/focus, avoid hand/GUI where possible, default off for gameplay profiles if pack requires. Use no undefined values or divide-by-zero; NaN debug output before blending.
