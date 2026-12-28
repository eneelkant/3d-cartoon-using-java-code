import { CHARACTER_PRESETS, listAnimationClips } from '@cartoon/character-engine';
import type { Action, Expression } from '@cartoon/shared-types';
import { assetUrl } from './assetUrl';

export type ShowcaseCategory = 'all' | 'animal' | 'human' | 'fantasy';

export interface ShowcaseCharacter {
  presetId: string;
  slug: string;
  name: string;
  kind: string;
  category: ShowcaseCategory;
  description: string;
  image: string;
  animations: Action[];
}

const SLUG_BY_PRESET: Record<string, string> = {
  preset_elephant: 'elephant',
  preset_monkey: 'monkey',
  preset_bear: 'bear',
  preset_giraffe: 'giraffe',
  preset_gorilla: 'gorilla',
  preset_lion: 'lion',
  preset_rabbit: 'rabbit',
  preset_dog: 'dog',
  preset_cat: 'cat',
  preset_fantasy: 'fantasy',
  preset_boy: 'human',
};

const DESCRIPTIONS: Record<string, string> = {
  preset_elephant: 'Round jungle hero with floppy ears, tusks, and a curling trunk.',
  preset_monkey: 'Bouncy biped with a looping tail — built for comedy beats.',
  preset_bear: 'Stocky forest friend with a soft snout and sturdy stance.',
  preset_giraffe: 'Towering safari character with a long neck silhouette.',
  preset_gorilla: 'Powerful bipedal ape with broad shoulders and grounded weight.',
  preset_lion: 'Golden safari lead with a bold mane and proud posture.',
  preset_rabbit: 'Compact hop-ready rabbit with tall expressive ears.',
  preset_dog: 'Loyal companion silhouette ready for chase and fetch beats.',
  preset_cat: 'Sleek feline with bright eyes and a curious tilt.',
  preset_fantasy: 'Original fantasy creature with horns and wing accents.',
  preset_boy: 'Stylized human cartoon performer for dialogue-forward scenes.',
};

const SHOWCASE_PRESET_IDS = Object.keys(SLUG_BY_PRESET);

export const SHOWCASE_CHARACTERS: ShowcaseCharacter[] = CHARACTER_PRESETS.filter((p) =>
  SHOWCASE_PRESET_IDS.includes(p.id),
).map((p) => {
  const slug = SLUG_BY_PRESET[p.id]!;
  const category: ShowcaseCategory =
    p.category === 'human' ? 'human' : p.category === 'fantasy' ? 'fantasy' : 'animal';
  const clips = listAnimationClips(p.kind).map((c) => c.action);
  return {
    presetId: p.id,
    slug,
    name: p.name,
    kind: p.kind,
    category,
    description: DESCRIPTIONS[p.id] ?? p.description,
    image: assetUrl(`showcase/characters/${slug}.webp`),
    animations: clips,
  };
});

export const SHOWCASE_EXPRESSIONS: Expression[] = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'surprised',
  'scared',
  'curious',
  'sleepy',
  'laughing',
  'crying',
];

export const SHOWCASE_ANIMATION_GALLERY = [
  {
    id: 'elephant-wave',
    title: 'Wave',
    character: 'Ellie the Elephant',
    action: 'wave' as Action,
    presetId: 'preset_elephant',
    video: assetUrl('showcase/animations/elephant-wave.mp4'),
    poster: assetUrl('showcase/animations/elephant-wave.webp'),
    description: 'Greeting beat for biped-capable clips; elephant falls back to supported motion.',
  },
  {
    id: 'monkey-dance',
    title: 'Dance',
    character: 'Miko the Monkey',
    action: 'dance' as Action,
    presetId: 'preset_monkey',
    video: assetUrl('showcase/animations/monkey-dance.mp4'),
    poster: assetUrl('showcase/animations/monkey-dance.webp'),
    description: 'Looping comedy dance clip from the procedural animation library.',
  },
  {
    id: 'bear-walk',
    title: 'Walk',
    character: 'Bruno the Bear',
    action: 'walk' as Action,
    presetId: 'preset_bear',
    video: assetUrl('showcase/animations/bear-walk.mp4'),
    poster: assetUrl('showcase/animations/bear-walk.webp'),
    description: 'Grounded quadruped walk cycle for forest scenes.',
  },
  {
    id: 'giraffe-idle',
    title: 'Idle',
    character: 'Gigi the Giraffe',
    action: 'idle' as Action,
    presetId: 'preset_giraffe',
    video: assetUrl('showcase/animations/giraffe-idle.mp4'),
    poster: assetUrl('showcase/animations/giraffe-idle.webp'),
    description: 'Breathing idle with tall-neck silhouette hold.',
  },
  {
    id: 'lion-celebrate',
    title: 'Celebrate',
    character: 'Leo the Lion',
    action: 'celebrate' as Action,
    presetId: 'preset_lion',
    video: assetUrl('showcase/animations/lion-roar-idle.mp4'),
    poster: assetUrl('showcase/animations/lion-roar-idle.webp'),
    description: 'Victory flourish from the shared clip library.',
  },
  {
    id: 'rabbit-jump',
    title: 'Jump',
    character: 'Ruby Rabbit',
    action: 'jump' as Action,
    presetId: 'preset_rabbit',
    video: assetUrl('showcase/animations/rabbit-jump.mp4'),
    poster: assetUrl('showcase/animations/rabbit-jump.webp'),
    description: 'Hop-ready jump clip for chase and reveal beats.',
  },
] as const;

