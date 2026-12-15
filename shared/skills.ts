import { ELEMENT_META, type ElementType } from './config';
import dragons from './dragons.json';

export type SkillVfxKind =
  | 'jelly_orb'        // Stage 1 cute bouncy elemental droplet/orb
  | 'claw_slash'       // Bear claws, cyber raptor claws, void predator claws
  | 'scythe_cross'     // Mantis twin blades (Bloodthorn S3, Jadeleaf S3, Petal S3) & reaper scythes (Skull S4)
  | 'fang_bite'        // Snapping jaws / angler lure / wolf & viper fangs
  | 'horn_charge'      // Bull/stag/goat/boar/beetle horns & tusks + ground/elemental trail
  | 'wing_feathers'    // Feather darts / winged gusts (Frost, Tempest, Starberry, Lantern, Plumveil)
  | 'bubble_stream'    // Whale bubbles, coral seahorse pearls, shrimp cavitation bubbles
  | 'tidal_serpent'    // Sea serpent, water dragon, manta crescent wave, coral dragon
  | 'pincer_snap'      // Shrimp/lobster heavy clamping pincers + hydro-jet
  | 'fire_breath'      // Fire snake/cobra/fox/wolf/winged-beast blazing fireballs & inferno plumes
  | 'thorn_vines'      // Whipping thorny vines, brambles & dark/nature spores
  | 'petal_storm'      // Swirling peach blossoms, royal flower mandala, maple leaves
  | 'wafer_quake'      // Chocolate bear paw / wafer-armor slam & flying wafer shards
  | 'rock_quake'       // Stone/obsidian tectonic spikes & rolling magma-boulder
  | 'magma_eruption'   // Volcanic lava fissures, rising magma orbs & ember sparks
  | 'steam_cannon'     // Steam/furnace/factory tortoise pressurized steam rings, cogs & embers
  | 'tea_splash'       // Tea otter amber tea wave, floating tea leaves & fragrant white steam
  | 'honey_hex'        // Dripping honey globs, glowing golden honeycomb hex-shields & pollen
  | 'musical_wind'     // Owlet/harp-owl musical notes, harp strings & wind ribbons
  | 'mirage_ribbon'    // Sand swirls, festival/moon/mirage ribbons & mochi stars
  | 'lunar_crescent'   // Silver-gold crescent moon blades & lunar halo
  | 'cosmic_orbit'     // Shooting star-fox meteors, constellation stars & spinning orbital rings
  | 'prism_laser'      // Opal/prism refracted crystal shards & rainbow laser beam
  | 'clockwork_sun'    // Spinning golden clock gears & solar sundial halo
  | 'cyber_blades'     // Pixel laser pulse & detached hovering plasma-lightning blades
  | 'thunder_bolt'     // Chick/bull/titan crackling lightning bolts & electric shockwaves
  | 'venom_stinger'    // Scorpion barbed stinger(s) + bubbling purple-green toxic venom cloud
  | 'soul_bell'        // Ghostly bell chime-waves, bone-cage soul-fire & twilight dust
  | 'void_shards';     // Shadow wing blades & eclipse black-hole with orbiting dark crystals

export type AttackMotionStyle = 'jelly' | 'lunge' | 'slash' | 'stomp' | 'swoop' | 'cast';

export type SkillSfxKind =
  | 'jelly'
  | 'claw'
  | 'scythe'
  | 'bite'
  | 'stomp'
  | 'wing'
  | 'bubble'
  | 'wave'
  | 'flame'
  | 'thunder'
  | 'frost'
  | 'chime'
  | 'prism'
  | 'mech'
  | 'steam'
  | 'venom'
  | 'wind';

export interface MonsterStageSkill {
  name: string;
  vfx: SkillVfxKind;
  motion: AttackMotionStyle;
  sfx: SkillSfxKind;
  tier: 1 | 2 | 3 | 4;
  primary: string;
  secondary: string;
  accent?: string;
  scale?: number;
}

type Stage2To4Tuple = [
  Omit<MonsterStageSkill, 'tier'>,
  Omit<MonsterStageSkill, 'tier'>,
  Omit<MonsterStageSkill, 'tier'>,
];

function buildSkills(
  element: ElementType,
  stage1Name: string,
  stages2To4: Stage2To4Tuple,
  stage1Color?: { primary?: string; secondary?: string }
): [MonsterStageSkill, MonsterStageSkill, MonsterStageSkill, MonsterStageSkill] {
  const meta = ELEMENT_META[element];
  return [
    {
      name: stage1Name,
      vfx: 'jelly_orb',
      motion: 'jelly',
      sfx: 'jelly',
      tier: 1,
      primary: stage1Color?.primary ?? meta.primary,
      secondary: stage1Color?.secondary ?? meta.secondary,
      scale: 0.85,
    },
    { ...stages2To4[0], tier: 2, scale: stages2To4[0].scale ?? 1.0 },
    { ...stages2To4[1], tier: 3, scale: stages2To4[1].scale ?? 1.2 },
    { ...stages2To4[2], tier: 4, scale: stages2To4[2].scale ?? 1.42 },
  ];
}

export const MONSTER_SKILLS: Record<
  string,
  [MonsterStageSkill, MonsterStageSkill, MonsterStageSkill, MonsterStageSkill]
