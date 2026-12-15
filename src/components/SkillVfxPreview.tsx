import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ELEMENT_META, type ElementType } from '../../shared/config';
import { MONSTER_ELEMENTS } from '../../shared/monsters';
import { MONSTER_SKILLS, type MonsterStageSkill, type SkillVfxKind } from '../../shared/skills';
import { drawElementalSkill, type SkillEffect } from '../engine/monsterEngine';
import { SKILL_IMPACT_DURATION, SKILL_WINDUP } from '../engine/skillPresentation';

const W = 900;
const H_SINGLE = 440;
const H_FILMSTRIP = 320;

const CASTER_X = 220;
const CASTER_Y = 260;
const TARGET_X = 680;
const TARGET_Y = 260;

const STARTED_AT = 10;
const DURATION = 0.65;
const T_MIN = -SKILL_WINDUP; // -0.20
const T_MAX = 1.45;
const IMPACT_END = DURATION + SKILL_IMPACT_DURATION; // 1.03

const TIER_SCALES: Record<1 | 2 | 3 | 4, number> = {
  1: 0.85,
  2: 1.0,
  3: 1.2,
  4: 1.42,
};

type VfxGroup = 'Melee & Beast' | 'Elemental & Nature' | 'Arcane & Cosmic' | 'Tech & Spirit';

interface VfxCatalogItem {
  vfx: SkillVfxKind;
  group: VfxGroup;
  monsterId: string;
  element: ElementType;
  skill: MonsterStageSkill;
}

const VFX_META: Array<{ vfx: SkillVfxKind; group: VfxGroup }> = [
  { vfx: 'jelly_orb', group: 'Elemental & Nature' },
  { vfx: 'claw_slash', group: 'Melee & Beast' },
  { vfx: 'scythe_cross', group: 'Melee & Beast' },
  { vfx: 'fang_bite', group: 'Melee & Beast' },
  { vfx: 'horn_charge', group: 'Melee & Beast' },
  { vfx: 'pincer_snap', group: 'Melee & Beast' },
  { vfx: 'venom_stinger', group: 'Melee & Beast' },
  { vfx: 'wing_feathers', group: 'Elemental & Nature' },
  { vfx: 'bubble_stream', group: 'Elemental & Nature' },
  { vfx: 'tidal_serpent', group: 'Elemental & Nature' },
  { vfx: 'fire_breath', group: 'Elemental & Nature' },
  { vfx: 'thorn_vines', group: 'Elemental & Nature' },
  { vfx: 'petal_storm', group: 'Elemental & Nature' },
  { vfx: 'wafer_quake', group: 'Elemental & Nature' },
  { vfx: 'rock_quake', group: 'Elemental & Nature' },
  { vfx: 'magma_eruption', group: 'Elemental & Nature' },
  { vfx: 'tea_splash', group: 'Elemental & Nature' },
  { vfx: 'honey_hex', group: 'Elemental & Nature' },
  { vfx: 'musical_wind', group: 'Arcane & Cosmic' },
  { vfx: 'mirage_ribbon', group: 'Arcane & Cosmic' },
  { vfx: 'lunar_crescent', group: 'Arcane & Cosmic' },
  { vfx: 'cosmic_orbit', group: 'Arcane & Cosmic' },
  { vfx: 'prism_laser', group: 'Arcane & Cosmic' },
  { vfx: 'void_shards', group: 'Arcane & Cosmic' },
  { vfx: 'steam_cannon', group: 'Tech & Spirit' },
  { vfx: 'clockwork_sun', group: 'Tech & Spirit' },
  { vfx: 'cyber_blades', group: 'Tech & Spirit' },
  { vfx: 'thunder_bolt', group: 'Tech & Spirit' },
  { vfx: 'soul_bell', group: 'Tech & Spirit' },
];

const VALID_VFX = new Set<SkillVfxKind>(VFX_META.map((item) => item.vfx));

