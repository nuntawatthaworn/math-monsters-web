import React, { useEffect, useState } from 'react';
import { auth, authConfigured, type AppUser } from './data/auth';
import { AdminContext } from './data/adminContext';
import { SkillVfxPreview } from './components/SkillVfxPreview';
import { GatedGame } from './games/GatedGame';
import { GAMES } from './games/registry';
import { GameHub } from './screens/GameHub';
import { LoginScreen } from './screens/LoginScreen';

const IS_VFX_PREVIEW =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('vfxPreview');

export const App: React.FC = () => {
  const [user, setUser] = useState<AppUser | null | undefined>(undefined); // undefined = loading
  const [gameId, setGameId] = useState<string | null>(null);

  useEffect(() => {
    if (IS_VFX_PREVIEW) return;
    if (!authConfigured) {
      setUser(null);
      return;
    }

    return auth.onSessionChange((nextUser) => {
      setUser(nextUser);
      if (!nextUser) setGameId(null);
    });
  }, []);

  if (IS_VFX_PREVIEW) return <SkillVfxPreview />;
  if (user === undefined) return null;
  if (!user) return <LoginScreen />;

  const game = GAMES.find((g) => g.id === gameId);
  return (
    <AdminContext.Provider value={user.isAdmin}>
      {game ? (
        <GatedGame key={game.id} game={game} onExit={() => setGameId(null)} />
      ) : (
        <GameHub user={user} onPlay={setGameId} onSignOut={() => auth.signOut()} />
      )}
    </AdminContext.Provider>
  );
};
