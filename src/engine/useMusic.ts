import { useEffect } from 'react';
import { soundManager, type MusicStyle } from './soundManager';

const NEXT_TRACK: Partial<Record<MusicStyle, MusicStyle>> = {
  'select': 'fight',
  'monster-select': 'battle',
  'tug-setup': 'match',
};

/** เล่นเพลงตามหน้าจอ (null = ไม่คุมเพลง); เบราว์เซอร์ยังไม่ให้เสียงจนกว่าจะแตะ จึง resume ตอนแตะครั้งแรก */
export function useMusic(style: MusicStyle | null) {
  useEffect(() => {
    if (!style) return;
    const unlock = () => soundManager.unlock();
    soundManager.startMatchMusic(style);
    const next = NEXT_TRACK[style];
    if (next) soundManager.preloadMusic(next);
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      soundManager.stopMusic();
    };
  }, [style]);
}
