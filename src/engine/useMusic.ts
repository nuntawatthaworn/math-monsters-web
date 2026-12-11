import { useEffect } from 'react';
import { soundManager, type MusicStyle } from './soundManager';

/** เล่นเพลงตามหน้าจอ (null = ไม่คุมเพลง); เบราว์เซอร์ยังไม่ให้เสียงจนกว่าจะแตะ จึง resume ตอนแตะครั้งแรก */
export function useMusic(style: MusicStyle | null) {
  useEffect(() => {
    if (!style) return;
    const unlock = () => soundManager.unlock();
    unlock();
    soundManager.startMatchMusic(style);
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      soundManager.stopMusic();
    };
  }, [style]);
}
