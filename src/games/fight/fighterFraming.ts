import type { FighterId } from './fightConfig';

// The comparison uses the same CSS-pixel height as the desktop arena.
export const STANDARD_BODY_HEIGHT = 144;
export const POSE_CELL = 640;
export const POSE_FRAME = { idle: 0, attack: 1, skill: 2, hurt: 3 } as const;
export type FighterPose = keyof typeof POSE_FRAME;

// Source pixel coordinates in each 640?640 pose cell, ordered idle, attack, skill, hurt.
// Crop bounds come from alpha ? 48. Body landmarks exclude weapons, wings, pets and magic.
type PoseFrame = readonly [left: number, top: number, right: number, bottom: number, bodyX: number, headY: number, footY: number];
type FighterFraming = { stature: number; frames: readonly [PoseFrame, PoseFrame, PoseFrame, PoseFrame] };

export const FIGHTER_FRAMING: Record<FighterId, FighterFraming> = {
  'solar-dragon-knight': { stature: 1.12, frames: [
    [17, 151, 623, 640, 369, 224, 640], [0, 103, 640, 640, 380, 224, 640],
    [17, 39, 623, 640, 369, 224, 640], [3, 179, 637, 640, 365, 224, 640],
  ] },
  'lunar-dragon-mage': { stature: 1.03, frames: [
    [25, 87, 615, 640, 360, 238, 640], [14, 112, 625, 640, 365, 238, 640],
    [23, 86, 616, 640, 361, 238, 640], [0, 106, 640, 640, 375, 238, 640],
  ] },
  'forge-automaton': { stature: 1.15, frames: [
    [58, 95, 582, 640, 315, 118, 640], [46, 122, 593, 640, 323, 154, 640],
    [70, 0, 570, 640, 305, 110, 640], [46, 104, 593, 640, 274, 133, 640],
  ] },
  'storm-automaton': { stature: 1.02, frames: [
    [132, 139, 507, 640, 305, 148, 640], [132, 139, 507, 640, 305, 148, 640],
    [88, 0, 551, 640, 248, 120, 640], [122, 123, 517, 640, 200, 141, 640],
  ] },
  'abyss-lord': { stature: 1.23, frames: [
    [5, 26, 634, 640, 301, 192, 640], [0, 90, 640, 640, 301, 198, 640],
    [28, 23, 611, 640, 294, 179, 640], [17, 41, 623, 640, 288, 179, 640],
  ] },
  'beast-tamer': { stature: 1, frames: [
    [8, 1, 631, 640, 218, 38, 640], [8, 42, 631, 640, 237, 64, 640],
    [21, 1, 619, 640, 224, 45, 640], [14, 0, 626, 640, 198, 58, 640],
  ] },
  'black-crow-gunner': { stature: 1, frames: [
    [0, 0, 640, 640, 256, 83, 640], [0, 1, 640, 640, 256, 83, 640],
    [0, 8, 640, 640, 262, 90, 640], [77, 69, 563, 640, 294, 77, 640],
  ] },
  'blood-moon-werewolf': { stature: 1.2, frames: [
    [32, 4, 607, 640, 307, 38, 640], [0, 64, 640, 640, 326, 96, 640],
    [43, 11, 596, 640, 314, 51, 640], [32, 30, 608, 640, 301, 58, 640],
  ] },
  'bone-king': { stature: 1.15, frames: [
    [29, 58, 611, 640, 307, 109, 640], [8, 103, 632, 640, 326, 141, 640],
    [37, 0, 603, 640, 307, 102, 640], [54, 18, 586, 640, 294, 90, 640],
  ] },
  'crimson-warrior': { stature: 1.2, frames: [
    [4, 11, 636, 640, 256, 90, 640], [0, 78, 640, 640, 294, 160, 640],
    [10, 27, 630, 640, 262, 109, 640], [25, 39, 615, 640, 256, 83, 640],
  ] },
  'dark-phoenix': { stature: 1, frames: [
    [56, 62, 584, 640, 378, 122, 640], [4, 18, 635, 640, 320, 230, 640],
    [3, 0, 637, 640, 339, 115, 621], [16, 45, 623, 640, 301, 102, 640],
  ] },
  'death-poet': { stature: 1.18, frames: [
    [19, 1, 621, 640, 237, 6, 640], [16, 2, 623, 640, 243, 6, 640],
    [20, 0, 618, 640, 243, 6, 640], [82, 36, 558, 640, 275, 38, 640],
  ] },
  'demon-hunter': { stature: 1, frames: [
    [0, 19, 640, 640, 320, 19, 640], [5, 62, 635, 640, 307, 64, 640],
    [0, 20, 640, 640, 314, 20, 640], [64, 42, 575, 640, 282, 45, 640],
  ] },
  'dragon-king-black': { stature: 1, frames: [
    [10, 112, 629, 640, 250, 173, 640], [0, 130, 640, 640, 301, 218, 640],
    [8, 108, 631, 640, 288, 166, 640], [56, 50, 583, 640, 256, 147, 640],
  ] },
  'ghost-ship-captain': { stature: 1, frames: [
    [76, 45, 563, 640, 333, 96, 640], [0, 49, 640, 640, 326, 102, 640],
    [19, 45, 620, 640, 320, 96, 621], [45, 56, 595, 640, 320, 109, 640],
  ] },
  'hell-mage': { stature: 1, frames: [
    [40, 0, 599, 640, 333, 83, 640], [10, 82, 629, 640, 294, 96, 640],
    [62, 5, 578, 640, 333, 90, 640], [38, 49, 602, 640, 320, 77, 640],
  ] },
  'hollow-knight': { stature: 1.2, frames: [
    [55, 53, 584, 640, 352, 64, 640], [0, 81, 640, 640, 314, 109, 640],
    [26, 31, 613, 640, 365, 102, 640], [38, 67, 601, 640, 314, 77, 640],
  ] },
  'ice-queen': { stature: 1, frames: [
    [46, 50, 594, 640, 294, 70, 640], [0, 103, 639, 640, 301, 115, 640],
    [62, 0, 578, 640, 314, 58, 627], [75, 45, 565, 640, 326, 70, 640],
  ] },
  'knight-of-night': { stature: 1, frames: [
    [32, 3, 608, 640, 294, 19, 640], [3, 43, 636, 640, 288, 58, 640],
    [12, 10, 627, 640, 301, 26, 640], [32, 0, 608, 640, 301, 19, 640],
  ] },
  'lava-fiend': { stature: 1.25, frames: [
    [8, 90, 632, 640, 307, 115, 640], [0, 83, 640, 640, 307, 102, 640],
    [5, 52, 635, 640, 320, 83, 627], [13, 31, 626, 640, 320, 45, 640],
  ] },
  // Match Knight of Night's head-to-foot height in the idle sheet, excluding flames and weapons.
  'moon-blade': { stature: 0.88, frames: [
    [37, 0, 602, 640, 269, 96, 640], [67, 58, 572, 640, 307, 186, 640],
    [51, 2, 588, 640, 301, 141, 621], [21, 22, 619, 640, 339, 90, 640],
  ] },
  'night-healer': { stature: 1, frames: [
    [53, 43, 586, 640, 256, 128, 640], [1, 51, 640, 640, 256, 134, 640],
    [70, 8, 569, 640, 250, 134, 640], [54, 40, 585, 640, 282, 134, 640],
  ] },
  'night-reaper': { stature: 1, frames: [
    [7, 13, 633, 640, 269, 77, 640], [0, 74, 640, 640, 294, 154, 640],
    [3, 1, 637, 640, 282, 90, 640], [5, 8, 635, 640, 275, 90, 640],
  ] },
  'poison-brewer': { stature: 1.1, frames: [
    [137, 0, 503, 640, 288, 102, 640], [34, 35, 606, 640, 301, 173, 640],
    [102, 1, 538, 640, 294, 122, 640], [105, 33, 535, 640, 301, 115, 640],
  ] },
  'shadow-summoner': { stature: 1.1, frames: [
    [46, 99, 593, 640, 326, 154, 640], [0, 65, 640, 640, 288, 179, 640],
    [22, 19, 618, 640, 301, 160, 621], [52, 76, 587, 640, 288, 147, 640],
  ] },
  'shadowless-ninja': { stature: 1.1, frames: [
    [35, 26, 605, 640, 256, 77, 640], [0, 35, 640, 640, 256, 90, 640],
    [95, 4, 545, 640, 275, 38, 640], [33, 19, 607, 640, 282, 51, 640],
  ] },
  'spider-queen': { stature: 1.32, frames: [
    [15, 1, 624, 640, 314, 26, 640], [6, 18, 633, 640, 294, 38, 640],
    [15, 0, 624, 640, 275, 26, 640], [9, 42, 631, 640, 262, 64, 640],
  ] },
  'star-seer': { stature: 1, frames: [
    [92, 7, 548, 640, 320, 19, 640], [0, 31, 640, 640, 288, 38, 640],
    [53, 12, 587, 640, 307, 19, 640], [48, 29, 591, 640, 333, 45, 640],
  ] },
  'storm-ranger': { stature: 1, frames: [
    [60, 72, 579, 640, 307, 77, 640], [21, 1, 619, 640, 314, 77, 640],
    [41, 0, 599, 640, 301, 77, 640], [68, 12, 571, 640, 294, 83, 640],
  ] },
  'thunder-lord': { stature: 1, frames: [
    [118, 13, 522, 640, 301, 13, 640], [0, 60, 640, 640, 307, 64, 640],
    [98, 11, 541, 640, 307, 13, 640], [79, 21, 561, 640, 294, 26, 640],
  ] },
  'twin-fang-assassin': { stature: 1.18, frames: [
    [34, 0, 605, 640, 314, 51, 640], [10, 93, 630, 640, 307, 128, 640],
    [57, 22, 582, 640, 294, 64, 640], [19, 28, 621, 640, 294, 45, 640],
  ] },
  'vampire-prince': { stature: 1.1, frames: [
    [78, 84, 561, 640, 314, 96, 640], [0, 111, 640, 640, 307, 134, 640],
    [48, 46, 590, 640, 301, 102, 640], [51, 67, 589, 640, 294, 77, 640],
  ] },
  'wolf-of-night': { stature: 1, frames: [
    [0, 17, 640, 640, 224, 58, 640], [2, 52, 637, 640, 205, 77, 640],
    [17, 0, 623, 640, 243, 122, 640], [6, 34, 633, 640, 224, 90, 640],
  ] },
  'moon-kitten': { stature: 0.85, frames: [
    [89, 134, 550, 640, 325, 180, 640], [0, 165, 640, 640, 330, 205, 640],
    [40, 113, 599, 640, 330, 175, 640], [39, 148, 601, 640, 320, 180, 640],
  ] },
  'wraith-samurai': { stature: 1.18, frames: [
    [32, 47, 607, 640, 314, 77, 640], [0, 94, 640, 640, 314, 141, 640],
    [23, 37, 616, 640, 307, 77, 621], [24, 47, 616, 640, 269, 77, 640],
  ] },
};

