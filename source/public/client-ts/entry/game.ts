// Entry point for game.php (.claude/skills/ts-port/SKILL.md).
// The React UI first: on the old legacy page UI.bundle.js (window.UIManager) ran before the client code.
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
