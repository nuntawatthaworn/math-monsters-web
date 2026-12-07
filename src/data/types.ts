export interface AppUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthApi {
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  /** Calls cb immediately with the current user (or null), then on every change. Returns unsubscribe. */
  onSessionChange(cb: (user: AppUser | null) => void): () => void;
}

export interface Access {
  allowed: boolean;
  reason: 'owned' | 'trial' | 'locked';
  trialSecondsLeft: number;
}

export interface AccessApi {
  getAccess(gameId: string): Promise<Access>;
  /** Charge trial seconds; returns seconds left. */
  tickTrial(gameId: string, seconds: number): Promise<number>;
}
