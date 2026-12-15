import type { SkillVfxKind } from '../../../shared/skills';
import type { SkillRenderer } from './types';
import {
  renderClawSlash,
  renderFireBreath,
  renderJellyOrb,
  renderThunderBolt,
  renderTidalSerpent,
} from './batch1Core';
import {
  renderFangBite,
  renderHornCharge,
  renderPincerSnap,
  renderScytheCross,
  renderWingFeathers,
} from './batch2Physical';
import {
  renderBubbleStream,
  renderHoneyHex,
  renderPetalStorm,
  renderTeaSplash,
  renderThornVines,
} from './batch3NatureWater';
import {
  renderCyberBlades,
  renderRockQuake,
  renderSteamCannon,
  renderWaferQuake,
  renderMagmaEruption,
} from './batch4EarthMech';
import {
  renderClockworkSun,
  renderCosmicOrbit,
  renderLunarCrescent,
  renderMirageRibbon,
  renderPrismLaser,
} from './batch5CosmicLight';
import {
  renderMusicalWind,
  renderSoulBell,
  renderVenomStinger,
  renderVoidShards,
} from './batch6WindDark';

export const SKILL_RENDERERS: Record<SkillVfxKind, SkillRenderer> = {
  jelly_orb: renderJellyOrb,
  fire_breath: renderFireBreath,
  tidal_serpent: renderTidalSerpent,
  thunder_bolt: renderThunderBolt,
  claw_slash: renderClawSlash,
  scythe_cross: renderScytheCross,
  fang_bite: renderFangBite,
  horn_charge: renderHornCharge,
  pincer_snap: renderPincerSnap,
  wing_feathers: renderWingFeathers,
  bubble_stream: renderBubbleStream,
  thorn_vines: renderThornVines,
  petal_storm: renderPetalStorm,
  tea_splash: renderTeaSplash,
  honey_hex: renderHoneyHex,
  rock_quake: renderRockQuake,
  magma_eruption: renderMagmaEruption,
  wafer_quake: renderWaferQuake,
  steam_cannon: renderSteamCannon,
  cyber_blades: renderCyberBlades,
  lunar_crescent: renderLunarCrescent,
  cosmic_orbit: renderCosmicOrbit,
  prism_laser: renderPrismLaser,
  clockwork_sun: renderClockworkSun,
  mirage_ribbon: renderMirageRibbon,
  musical_wind: renderMusicalWind,
  venom_stinger: renderVenomStinger,
  soul_bell: renderSoulBell,
  void_shards: renderVoidShards,
};
