import React, { useState } from 'react';
import { auth, authConfigured } from '../data/auth';

export const LoginScreen: React.FC = () => {
  const [error, setError] = useState<string | null>(null);

  if (!authConfigured) {
    return (
      <div className="container">
        <div className="glass-card" style={{ padding: 24 }}>
          ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ในไฟล์ .env
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="glass-card" style={{ padding: 28, maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
        <h1>Math Monsters</h1>
        <p>ครูเข้าสู่ระบบเพื่อเปิดเกมให้นักเรียน</p>
        <button
          className="icon-pill"
          onClick={() => auth.signInWithGoogle().catch((e) => setError(String(e.message ?? e)))}
        >
          เข้าสู่ระบบด้วย Google
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
};
