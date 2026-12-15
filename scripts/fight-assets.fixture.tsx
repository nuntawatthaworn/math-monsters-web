import { createRoot } from 'react-dom/client';
import { FightGame } from '../src/games/fight/FightGame';

createRoot(document.getElementById('root')!).render(<FightGame onExit={() => {}} />);
