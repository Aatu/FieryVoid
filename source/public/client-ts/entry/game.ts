// Entry point for game.php when the tsClient switch is on (TYPESCRIPT_CLIENT_PLAN.md).
// Runs before the ts-mode legacy bundle, which leaves out the files listed in ported.json.
import { registerClientTs } from '../clientInfo';
import ported from '../ported.json';
import { publishGlobals } from '../publish';

publishGlobals(Object.values(ported.game).flat());
registerClientTs('game');
console.info('[FieryVoid] TypeScript client loaded (game)');
