// Entry point for shipEditor.php: the ship model editor (editor/shipEditor.ts), or with ?showcase=<faction>
// its showcase (editor/showcase.ts), or with ?appearance=<phpclass>&faction=<faction> a player's Appearance window
// (editor/appearance.ts, in the lobby's iframe). Standalone: none of the game's or lobby's legacy globals are loaded.
import { startShipEditor } from '../editor/shipEditor';
import { startShowcase } from '../editor/showcase';
import { startAppearance } from '../editor/appearance';

const page = window as unknown as { editorShowcase?: string | null; editorAppearance?: { phpclass: string; faction: string } | null };
void (page.editorAppearance ? startAppearance(page.editorAppearance.phpclass, page.editorAppearance.faction)
    : page.editorShowcase ? startShowcase(page.editorShowcase) : startShipEditor());
