// Left-facing source art in the arena (portrait and all registered sheet frames).
// Right-facing and straight-on art use the default. Forms are zero-based.
const LEFT_FACING_FORMS: Partial<Record<string, readonly number[]>> = {
  Abyss: [1, 2, 3],
  Aurorawing: [0],
  Cinderwing: [0],
  Cobalt: [1, 2, 3],
  Coraline: [1, 3],
  Dawnguard: [0],
  Eclipsewing: [0],
  Embercoil: [1, 2, 3],
  Fire: [3],
  Fulgaris: [0],
  Galaxy: [0],
  Hailhorn: [0],
  Halocoil: [0],
  Lullaby: [0],
  Maple: [1],
  Mirage: [1, 2, 3],
  Obsidian: [1, 2, 3],
  Petal: [2],
  Plumveil: [1],
  Prism: [3],
  Riptide: [1, 2, 3],
  Starberry: [3],
};

export function shouldFlipBattleSprite(monsterId: string, form: number, facing: 'left' | 'right'): boolean {
  const sourceFacesLeft = LEFT_FACING_FORMS[monsterId]?.includes(form) ?? false;
  return sourceFacesLeft !== (facing === 'left');
}
