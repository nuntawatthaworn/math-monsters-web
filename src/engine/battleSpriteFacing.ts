// The default arena pose faces right. These portraits and sheets face left
// in the source art. Form indices are zero-based, as in StandingEntry.form.
const LEFT_FACING_FORMS: Partial<Record<string, readonly number[]>> = {
  Abyss: [1, 2, 3],
  Cobalt: [1, 2, 3],
  Coraline: [1, 3],
  Embercoil: [1, 2, 3],
  Fire: [3],
  Galaxy: [0],
  Lullaby: [0],
  Maple: [1],
  Mirage: [2, 3],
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
