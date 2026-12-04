// Entry point for game.php when the tsClient switch is on (.claude/skills/ts-port/SKILL.md).
// Runs before the ts-mode legacy bundle, which leaves out the files listed in ported.json.
// The React UI first: on the legacy page UI.bundle.js (window.UIManager) ran before this entry.
// The ported React UI (client-ts/UI/reactJs/, all 61 files since React batch 12): no legacy React
// file is in the TS build any more.
// window.THREE (latest three, ES imports) before anything that may build THREE objects while loading.
import '../threeGlobal';
import '../UI/reactJs/UI';
import { registerClientTs } from '../clientInfo';
import ported from '../ported.json';
import { loadPortedFiles } from '../publish';

loadPortedFiles(Object.keys(ported.game));
registerClientTs('game');
console.info('[FieryVoid] TypeScript client loaded (game)');
