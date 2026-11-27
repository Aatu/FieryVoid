// Entry point for gamelobby.php when the tsClient switch is on (TYPESCRIPT_CLIENT_PLAN.md).
import { registerClientTs } from '../clientInfo';

registerClientTs('lobby');
console.info('[FieryVoid] TypeScript client loaded (lobby, phase 0 scaffold - legacy code still runs the page)');
