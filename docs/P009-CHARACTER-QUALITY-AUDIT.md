# P009 — Character Quality Audit

**Branch:** `feature/p009-professional-character-quality`  
**Base:** `main` @ `a655687`  
**Date:** 2026-12-28

## Goal

Replace sphere/cylinder “toy” assemblies with species-specific stylized cartoon characters that keep stable IDs, rig groups, expressions, visemes, and animation clips.

## Before-state scores (1–5)

| Preset | Shared builder? | Silhouette | Face | Limbs/rig groups | Materials | Score |
| --- | --- | --- | --- | --- | --- | --- |
| Cat | `GenericAnimalRig` | Weak | Googly eyes + ball snout | Legs on body (not arm/leg groups) | Flat plastic | **2** |
| Dog | `GenericAnimalRig` | Weak | Same as cat | Same | Flat | **2** |
| Elephant | `ElephantRig` | Recognizable trunk | Better eyes after P008 polish | Legs on body | Flat | **2.5** |
| Monkey | `MonkeyRig` | OK biped | Muzzle OK | Arms/legs on body, not groups | Flat | **2.5** |
| Bear | `GenericAnimalRig` | Stocky scale only | Generic | Same as cat | Flat | **2** |
| Giraffe | `GenericAnimalRig` | Neck length only | Generic | Same | Flat | **2** |
| Gorilla | `GenericAnimalRig` | Wide body scale | Generic | Same | Flat | **2** |
| Lion | `GenericAnimalRig` + torus mane | Mane clue only | Eyes clipped by mane | Same | Flat | **2** |
| Rabbit | `GenericAnimalRig` | Tall ear scale | Ball nose | Same | Flat | **2** |
| Human | `HumanRig` | Capsule mannequin | Dot face | Uses arm/leg groups ✓ | Flat | **2.5** |
| Fantasy | `FantasyRig` | Horns + disc wings | Dot face | No wing/arm groups | Flat | **2** |

Before screenshots: `docs/media/p009/before/*.webp` (uploaded live-site captures + prior showcase stills).

## Root causes

1. **One generic quadruped builder** for cat/dog/bear/giraffe/gorilla/lion/rabbit/tiger.
2. **Limb meshes parented to `body`**, so walk/wave/dance rotations on `leftArm`/`leftLeg` do nothing for most animals.
3. **Faces** are sclera spheres + a snout ball — weak species identity.
4. **Materials** are uniform cartoon plastic.
5. **Showcase lighting** is dark navy + flat ground — hides form.

## Compatibility constraints

- Keep preset IDs (`preset_cat`, …) and `CharacterKind` values.
- Keep `CharacterRig` public groups: `root`, `head`, `body`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`, `tail`, eyes, mouth, brows.
- Keep expression IDs and viseme mouth scaling.
- Keep GLB / library persistence schemas.

## After-state (implemented)

| Preset | Builder | Silhouette | Face | Limbs | Materials | Score |
| --- | --- | --- | --- | --- | --- | --- |
| Cat | `CatRig` | Tri ears + curved tail | Whiskers, muzzle | Quad limb groups | Soft | **3.5** |
| Dog | `DogRig` | Canine muzzle | Floppy ears | Quad groups | Soft | **3.5** |
| Elephant | `ElephantRig` | Trunk + ears | Expressive eyes | Quad groups | Soft | **4** |
| Monkey | `MonkeyRig` | Long arms | Face plate | Biped groups | Soft | **3.5** |
| Bear | `BearRig` | Stocky torso | Muzzle + ears | Quad groups | Soft | **3.5** |
| Giraffe | `GiraffeRig` | Long neck + spots | Ossicones | Quad groups | Soft | **3.5** |
| Gorilla | `GorillaRig` | Broad chest | Brow + muzzle | Long arms | Soft | **3.5** |
| Lion | `LionRig` | Mane volume | Muzzle | Quad + tuft | Soft | **3.5** |
| Rabbit | `RabbitRig` | Long ears, hind legs | Cheeks + whiskers | Short/long legs | Soft | **3.5** |
| Human | `HumanRig` | Articulated biped | Hair + features | Full limbs | Soft/cloth | **3.5** |
| Fantasy | `FantasyRig` | Wings + horns | Unique face | Wing + arm groups | Soft | **3.5** |

After stills: `docs/media/p009/after/` and `apps/studio/public/showcase/characters/`.

See `docs/P009-CHARACTER-DESIGN-SYSTEM.md`, `docs/P009-CHARACTER-VISUAL-QA.md`.