> = {
  // 1. Abyss (dark): anglerfish lizard -> heavy frog-dragon -> abyssal sea serpent
  Abyss: buildSkills('dark', 'หยดหมึกห้วงเหว', [
    {
      name: 'แสงล่อเขี้ยวปลาเหวลึก',
      vfx: 'fang_bite',
      motion: 'lunge',
      sfx: 'bite',
      primary: '#7c3aed',
      secondary: '#22d3ee',
      accent: '#e879f9',
    },
    {
      name: 'คลื่นกระแทกมังกรกบอเวจี',
      vfx: 'tidal_serpent',
      motion: 'stomp',
      sfx: 'wave',
      primary: '#6d28d9',
      secondary: '#38bdf8',
      accent: '#c084fc',
    },
    {
      name: 'มหานทีอสรพิษห้วงอนธการ',
      vfx: 'tidal_serpent',
      motion: 'lunge',
      sfx: 'wave',
      primary: '#4c1d95',
      secondary: '#22d3ee',
      accent: '#f472b6',
      scale: 1.5,
    },
  ]),

  // 2. Bastion (earth): stone calf -> armored stone bull -> mountain-backed titan
  Bastion: buildSkills('earth', 'ก้อนกรวดเด้งดึ๋ง', [
    {
      name: 'กีบลูกวัวสะบัดกรวด',
      vfx: 'horn_charge',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#d97706',
      secondary: '#fde68a',
      accent: '#a8a29e',
    },
    {
      name: 'เขากระทิงเกราะศิลาถล่ม',
      vfx: 'horn_charge',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#b45309',
      secondary: '#fcd34d',
      accent: '#78716c',
    },
    {
      name: 'ภูผาไททันพิภพกัมปนาท',
      vfx: 'rock_quake',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#d97706',
      secondary: '#fef08a',
      accent: '#57534e',
      scale: 1.52,
    },
  ]),

  // 3. Bloodthorn (dark): leafy thorn imp -> spider-mantis with twin thorn scythes -> rooted crimson thorn tree
  Bloodthorn: buildSkills(
    'dark',
    'หยดหนามสีชาด',
    [
      {
        name: 'กรงเล็บภูตหนามโลหิต',
        vfx: 'thorn_vines',
        motion: 'slash',
        sfx: 'claw',
        primary: '#dc2626',
        secondary: '#fb7185',
        accent: '#881337',
      },
      {
        name: 'เคียวคู่อสูรแมงมุมหนาม',
        vfx: 'scythe_cross',
        motion: 'slash',
        sfx: 'scythe',
        primary: '#e11d48',
        secondary: '#fda4af',
        accent: '#9333ea',
      },
      {
        name: 'มหาพฤกษาเถาหนามสีเลือด',
        vfx: 'thorn_vines',
        motion: 'cast',
        sfx: 'scythe',
        primary: '#be123c',
        secondary: '#fb7185',
        accent: '#581c87',
        scale: 1.48,
      },
    ],
    { primary: '#e11d48', secondary: '#fda4af' }
  ),

  // 4. Bramblejaw (nature): bramble piglet -> crouched bramble boar -> root-armored tusked boar
  Bramblejaw: buildSkills('nature', 'เมล็ดหนามเด้งดึ๋ง', [
    {
      name: 'ลูกหมูป่าสะบัดใบหนาม',
      vfx: 'horn_charge',
      motion: 'lunge',
      sfx: 'stomp',
      primary: '#22c55e',
      secondary: '#bef264',
      accent: '#a16207',
    },
    {
      name: 'เขี้ยวหมูป่าดงหนามพุ่งชน',
      vfx: 'horn_charge',
      motion: 'lunge',
      sfx: 'stomp',
      primary: '#16a34a',
      secondary: '#fef08a',
      accent: '#854d0e',
    },
    {
      name: 'พญาหมูป่าเกราะรากไม้ถล่ม',
      vfx: 'thorn_vines',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#15803d',
      secondary: '#bef264',
      accent: '#92400e',
      scale: 1.48,
    },
  ]),

  // 5. Bubble (water): baby bubble whale -> manta ray -> giant manta
  Bubble: buildSkills('water', 'ฟองน้ำดึ๋งดั๋ง', [
    {
      name: 'วาฬน้อยพ่นฟองพราย',
      vfx: 'bubble_stream',
      motion: 'lunge',
      sfx: 'bubble',
      primary: '#38bdf8',
      secondary: '#e0f2fe',
      accent: '#a5f3fc',
    },
    {
      name: 'ครีบกระเบนคลื่นจันทรา',
      vfx: 'tidal_serpent',
      motion: 'swoop',
      sfx: 'wave',
      primary: '#0284c7',
      secondary: '#67e8f9',
      accent: '#e0f2fe',
    },
    {
      name: 'พญากระเบนสมุทรน้ำวน',
      vfx: 'tidal_serpent',
      motion: 'swoop',
      sfx: 'wave',
      primary: '#0369a1',
      secondary: '#22d3ee',
      accent: '#f0f9ff',
      scale: 1.48,
    },
  ]),

  // 6. Choco (earth): chocolate bear cub -> shaggy bear -> wafer-armored bear
  Choco: buildSkills(
    'earth',
    'หยดโกโก้เด้งดึ๋ง',
    [
      {
        name: 'อุ้งเท้าลูกหมีช็อกโก',
        vfx: 'wafer_quake',
        motion: 'slash',
        sfx: 'claw',
        primary: '#92400e',
        secondary: '#fde68a',
        accent: '#f59e0b',
      },
      {
        name: 'กรงเล็บหมีช็อกโกแลตทลาย',
        vfx: 'claw_slash',
        motion: 'slash',
        sfx: 'claw',
        primary: '#78350f',
        secondary: '#fcd34d',
        accent: '#d97706',
      },
      {
        name: 'หมัดเกราะเวเฟอร์หมีถล่ม',
        vfx: 'wafer_quake',
        motion: 'stomp',
        sfx: 'stomp',
        primary: '#78350f',
        secondary: '#fde68a',
        accent: '#f59e0b',
        scale: 1.48,
      },
    ],
    { primary: '#92400e', secondary: '#fde68a' }
  ),

  // 7. Cloud (wind): fluffy cloud lamb -> cloud ram -> storm cloud ram
  Cloud: buildSkills(
    'wind',
    'ปุยเมฆนุ่มนิ่ม',
    [
      {
        name: 'ลูกแกะปุยเมฆล่องลม',
        vfx: 'horn_charge',
        motion: 'lunge',
        sfx: 'wind',
        primary: '#99f6e4',
        secondary: '#ffffff',
        accent: '#2dd4bf',
      },
      {
        name: 'เขาแกะเมฆาวายุพุ่งชน',
        vfx: 'horn_charge',
        motion: 'lunge',
        sfx: 'wind',
        primary: '#2dd4bf',
        secondary: '#f8fafc',
        accent: '#38bdf8',
      },
      {
        name: 'พญาแกะเมฆพายุสายฟ้า',
        vfx: 'thunder_bolt',
        motion: 'cast',
        sfx: 'thunder',
        primary: '#2dd4bf',
        secondary: '#fef08a',
        accent: '#e2e8f0',
        scale: 1.46,
      },
    ],
    { primary: '#5eead4', secondary: '#ffffff' }
  ),

  // 8. Cobalt (ice): frost grub -> plated frost beetle -> heavy cobalt stag beetle
  Cobalt: buildSkills('ice', 'หยดเยือกแข็งสีคราม', [
    {
      name: 'หนอนน้ำแข็งพ่นไอหนาว',
      vfx: 'bubble_stream',
      motion: 'lunge',
      sfx: 'frost',
      primary: '#3b82f6',
      secondary: '#dbeafe',
      accent: '#67e8f9',
    },
    {
      name: 'เขี้ยวคีมด้วงเกราะน้ำแข็ง',
      vfx: 'pincer_snap',
      motion: 'slash',
      sfx: 'frost',
      primary: '#2563eb',
      secondary: '#bae6fd',
      accent: '#38bdf8',
    },
    {
      name: 'เขาด้วงกว่างผลึกเหมันต์ทะลวง',
      vfx: 'horn_charge',
      motion: 'stomp',
      sfx: 'frost',
      primary: '#1d4ed8',
      secondary: '#e0f2fe',
      accent: '#38bdf8',
      scale: 1.5,
    },
  ]),

  // 9. Coraline (water): coral seahorse -> coral sea dragon -> floating sea stag with coral antlers
  Coraline: buildSkills(
    'water',
    'หยดมุกชมพู',
    [
      {
        name: 'ม้าน้ำปะการังพ่นไข่มุก',
        vfx: 'bubble_stream',
        motion: 'cast',
        sfx: 'bubble',
        primary: '#fb7185',
        secondary: '#67e8f9',
        accent: '#fdf2f8',
      },
      {
        name: 'ริบบิ้นวารีมังกรปะการัง',
        vfx: 'tidal_serpent',
        motion: 'lunge',
        sfx: 'wave',
        primary: '#f43f5e',
        secondary: '#22d3ee',
        accent: '#fbcfe8',
      },
      {
        name: 'เขากวางสมุทรปะการังน้ำวน',
        vfx: 'tidal_serpent',
        motion: 'cast',
        sfx: 'chime',
        primary: '#fb7185',
        secondary: '#67e8f9',
        accent: '#fef9c3',
        scale: 1.46,
      },
    ],
    { primary: '#fb7185', secondary: '#a5f3fc' }
  ),

  // 10. Cyber (thunder): robot hatchling -> armored cyber raptor -> floating mech with detached blades
  Cyber: buildSkills('thunder', 'พัลส์ไฟฟ้าจิ๋ว', [
    {
      name: 'คลื่นเลเซอร์ลูกเจี๊ยบไซเบอร์',
      vfx: 'cyber_blades',
      motion: 'lunge',
      sfx: 'mech',
      primary: '#06b6d4',
      secondary: '#fde047',
      accent: '#ecfeff',
    },
    {
      name: 'กรงเล็บแรปเตอร์สายฟ้ากล',
      vfx: 'claw_slash',
      motion: 'slash',
      sfx: 'mech',
      primary: '#22d3ee',
      secondary: '#facc15',
      accent: '#38bdf8',
    },
    {
      name: 'ศาสตราบินจักรกลอัสนีพิฆาต',
      vfx: 'cyber_blades',
      motion: 'cast',
      sfx: 'mech',
      primary: '#06b6d4',
      secondary: '#facc15',
      accent: '#ffffff',
      scale: 1.5,
    },
  ]),

  // 11. Dewdrop (water): tiny water serpent -> coiling water dragon -> waterfall dragon
  Dewdrop: buildSkills('water', 'หยดน้ำค้างใส', [
    {
      name: 'งูวารีน้อยสะบัดหยดน้ำ',
      vfx: 'tidal_serpent',
      motion: 'lunge',
      sfx: 'bubble',
      primary: '#14b8a6',
      secondary: '#99f6e4',
      accent: '#e0f2fe',
    },
    {
      name: 'มังกรสายน้ำเกลียวคลื่น',
      vfx: 'tidal_serpent',
      motion: 'lunge',
      sfx: 'wave',
      primary: '#0ea5e9',
      secondary: '#5eead4',
      accent: '#f0fdfa',
    },
    {
      name: 'พญามังกรน้ำตกสวรรค์ถล่ม',
      vfx: 'tidal_serpent',
      motion: 'cast',
      sfx: 'wave',
      primary: '#0284c7',
      secondary: '#99f6e4',
      accent: '#ffffff',
      scale: 1.5,
    },
  ]),

  // 12. Embercoil (fire): baby fire snake -> magma fire viper -> molten fire cobra
  Embercoil: buildSkills('fire', 'ลูกไฟเด้งดึ๋ง', [
    {
      name: 'งูไฟน้อยพ่นสะเก็ดเพลิง',
      vfx: 'fire_breath',
      motion: 'lunge',
      sfx: 'flame',
      primary: '#f97316',
      secondary: '#fde047',
      accent: '#fed7aa',
    },
    {
      name: 'เขี้ยวอสรพิษเพลิงแมกมา',
      vfx: 'magma_eruption',
      motion: 'lunge',
      sfx: 'flame',
      primary: '#ea580c',
      secondary: '#facc15',
      accent: '#ef4444',
    },
    {
      name: 'พญานาคาอัคคีเพลิงกัลป์',
      vfx: 'magma_eruption',
      motion: 'lunge',
      sfx: 'flame',
      primary: '#ff5722',
      secondary: '#fef08a',
      accent: '#ffffff',
      scale: 1.55,
    },
  ]),

  // 13. Fire (fire): flame fox pup -> lava wolf -> flame-winged beast
  Fire: buildSkills('fire', 'สะเก็ดไฟอุ่น', [
    {
      name: 'จิ้งจอกน้อยสะบัดหางอัคคี',
      vfx: 'fire_breath',
      motion: 'lunge',
      sfx: 'flame',
      primary: '#fb923c',
      secondary: '#fef08a',
      accent: '#f97316',
    },
    {
      name: 'เขี้ยวหมาป่าลาวาคำราม',
      vfx: 'fang_bite',
      motion: 'slash',
      sfx: 'bite',
      primary: '#dc2626',
      secondary: '#fbbf24',
      accent: '#ea580c',
    },
    {
      name: 'พญาอสูรปีกเพลิงโลกันตร์',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'flame',
      primary: '#ef4444',
      secondary: '#fde047',
      accent: '#fff7ed',
      scale: 1.5,
    },
  ]),

  // 14. Frost (ice): fluffy frost duckling -> frost wading bird -> crystal-winged frost bird
  Frost: buildSkills('ice', 'ก้อนหิมะนุ่ม', [
    {
      name: 'ลูกเป็ดน้ำแข็งตีปีกโปรยหิมะ',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'frost',
      primary: '#7dd3fc',
      secondary: '#ffffff',
      accent: '#bae6fd',
    },
    {
      name: 'สายหมอกเยือกแข็งนกกระสาเหมันต์',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'frost',
      primary: '#38bdf8',
      secondary: '#f0f9ff',
      accent: '#a5f3fc',
    },
    {
      name: 'พญาวิหคปีกผลึกพายุหิมะ',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'frost',
      primary: '#0ea5e9',
      secondary: '#e0f2fe',
      accent: '#c084fc',
      scale: 1.5,
    },
  ]),

  // 15. Galaxy (light): floating star fox cub -> starry constellation stag -> cosmic orbital guardian
  Galaxy: buildSkills(
    'light',
    'ประกายดาวจิ๋ว',
    [
      {
        name: 'จิ้งจอกดาราสะบัดหางดาวตก',
        vfx: 'cosmic_orbit',
        motion: 'lunge',
        sfx: 'chime',
        primary: '#fde047',
        secondary: '#c084fc',
        accent: '#fef9c3',
      },
      {
        name: 'เขากวางกลุ่มดาวลำแสงดารา',
        vfx: 'cosmic_orbit',
        motion: 'cast',
        sfx: 'prism',
        primary: '#facc15',
        secondary: '#a855f7',
        accent: '#ffffff',
      },
      {
        name: 'วงแหวนจักรวาลดาราพิโรธ',
        vfx: 'cosmic_orbit',
        motion: 'cast',
        sfx: 'prism',
        primary: '#fde047',
        secondary: '#8b5cf6',
        accent: '#38bdf8',
        scale: 1.52,
      },
    ],
    { primary: '#c084fc', secondary: '#fde047' }
  ),

  // 16. Honey (light): honey grub -> honeycomb armored beetle -> winged honeycomb guardian
  Honey: buildSkills(
    'light',
    'หยดน้ำผึ้งหวาน',
    [
      {
        name: 'หนอนน้อยสาดหยดน้ำผึ้งทอง',
        vfx: 'honey_hex',
        motion: 'lunge',
        sfx: 'bubble',
        primary: '#f59e0b',
        secondary: '#fef08a',
        accent: '#fbbf24',
      },
      {
        name: 'เกราะรวงผึ้งกระแทกแสงทอง',
        vfx: 'honey_hex',
        motion: 'stomp',
        sfx: 'stomp',
        primary: '#d97706',
        secondary: '#fde047',
        accent: '#fffbeb',
      },
      {
        name: 'พญาผึ้งทองพายุละอองเกสร',
        vfx: 'honey_hex',
        motion: 'swoop',
        sfx: 'wing',
        primary: '#f59e0b',
        secondary: '#fef9c3',
        accent: '#facc15',
        scale: 1.48,
      },
    ],
    { primary: '#fbbf24', secondary: '#fef9c3' }
  ),

  // 17. Iron (earth): small steam turtle -> furnace turtle -> colossal factory tortoise
  Iron: buildSkills('earth', 'ลูกเหล็กดึ๋งดั๋ง', [
    {
      name: 'เต่าจักรไอน้ำพ่นหมอกร้อน',
      vfx: 'steam_cannon',
      motion: 'stomp',
      sfx: 'steam',
      primary: '#94a3b8',
      secondary: '#f8fafc',
      accent: '#fb923c',
    },
    {
      name: 'เต่าเตาหลอมระเบิดไอร้อน',
      vfx: 'steam_cannon',
      motion: 'stomp',
      sfx: 'steam',
      primary: '#ea580c',
      secondary: '#e2e8f0',
      accent: '#facc15',
    },
    {
      name: 'ป้อมปราการเต่าโรงงานถล่มพิภพ',
      vfx: 'steam_cannon',
      motion: 'stomp',
      sfx: 'steam',
      primary: '#f97316',
      secondary: '#cbd5e1',
      accent: '#fde047',
      scale: 1.54,
    },
  ]),

  // 18. Jadeleaf (nature): tiny leaf insect -> leaf mantis -> veined-wing leaf spirit
  Jadeleaf: buildSkills('nature', 'หยดน้ำค้างใบหยก', [
    {
      name: 'แมลงใบไม้น้อยระบำหยก',
      vfx: 'petal_storm',
      motion: 'lunge',
      sfx: 'wind',
      primary: '#10b981',
      secondary: '#a7f3d0',
      accent: '#bef264',
    },
    {
      name: 'เคียวคู่ตั๊กแตนใบหยกสะบั้น',
      vfx: 'scythe_cross',
      motion: 'slash',
      sfx: 'scythe',
      primary: '#059669',
      secondary: '#6ee7b7',
      accent: '#d9f99d',
    },
    {
      name: 'ภูตปีกมรกตพายุใบไม้สวรรค์',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'wing',
      primary: '#10b981',
      secondary: '#bbf7d0',
      accent: '#fde047',
      scale: 1.48,
    },
  ]),

  // 19. Lantern (fire): baby lantern bat -> fiery lantern bat -> giant lantern bat
  Lantern: buildSkills('fire', 'แสงตะเกียงน้อย', [
    {
      name: 'ค้างคาวน้อยคลื่นแสงตะเกียง',
      vfx: 'soul_bell',
      motion: 'swoop',
      sfx: 'wing',
      primary: '#f97316',
      secondary: '#fde047',
      accent: '#fed7aa',
    },
    {
      name: 'ปีกค้างคาวเพลิงโคมรัตติกาล',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'flame',
      primary: '#ea580c',
      secondary: '#facc15',
      accent: '#fb923c',
    },
    {
      name: 'พญาค้างคาวโคมอัคคีผลาญภพ',
      vfx: 'fire_breath',
      motion: 'swoop',
      sfx: 'flame',
      primary: '#ff5722',
      secondary: '#fef08a',
      accent: '#c084fc',
      scale: 1.5,
    },
  ]),

  // 20. Lullaby (wind): cute owlet -> wind owl -> harp-winged owl
  Lullaby: buildSkills('wind', 'สายลมกล่อมฝัน', [
    {
      name: 'ลูกฮูกน้อยฮู้กโน้ตสายลม',
      vfx: 'musical_wind',
      motion: 'swoop',
      sfx: 'chime',
      primary: '#5eead4',
      secondary: '#f5d0fe',
      accent: '#fef08a',
    },
    {
      name: 'ปีกนกฮูกวายุขนนกพริ้ว',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'wing',
      primary: '#2dd4bf',
      secondary: '#ccfbf1',
      accent: '#bae6fd',
    },
    {
      name: 'พิณปีกนกฮูกท่วงทำนองวายุสวรรค์',
      vfx: 'musical_wind',
      motion: 'cast',
      sfx: 'chime',
      primary: '#14b8a6',
      secondary: '#e0f2fe',
      accent: '#fde047',
      scale: 1.48,
    },
  ]),

  // 21. Maple (nature): autumn squirrel -> gliding flying squirrel -> maple-leaf wing glider
  Maple: buildSkills(
    'nature',
    'หยดไซรัปเมเปิล',
    [
      {
        name: 'กระรอกน้อยสะบัดใบเมเปิล',
        vfx: 'petal_storm',
        motion: 'lunge',
        sfx: 'wind',
        primary: '#ea580c',
        secondary: '#fbbf24',
        accent: '#ef4444',
      },
      {
        name: 'กระรอกบินร่อนลมใบไม้ร่วง',
        vfx: 'petal_storm',
        motion: 'swoop',
        sfx: 'wing',
        primary: '#dc2626',
        secondary: '#fcd34d',
        accent: '#f97316',
      },
      {
        name: 'พญาปีกเมเปิลพายุสารทฤดู',
        vfx: 'petal_storm',
        motion: 'swoop',
        sfx: 'wing',
        primary: '#ef4444',
        secondary: '#fde047',
        accent: '#fb923c',
        scale: 1.5,
      },
    ],
    { primary: '#f97316', secondary: '#fde047' }
  ),

  // 22. Mirage (wind): desert fox kit -> running desert fox -> ribbon-tailed mirage fox
  Mirage: buildSkills(
    'wind',
    'ระลอกทรายน้อย',
    [
      {
        name: 'จิ้งจอกทะเลทรายปั่นลมทราย',
        vfx: 'mirage_ribbon',
        motion: 'lunge',
        sfx: 'wind',
        primary: '#2dd4bf',
        secondary: '#fde68a',
        accent: '#f59e0b',
      },
      {
        name: 'ก้าววายุจิ้งจอกภาพลวงตา',
        vfx: 'mirage_ribbon',
        motion: 'lunge',
        sfx: 'wind',
        primary: '#14b8a6',
        secondary: '#fef08a',
        accent: '#67e8f9',
      },
      {
        name: 'ระบำริบบิ้นจิ้งจอกมายาวายุ',
        vfx: 'mirage_ribbon',
        motion: 'cast',
        sfx: 'chime',
        primary: '#0d9488',
        secondary: '#ccfbf1',
        accent: '#fde047',
        scale: 1.48,
      },
    ],
    { primary: '#fcd34d', secondary: '#5eead4' }
  ),

  // 23. Mochi (light): soft mochi bunny -> festival ribbon bunny -> floating moon mochi bunny
  Mochi: buildSkills(
    'light',
    'โมจินุ่มเด้ง',
    [
      {
        name: 'กระต่ายโมจิกระโดดโปรยดาว',
        vfx: 'mirage_ribbon',
        motion: 'lunge',
        sfx: 'chime',
        primary: '#f9a8d4',
        secondary: '#fef08a',
        accent: '#ffffff',
      },
      {
        name: 'กระต่ายเทศกาลระบำริบบิ้นทอง',
        vfx: 'mirage_ribbon',
        motion: 'lunge',
        sfx: 'chime',
        primary: '#f472b6',
        secondary: '#fde047',
        accent: '#fffbeb',
      },
      {
        name: 'เทพกระต่ายโมจิรัศมีจันทรา',
        vfx: 'mirage_ribbon',
        motion: 'cast',
        sfx: 'chime',
        primary: '#fde047',
        secondary: '#fbcfe8',
        accent: '#ffffff',
        scale: 1.48,
      },
    ],
    { primary: '#fbcfe8', secondary: '#fef9c3' }
  ),

  // 24. Moon (light): moon hare -> bounding long-eared moon hare -> celestial crescent moon hare
  Moon: buildSkills('light', 'ละอองจันทร์ฉาย', [
    {
      name: 'กระต่ายจันทร์กระโจนแสงเงิน',
      vfx: 'lunar_crescent',
      motion: 'lunge',
      sfx: 'chime',
      primary: '#fde047',
      secondary: '#e2e8f0',
      accent: '#bae6fd',
    },
    {
      name: 'คมเคียวแสงจันทร์กระต่ายสวรรค์',
      vfx: 'lunar_crescent',
      motion: 'slash',
      sfx: 'prism',
      primary: '#facc15',
      secondary: '#f8fafc',
      accent: '#93c5fd',
    },
    {
      name: 'วงแหวนจันทรคราสกระต่ายเทวะ',
      vfx: 'lunar_crescent',
      motion: 'cast',
      sfx: 'prism',
      primary: '#fef08a',
      secondary: '#e0f2fe',
      accent: '#c084fc',
      scale: 1.5,
    },
  ]),

  // 25. Obsidian (dark): obsidian pangolin -> lava armadillo -> colossal volcanic obsidian beast
  Obsidian: buildSkills('dark', 'สะเก็ดหินเงา', [
    {
      name: 'ลิ่นเกราะนิลสะบัดเกล็ดมืด',
      vfx: 'rock_quake',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#6b21a8',
      secondary: '#f43f5e',
      accent: '#1e1b4b',
    },
    {
      name: 'อาร์มาดิลโลลาวากลิ้งถล่ม',
      vfx: 'rock_quake',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#7e22ce',
      secondary: '#fb7185',
      accent: '#f97316',
    },
    {
      name: 'อสูรยักษ์ออบซิเดียนภูเขาไฟทมิฬ',
      vfx: 'rock_quake',
      motion: 'stomp',
      sfx: 'stomp',
      primary: '#581c87',
      secondary: '#f43f5e',
      accent: '#fbbf24',
      scale: 1.54,
    },
  ]),

  // 26. Opaline (light): opal snail -> broad-shelled opal snail -> faceted opal guardian
  Opaline: buildSkills(
    'light',
    'หยดแสงมุกสีรุ้ง',
    [
      {
        name: 'หอยทากโอปอลฟองมุกพาสเทล',
        vfx: 'bubble_stream',
        motion: 'cast',
        sfx: 'prism',
        primary: '#f9a8d4',
        secondary: '#a5f3fc',
        accent: '#fef08a',
      },
      {
        name: 'คลื่นเปลือกหอยแสงรุ้งโอปอล',
        vfx: 'prism_laser',
        motion: 'cast',
        sfx: 'prism',
        primary: '#c4b5fd',
        secondary: '#99f6e4',
        accent: '#fde68a',
      },
      {
        name: 'ปราการผลึกโอปอลลำแสงเจ็ดสี',
        vfx: 'prism_laser',
        motion: 'cast',
        sfx: 'prism',
        primary: '#f0abfc',
        secondary: '#67e8f9',
        accent: '#fef08a',
        scale: 1.48,
      },
    ],
    { primary: '#f5d0fe', secondary: '#a5f3fc' }
  ),

  // 27. Peachbud (nature): flower hamster -> blossom squirrel -> gliding blossom squirrel
  Peachbud: buildSkills(
    'nature',
    'หยดน้ำหวานลูกพีช',
    [
      {
        name: 'แฮมสเตอร์น้อยโปรยกลีบดอกท้อ',
        vfx: 'petal_storm',
        motion: 'lunge',
        sfx: 'chime',
        primary: '#fb7185',
        secondary: '#fbcfe8',
        accent: '#86efac',
      },
      {
        name: 'กระรอกดอกท้อเริงระบำกลีบชมพู',
        vfx: 'petal_storm',
        motion: 'lunge',
        sfx: 'wind',
        primary: '#f43f5e',
        secondary: '#fce7f3',
        accent: '#4ade80',
      },
      {
        name: 'พญากระรอกเหินเวหาพายุดอกท้อ',
        vfx: 'petal_storm',
        motion: 'swoop',
        sfx: 'wing',
        primary: '#fb7185',
        secondary: '#fdf2f8',
        accent: '#fde047',
        scale: 1.48,
      },
    ],
    { primary: '#fb7185', secondary: '#bbf7d0' }
  ),

  // 28. Petal (nature): sprout creature -> flower mantis -> flower monarch
  Petal: buildSkills(
    'nature',
    'ละอองดอกตูม',
    [
      {
        name: 'ภูตต้นอ่อนโปรยละอองเกสร',
        vfx: 'petal_storm',
        motion: 'lunge',
        sfx: 'chime',
        primary: '#ec4899',
        secondary: '#bbf7d0',
        accent: '#fef08a',
      },
      {
        name: 'เคียวกลีบบุปผาตั๊กแตนกล้วยไม้',
        vfx: 'scythe_cross',
        motion: 'slash',
        sfx: 'scythe',
        primary: '#db2777',
        secondary: '#fbcfe8',
        accent: '#4ade80',
      },
      {
        name: 'จักรพรรดินีบุปผาบานสะพรั่ง',
        vfx: 'petal_storm',
        motion: 'cast',
        sfx: 'chime',
        primary: '#ec4899',
        secondary: '#fde047',
        accent: '#86efac',
        scale: 1.5,
      },
    ],
    { primary: '#f472b6', secondary: '#bbf7d0' }
  ),

  // 29. Plumveil (dark): fuzzy plum caterpillar -> velvety plum moth -> veiled twilight moth
  Plumveil: buildSkills('dark', 'หยดหมอกสีพลัม', [
    {
      name: 'หนอนปุยม่วงพ่นละอองเงา',
      vfx: 'soul_bell',
      motion: 'lunge',
      sfx: 'wind',
      primary: '#9333ea',
      secondary: '#e9d5ff',
      accent: '#f472b6',
    },
    {
      name: 'ผีเสื้อกลางคืนโปรยผงดารามืด',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'wing',
      primary: '#a855f7',
      secondary: '#f5d0fe',
      accent: '#ec4899',
    },
    {
      name: 'ราชินีผีเสื้อม่านสนธยาอนธการ',
      vfx: 'mirage_ribbon',
      motion: 'swoop',
      sfx: 'chime',
      primary: '#7e22ce',
      secondary: '#f472b6',
      accent: '#fae8ff',
      scale: 1.48,
    },
  ]),

  // 30. Prism (light): crystal hatchling -> curled-tail prism lizard -> faceted prism dragon
  Prism: buildSkills(
    'light',
    'แสงสะท้อนคริสตัล',
    [
      {
        name: 'ลูกกิ้งก่าคริสตัลประกายรุ้ง',
        vfx: 'prism_laser',
        motion: 'lunge',
        sfx: 'prism',
        primary: '#67e8f9',
        secondary: '#f9a8d4',
        accent: '#fef08a',
      },
      {
        name: 'หางแส้กิ้งก่าปริซึมผ่าแสง',
        vfx: 'scythe_cross',
        motion: 'slash',
        sfx: 'prism',
        primary: '#38bdf8',
        secondary: '#fde047',
        accent: '#f472b6',
      },
      {
        name: 'มังกรปริซึมมหาลำแสงหักเหสวรรค์',
        vfx: 'prism_laser',
        motion: 'cast',
        sfx: 'prism',
        primary: '#fde047',
        secondary: '#67e8f9',
        accent: '#f472b6',
        scale: 1.52,
      },
    ],
    { primary: '#a5f3fc', secondary: '#fbcfe8' }
  ),

  // 31. Riptide (water): twitchy shrimp -> clawed lobster -> giant coral lobster
  Riptide: buildSkills(
    'water',
    'คลื่นน้ำซัดจิ๋ว',
    [
      {
        name: 'กุ้งน้อยดีดคลื่นฟองอัดอากาศ',
        vfx: 'pincer_snap',
        motion: 'lunge',
        sfx: 'bubble',
        primary: '#ef4444',
        secondary: '#67e8f9',
        accent: '#e0f2fe',
      },
      {
        name: 'ก้ามกุ้งมังกรหนีบอัดกระแสน้ำ',
        vfx: 'pincer_snap',
        motion: 'slash',
        sfx: 'claw',
        primary: '#dc2626',
        secondary: '#38bdf8',
        accent: '#bae6fd',
      },
      {
        name: 'พญากุ้งปะการังก้ามยักษ์ทลายสมุทร',
        vfx: 'pincer_snap',
        motion: 'stomp',
        sfx: 'wave',
        primary: '#e11d48',
        secondary: '#22d3ee',
        accent: '#f0f9ff',
        scale: 1.52,
      },
    ],
    { primary: '#fb7185', secondary: '#38bdf8' }
  ),

  // 32. Skull (dark): tiny bell ghost -> bone cage wraith -> twin-scythe bell wraith
  Skull: buildSkills(
    'dark',
    'ลูกไฟวิญญาณน้อย',
    [
      {
        name: 'ผีน้อยสั่นกระดิ่งวิญญาณ',
        vfx: 'soul_bell',
        motion: 'cast',
        sfx: 'chime',
        primary: '#a855f7',
        secondary: '#fef3c7',
        accent: '#e879f9',
      },
      {
        name: 'กรงกระดูกเพลิงวิญญาณอาถรรพ์',
        vfx: 'soul_bell',
        motion: 'cast',
        sfx: 'chime',
        primary: '#9333ea',
        secondary: '#e2e8f0',
        accent: '#f472b6',
      },
      {
        name: 'ยมทูตระฆังมรณะเคียวคู่สะบั้นวิญญาณ',
        vfx: 'scythe_cross',
        motion: 'slash',
        sfx: 'scythe',
        primary: '#a855f7',
        secondary: '#f472b6',
        accent: '#f8fafc',
        scale: 1.52,
      },
    ],
    { primary: '#e2e8f0', secondary: '#c084fc' }
  ),

  // 33. Snowbell (ice): frosty goat kid -> bellflower frost goat -> rearing ice-vine frost goat
  Snowbell: buildSkills('ice', 'เกล็ดน้ำค้างเย็น', [
    {
      name: 'ลูกแพะหิมะสั่นกระดิ่งน้ำแข็ง',
      vfx: 'soul_bell',
      motion: 'lunge',
      sfx: 'chime',
      primary: '#38bdf8',
      secondary: '#f0f9ff',
      accent: '#a5f3fc',
    },
    {
      name: 'เขาแพะระฆังเหมันต์พุ่งทะยาน',
      vfx: 'horn_charge',
      motion: 'lunge',
      sfx: 'frost',
      primary: '#0ea5e9',
      secondary: '#e0f2fe',
      accent: '#c7d2fe',
    },
    {
      name: 'พญาแพะเถาระฆังน้ำแข็งถล่ม',
      vfx: 'thorn_vines',
      motion: 'stomp',
      sfx: 'chime',
      primary: '#38bdf8',
      secondary: '#ffffff',
      accent: '#818cf8',
      scale: 1.48,
    },
  ]),

  // 34. Starberry (light): berry songbird -> long-legged starbird -> grand starberry peacock/display bird
  Starberry: buildSkills(
    'light',
    'หยดเบอร์รี่ส่องแสง',
    [
      {
        name: 'นกน้อยสตาร์เบอร์รี่ขับขานดาว',
        vfx: 'musical_wind',
        motion: 'lunge',
        sfx: 'chime',
        primary: '#fb7185',
        secondary: '#fde047',
        accent: '#fef9c3',
      },
      {
        name: 'ระบำขนนกดาราวิหคขายาว',
        vfx: 'wing_feathers',
        motion: 'lunge',
        sfx: 'wing',
        primary: '#f43f5e',
        secondary: '#facc15',
        accent: '#fbcfe8',
      },
      {
        name: 'พญานกยูงดาราแพนรัศมีพันดาว',
        vfx: 'wing_feathers',
        motion: 'cast',
        sfx: 'prism',
        primary: '#fde047',
        secondary: '#fb7185',
        accent: '#ffffff',
        scale: 1.5,
      },
    ],
    { primary: '#fb7185', secondary: '#fde047' }
  ),

  // 35. Sundial (light): small gear cobra -> clockwork sun cobra -> sun-crowned sundial cobra
  Sundial: buildSkills('light', 'ประกายแสงอรุณ', [
    {
      name: 'งูเห่าฟันเฟืองพ่นประกายทอง',
      vfx: 'clockwork_sun',
      motion: 'lunge',
      sfx: 'mech',
      primary: '#eab308',
      secondary: '#fef08a',
      accent: '#f59e0b',
    },
    {
      name: 'พังพานนาฬิกาอสรพิษสุริยะ',
      vfx: 'clockwork_sun',
      motion: 'lunge',
      sfx: 'mech',
      primary: '#f59e0b',
      secondary: '#fef9c3',
      accent: '#fde047',
    },
    {
      name: 'พญานาคราชกงล้อสุริยคติกาล',
      vfx: 'clockwork_sun',
      motion: 'cast',
      sfx: 'prism',
      primary: '#facc15',
      secondary: '#ffffff',
      accent: '#ea580c',
      scale: 1.52,
    },
  ]),

  // 36. Teacup (earth): tea otter -> leaf-boat otter -> grand tea bearer
  Teacup: buildSkills(
    'earth',
    'หยดน้ำชาหอมกรุ่น',
    [
      {
        name: 'นากน้อยสาดน้ำชาอุ่นหอม',
        vfx: 'tea_splash',
        motion: 'lunge',
        sfx: 'bubble',
        primary: '#d97706',
        secondary: '#bef264',
        accent: '#f8fafc',
      },
      {
        name: 'เรือนากใบชาโต้คลื่นน้ำทิพย์',
        vfx: 'tea_splash',
        motion: 'lunge',
        sfx: 'wave',
        primary: '#b45309',
        secondary: '#4ade80',
        accent: '#fef3c7',
      },
      {
        name: 'ปรมาจารย์ถ้วยชาสายหมอกสมุนไพร',
        vfx: 'tea_splash',
        motion: 'cast',
        sfx: 'steam',
        primary: '#f59e0b',
        secondary: '#86efac',
        accent: '#ffffff',
        scale: 1.48,
      },
    ],
    { primary: '#d97706', secondary: '#bbf7d0' }
  ),

  // 37. Tempest (thunder): storm chick -> storm eagle -> colossal thunderbird
  Tempest: buildSkills('thunder', 'ประจุสายฟ้าจิ๋ว', [
    {
      name: 'ลูกเจี๊ยบสายฟ้าดีดประจุไฟ',
      vfx: 'thunder_bolt',
      motion: 'lunge',
      sfx: 'thunder',
      primary: '#facc15',
      secondary: '#67e8f9',
      accent: '#fef9c3',
    },
    {
      name: 'เหยี่ยววายุสายฟ้าโฉบพิฆาต',
      vfx: 'wing_feathers',
      motion: 'swoop',
      sfx: 'thunder',
      primary: '#fde047',
      secondary: '#38bdf8',
      accent: '#ffffff',
    },
    {
      name: 'พญาวิหคสายฟ้ามหาพายุอัสนีบาต',
      vfx: 'thunder_bolt',
      motion: 'swoop',
      sfx: 'thunder',
      primary: '#facc15',
      secondary: '#22d3ee',
      accent: '#ffffff',
      scale: 1.54,
    },
  ]),

  // 38. Thunder (thunder): thunder calf -> charging thunder bull -> storm-antlered titan
  Thunder: buildSkills('thunder', 'ลูกบอลไฟฟ้าสถิต', [
    {
      name: 'ลูกวัวสายฟ้าดีดกีบประกายไฟ',
      vfx: 'horn_charge',
      motion: 'stomp',
      sfx: 'thunder',
      primary: '#facc15',
      secondary: '#fef08a',
      accent: '#38bdf8',
    },
    {
      name: 'กระทิงคลั่งเขาอัสนีพุ่งชน',
      vfx: 'horn_charge',
      motion: 'stomp',
      sfx: 'thunder',
      primary: '#eab308',
      secondary: '#38bdf8',
      accent: '#fef9c3',
    },
    {
      name: 'ราชันอสูรเขาสายฟ้าผ่าพิภพ',
      vfx: 'thunder_bolt',
      motion: 'stomp',
      sfx: 'thunder',
      primary: '#facc15',
      secondary: '#60a5fa',
      accent: '#ffffff',
      scale: 1.54,
    },
  ]),

  // 39. Venom (dark): baby orchid scorpion -> armored venom scorpion -> giant twin-tail scorpion
  Venom: buildSkills(
    'dark',
    'หยดเมือกพิษน้อย',
    [
      {
        name: 'แมงป่องกล้วยไม้น้อยสะบัดหางพิษ',
        vfx: 'venom_stinger',
        motion: 'lunge',
        sfx: 'venom',
        primary: '#a855f7',
        secondary: '#86efac',
        accent: '#f0abfc',
      },
      {
        name: 'เหล็กในแมงป่องเกราะหมอกพิษสังหาร',
        vfx: 'venom_stinger',
        motion: 'slash',
        sfx: 'venom',
        primary: '#9333ea',
        secondary: '#4ade80',
        accent: '#e879f9',
      },
      {
        name: 'พญาแมงป่องสองหางมหาพิษมรณะ',
        vfx: 'venom_stinger',
        motion: 'slash',
        sfx: 'venom',
        primary: '#7e22ce',
        secondary: '#22c55e',
        accent: '#f472b6',
        scale: 1.52,
      },
    ],
    { primary: '#a855f7', secondary: '#86efac' }
  ),

  // 40. Void (dark): gliding void creature -> crouched shadow predator -> eclipse beast with floating shards
  Void: buildSkills('dark', 'ฟองเงามิติมืด', [
    {
      name: 'ปีกร่อนเงามิติรัตติกาล',
      vfx: 'void_shards',
      motion: 'swoop',
      sfx: 'wing',
      primary: '#7e22ce',
      secondary: '#f472b6',
      accent: '#c084fc',
    },
    {
      name: 'กรงเล็บนักล่าทมิฬฉีกมิติ',
      vfx: 'claw_slash',
      motion: 'slash',
      sfx: 'claw',
      primary: '#6b21a8',
      secondary: '#ec4899',
      accent: '#d8b4fe',
    },
    {
      name: 'อสูรสุริยคราสศาสตราผลึกสูญญากาศ',
      vfx: 'void_shards',
      motion: 'cast',
      sfx: 'prism',
      primary: '#581c87',
      secondary: '#f472b6',
      accent: '#e879f9',
      scale: 1.54,
    },
  ]),
};

