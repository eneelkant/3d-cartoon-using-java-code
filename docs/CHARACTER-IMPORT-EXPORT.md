# Character import / export

## JSON

Full editable `CharacterDefinition` via `serializeCharacter` / `deserializeCharacter`.

## GLB export

`exportRigToGlb(rig)` uses Three.js `GLTFExporter` on the procedural rig root. Materials/geometry export; skeletal bone fidelity is **best-effort** for procedural meshes.

## GLB import

`importGlb(buffer)` validates size (≤25MB), loads with `GLTFLoader`, returns hierarchy bounds + clips. Imported models are stored as `source: 'imported'` library entries. **Not auto-rigged** into the procedural animation system.
