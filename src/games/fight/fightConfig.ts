import { DRAGON_FIGHTERS } from './dragonFighters';
import { ROBOT_ROSTER } from './robotFighters';
import { KITTEN_FIGHTERS } from './kittenFighters';
import type { SkillSfxKind } from '../../../shared/skills';
import type { EnglishTopicId } from './englishQuestions';
import type { MathOp } from '../../../shared/config';

// ตัวเลขทั้งหมดของสเปก docs/fight-spec.md อยู่ที่นี่ที่เดียว
export const FIGHT_TITLE = 'ศึกโจทย์รัตติกาล';
export const BACKGROUND_COUNT = 7;
export const STARTING_HP_OPTIONS = [200, 300, 400] as const;
export const FIGHT_MINUTE_OPTIONS = [2, 3, 4] as const;
export type FightMode = 'math' | 'english';
export type FightSettings = { maxHp: number; minutes: number; mode: FightMode | null; englishTopics: EnglishTopicId[] };
export type FightSettingsDraft = Omit<FightSettings, 'maxHp' | 'minutes'> & { maxHp: number | null; minutes: number | null };
export const DEFAULT_FIGHT_SETTINGS: FightSettings = { maxHp: STARTING_HP_OPTIONS[0], minutes: FIGHT_MINUTE_OPTIONS[0], mode: null, englishTopics: [] };
export const FIGHT_MINUTE_MS = 60_000;
// Keep the match deadline callback within the supported setTimeout delay, including the last hit.
export const FIGHT_SETTING_LIMITS: Pick<FightSettings, 'maxHp' | 'minutes'> = { maxHp: Number.MAX_SAFE_INTEGER, minutes: 35_791 };
export function validFightSetting(key: 'maxHp' | 'minutes', value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= FIGHT_SETTING_LIMITS[key];
}

export function missingFightSetting(settings: FightSettingsDraft, ops: readonly MathOp[], playerCount: number): string | null {
  if (settings.mode === null) return 'เลือกประเภทโจทย์ก่อน';
  if (settings.mode === 'math' && ops.length === 0) return 'เลือกหมวดคำนวณอย่างน้อย 1 หมวด';
  if (settings.mode === 'english' && settings.englishTopics.length === 0) return 'เลือกหัวข้อภาษาอังกฤษอย่างน้อย 1 หัวข้อ';
  if (!validFightSetting('maxHp', settings.maxHp)) return 'กรอกเลือดเริ่มต้นให้ถูกต้อง';
  if (!validFightSetting('minutes', settings.minutes)) return 'กรอกเวลาสู้ให้ถูกต้อง';
  if (playerCount !== 2) return 'เลือกตัวละครให้ครบ 2 ฝั่ง';
  return null;
}
export const BASIC_DAMAGE = 10;
export const GAUGE_MAX = 100;
export const GAUGE_PER_HIT = 20;
/** streak ขั้นต่ำ → โบนัสดาเมจ (ใช้ขั้นแรกที่ผ่าน, เรียงจากมากไปน้อย) */
export const COMBO_BONUS: readonly { from: number; bonus: number }[] = [
  { from: 7, bonus: 6 },
  { from: 5, bonus: 4 },
  { from: 3, bonus: 2 },
];
export const LOCK_MS = 1500;
export const FEEDBACK_MS = 900;
export const IMPACT_MS = 500;
export const HIT_SPACING_MS = 120;
/** ตัวคูณหน่วงภาพแต่ละชนิดท่า ให้เด็กมองทันว่าใช้อะไรตี */
export const SLOW = { basic: 1.6, skill: 3.2, ultimate: 3.4 } as const;
export const MAX_SHIELD = 20;
export const KEYS: readonly (readonly string[])[] = [
  ['a', 's', 'd', 'f'],
  ['j', 'k', 'l', ';'],
];

export type FightFx =
  | 'slash' | 'purple-orb' | 'wind-arrow' | 'gold-beam' | 'moon-crescent' | 'meteor'
  | 'arrow-rain' | 'wing-revive' | 'ward' | 'fan' | 'spirit' | 'burst' | 'lightning'
  | 'quake' | 'beast-charge' | 'drain' | 'red-moon' | 'mist' | 'bats' | 'web';