function buildVfxCatalog(): VfxCatalogItem[] {
  const entries = Object.entries(MONSTER_SKILLS);
  return VFX_META.map(({ vfx, group }) => {
    for (const [monsterId, stages] of entries) {
      const found = stages.find((s) => s.vfx === vfx);
      if (found) {
        return {
          vfx,
          group,
          monsterId,
          element: MONSTER_ELEMENTS[monsterId] ?? 'fire',
          skill: found,
        };
      }
    }
    const meta = ELEMENT_META.fire;
    return {
      vfx,
      group,
      monsterId: 'Fire',
      element: 'fire',
      skill: {
        name: vfx,
        vfx,
        motion: 'cast',
        sfx: 'flame',
        tier: 2,
        primary: meta.primary,
        secondary: meta.secondary,
        accent: '#fff8ed',
        scale: 1,
      },
    };
  });
}

const VFX_CATALOG = buildVfxCatalog();
const VFX_BY_KIND = new Map<SkillVfxKind, VfxCatalogItem>(
  VFX_CATALOG.map((item) => [item.vfx, item])
);

export type PreviewMode = 'single' | 'filmstrip';
export type SkillTier = 1 | 2 | 3 | 4;

export interface SkillVfxPreviewStateUpdate {
  vfx?: SkillVfxKind;
  tier?: number;
  t?: number;
  mode?: PreviewMode;
  playing?: boolean;
  slowMo?: boolean;
}

declare global {
  interface Window {
    __vfxPreview?: {
      setState: (opts: SkillVfxPreviewStateUpdate) => void;
      getState: () => {
        vfx: SkillVfxKind;
        tier: SkillTier;
        t: number;
        mode: PreviewMode;
        playing: boolean;
        slowMo: boolean;
      };
    };
  }
}

function clampTier(raw: number | undefined, fallback: SkillTier): SkillTier {
  if (raw === undefined || !Number.isFinite(raw)) return fallback;
  const rounded = Math.max(1, Math.min(4, Math.round(raw)));
  return rounded as SkillTier;
}

function clampTime(raw: number | undefined, fallback: number): number {
  if (raw === undefined || !Number.isFinite(raw)) return fallback;
  return Math.max(T_MIN, Math.min(T_MAX, raw));
}

function parseInitialState() {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const rawVfx = params.get('vfx') as SkillVfxKind | null;
  const vfx: SkillVfxKind = rawVfx && VALID_VFX.has(rawVfx) ? rawVfx : 'jelly_orb';
  const catalogItem = VFX_BY_KIND.get(vfx)!;

  const rawTier = params.get('tier');
  const tier = clampTier(rawTier !== null ? Number(rawTier) : undefined, catalogItem.skill.tier);

  const rawMode = params.get('mode');
  const mode: PreviewMode = rawMode === 'filmstrip' ? 'filmstrip' : 'single';

  const rawT = params.get('t');
  const hasExplicitT = rawT !== null && rawT.trim() !== '' && Number.isFinite(Number(rawT));
  const t = hasExplicitT ? clampTime(Number(rawT), 0.34) : 0.34;
  const playing = !hasExplicitT && mode !== 'filmstrip';

  return { vfx, tier, t, mode, playing };
}

function phaseLabel(t: number): { label: string; color: string } {
  if (t < 0) return { label: 'CHARGE', color: '#38bdf8' };
  if (t < DURATION) return { label: 'FLIGHT', color: '#facc15' };
  if (t < IMPACT_END) return { label: 'IMPACT', color: '#f472b6' };
  return { label: 'COOLDOWN', color: '#94a3b8' };
}

