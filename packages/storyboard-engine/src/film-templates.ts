import type { FilmGenre } from '@cartoon/shared-types';

export interface FilmTemplate {
  id: string;
  label: string;
  genre: FilmGenre;
  defaultDuration: number;
  beatTitles: string[];
}

export const FILM_TEMPLATES: FilmTemplate[] = [
  {
    id: 'shortCartoon',
    label: 'Short cartoon',
    genre: 'shortCartoon',
    defaultDuration: 45,
    beatTitles: ['Setup', 'Complication', 'Climax', 'Resolution'],
  },
  {
    id: 'comedy',
    label: 'Comedy',
    genre: 'comedy',
    defaultDuration: 60,
    beatTitles: ['Meet cute', 'Prank', 'Chaos', 'Laugh together'],
  },
  {
    id: 'adventure',
    label: 'Adventure',
    genre: 'adventure',
    defaultDuration: 90,
    beatTitles: ['Call to adventure', 'Journey', 'Obstacle', 'Triumph'],
  },
  {
    id: 'educational',
    label: 'Educational animation',
    genre: 'educational',
    defaultDuration: 60,
    beatTitles: ['Question', 'Explore', 'Discover', 'Lesson'],
  },
  {
    id: 'animalStory',
    label: 'Animal story',
    genre: 'animalStory',
    defaultDuration: 60,
    beatTitles: ['Habitat', 'Friends meet', 'Challenge', 'Friendship'],
  },
  {
    id: 'dialogue',
    label: 'Dialogue-driven story',
    genre: 'dialogue',
    defaultDuration: 50,
    beatTitles: ['Greeting', 'Conversation', 'Conflict', 'Agreement'],
  },
  {
    id: 'action',
    label: 'Action sequence',
    genre: 'action',
    defaultDuration: 40,
    beatTitles: ['Chase start', 'Near miss', 'Stunt', 'Victory'],
  },
];

export function pickTemplate(prompt: string, genre?: FilmGenre): FilmTemplate {
  const p = prompt.toLowerCase();
  if (genre) {
    const byGenre = FILM_TEMPLATES.find((t) => t.genre === genre);
    if (byGenre) return byGenre;
  }
  if (/(funny|laugh|comedy|prank)/.test(p)) return FILM_TEMPLATES.find((t) => t.id === 'comedy')!;
  if (/(adventure|quest|journey)/.test(p)) return FILM_TEMPLATES.find((t) => t.id === 'adventure')!;
  if (/(learn|lesson|educational)/.test(p))
    return FILM_TEMPLATES.find((t) => t.id === 'educational')!;
  if (/(race|chase|action|stunt)/.test(p)) return FILM_TEMPLATES.find((t) => t.id === 'action')!;
  if (/(talk|dialogue|conversation)/.test(p))
    return FILM_TEMPLATES.find((t) => t.id === 'dialogue')!;
  if (/(elephant|monkey|lion|animal|jungle)/.test(p))
    return FILM_TEMPLATES.find((t) => t.id === 'animalStory')!;
  return FILM_TEMPLATES[0]!;
}
