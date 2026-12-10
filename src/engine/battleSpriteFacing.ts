// Evolved forms with left-facing source art. Forms are zero-based.
const LEFT_FACING_FORMS: Partial<Record<string, readonly number[]>> = {
  Abyss: [1, 2, 3],
  Cobalt: [1, 2, 3],
  Coraline: [1, 3],
  Cyber: [3],
  Embercoil: [1, 2, 3],
  Fire: [3],
  Maple: [1],
  Mirage: [1, 2, 3],
  Obsidian: [1, 2, 3],
  Petal: [2],
  Plumveil: [1],
  Prism: [3],
  Riptide: [1, 2, 3],
  Starberry: [3],
};

// Mirroring these portraits and sheets cannot change the direction of the face.
const FRONT_FACING_FORMS: Partial<Record<string, readonly number[]>> = {
  Bloodthorn: [3],
  Plumveil: [3],
  Skull: [2, 3],
};

// The original jelly artwork mixes three-quarter views and straight-on poses.
const LEFT_FACING_JELLIES: ReadonlySet<string> = new Set([
  'Aurorawing', 'Cinderwing', 'Dawnguard', 'Eclipsewing', 'Fulgaris',
  'Galaxy', 'Hailhorn', 'Halocoil', 'Lullaby',
]);

const RIGHT_FACING_JELLIES: ReadonlySet<string> = new Set([
  'Abyss', 'Arcwing', 'Barkhorn', 'Bubble', 'Cirruscoil', 'Dewdrop', 'Dunewing',
  'Duskcoil', 'Fernwing', 'Galehorn', 'Gloamhorn', 'Magmatusk', 'Maple',
  'Nacrewyrm', 'Obsidian', 'Orchidcoil', 'Pyrecoil', 'Quarryback', 'Reefwing',
  'Rimewing', 'Riptide', 'Sundial', 'Thunder', 'Topazcoil', 'Voltcrest', 'Zephyrwing',
]);

export function shouldFlipBattleSprite(monsterId: string, form: number, facing: 'left' | 'right'): boolean {
  if (form === 0) {
    return facing === 'right' ? LEFT_FACING_JELLIES.has(monsterId) : RIGHT_FACING_JELLIES.has(monsterId);
  }
  if (FRONT_FACING_FORMS[monsterId]?.includes(form)) return false;
  const sourceFacesLeft = LEFT_FACING_FORMS[monsterId]?.includes(form) ?? false;
  return sourceFacesLeft !== (facing === 'left');
}
