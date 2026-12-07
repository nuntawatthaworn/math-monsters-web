import React, { useEffect, useState } from 'react';
import { auth, authConfigured, type AppUser } from './data/auth';
import { GatedGame } from './games/GatedGame';
import { GAMES } from './games/registry';
import { GameHub } from './screens/GameHub';
import { LoginScreen } from './screens/LoginScreen';
import { TugOfWarGame } from './games/tug-of-war/TugOfWarGame';

export const App: React.FC = () => {
  const [user, setUser] = useState<AppUser | null | undefined>(undefined); // undefined = loading
  const [gameId, setGameId] = useState<string | null>(null);

  useEffect(() => (authConfigured ? auth.onSessionChange(setUser) : setUser(null)), []);

  if (user === undefined) return null;
  if (!user) {
    return gameId === 'tug-of-war' ? (
      <TugOfWarGame onExit={() => setGameId(null)} />
    ) : (
      <LoginScreen onPlayTugOfWar={() => setGameId('tug-of-war')} />
    );
  }

  const game = GAMES.find((g) => g.id === gameId);
  return game ? (
    <GatedGame key={game.id} game={game} onExit={() => setGameId(null)} />
  ) : (
    <GameHub user={user} onPlay={setGameId} onSignOut={() => auth.signOut()} />
  );
};
