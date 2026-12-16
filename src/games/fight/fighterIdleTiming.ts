import { DRAGON_IDLE_FRAME_MS } from './dragonFighters';
import { ROBOT_IDLE_FRAME_MS } from './robotFighters';
import { KITTEN_IDLE_FRAME_MS } from './kittenFighters';
import type { FighterId } from './fightConfig';

export const IDLE_CELL = 800;
export const IDLE_FRAME_COUNT = 4;

// Each sheet plays once through its cells from left to right.
export const FIGHTER_IDLE_FRAME_MS: Record<FighterId, number> = {
  ...DRAGON_IDLE_FRAME_MS,
  ...ROBOT_IDLE_FRAME_MS,
  ...KITTEN_IDLE_FRAME_MS,
  'moon-blade': 200,
  'demon-hunter': 200,
  'knight-of-night': 390,
  'dragon-king-black': 400,
  'crimson-warrior': 230,
  'night-reaper': 240,
  'hollow-knight': 360,
  'wraith-samurai': 480,
  'hell-mage': 380,
  'abyss-lord': 240,
  'bone-king': 400,
  'ice-queen': 270,
  'thunder-lord': 270,
  'lava-fiend': 230,
  'shadow-summoner': 300,
  'storm-ranger': 235,
  'wolf-of-night': 240,
  'blood-moon-werewolf': 245,
  'black-crow-gunner': 280,
  'death-poet': 245,
  'shadowless-ninja': 235,
  'twin-fang-assassin': 360,
  'vampire-prince': 245,
  'spider-queen': 285,
  'ghost-ship-captain': 390,
  'poison-brewer': 235,
  'night-healer': 350,
  'beast-tamer': 240,
  'star-seer': 240,
  'dark-phoenix': 270,
};

export function fighterIdleFrame(id: FighterId, now: number, flip: boolean) {
  const step = Math.floor(now / FIGHTER_IDLE_FRAME_MS[id]) + (flip ? IDLE_FRAME_COUNT / 2 : 0);
  return ((step % IDLE_FRAME_COUNT) + IDLE_FRAME_COUNT) % IDLE_FRAME_COUNT;
}