function drawAnchorMarkers(ctx: CanvasRenderingContext2D) {
  // Subtle trajectory guide
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(CASTER_X, CASTER_Y);
  ctx.lineTo(TARGET_X, TARGET_Y);
  ctx.stroke();
  ctx.restore();

  // Caster marker at (220, 260)
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(CASTER_X, 344, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(CASTER_X, CASTER_Y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(CASTER_X - 10, CASTER_Y);
  ctx.lineTo(CASTER_X + 10, CASTER_Y);
  ctx.moveTo(CASTER_X, CASTER_Y - 10);
  ctx.lineTo(CASTER_X, CASTER_Y + 10);
  ctx.stroke();

  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CASTER (220, 260)', CASTER_X, 372);
  ctx.restore();

  // Target reticle at (680, 260)
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(TARGET_X, 344, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(TARGET_X, TARGET_Y, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.beginPath();
  ctx.arc(TARGET_X, TARGET_Y, 16, 0, Math.PI * 2);
  ctx.stroke();

  for (const [dx, dy] of [
    [-42, 0],
    [42, 0],
    [0, -42],
    [0, 42],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(TARGET_X + dx * 0.55, TARGET_Y + dy * 0.55);
    ctx.lineTo(TARGET_X + dx, TARGET_Y + dy);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
  ctx.beginPath();
  ctx.arc(TARGET_X, TARGET_Y, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(251, 207, 232, 0.78)';
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET (680, 260)', TARGET_X, 372);
  ctx.restore();
}

function drawArenaScene(
  ctx: CanvasRenderingContext2D,
  effect: SkillEffect,
  t: number
) {
  const H = H_SINGLE;

  // Exact BattleArenaCanvas backdrop gradient
  const backdrop = ctx.createLinearGradient(0, 0, 0, H);
  backdrop.addColorStop(0, '#19152a');
  backdrop.addColorStop(0.58, '#49324a');
  backdrop.addColorStop(1, '#181528');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(0, 0, W, H);

  // Arena spotlight beams
  ctx.save();
  ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
  ctx.beginPath();
  ctx.moveTo(W * 0.15, 0);
  ctx.lineTo(W * 0.42, H * 0.85);
  ctx.lineTo(W * 0.05, H * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W * 0.85, 0);
  ctx.lineTo(W * 0.95, H * 0.85);
  ctx.lineTo(W * 0.58, H * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Arena Battle Floor ellipse
  const floorGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
  floorGrad.addColorStop(0, '#334155');
  floorGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.84, W * 0.48, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.82, 110, 26, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawAnchorMarkers(ctx);

  drawElementalSkill(ctx, effect, STARTED_AT + t);
}

const FILMSTRIP_PANELS: ReadonlyArray<{
  label: string;
  t: number;
  focusX: number;
  focusY: number;
  zoom: number;
}> = [
  { label: 'CHARGE', t: -0.08, focusX: CASTER_X, focusY: 255, zoom: 0.58 },
  { label: 'MID-FLIGHT', t: 0.34, focusX: 430, focusY: 255, zoom: 0.5 },
  { label: 'IMPACT', t: 0.78, focusX: TARGET_X, focusY: 255, zoom: 0.54 },
];

function drawFilmstrip(
  ctx: CanvasRenderingContext2D,
  effect: SkillEffect,
  vfx: SkillVfxKind,
  tier: SkillTier
) {
  const panelW = W / 3;
  const panelH = H_FILMSTRIP;

  ctx.fillStyle = '#120f20';
  ctx.fillRect(0, 0, W, panelH);

  FILMSTRIP_PANELS.forEach((panel, idx) => {
    const x0 = idx * panelW;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, 0, panelW, panelH);
    ctx.clip();

    ctx.save();
    ctx.translate(x0 + panelW / 2, panelH * 0.54);
    ctx.scale(panel.zoom, panel.zoom);
    ctx.translate(-panel.focusX, -panel.focusY);
    drawArenaScene(ctx, effect, panel.t);
    ctx.restore();

    // Header bar per panel
    ctx.fillStyle = 'rgba(10, 12, 26, 0.78)';
    ctx.fillRect(x0, 0, panelW, 30);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${panel.label} (t=${panel.t.toFixed(2)}s)`, x0 + 10, 19);

    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText(`${vfx} • Tier ${tier}`, x0 + panelW - 10, 19);

    if (idx > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, panelH);
      ctx.stroke();
    }
    ctx.restore();
  });
}

export const SkillVfxPreview: React.FC = () => {
  const initial = useMemo(() => parseInitialState(), []);
  const [vfx, setVfx] = useState<SkillVfxKind>(initial.vfx);
  const [tier, setTier] = useState<SkillTier>(initial.tier);
  const [t, setT] = useState<number>(initial.t);
  const [mode, setMode] = useState<PreviewMode>(initial.mode);
  const [playing, setPlaying] = useState<boolean>(initial.playing);
  const [slowMo, setSlowMo] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tRef = useRef<number>(t);
  tRef.current = t;

  const catalogItem = useMemo(() => VFX_BY_KIND.get(vfx) ?? VFX_CATALOG[0], [vfx]);

  const activeSkill: MonsterStageSkill = useMemo(
    () => ({
      ...catalogItem.skill,
      tier,
      scale: TIER_SCALES[tier],
    }),
    [catalogItem, tier]
  );

  const effect: SkillEffect = useMemo(
    () => ({
      element: catalogItem.element,
      skill: activeSkill,
      startX: CASTER_X,
      startY: CASTER_Y,
      targetX: TARGET_X,
      targetY: TARGET_Y,
      startedAt: STARTED_AT,
      duration: DURATION,
    }),
    [catalogItem.element, activeSkill]
  );

  const renderCanvas = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const targetH = mode === 'filmstrip' ? H_FILMSTRIP : H_SINGLE;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = W * dpr;
      const targetPxH = targetH * dpr;
      if (canvas.width !== targetW || canvas.height !== targetPxH) {
        canvas.width = targetW;
        canvas.height = targetPxH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mode === 'filmstrip') {
        drawFilmstrip(ctx, effect, vfx, tier);
      } else {
        drawArenaScene(ctx, effect, timeSec);
        // Subtle HUD stamp inside canvas corner
        ctx.save();
        ctx.fillStyle = 'rgba(10, 12, 26, 0.72)';
        ctx.fillRect(12, 12, 280, 26);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${vfx} • Tier ${tier} • t=${timeSec.toFixed(2)}s`, 20, 29);
        ctx.restore();
      }

      canvas.dataset.vfx = vfx;
      canvas.dataset.tier = String(tier);
      canvas.dataset.t = timeSec.toFixed(3);
      canvas.dataset.mode = mode;
      canvas.dataset.playing = String(playing);
    },
    [effect, mode, playing, tier, vfx]
  );

  // Render immediately whenever deterministic state changes
  useEffect(() => {
    renderCanvas(t);
  }, [renderCanvas, t]);

  // Playback loop (only in single mode when playing)
  useEffect(() => {
    if (!playing || mode === 'filmstrip') return;
    let raf = 0;
    let last = performance.now() / 1000;

    const tick = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - last));
      last = now;
      const speed = slowMo ? 0.35 : 1;
      let next = tRef.current + dt * speed;
      if (next > T_MAX) {
        next = T_MIN;
      }
      tRef.current = next;
      setT(next);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, slowMo, mode]);

  // Expose window.__vfxPreview API for automated Playwright visual verification
  useEffect(() => {
    window.__vfxPreview = {
      setState: (opts) => {
        if (opts.vfx && VALID_VFX.has(opts.vfx)) {
          setVfx(opts.vfx);
        }
        if (opts.tier !== undefined) {
          setTier((prev) => clampTier(opts.tier, prev));
        }
        if (opts.mode === 'single' || opts.mode === 'filmstrip') {
          setMode(opts.mode);
        }
        if (opts.slowMo !== undefined) {
          setSlowMo(Boolean(opts.slowMo));
        }
        if (opts.t !== undefined && Number.isFinite(opts.t)) {
          const nextT = clampTime(opts.t, tRef.current);
          tRef.current = nextT;
          setT(nextT);
          setPlaying(opts.playing ?? false);
        } else if (opts.playing !== undefined) {
          setPlaying(Boolean(opts.playing));
        }
      },
      getState: () => ({
        vfx,
        tier,
        t: tRef.current,
        mode,
        playing,
        slowMo,
      }),
    };
    return () => {
      delete window.__vfxPreview;
    };
  }, [mode, playing, slowMo, tier, vfx]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return VFX_CATALOG;
    return VFX_CATALOG.filter(
      (item) =>
        item.vfx.toLowerCase().includes(q) ||
        item.monsterId.toLowerCase().includes(q) ||
        item.element.toLowerCase().includes(q) ||
        item.skill.name.toLowerCase().includes(q)
    );
  }, [search]);

  const groupedCatalog = useMemo(() => {
    const groups: Record<VfxGroup, VfxCatalogItem[]> = {
      'Melee & Beast': [],
      'Elemental & Nature': [],
      'Arcane & Cosmic': [],
      'Tech & Spirit': [],
    };
    for (const item of filteredCatalog) {
      groups[item.group].push(item);
    }
    return groups;
  }, [filteredCatalog]);

  const phase = phaseLabel(t);
  const canvasHeight = mode === 'filmstrip' ? H_FILMSTRIP : H_SINGLE;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b0e1a',
        color: '#e2e8f0',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        padding: '16px 20px 32px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
              Skill VFX Preview Sandbox{' '}
              <span style={{ fontSize: 12, fontWeight: 600, color: '#38bdf8' }}>DEV ONLY</span>
            </div>
            <div style={{ fontSize: 13, color: '#94a3b8' }}>
              {vfx} • Tier {tier} • {catalogItem.monsterId} ({catalogItem.element}) —{' '}
              <span style={{ color: '#e2e8f0' }}>{activeSkill.name}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'inline-block',
                width: 14,
                height: 14,
                borderRadius: 4,
                background: activeSkill.primary,
                border: '1px solid rgba(255,255,255,0.4)',
              }}
              title={`Primary: ${activeSkill.primary}`}
            />
            <span
              style={{
                display: 'inline-block',
                width: 14,
                height: 14,
                borderRadius: 4,
                background: activeSkill.secondary,
                border: '1px solid rgba(255,255,255,0.4)',
              }}
              title={`Secondary: ${activeSkill.secondary}`}
            />
            <span
              style={{
                display: 'inline-block',
                width: 14,
                height: 14,
                borderRadius: 4,
                background: activeSkill.accent ?? '#fff8ed',
                border: '1px solid rgba(255,255,255,0.4)',
              }}
              title={`Accent: ${activeSkill.accent ?? '#fff8ed'}`}
            />
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'filmstrip' ? 'single' : 'filmstrip'))}
              style={{
                marginLeft: 8,
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.2)',
                background: mode === 'filmstrip' ? '#7c3aed' : '#1e293b',
                color: '#f8fafc',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {mode === 'filmstrip' ? '3-Phase Filmstrip: ON' : '3-Phase Filmstrip'}
            </button>
          </div>
        </header>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            background: '#050814',
            borderRadius: 12,
            border: '1px solid rgba(148, 163, 184, 0.2)',
            padding: 8,
            marginBottom: 14,
          }}
        >
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              maxWidth: W,
              aspectRatio: `${W} / ${canvasHeight}`,
              borderRadius: 8,
              display: 'block',
            }}
          />
        </div>

        {/* Playback & Tier Controls */}
        <section
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 12,
            background: '#13192b',
            border: '1px solid rgba(148, 163, 184, 0.18)',
            borderRadius: 10,
            padding: '10px 14px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#94a3b8', marginRight: 4 }}>Tier</span>
            {([1, 2, 3, 4] as const).map((tierVal) => (
              <button
                key={tierVal}
                type="button"
                onClick={() => setTier(tierVal)}
                style={{
                  width: 32,
                  height: 30,
                  borderRadius: 6,
                  border:
                    tier === tierVal
                      ? '1px solid #facc15'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                  background: tier === tierVal ? '#eab308' : '#1e293b',
                  color: tier === tierVal ? '#0f172a' : '#e2e8f0',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {tierVal}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              disabled={mode === 'filmstrip'}
              onClick={() => {
                if (mode === 'filmstrip') return;
                setPlaying((p) => !p);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                border: '1px solid rgba(148, 163, 184, 0.25)',
                background: playing && mode === 'single' ? '#0284c7' : '#1e293b',
                color: '#f8fafc',
                fontWeight: 600,
                fontSize: 13,
                cursor: mode === 'filmstrip' ? 'not-allowed' : 'pointer',
                opacity: mode === 'filmstrip' ? 0.5 : 1,
              }}
            >
              {playing ? 'Pause' : 'Play Loop'}
            </button>

            <button
              type="button"
              onClick={() => setSlowMo((s) => !s)}
              style={{
                padding: '6px 10px',
                borderRadius: 6,
                border: slowMo ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                background: slowMo ? '#0369a1' : '#1e293b',
                color: '#f8fafc',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Slow-Mo 0.35x
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 280px' }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: phase.color,
                minWidth: 68,
                fontFamily: 'ui-monospace, monospace',
              }}
            >
              {phase.label}
            </span>
            <input
              type="range"
              min={T_MIN}
              max={T_MAX}
              step={0.01}
              value={t}
              onChange={(e) => {
                setPlaying(false);
                setMode('single');
                setT(Number(e.target.value));
              }}
              style={{ flex: 1, cursor: 'pointer' }}
            />
            <span
              style={{
                fontSize: 12,
                fontFamily: 'ui-monospace, monospace',
                minWidth: 64,
                textAlign: 'right',
              }}
            >
              t={t.toFixed(2)}s
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {[
              { label: 'Charge', val: -0.08 },
              { label: 'Flight', val: 0.34 },
              { label: 'Impact', val: 0.78 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMode('single');
                  setPlaying(false);
                  setT(preset.val);
                }}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  background: '#1e293b',
                  color: '#cbd5e1',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Skill Selector: Dropdown + Searchable Grouped Grid */}
        <section
          style={{
            background: '#13192b',
            border: '1px solid rgba(148, 163, 184, 0.18)',
            borderRadius: 10,
            padding: '12px 14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label htmlFor="vfx-select" style={{ fontSize: 13, fontWeight: 600 }}>
                Skill VFX (28):
              </label>
              <select
                id="vfx-select"
                value={vfx}
                onChange={(e) => setVfx(e.target.value as SkillVfxKind)}
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  borderRadius: 6,
                  padding: '6px 10px',
                  fontSize: 13,
                }}
              >
                {VFX_CATALOG.map((item) => (
                  <option key={item.vfx} value={item.vfx}>
                    {item.vfx} ({item.monsterId} • {item.element})
                  </option>
                ))}
              </select>
            </div>

            <input
              type="search"
              placeholder="Filter vfx, monster, element..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                background: '#0f172a',
                color: '#f8fafc',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 13,
                minWidth: 230,
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 12,
            }}
          >
            {(Object.keys(groupedCatalog) as VfxGroup[]).map((groupName) => {
              const items = groupedCatalog[groupName];
              if (items.length === 0) return null;
              return (
                <div
                  key={groupName}
                  style={{
                    background: '#0f1524',
                    borderRadius: 8,
                    padding: 10,
                    border: '1px solid rgba(148, 163, 184, 0.12)',
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: '#94a3b8',
                      marginBottom: 8,
                    }}
                  >
                    {groupName} ({items.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {items.map((item) => {
                      const selected = item.vfx === vfx;
                      return (
                        <button
                          key={item.vfx}
                          type="button"
                          onClick={() => setVfx(item.vfx)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            width: '100%',
                            padding: '5px 8px',
                            borderRadius: 6,
                            border: selected
                              ? `1px solid ${item.skill.primary}`
                              : '1px solid transparent',
                            background: selected ? 'rgba(56, 189, 248, 0.16)' : 'transparent',
                            color: selected ? '#f8fafc' : '#cbd5e1',
                            fontSize: 12,
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              fontFamily: 'ui-monospace, monospace',
                            }}
                          >
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 99,
                                background: `linear-gradient(135deg, ${item.skill.primary}, ${item.skill.secondary})`,
                                flexShrink: 0,
                              }}
                            />
                            {item.vfx}
                          </span>
                          <span style={{ fontSize: 11, color: '#64748b' }}>
                            {item.monsterId}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
