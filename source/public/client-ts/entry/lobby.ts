// Entry point for gamelobby.php (.claude/skills/ts-port/SKILL.md).
// The React UI first: on the old legacy page UI.bundle.js (window.UIManager) ran before the client code.
// The ported React UI (client-ts/UI/reactJs/, all 61 files since React batch 12): no legacy React
// file is in the TS build any more.
import '../UI/reactJs/UI';
import { registerClientTs } from '../clientInfo';
import ported from '../ported.json';
import { loadLobbyFiles } from '../publishLobby';

loadLobbyFiles(Object.keys(ported.lobby));
registerClientTs('lobby');
console.info('[FieryVoid] TypeScript client loaded (lobby)');
