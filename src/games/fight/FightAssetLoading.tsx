import { useEffect, useState } from 'react';
import type { FighterId } from './fightConfig';
import { prepareFightArt, type FightArtProgress } from './fighterArt';

export function useFightAssets(first?: FighterId, second?: FighterId, background?: number) {
  const scene = `${first}:${second}:${background}`;
  const [retryState, setRetryState] = useState({ scene, attempt: 0 });
  if (retryState.scene !== scene) setRetryState({ scene, attempt: 0 });
  const attempt = retryState.scene === scene ? retryState.attempt : 0;
  const [state, setState] = useState<{ scene: string; attempt: number; progress: FightArtProgress }>();
  const progress = state?.scene === scene && state.attempt === attempt ? state.progress : undefined;
  useEffect(() => {
    if (!first || !second || background === undefined) return;
    let active = true;
    void prepareFightArt([first, second], background, {
      reload: attempt > 0,
      onProgress: (progress) => {
        if (active) setState({ scene, attempt, progress });
      },
    });
    return () => { active = false; };
  }, [first, second, background, scene, attempt]);

  return {
    progress,
    ready: progress !== undefined && progress.completed === progress.total && progress.failed.length === 0,
    retry: () => setRetryState((previous) => ({ scene, attempt: previous.attempt + 1 })),
  };
}

export function FightAssetLoading({ progress, retry, ready }: ReturnType<typeof useFightAssets>) {
  const failed = progress && progress.completed === progress.total && progress.failed.length > 0;
  const percent = progress ? Math.round(progress.completed * 100 / progress.total) : 0;
  return (
    <div className="fight-loading">
      <div>
        <p role="status">
          {failed ? `โหลดภาพไม่สำเร็จ ${progress.failed.length} ไฟล์`
            : ready ? 'กำลังรออีกฝ่ายโหลดภาพ…'
              : `กำลังโหลดภาพสนามและตัวละคร… ${percent}%`}
        </p>
        {failed
          ? <button type="button" className="btn-ghost" onClick={retry}>โหลดใหม่</button>
          : !ready && <progress value={percent} max={100} aria-label="ความคืบหน้าการโหลดภาพ" />}
      </div>
    </div>
  );
}
