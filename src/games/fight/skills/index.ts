import { DRAGON_SKILLS } from '../dragonFighters';
import { ROBOT_SKILLS } from '../robotFighters';
import { KITTEN_SKILLS } from '../kittenFighters';
import { GROUP1 } from './group1';
import { GROUP2 } from './group2';
import { GROUP3 } from './group3';
import type { FighterId } from '../fightConfig';
import type { SkillEntry } from './types';

export const SKILLS: Record<FighterId, SkillEntry> = { ...GROUP1, ...GROUP2, ...GROUP3, ...DRAGON_SKILLS, ...ROBOT_SKILLS, ...KITTEN_SKILLS };