export const SHOWCASE_FILMS = [
  {
    id: 'jungle-adventure',
    title: 'Elephant and Monkey Jungle Adventure',
    duration: '~demo length',
    characters: ['Ellie the Elephant', 'Miko the Monkey'],
    description:
      'Canonical demo film: jungle approach, bridge crossing, collapse, and monkey laugh — rendered by our local Playwright + FFmpeg pipeline.',
    poster: assetUrl('showcase/films/jungle-adventure-poster.webp'),
    video: assetUrl('showcase/films/jungle-adventure-preview.mp4'),
  },
] as const;

export const CAPABILITIES = [
  {
    title: 'Character Studio',
    body: 'Presets, proportions, expressions, and library identity for procedural characters.',
  },
  {
    title: 'Film Director',
    body: 'Multi-shot storyboards, cameras, continuity checks, and timeline direction.',
  },
  {
    title: 'Audio Production',
    body: 'Dialogue tracks, procedural beds, ducking, and subtitle export.',
  },
  {
    title: 'Lip-Sync',
    body: 'Viseme-driven mouth shapes layered on expressions for talking performances.',
  },
  {
    title: 'Animation Intelligence',
    body: 'Facial, IK, retarget, and acting layers for richer motion control.',
  },
  {
    title: 'Production Rendering',
    body: 'Deterministic local renders with queue, profiles, and artifact storage.',
  },
  {
    title: 'AI Agent Integration',
    body: 'MCP tools and client guides for Cursor, Claude, and experimental hosts.',
  },
] as const;

export const WORKFLOW_STEPS = [
  {
    title: 'Describe your story',
    body: 'Start from a natural-language prompt or open a blank project.',
    image: assetUrl('showcase/workflow/prompt-to-storyboard.webp'),
  },
  {
    title: 'Create or select characters',
    body: 'Pick presets from Character Studio or generate from a description.',
    image: assetUrl('showcase/workflow/character-studio.webp'),
  },
  {
    title: 'Generate your storyboard',
    body: 'Turn the prompt into structured scenes, shots, and beats.',
    image: assetUrl('showcase/workflow/film-director.webp'),
  },
  {
    title: 'Direct scenes and cameras',
    body: 'Stage performers, set cameras, and validate continuity.',
    image: assetUrl('showcase/workflow/studio-viewport.webp'),
  },
  {
    title: 'Add dialogue and audio',
    body: 'Write lines, approximate lip-sync, and mix SFX/music.',
    image: assetUrl('showcase/workflow/audio-studio.webp'),
  },
  {
    title: 'Render your film',
    body: 'Submit a local render job and download the finished MP4.',
    image: assetUrl('showcase/workflow/render-dashboard.webp'),
  },
] as const;

export const AGENT_BADGES = [
  { name: 'Cursor', status: 'Supported' as const },
  { name: 'Claude', status: 'Supported' as const },
  { name: 'ChatGPT / Codex', status: 'Experimental' as const },
  { name: 'Gemini', status: 'Experimental' as const },
  { name: 'MCP', status: 'Supported' as const },
];

export const LIVE_SITE = 'https://eneelkant.github.io/3d-cartoon-using-java-code/';
export const GITHUB_REPO = 'https://github.com/eneelkant/3d-cartoon-using-java-code';

export const SAMPLE_CODE = `import { createDefinitionFromPreset, createCharacter, definitionToInstance } from '@cartoon/character-engine';

const def = createDefinitionFromPreset('preset_elephant', meta);
const instance = definitionToInstance(def, {
  id: def.id,
  action: 'idle',
  expression: 'happy',
  position: { x: 0, y: 0, z: 0 },
});
const rig = createCharacter(instance);
rig.setAction('wave', 0, 2);
`;
