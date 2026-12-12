import animProfilesRaw from './anim_profiles.json';
import spriteSheetsRaw from './spriteSheets.json';
import dragons from './dragons.json';
import type { ElementType } from './config';
import { getMonsterSkill, type MonsterStageSkill } from './skills';

export { getMonsterSkill, type MonsterStageSkill };

export type MoveType =
  | 'jelly'
  | 'bounce'
  | 'breathe'
  | 'stomp'
  | 'hover'
  | 'flap'
  | 'flicker'
  | 'slither'
  | 'wobble'
  | 'pulse';

export interface AnimProfile {
  move: MoveType;
  amp: number;
  speed: number;
  fireballRadius?: number;
  note?: string;
}

export interface MonsterDef {
  id: string;
  name: string;
  element: ElementType;
  family?: 'dragon';
  sprites: [string, string, string, string];
  profiles: [AnimProfile, AnimProfile, AnimProfile, AnimProfile];
  skills: [MonsterStageSkill, MonsterStageSkill, MonsterStageSkill, MonsterStageSkill];
}

export const MONSTER_ELEMENTS: Record<string, ElementType> = {
  Abyss: 'dark',
  Bastion: 'earth',
  Bloodthorn: 'dark',
  Bramblejaw: 'nature',
  Bubble: 'water',
  Choco: 'earth',
  Cloud: 'wind',
  Cobalt: 'ice',
  Coraline: 'water',
  Cyber: 'thunder',
  Dewdrop: 'water',
  Embercoil: 'fire',
  Fire: 'fire',
  Frost: 'ice',
  Galaxy: 'light',
  Honey: 'light',
  Iron: 'earth',
  Jadeleaf: 'nature',
  Lantern: 'fire',
  Lullaby: 'wind',
  Maple: 'nature',
  Mirage: 'wind',
  Mochi: 'light',
  Moon: 'light',
  Obsidian: 'dark',
  Opaline: 'light',
  Peachbud: 'nature',
  Petal: 'nature',
  Plumveil: 'dark',
  Prism: 'light',
  Riptide: 'water',
  Skull: 'dark',
  Snowbell: 'ice',
  Starberry: 'light',
  Sundial: 'light',
  Teacup: 'earth',
  Tempest: 'thunder',
  Thunder: 'thunder',
  Venom: 'dark',
  Void: 'dark',
  ...Object.fromEntries(Object.entries(dragons).map(([id, dragon]) => [id, dragon.element as ElementType])),
};

const rawProfiles = animProfilesRaw as Record<string, AnimProfile[]>;
const spriteSheets = spriteSheetsRaw as Record<string, { portrait?: string; frames: number }>;
const DEFAULT_PROFILE: AnimProfile = { move: 'breathe', amp: 1, speed: 1 };

function monsterSprite(id: string, stage: number): string {
  const key = `${id}_Stage${stage}`;
  return spriteSheets[key]?.portrait ?? `/assets/monsters/${key}.webp`;
}

export const MONSTERS: MonsterDef[] = Object.keys(MONSTER_ELEMENTS)
  .sort()
  .map((id) => {
    const p = rawProfiles[id] ?? [];
    const profiles: [AnimProfile, AnimProfile, AnimProfile, AnimProfile] = [
      p[0] ?? DEFAULT_PROFILE,
      p[1] ?? DEFAULT_PROFILE,
      p[2] ?? DEFAULT_PROFILE,
      p[3] ?? DEFAULT_PROFILE,
    ];
    const el = MONSTER_ELEMENTS[id];
    const dragon = dragons[id as keyof typeof dragons];
    return {
      id,
      name: dragon?.name ?? id,
      family: dragon ? 'dragon' : undefined,
      element: el,
      sprites: [
        monsterSprite(id, 1),
        monsterSprite(id, 2),
        monsterSprite(id, 3),
        monsterSprite(id, 4),
      ],
      profiles,
      skills: [
        getMonsterSkill(id, 0, el),
        getMonsterSkill(id, 1, el),
        getMonsterSkill(id, 2, el),
        getMonsterSkill(id, 3, el),
      ],
    };
  });

export const MONSTER_MAP: Record<string, MonsterDef> = Object.fromEntries(
  MONSTERS.map((m) => [m.id, m])
);

export function getMonster(id: string | null | undefined): MonsterDef {
  if (id && MONSTER_MAP[id]) return MONSTER_MAP[id];
  return MONSTERS[0];
}
