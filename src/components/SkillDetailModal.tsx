import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Zap, Play, Pause } from 'lucide-react';
import { getMonster } from '../../shared/monsters';
import type { MonsterStageSkill, SkillVfxKind } from '../../shared/skills';
import {
  drawElementalSkill,
  BATTLE_SKILL_VISUAL_SCALE,
  type SkillEffect,
} from '../engine/monsterEngine';

const W = 480;
const H = 240;
const CASTER_X = W * 0.28;
const CASTER_Y = H * 0.62;
const TARGET_X = W * 0.72;
const TARGET_Y = H * 0.62;
const STARTED_AT = 10;
const DURATION = 0.65;
const T_MIN = -0.2;
const T_MAX = 1.45;

interface SkillDetailModalProps {
  monsterId: string;
  open: boolean;
  onClose: () => void;
}

export const SkillDetailModal: React.FC<SkillDetailModalProps> = ({
  monsterId,
  open,
  onClose,
}) => {
  const [form, setForm] = useState<0 | 1 | 2 | 3>(0);
  const [t, setT] = useState(0.34);
  const [playing, setPlaying] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tRef = useRef<number>(t);
  const rafRef = useRef<number>(0);
  tRef.current = t;

  const mon = getMonster(monsterId);
  const skill: MonsterStageSkill = mon.skills[form];

  const effect: SkillEffect = useMemo(
    () => ({
      element: mon.element,
      skill,
      startX: CASTER_X,
      startY: CASTER_Y,
      targetX: TARGET_X,
      targetY: TARGET_Y,
      startedAt: STARTED_AT,
      duration: DURATION,
      fireballRadius: mon.profiles[form].fireballRadius,
      visualScale: BATTLE_SKILL_VISUAL_SCALE,
    }),
    [monsterId, form, skill]
  );

  // ---------- Canvas render loop (no React setState per frame -> no jank) ----------
  const drawFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const targetW = W * dpr;
      const targetPxH = H * dpr;
      if (canvas.width !== targetW || canvas.height !== targetPxH) {
        canvas.width = targetW;
        canvas.height = targetPxH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Backdrop (same as battle arena)
      const backdrop = ctx.createLinearGradient(0, 0, 0, H);
      backdrop.addColorStop(0, '#19152a');
      backdrop.addColorStop(0.58, '#49324a');
      backdrop.addColorStop(1, '#181528');
      ctx.fillStyle = backdrop;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.fillRect(0, 0, W, H);

      // Spotlight beams
      const now = performance.now() / 1000;
      ctx.save();
      const beamAlpha = 0.08 + 0.03 * Math.sin(now * 2.4);
      ctx.fillStyle = `rgba(250, 204, 21, ${beamAlpha})`;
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

      // Floor ellipse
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

      // Caster & target markers
      ctx.save();
      ctx.fillStyle = 'rgba(5, 8, 22, 0.38)';
      ctx.beginPath();
      ctx.ellipse(CASTER_X, 244, 40, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CASTER_X, CASTER_Y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(CASTER_X - 8, CASTER_Y);
      ctx.lineTo(CASTER_X + 8, CASTER_Y);
      ctx.moveTo(CASTER_X, CASTER_Y - 8);
      ctx.lineTo(CASTER_X, CASTER_Y + 8);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(TARGET_X, 244, 40, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(TARGET_X, TARGET_Y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.beginPath();
      ctx.arc(TARGET_X, TARGET_Y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      drawElementalSkill(ctx, effect, STARTED_AT + timeSec);

      // Skill overlay label
      ctx.save();
      ctx.fillStyle = 'rgba(10, 12, 26, 0.82)';
      ctx.fillRect(12, 12, 270, 30);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${skill.vfx.toUpperCase()} • Tier ${skill.tier}`, 20, 30);
      ctx.restore();
    },
    [effect, skill.vfx, skill.tier]
  );

  // Initial draw when modal opens or form/tier changes
  useEffect(() => {
    if (!open) return;
    drawFrame(t);
  }, [drawFrame, t, open]);

  // Playback loop — updates tRef only, draws canvas directly (no React re-render per frame)
  useEffect(() => {
    if (!playing || !open) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    let last = performance.now() / 1000;
    const tick = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - last));
      last = now;
      const speed = slowMo ? 0.35 : 1;
      let next = tRef.current + dt * speed;
      if (next > T_MAX) next = T_MIN;
      tRef.current = next;
      drawFrame(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, slowMo, open, drawFrame]);

  const closeHandler = (e: Event) => {
    if ((e as KeyboardEvent).key === 'Escape') onClose();
  };
  useEffect(() => {
    if (open) window.addEventListener('keydown', closeHandler);
    return () => window.removeEventListener('keydown', closeHandler);
  }, [open]);

  const ELEMENT_LABELS: Record<string, string> = {
    fire: 'ไฟ', water: 'น้ำ', nature: 'ธรรมชาติ', thunder: 'ฟ้าผ่า',
    ice: 'น้ำแข็ง', earth: 'ดิน', wind: 'ลม', light: 'แสง', dark: 'มืด',
  };

  const VFX_LABELS: Record<SkillVfxKind, string> = {
    jelly_orb: 'หยดธาตุเด้งดึ๋ง',
    claw_slash: 'กรงเล็บผ่าสะท้าน',
    scythe_cross: 'เคียวคู่กางกราด',
    fang_bite: 'เขี้ยวฉกสยอง',
    horn_charge: 'เขาพุ่งชนถล่ม',
    pincer_snap: 'ก้ามหนีบอัดแรง',
    venom_stinger: 'เข็มพิษจิ้นจ้าน',
    wing_feathers: 'ขนนกพัดผา',
    bubble_stream: 'สายฟองลอยละลิ่ว',
    tidal_serpent: 'คลื่นมังกรถล่มทลาย',
    fire_breath: 'ลมเพลิงพัดผา',
    thorn_vines: 'เถาหนามพรางพราย',
    petal_storm: 'พายุกลีบดอกไม้',
    wafer_quake: 'โลกสะเทือนเวเฟอร์',
    rock_quake: 'แผ่นดินไหวศิลาถล่ม',
    tea_splash: 'คลื่นชาสะท้านใจ',
    honey_hex: 'รวงผึ้งทองคำ',
    musical_wind: 'สายลมขับขานดนตรี',
    mirage_ribbon: 'ริบบิ้นมายาวายุ',
    lunar_crescent: 'เคียวจันทร์เสี้ยว',
    cosmic_orbit: 'วงโคจรดาราพิโรธ',
    prism_laser: 'ลำแสงปริซึมสะท้าน',
    void_shards: 'ผลึกสูญญากาศมืด',
    steam_cannon: 'กระบอกไอน้ำถล่ม',
    clockwork_sun: 'กงล้อสุริยคติกาล',
    cyber_blades: 'ใบมีดไซเบอร์สะท้าน',
    thunder_bolt: 'สายฟ้าผ่าพิภพ',
    soul_bell: 'กระดิ่งเรียกวิญญาณ',
    magma_eruption: 'ลาวาปะทุถล่มโลก',
  };

  const MOTION_LABELS: Record<string, string> = {
    jelly: 'ตัวเด้ง', lunge: 'พุ่งเข้า', slash: 'ฟันสะท้าน',
    stomp: 'เหยียบถล่ม', swoop: 'โฉบเฉี่ยว', cast: 'สร้างสรรค์',
  };

  const SFX_LABELS: Record<string, string> = {
    jelly: 'เจลลี่', claw: 'กรงเล็บ', scythe: 'เคียว', bite: 'เขี้ยว',
    stomp: 'เหยียบ', wing: 'ปีก', bubble: 'ฟอง', wave: 'คลื่น',
    flame: 'เพลิง', thunder: 'ฟ้าร้อง', frost: 'น้ำแข็ง', chime: 'กระดิ่ง',
    prism: 'ปริซึม', mech: 'กลไก', steam: 'ไอน้ำ', venom: 'พิษ', wind: 'ลม',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ดูสกิล ${mon.name}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 950,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(3, 5, 12, 0.9)',
      }}
      onClick={onClose}
    >
      <div
        className="glass-card"
        style={{
          width: 'min(780px, 94vw)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 70px rgba(0,0,0,0.6)',
          background: 'rgba(15, 23, 42, 0.92)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 22px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(8, 12, 26, 0.6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Zap size={20} style={{ color: '#fde047' }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.35rem', color: '#f8fafc', letterSpacing: -0.5 }}>
                {mon.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <span
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem',
                    fontWeight: 800, color: '#1e1b4b', background: 'rgba(250,204,21,0.15)',
                    padding: '3px 10px', borderRadius: 999, border: '1px solid rgba(250,204,21,0.45)',
                  }}
                >
                  {ELEMENT_LABELS[mon.element] ?? mon.element}
                </span>
                <span style={{ fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 700 }}>
                  ร่าง {form + 1}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.16)',
              color: '#cbd5e1',
              width: 38,
              height: 38,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: 18,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tier selector */}
        <div
          style={{
            display: 'flex',
            gap: 10,
            padding: '12px 22px',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            background: 'rgba(8, 12, 26, 0.4)',
            overflowX: 'auto',
          }}
        >
          {[0, 1, 2, 3].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setForm(f as 0 | 1 | 2 | 3);
                setT(0.34);
                setPlaying(false);
              }}
              style={{
                flexShrink: 0,
                padding: '10px 16px',
                borderRadius: 12,
                fontSize: '0.95rem',
                fontWeight: 800,
                cursor: 'pointer',
                border: `1px solid ${form === f ? '#fde047' : 'rgba(255,255,255,0.14)'}`,
                background: form === f ? 'rgba(250,204,21,0.16)' : 'rgba(8,12,26,0.5)',
                color: form === f ? '#fde047' : '#94a3b8',
                boxShadow: form === f ? '0 0 16px rgba(250,204,21,0.35)' : 'none',
              }}
            >
              ร่าง {f + 1}
            </button>
          ))}
        </div>

        {/* Canvas area */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0, padding: '14px 22px' }}>
          <div
            style={{
              width: '100%',
              maxWidth: 560,
              maxHeight: 300,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#03050d',
              borderRadius: 18,
              border: '1px solid rgba(148,163,184,0.14)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <canvas
              ref={canvasRef}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
              }}
            />
          </div>
        </div>

        {/* Skill info card */}
        <div style={{ padding: '18px 22px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'start', gap: 16 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: '1.25rem', color: '#f8fafc' }}>
                  {skill.name}
                </span>
                <span
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem',
                    fontWeight: 800, color: '#1e1b4b', background: skill.secondary,
                    padding: '2px 9px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.4)',
                  }}
                >
                  {skill.vfx}
                </span>
              </div>
              <div style={{ fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.6 }}>
                {VFX_LABELS[skill.vfx] ?? skill.vfx} ·
                {MOTION_LABELS[skill.motion] ?? skill.motion} ·
                {SFX_LABELS[skill.sfx] ?? skill.sfx}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 160, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748b' }}>Tier</span>
                <span
                  style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 30, height: 30, borderRadius: 10, fontWeight: 900, fontSize: 1.1,
                    color: '#1e1b4b', background: '#fde047',
                  }}
                >
                  {skill.tier}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748b' }}>Scale</span>
                <span style={{ fontSize: 1, color: '#cbd5e1', fontFamily: 'ui-monospace', fontWeight: 700 }}>
                  {skill.scale ?? 1}×
                </span>
              </div>
            </div>
          </div>

          {/* Color swatches */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: '#cbd5e1' }}>
              <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: '50%', background: skill.primary, border: '2px solid rgba(255,255,255,0.6)' }} />
              <span style={{ fontWeight: 700, color: '#f8fafc' }}>Primary</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: '#cbd5e1' }}>
              <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: '50%', background: skill.secondary, border: '2px solid rgba(255,255,255,0.6)' }} />
              <span style={{ fontWeight: 700, color: '#f8fafc' }}>Secondary</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: '#cbd5e1' }}>
              <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: '50%', background: skill.accent ?? '#fff8ed', border: '2px solid rgba(255,255,255,0.6)' }} />
              <span style={{ fontWeight: 700, color: '#f8fafc' }}>Accent</span>
            </div>
          </div>
        </div>

        {/* Playback controls */}
        <div style={{ padding: '14px 22px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={!open}
              onClick={() => setPlaying((p) => !p)}
              style={{
                padding: '10px 16px', borderRadius: 12, fontWeight: 900, fontSize: '0.95rem',
                cursor: 'pointer',
                border: '1px solid rgba(148,163,184,0.2)',
                background: playing ? '#0284c7' : '#16213e',
                color: '#f8fafc',
                boxShadow: playing ? '0 0 14px rgba(2,132,199,0.4)' : 'none',
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? 'หยุดชั่วคราว' : 'เล่นซ้ำ'}
            </button>
            <button
              type="button"
              onClick={() => setSlowMo((s) => !s)}
              style={{
                padding: '10px 14px', borderRadius: 12, fontWeight: 900, fontSize: '0.95rem',
                cursor: 'pointer',
                border: slowMo ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.2)',
                background: slowMo ? '#0369a1' : '#16213e',
                color: '#f8fafc',
              }}
            >
              Slow-Mo {slowMo ? 'เปิด' : 'ปิด'}
            </button>
            <span style={{ fontSize: '0.9rem', fontFamily: 'ui-monospace', color: '#fde047', fontWeight: 800, minWidth: 55, textAlign: 'right' }}>
              t={t.toFixed(2)}s
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="range"
              min={T_MIN}
              max={T_MAX}
              step={0.01}
              value={t}
              onChange={(e) => {
                setPlaying(false);
                const next = Number(e.target.value);
                setT(next);
                tRef.current = next;
                drawFrame(next);
              }}
              style={{ flex: 1, cursor: 'pointer', accentColor: '#fde047', height: 6 }}
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { label: 'Charge', val: -0.08 },
                { label: 'Flight', val: 0.34 },
                { label: 'Impact', val: 0.78 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setT(preset.val);
                    tRef.current = preset.val;
                    drawFrame(preset.val);
                  }}
                  style={{
                    padding: '7px 11px', borderRadius: 10, fontWeight: 800, fontSize: '0.85rem',
                    cursor: 'pointer',
                    border: '1px solid rgba(148,163,184,0.2)',
                    background: '#16213e',
                    color: '#cbd5e1',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.5 }}>
            VFX: {skill.vfx} ({VFX_LABELS[skill.vfx] ?? skill.vfx}) •
            Motion: {MOTION_LABELS[skill.motion] ?? skill.motion} •
            SFX: {SFX_LABELS[skill.sfx] ?? skill.sfx}
          </div>
        </div>
      </div>
    </div>
  );
};
