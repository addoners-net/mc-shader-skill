# Vanilla core shaders: data availability, composition and validation

Use this for vanilla-only HUDs, custom model effects, screen-space post effects, resource-pack compatibility and multi-version ports. Start from the exact target client assets, not shaderpack conventions.

## Feasibility matrix

First identify what the effect requires, where its input comes from, when the renderer draws it, and whether the target can reach it.

- Existing built-ins and attributes: inspect program interface and actual bound resources. A shader cannot declare an arbitrary server-fed uniform and receive values without a renderer supplying it. A vanilla resource pack does not create arbitrary engine render passes, inputs, readback or simulation buffers merely by adding a shader file.
- Marker pixels or texture tags: use only if the pack controls carrier texture and the matching version supports the intended texture/render route. Register a namespace and explicit magic signature; prefer integer or exact quantized comparisons where supported, nearest sampling and bounds checks. Document bit budget, quantization, filtering, mip/color-transform risks, and behavior when markers are absent, duplicated or drawn late. Ensure unrelated vanilla pixels aren't mistaken for data.
- Vertex color, model position or model metadata: possible encodings depend on actual attributes and server/client behavior. Keep ordinary objects unaffected, guard detection and collision, verify orientation/camera/matrix conventions. A datapack or plugin can supply a carrier only if the user chose that deployment model.
- Drawn data consumed by a post effect: prove writer renders before reader and the sampled attachment survives composition. Verify texture size, pixel coordinate system, format, alpha and clear behavior. A later GUI or hand pass may not be visible to an earlier post shader; inspect actual frame order rather than assert one order for every version. A pack cannot add an offscreen world render without engine support.
- Cross-frame data: persistence and ping-pong must be established on target settings. Provide initialization, resize/reload/reset, missing-carrier and camera-cut behavior. Never rely on undefined contents.

## Build order and mixed-feature packs

1. Inventory baseline assets and compare the override set. Pin game build, backend, resource-pack range and graphics settings. Read current definitions for shader stages, namespaces, imports, uniforms/UBOs and post JSON; verify referenced paths against the extracted exact client.
2. Draw a small frame/data graph: producer hook, target, reader hook, later layers, plus any unchanged vanilla effects. Record which input is unavailable and choose a cheaper achievable design instead of inventing support.
3. Make a minimal feature-specific override from the target baseline; maintain normal vanilla path under the non-feature condition. Keep the original vanilla inputs/outputs and includes where the target requires them. Test marker absent, intentional and near-match.
4. Combine independent effects through named module interfaces, shared color/space contract and reserved IDs. Preserve a clear priority order for effects on the same carrier. Avoid overlapping magic values and undocumented shader stage overrides. Where packs override the same vanilla asset, test priority and merge explicitly; they are not automatically composable.
5. Consider version overlays only after confirming the exact metadata/schema for each client. Test each overlay's active files independently (not a mixed directory treated as one program). Compare baseline asset signatures and JSON keys during migration, not only files' names.
6. Instrument with harmless temporary diagnostic colors/sampling markers; inspect logs, targeted screenshots, render capture if installed and authorized. Disable diagnostic overrides for normal release. GPU capture tools can reveal actual bindings, target attachments and draw order, but their use and compatibility must be confirmed on the machine.

## Static baseline comparison

Run `node <skill-dir>/scripts/audit-vanilla.mjs <pack-dir> --baseline <extracted-client-assets-root>`. With no baseline, the report distinguishes missing local imports from unavailable external assets. The report catalogs metadata, overrides, shader references, JSON parse failures and reference candidates. It intentionally does not certify resource-pack schema validity, render order, overlay activation, compile success or driver behavior. Use the exact game assets and confirm the active overlay before interpreting findings.

Use [vanilla core workflow](vanilla-core.md) for release-specific sources and [performance testing](performance-testing.md) for runtime checks.