const DRAGON_BREATHS: Record<ElementType, [string, SkillVfxKind, SkillSfxKind]> = {
  fire: ['เพลิง', 'fire_breath', 'flame'],
  water: ['วารี', 'tidal_serpent', 'wave'],
  nature: ['เถาวัลย์', 'thorn_vines', 'wing'],
  thunder: ['อัสนี', 'thunder_bolt', 'thunder'],
  ice: ['เหมันต์', 'prism_laser', 'frost'],
  earth: ['ศิลา', 'rock_quake', 'stomp'],
  wind: ['วายุ', 'wing_feathers', 'wind'],
  light: ['สุริยะ', 'prism_laser', 'prism'],
  dark: ['รัตติกาล', 'void_shards', 'prism'],
};

for (const [id, dragon] of Object.entries(dragons)) {
  const element = dragon.element as ElementType;
  const [power, vfx, sfx] = DRAGON_BREATHS[element];
  const [primary, , secondary] = dragon.colors;
  const palette = { primary, secondary, accent: '#fff5dc' };
  const breath = { ...palette, vfx, sfx, motion: 'cast' as const };
  const firstStrike: Omit<MonsterStageSkill, 'tier'> = dragon.body === 'drake'
    ? { ...palette, name: `เขามังกร${power}`, vfx: 'horn_charge', sfx: 'stomp', motion: 'stomp' }
    : dragon.body === 'serpent'
      ? { ...palette, name: `เขี้ยวมังกร${power}`, vfx: 'fang_bite', sfx: 'bite', motion: 'lunge' }
      : { ...palette, name: `สะบัดปีก${power}`, vfx: 'wing_feathers', sfx: 'wing', motion: 'cast' };
  MONSTER_SKILLS[id] = buildSkills(element, `ลูกแก้ว${power}`, [
    firstStrike,
    { ...breath, name: `ลมหายใจมังกร${power}` },
    { ...breath, name: `มหาพลัง${power}แห่ง${dragon.name}`, scale: 1.56 },
  ], palette);
}

export function getMonsterSkill(
  monsterId: string | null | undefined,
  form: number,
  fallbackElement: ElementType = 'fire'
): MonsterStageSkill {
  const clamped = Math.max(0, Math.min(3, Math.floor(form)));
  const entry = monsterId ? MONSTER_SKILLS[monsterId] : undefined;
  if (entry) return entry[clamped];

  const meta = ELEMENT_META[fallbackElement];
  return {
    name: meta.skillName,
    vfx: 'jelly_orb',
    motion: 'lunge',
    sfx: 'jelly',
    tier: (clamped + 1) as 1 | 2 | 3 | 4,
    primary: meta.primary,
    secondary: meta.secondary,
    scale: 1,
  };
}
