import { DRAGON_BASIC_STYLES } from './dragonFighters';
import { ROBOT_BASIC_STYLE } from './robotFighters';
import { KITTEN_BASIC_STYLE } from './kittenFighters';
import { IMPACT_MS, type FighterId } from './fightConfig';
import type { Env, Geo, Shot } from './fightEffects';

type Weapon = 'sword' | 'crescent' | 'shield' | 'claw' | 'scythe' | 'dagger' | 'whip'
  | 'arrow' | 'feather' | 'orb' | 'shard' | 'bone' | 'flask' | 'star' | 'ember'
  | 'specter' | 'fang' | 'web' | 'beam' | 'bolt';
type Style = { weapon: Weapon; edge: string; arc?: number };

const BASIC_STYLE: Record<FighterId, Style> = {
  ...DRAGON_BASIC_STYLES,
  ...ROBOT_BASIC_STYLE,
  ...KITTEN_BASIC_STYLE,
  'moon-blade': { weapon: 'crescent', edge: '#ff9ecc' },
  'knight-of-night': { weapon: 'shield', edge: '#effbff' },
  'dragon-king-black': { weapon: 'claw', edge: '#b3b9ff' },
  'crimson-warrior': { weapon: 'sword', edge: '#ffdc8b', arc: 1 },
  'night-reaper': { weapon: 'scythe', edge: '#e7d8ff' },
  'hollow-knight': { weapon: 'sword', edge: '#bbcfff', arc: -1 },
  'wraith-samurai': { weapon: 'sword', edge: '#d7b2ff' },
  'hell-mage': { weapon: 'orb', edge: '#e3a6ff', arc: 1 },
  'abyss-lord': { weapon: 'ember', edge: '#d87aff', arc: 1 },
  'bone-king': { weapon: 'bone', edge: '#fff4d3', arc: 1 },
  'ice-queen': { weapon: 'shard', edge: '#e5ffff' },
  'thunder-lord': { weapon: 'bolt', edge: '#fff9bf' },
  'lava-fiend': { weapon: 'ember', edge: '#ffb458', arc: -1 },
  'shadow-summoner': { weapon: 'specter', edge: '#86efe2' },
  'storm-ranger': { weapon: 'arrow', edge: '#eaffd9' },
  'wolf-of-night': { weapon: 'fang', edge: '#ffdec5', arc: 1 },
  'blood-moon-werewolf': { weapon: 'claw', edge: '#ff828e', arc: -1 },
  'black-crow-gunner': { weapon: 'feather', edge: '#d5e0ff' },
  'death-poet': { weapon: 'feather', edge: '#ffe3f4', arc: 1 },
  'shadowless-ninja': { weapon: 'dagger', edge: '#d9e4f5', arc: -1 },
  'twin-fang-assassin': { weapon: 'dagger', edge: '#ffd8e8' },
  'vampire-prince': { weapon: 'fang', edge: '#ffbce6', arc: -1 },
  'spider-queen': { weapon: 'web', edge: '#ecffcf' },
  'ghost-ship-captain': { weapon: 'orb', edge: '#c5fff3' },
  'poison-brewer': { weapon: 'flask', edge: '#d4ffa2', arc: 1 },
  'night-healer': { weapon: 'beam', edge: '#fff1b0' },
  'beast-tamer': { weapon: 'whip', edge: '#ffd5a6' },
  'demon-hunter': { weapon: 'sword', edge: '#daffff' },
  'star-seer': { weapon: 'star', edge: '#efe3ff', arc: 1 },
  'dark-phoenix': { weapon: 'ember', edge: '#969cff', arc: 1 },
};