export type Attack = { name: string; fx: FightFx; sfx: SkillSfxKind; beats?: number; accent?: FightFx };
export type PoweredAttack = Attack & { damage: number; heal?: number; shield?: number };
type FighterDef = {
  name: string;
  color: string;
  basic: Attack;
  special: PoweredAttack;
};

const roster = {
  'moon-blade': {
    name: 'จอมดาบจันทร์เสี้ยว',
    color: '#ff4d5e',
    basic: { name: 'ฟันเฉียงจันทร์แดง', fx: 'slash', sfx: 'scythe' },
    special: { name: 'คลื่นจันทราผ่าฟ้า', fx: 'moon-crescent', sfx: 'scythe', beats: 2, damage: 25 },
  },
  'knight-of-night': {
    name: 'อัศวินรัตติกาล',
    color: '#b0bec5',
    basic: { name: 'ฟาดโล่ราตรี', fx: 'slash', sfx: 'scythe' },
    special: { name: 'ปราการเงินนิรันดร์', fx: 'burst', sfx: 'stomp', accent: 'ward', damage: 22, shield: 3 },
  },
  'dragon-king-black': {
    name: 'ราชันมังกรดำ',
    color: '#3949ab',
    basic: { name: 'กรงเล็บมังกรสามรอย', fx: 'slash', sfx: 'scythe', beats: 3 },
    special: { name: 'ลมหายใจมังกรนิลกาฬ', fx: 'fan', sfx: 'wind', beats: 4, damage: 25 },
  },
  'crimson-warrior': {
    name: 'นักรบเพลิงชาด',
    color: '#ff6d00',
    basic: { name: 'ฟันสายเพลิงสามจังหวะ', fx: 'slash', sfx: 'scythe', beats: 3 },
    special: { name: 'วงล้อเพลิงห้าทิศ', fx: 'slash', sfx: 'scythe', beats: 5, damage: 25 },
  },
  'night-reaper': {
    name: 'ยมทูตเคียวราตรี',
    color: '#eceff1',
    basic: { name: 'เคียวหมุนเงา', fx: 'slash', sfx: 'scythe' },
    special: { name: 'เคียวจันทร์ดับ', fx: 'moon-crescent', sfx: 'scythe', beats: 3, damage: 25 },
  },
  'hollow-knight': {
    name: 'อัศวินวิญญาณเกราะเปล่า',
    color: '#c5cae9',
    basic: { name: 'ฟันเกราะเปล่า', fx: 'slash', sfx: 'scythe' },
    special: { name: 'ดาบวิญญาณซ้อนร่าง', fx: 'slash', sfx: 'scythe', accent: 'ward', beats: 3, damage: 22, shield: 3 },
  },
  'wraith-samurai': {
    name: 'ซามูไรวิญญาณอาฆาต',
    color: '#7e57c2',
    basic: { name: 'ดาบแหวกหมอกม่วง', fx: 'slash', sfx: 'scythe', beats: 3 },
    special: { name: 'ดาบวิญญาณอาฆาต', fx: 'slash', sfx: 'scythe', beats: 5, damage: 25 },
  },
  'hell-mage': {
    name: 'จอมเวทเพลิงนรก',
    color: '#b45cff',
    basic: { name: 'ลูกไฟม่วง', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'อุกกาบาตดำ', fx: 'meteor', sfx: 'thunder', damage: 25 },
  },
  'abyss-lord': {
    name: 'จอมมารอเวจี',
    color: '#4a148c',
    basic: { name: 'ไฟอเวจีข้ามขอบ', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'ม่านเพลิงคลุมอเวจี', fx: 'burst', sfx: 'stomp', beats: 2, damage: 25 },
  },
  'bone-king': {
    name: 'ราชันโครงกระดูก',
    color: '#efe6c9',
    basic: { name: 'กระดูกสาดพุ่ง', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'ราชพิธีปราการงาช้าง', fx: 'burst', sfx: 'stomp', accent: 'ward', damage: 22, shield: 3 },
  },
  'ice-queen': {
    name: 'ราชินีเหมันต์',
    color: '#4dd0e1',
    basic: { name: 'เกล็ดหิมะเจียรแสง', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'พายุเกล็ดเหมันต์คราม', fx: 'fan', sfx: 'wind', beats: 3, damage: 25 },
  },
  'thunder-lord': {
    name: 'เจ้าแห่งอัสนี',
    color: '#ffeb3b',
    basic: { name: 'อัสนีบาตแลบลาน', fx: 'lightning', sfx: 'thunder' },
    special: { name: 'ฟ้าร้าวอัสนีร้อยปม', fx: 'lightning', sfx: 'thunder', beats: 3, damage: 25 },
  },
  'lava-fiend': {
    name: 'อสูรลาวา',
    color: '#dd2c00',
    basic: { name: 'หมัดลาวาพุ่ง', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'ปล่องลาวาก้องพื้น', fx: 'quake', sfx: 'stomp', damage: 25 },
  },
  'shadow-summoner': {
    name: 'ผู้อัญเชิญเงา',
    color: '#26a69a',
    basic: { name: 'เงาเอื้อมแตะดาว', fx: 'spirit', sfx: 'chime' },
    special: { name: 'ราตรีรับแสงคืน', fx: 'drain', sfx: 'chime', beats: 2, damage: 22, heal: 3 },
  },
  'storm-ranger': {
    name: 'พรานเงาพายุ',
    color: '#5dff9b',
    basic: { name: 'ธนูลมยอดสน', fx: 'wind-arrow', sfx: 'wind' },
    special: { name: 'ฝนธนูทมิฬ', fx: 'arrow-rain', sfx: 'wind', beats: 5, damage: 25 },
  },
  'wolf-of-night': {
    name: 'เจ้าหมาป่าราตรี',
    color: '#a1887f',
    basic: { name: 'หมาป่าโฉบเงาจันทร์', fx: 'spirit', sfx: 'chime' },
    special: { name: 'หอนราตรีกระชากฟ้า', fx: 'burst', sfx: 'stomp', beats: 2, damage: 25 },
  },
  'blood-moon-werewolf': {
    name: 'มนุษย์หมาป่าจันทร์แดง',
    color: '#b71c1c',
    basic: { name: 'กรงเล็บจันทร์แดง', fx: 'slash', sfx: 'scythe', beats: 3 },
    special: { name: 'จันทร์แดงสะท้อนกรงเล็บ', fx: 'slash', sfx: 'scythe', accent: 'red-moon', beats: 3, damage: 25 },
  },
  'black-crow-gunner': {
    name: 'มือปืนอีกาดำ',
    color: '#78909c',
    basic: { name: 'วิถีแสงขนอีกา', fx: 'wind-arrow', sfx: 'wind' },
    special: { name: 'อีกาคืนประกายราตรี', fx: 'burst', sfx: 'stomp', accent: 'drain', damage: 22, heal: 3 },
  },
  'death-poet': {
    name: 'กวีมรณะ',
    color: '#f48fb1',
    basic: { name: 'วรรคกลอนขีดฟ้า', fx: 'wind-arrow', sfx: 'wind' },
    special: { name: 'กลอนราตรีปิดม่าน', fx: 'mist', sfx: 'wind', accent: 'burst', damage: 25 },
  },
  'shadowless-ninja': {
    name: 'นินจาไร้เงา',
    color: '#263238',
    basic: { name: 'ดาบสั้นวาบเงา', fx: 'slash', sfx: 'scythe' },
    special: { name: 'วาบหายสิบทิศ', fx: 'spirit', sfx: 'chime', beats: 3, damage: 25 },
  },
  'twin-fang-assassin': {
    name: 'นักฆ่าเขี้ยวคู่',
    color: '#ec407a',
    basic: { name: 'เขี้ยวคู่เฉือนลม', fx: 'slash', sfx: 'scythe', beats: 2 },
    special: { name: 'เขี้ยวคู่ฟันเงาซ้อน', fx: 'slash', sfx: 'scythe', beats: 4, damage: 25 },
  },
  'vampire-prince': {
    name: 'เจ้าชายแวมไพร์',
    color: '#880e4f',
    basic: { name: 'เขี้ยวพุ่งเงา', fx: 'slash', sfx: 'scythe' },
    special: { name: 'ราตรีคืนแสงพลัม', fx: 'bats', sfx: 'wind', accent: 'drain', damage: 22, heal: 3 },
  },
  'spider-queen': {
    name: 'ราชินีแมงมุมเงา',
    color: '#c0ca33',
    basic: { name: 'ใยแมงมุมพุ่ง', fx: 'web', sfx: 'wind' },
    special: { name: 'ตาข่ายราตรีสี่สาย', fx: 'web', sfx: 'wind', beats: 4, damage: 25 },
  },
  'ghost-ship-captain': {
    name: 'กัปตันเรือผี',
    color: '#80cbc4',
    basic: { name: 'ปืนใหญ่หมอกกู่ก้อง', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'ม่านหมอกกองเรือ', fx: 'burst', sfx: 'stomp', accent: 'ward', damage: 22, shield: 3 },
  },
  'poison-brewer': {
    name: 'นักปรุงพิษ',
    color: '#7cb342',
    basic: { name: 'ขวดฟองแปรธาตุ', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'ฟองมรกตปะทุ', fx: 'burst', sfx: 'stomp', accent: 'mist', damage: 25 },
  },
  'night-healer': {
    name: 'เอลฟ์หมอจันทรา',
    color: '#ffd34d',
    basic: { name: 'คทาแสงทอง', fx: 'gold-beam', sfx: 'prism' },
    special: { name: 'ปีกทองประคองจันทร์', fx: 'gold-beam', sfx: 'prism', accent: 'wing-revive', damage: 22, heal: 3 },
  },
  'beast-tamer': {
    name: 'เอลฟ์นักเลี้ยงสัตว์',
    color: '#ffa726',
    basic: { name: 'แส้เงาสามริ้ว', fx: 'slash', sfx: 'scythe', beats: 3 },
    special: { name: 'พยัคฆ์เงาวิ่งข้ามผา', fx: 'beast-charge', sfx: 'stomp', accent: 'quake', damage: 25 },
  },
  'demon-hunter': {
    name: 'เอลฟ์นักล่าปีศาจ',
    color: '#29b6f6',
    basic: { name: 'ดาบเงินเฉือนเงา', fx: 'slash', sfx: 'scythe' },
    special: { name: 'ผนึกแสงศักดิ์สิทธิ์', fx: 'gold-beam', sfx: 'prism', accent: 'ward', damage: 22, shield: 3 },
  },
  'star-seer': {
    name: 'เอลฟ์โหรดารา',
    color: '#b388ff',
    basic: { name: 'ดาวตกขีดขอบฟ้า', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'สายธารดาวห้าดวง', fx: 'meteor', sfx: 'thunder', beats: 5, damage: 25 },
  },
  'dark-phoenix': {
    name: 'ฟีนิกซ์ทมิฬ',
    color: '#1a237e',
    basic: { name: 'ประกายเพลิงทมิฬ', fx: 'purple-orb', sfx: 'flame' },
    special: { name: 'เพลิงครามโอบปีก', fx: 'fan', sfx: 'wind', accent: 'wing-revive', damage: 22, heal: 3 },
  },
  ...DRAGON_FIGHTERS,
  ...ROBOT_ROSTER,
  ...KITTEN_FIGHTERS,
} satisfies Record<string, FighterDef>;

export type FighterId = keyof typeof roster;
export const FIGHTERS: Record<FighterId, FighterDef> = roster;
export const FIGHTER_IDS = Object.keys(FIGHTERS) as FighterId[];

type MoveKind = 'basic' | 'skill' | 'ultimate';

/** Only moves that make contact with the fighter's own weapon, shield or body. */
export const MELEE_MOVES: Partial<Record<FighterId, readonly MoveKind[]>> = {
  'forge-automaton': ['basic'],
  'moon-blade': ['basic'],
  'knight-of-night': ['basic'],
  'crimson-warrior': ['basic'],
  'night-reaper': ['skill'],
  'hollow-knight': ['basic'],
  'lava-fiend': ['skill'],
  'blood-moon-werewolf': ['basic'],
  'shadowless-ninja': ['basic'],
  'twin-fang-assassin': ['basic', 'skill'],
  'moon-kitten': ['basic'],
};
