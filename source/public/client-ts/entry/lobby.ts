// Entry point for gamelobby.php when the tsClient switch is on (TYPESCRIPT_CLIENT_PLAN.md).
// Runs before the ts-mode legacy bundle, which leaves out the files listed in ported.json.
// The React UI first: on the legacy page UI.bundle.js (window.UIManager) ran before this entry.
// Built from the legacy React files, with every file that has a ported twin in
// client-ts/UI/reactJs/ swapped for it (scripts/vite-react.mjs); becomes '../UI/reactJs/UI' once
// UI.js itself is ported.
import 'legacyReact/UI';
import { registerClientTs } from '../clientInfo';
import ported from '../ported.json';
import { loadPortedFiles } from '../publish';

loadPortedFiles(Object.keys(ported.lobby));
registerClientTs('lobby');
console.info('[FieryVoid] TypeScript client loaded (lobby)');