function weaponOutline(ctx: CanvasRenderingContext2D, weapon: Weapon, sweep: number) {
  switch (weapon) {
    case 'sword':
      ctx.moveTo(-44, 47 * sweep);
      ctx.quadraticCurveTo(37, 1, 14, -62 * sweep);
      ctx.quadraticCurveTo(66, 0, -44, 47 * sweep);
      break;
    case 'crescent':
    case 'scythe':
      ctx.moveTo(-20, -60);
      ctx.quadraticCurveTo(64, -5, weapon === 'scythe' ? -27 : -22, 56);
      ctx.quadraticCurveTo(27, 5, -20, -60);
      ctx.moveTo(-8, -24);
      ctx.quadraticCurveTo(-29, -26, -39, -46);
      if (weapon === 'crescent') {
        ctx.moveTo(-8, 24);
        ctx.quadraticCurveTo(-29, 26, -39, 46);
      }
      break;
    case 'shield':
      ctx.moveTo(-25, -20);
      ctx.lineTo(14, -30);
      ctx.quadraticCurveTo(40, 1, 12, 32);
      ctx.lineTo(-25, 20);
      ctx.closePath();
      ctx.moveTo(8, -15);
      ctx.lineTo(18, 0);
      ctx.lineTo(8, 15);
      break;
    case 'claw':
      ctx.moveTo(-38, 36 * sweep);
      ctx.quadraticCurveTo(4, 8, 27, -33 * sweep);
      ctx.quadraticCurveTo(17, 16, -38, 36 * sweep);
      break;
    case 'dagger':
      ctx.moveTo(-26, 18 * sweep);
      ctx.lineTo(-5, -8 * sweep);
      ctx.lineTo(33, -28 * sweep);
      ctx.lineTo(10, 3 * sweep);
      ctx.closePath();
      break;
    case 'whip':
      ctx.moveTo(-103, 12 * sweep);
      ctx.bezierCurveTo(-67, -68 * sweep, -13, 42 * sweep, 18, 4 * sweep);
      ctx.quadraticCurveTo(36, -19 * sweep, 17, -36 * sweep);
      break;
    case 'arrow':
      ctx.moveTo(-44, 0);
      ctx.lineTo(24, 0);
      ctx.moveTo(9, -9);
      ctx.lineTo(24, 0);
      ctx.lineTo(9, 9);
      ctx.moveTo(-39, -8);
      ctx.lineTo(-28, 0);
      ctx.lineTo(-39, 8);
      break;
    case 'feather':
      ctx.moveTo(-36, 0);
      ctx.quadraticCurveTo(-17, -17, 25, 0);
      ctx.quadraticCurveTo(6, 14, -28, 5);
      ctx.moveTo(-27, -1);
      ctx.lineTo(8, 0);
      break;
    case 'orb':
      ctx.ellipse(0, 0, 24, 17, 0, 0, 2 * Math.PI);
      ctx.moveTo(-17, 4);
      ctx.quadraticCurveTo(-17, -11, 4, -10);
      break;
    case 'shard':
      ctx.moveTo(-23, 0);
      ctx.lineTo(-8, -13);
      ctx.lineTo(24, 0);
      ctx.lineTo(-8, 13);
      ctx.closePath();
      ctx.moveTo(-23, 0);
      ctx.lineTo(12, 0);
      break;
    case 'bone':
      ctx.moveTo(-16, -5);
      ctx.bezierCurveTo(-34, -20, -34, 5, -24, 5);
      ctx.bezierCurveTo(-28, 19, -15, 14, -13, 5);
      ctx.lineTo(13, 5);
      ctx.bezierCurveTo(15, 14, 28, 19, 24, 5);
      ctx.bezierCurveTo(34, 5, 34, -20, 16, -5);
      ctx.closePath();
      break;
    case 'flask':
      ctx.moveTo(-24, -8);
      ctx.lineTo(-10, -8);
      ctx.quadraticCurveTo(17, -28, 22, 0);
      ctx.quadraticCurveTo(17, 28, -10, 8);
      ctx.lineTo(-24, 8);
      ctx.closePath();
      ctx.moveTo(8, 6);
      ctx.lineTo(9, 6);
      ctx.moveTo(-5, 9);
      ctx.lineTo(-4, 9);
      break;
    case 'star':
      ctx.moveTo(-28, 0);
      ctx.quadraticCurveTo(0, -3, 1, -19);
      ctx.quadraticCurveTo(3, -5, 28, 0);
      ctx.quadraticCurveTo(3, 4, 1, 19);
      ctx.quadraticCurveTo(-1, 3, -28, 0);
      break;
    case 'ember':
      ctx.moveTo(-36, -16);
      ctx.quadraticCurveTo(-12, -18, 19, -9);
      ctx.quadraticCurveTo(37, 5, 15, 15);
      ctx.quadraticCurveTo(-2, 22, -36, 14);
      ctx.quadraticCurveTo(-16, 6, -30, 3);
      ctx.quadraticCurveTo(-9, -4, -36, -16);
      break;
    case 'specter':
      ctx.moveTo(-37, 18);
      ctx.quadraticCurveTo(-5, 14, -7, -9);
      ctx.quadraticCurveTo(6, -33, 22, -13);
      ctx.quadraticCurveTo(35, 18, -8, 22);
      ctx.quadraticCurveTo(-23, 14, -37, 18);
      ctx.moveTo(10, -6);
      ctx.lineTo(11, -6);
      break;
    case 'fang':
      ctx.moveTo(-22, -22);
      ctx.quadraticCurveTo(21, -20, 32, 2);
      ctx.quadraticCurveTo(10, -5, -9, 1);
      ctx.moveTo(-22, 22);
      ctx.quadraticCurveTo(21, 20, 32, 2);
      ctx.quadraticCurveTo(10, 5, -9, -1);
      break;
    case 'web':
      ctx.moveTo(-41, 0);
      ctx.lineTo(20, 0);
      ctx.moveTo(-25, -14);
      ctx.bezierCurveTo(-9, 4, 7, 3, 23, -21);
      ctx.quadraticCurveTo(12, 0, 23, 21);
      ctx.bezierCurveTo(7, -3, -9, -4, -25, 14);
      ctx.quadraticCurveTo(-19, 0, -25, -14);
      break;
  }
}

