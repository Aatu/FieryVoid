// Entry point for shipEditor.php: the ship model editor (editor/shipEditor.ts), or with ?showcase=<faction>
// its showcase (editor/showcase.ts). Standalone: none of the game's or lobby's legacy globals are loaded.
import { startShipEditor } from '../editor/shipEditor';
import { startShowcase } from '../editor/showcase';

const showcase = (window as unknown as { editorShowcase?: string | null }).editorShowcase;
void (showcase ? startShowcase(showcase) : startShipEditor());
