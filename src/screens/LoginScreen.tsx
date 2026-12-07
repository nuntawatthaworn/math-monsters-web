import React, { useState } from 'react';
import { auth, authConfigured } from '../data/auth';
import { getMonster } from '../../shared/monsters';

const abyss = getMonster('Abyss');

const GoogleG: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
    <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

export const LoginScreen: React.FC<{ onPlayTugOfWar: () => void }> = ({ onPlayTugOfWar }) => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = () => {
    setBusy(true);
    setError(null);
    auth.signInWithGoogle().catch((e) => {
      setBusy(false);
      setError(String(e.message ?? e));
    });
  };

  return (
    <main className="lg">
      <section className="lg-stage" aria-hidden="true">
        <div className="lg-line">
          {abyss.sprites.map((src, i) => (
            <figure key={src} className={`lg-mon lg-mon-${i + 1}`}>
              <img src={src} alt="" draggable={false} />
              <figcaption>ร่าง {i + 1}</figcaption>
            </figure>
          ))}
        </div>
        <div className="lg-floor" />
      </section>

      <section className="lg-copy">
        <h1>Math Monsters</h1>
        <p className="lg-lead">
          เกมคณิตศาสตร์สำหรับห้องเรียน ตอบโจทย์ถูกเพื่อให้มอนสเตอร์ของคุณวิวัฒนาการ
          ครูเปิดห้อง นักเรียนเข้าเล่นด้วยรหัส 4 ตัว
        </p>

        {authConfigured ? (
          <>
            <button className="lg-google" onClick={signIn} disabled={busy}>
              <GoogleG />
              {busy ? 'กำลังไปหน้า Google…' : 'เข้าสู่ระบบด้วย Google'}
            </button>
            <p className="lg-hint">ครูและนักเรียนที่มีบัญชี Google เข้าสู่ระบบได้เหมือนกัน</p>
            {error && (
              <p role="alert" className="lg-error">
                เข้าสู่ระบบไม่สำเร็จ: {error}
              </p>
            )}
          </>
        ) : (
          <p role="alert" className="lg-error">
            ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY
          </p>
        )}
        <button className="btn-ghost" onClick={onPlayTugOfWar}>เล่นชักเย่อคณิต</button>
      </section>
    </main>
  );
};
