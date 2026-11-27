// Entry point for game.php when the tsClient switch is on (TYPESCRIPT_CLIENT_PLAN.md).
import { registerClientTs } from '../clientInfo';

registerClientTs('game');
console.info('[FieryVoid] TypeScript client loaded (game, phase 0 scaffold - legacy code still runs the page)');