/** Renders only the basic move. The arena owns hit feedback and its damage timing. */
export function drawBasicAttackDetails(env: Env, s: Shot, age: number, geo: Geo, fighter: FighterId, melee: boolean) {
  if (age < 0 || age >= IMPACT_MS) return;

  const { ctx } = env;
  const { weapon, edge, arc = 0 } = BASIC_STYLE[fighter];
  const dir = s.from === 0 ? 1 : -1;
  const { ox, oy, my } = geo;
  const beatDelay = 65;
  const flight = IMPACT_MS - (s.hits - 1) * beatDelay;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowColor = s.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let beat = 0; beat < s.hits; beat++) {
    const progress = (age - beat * beatDelay) / flight;
    if (progress < 0 || progress >= 1) continue;
    const x = ox + (s.tx - ox) * progress;
    const lane = (beat - (s.hits - 1) / 2) * 16;
    const y = oy + (my + lane - oy) * progress - Math.sin(Math.PI * progress) * arc * 39;
    const alpha = Math.min(1, progress * 12, (1 - progress) * 9);
    const sweep = (beat % 2 === 0 ? 1 : -1) * (arc || 1);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    if (melee) ctx.scale(1.22, 1.22);
    ctx.beginPath();
    if (weapon === 'beam' || weapon === 'bolt') {
      ctx.moveTo((ox - x) * dir, oy - y);
      if (weapon === 'bolt') {
        for (let link = 1; link < 7; link++) {
          const remaining = 1 - link / 7;
          ctx.lineTo((ox - x) * dir * remaining, (oy - y) * remaining + (link % 2 === 0 ? 1 : -1) * 16 * progress);
        }
      }
      ctx.lineTo(0, 0);
    } else {
      weaponOutline(ctx, weapon, sweep);
    }

    ctx.shadowBlur = 14;
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha * 0.44;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.shadowBlur = 3;
    ctx.strokeStyle = edge;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = 3.4;
    ctx.stroke();

    if (melee || fighter === 'storm-ranger') {
      // A short trail behind the blade or the arrow, using the arena's shared particle budget.
      ctx.fillStyle = edge;
      for (let i = 1; i <= 5 && env.budget.left > 0; i++) {
        env.budget.left--;
        ctx.globalAlpha = alpha * (6 - i) / 11;
        ctx.fillRect(-32 - i * 13, (i % 2 === 0 ? 1 : -1) * (i * 3 + progress * 8), 10 - i, 2);
      }
    }

    ctx.restore();
  }
  ctx.restore();
}
