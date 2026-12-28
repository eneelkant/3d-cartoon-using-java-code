# Showcase character gallery

Characters featured on the public GitHub Pages homepage are a curated subset of `CHARACTER_PRESETS` in `@cartoon/character-engine`.

## Included presets

| Preset ID | Display name | Category | Showcase still |
| --- | --- | --- | --- |
| `preset_elephant` | Ellie the Elephant | animal | `characters/elephant.webp` |
| `preset_monkey` | Miko the Monkey | animal | `characters/monkey.webp` |
| `preset_bear` | Bruno the Bear | animal | `characters/bear.webp` |
| `preset_giraffe` | Gigi the Giraffe | animal | `characters/giraffe.webp` |
| `preset_gorilla` | Goro the Gorilla | animal | `characters/gorilla.webp` |
| `preset_lion` | Leo the Lion | animal | `characters/lion.webp` |
| `preset_rabbit` | Ruby Rabbit | animal | `characters/rabbit.webp` |
| `preset_dog` | Dash the Dog | animal | `characters/dog.webp` |
| `preset_cat` | Cleo the Cat | animal | `characters/cat.webp` |
| `preset_fantasy` | Spark the Fantasy | fantasy | `characters/fantasy.webp` |
| `preset_boy` | Cartoon Boy | human | `characters/human.webp` |

Additional human presets (`preset_girl`, `preset_man`, `preset_woman`, `preset_child`) remain available inside Character Studio but are not duplicated in the marketing grid.

## Interactive viewer

`ShowcaseCharacterViewer` instantiates the same `createCharacter` / `definitionToInstance` path as Studio. OrbitControls, lighting, background, expression, and animation clip selectors operate on the live rig.

## Expressions

Expression IDs match `ExpressionSchema`: neutral, happy, sad, angry, surprised, scared, curious, sleepy, laughing, crying. Stills under `showcase/expressions/` are capture aids; the viewer applies expressions live.
