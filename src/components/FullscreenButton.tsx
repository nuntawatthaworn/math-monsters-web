import { useEffect, useState, type FC, type RefObject } from 'react';
import { Maximize, Minimize } from 'lucide-react';

/** Toggles fullscreen for the element behind `targetRef`; renders nothing where the browser can't do fullscreen. */
export const FullscreenButton: FC<{ targetRef: RefObject<HTMLElement | null>; className?: string; withIcon?: boolean }> = ({ targetRef, className, withIcon }) => {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement !== null && document.fullscreenElement === targetRef.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [targetRef]);

  if (!document.fullscreenEnabled) return null;

  const toggle = () => {
    const task = active ? document.exitFullscreen() : targetRef.current?.requestFullscreen();
    task?.catch(() => setActive(false));
  };
  const Icon = active ? Minimize : Maximize;

  return (
    <button type="button" className={className} onClick={toggle} aria-pressed={active}>
      {withIcon && <Icon size={16} />}
      {active ? 'ออกจากเต็มจอ' : 'เต็มจอ'}
    </button>
  );
};