export function fighterPoseBounds(id: FighterId, pose: FighterPose, bodyHeight: number) {
  const [left, top, right, bottom, bodyX, head, foot] = FIGHTER_FRAMING[id].frames[POSE_FRAME[pose]];
  const scale = bodyHeight / (foot - head);
  return {
    source: { x: POSE_FRAME[pose] * POSE_CELL + left, y: top, width: right - left, height: bottom - top },
    x: (left - bodyX) * scale,
    y: (top - foot) * scale,
    width: (right - left) * scale,
    height: (bottom - top) * scale,
  };
}

export function fighterIdleBounds(id: FighterId, bodyHeight: number) {
  const [, , , , bodyX, head, foot] = FIGHTER_FRAMING[id].frames[POSE_FRAME.idle];
  const scale = bodyHeight / (foot - head);
  const size = POSE_CELL * scale;
  return { x: -bodyX * scale, y: -foot * scale, width: size, height: size };
}

// Reserve room for the full idle cell, cropped action poses, and the procedural fallback.
export const MAX_POSE_REACH = Math.max(...Object.values(FIGHTER_FRAMING).flatMap(({ stature, frames }) =>
  frames.map(([, top, , , , head, foot], index) => {
    const visibleTop = index === POSE_FRAME.idle ? 0 : top;
    return stature * Math.max(1.08, (foot - visibleTop) / (foot - head));
  }),
));
