// The lobby's Appearance window: a fleet row's "Appearance" link (gamelobby.ts rowActionsHtml) opens the ship editor's
// player mode (shipEditor.php?appearance=..., editor/appearance.ts) in an iframe over the lobby. Done hands back the
// ship's customization (playerEditable.ts ShipCustomization), kept on the lobby ship: sent when the fleet is readied
// (ajaxInterface.construcGamedata; the server checks and stores it, ShipCustomization.php) and saved with a fleet.
import { customizationEmpty, type ShipCustomization } from './renderer/playerEditable';

/** The message the Appearance page sends (editor/appearance.ts APPEARANCE_MESSAGE): no customization key is Cancel. */
const MESSAGE = 'fv-appearance';

interface AppearanceShip { phpclass: string; faction?: string; name?: string; customization?: ShipCustomization | null }

let open: { overlay: HTMLElement; frame: HTMLIFrameElement; ship: AppearanceShip } | null = null;

function close(): void {
    open?.overlay.remove();
    open = null;
}

window.addEventListener('message', (event: MessageEvent) => {
    if (!open || event.origin !== location.origin || event.source !== open.frame.contentWindow) return;
    const data = event.data as { type?: string; customization?: ShipCustomization | null } | null;
    if (!data || data.type !== MESSAGE) return;
    if ('customization' in data) {
        if (!customizationEmpty(data.customization)) open.ship.customization = data.customization;
        else delete open.ship.customization;
    }
    close();
});

/** Opens the Appearance window for a lobby ship. */
export function openAppearance(ship: AppearanceShip): void {
    close();
    if (!ship.phpclass || !ship.faction) return;
    const params = new URLSearchParams({ appearance: ship.phpclass, faction: ship.faction });
    if (!customizationEmpty(ship.customization)) params.set('customization', JSON.stringify(ship.customization));
    // the ship's own name, for a text that shows it (renderer/modelText.ts)
    if (ship.name) params.set('name', ship.name);
    const overlay = document.createElement('div');
    overlay.className = 'lb-appearance-overlay';
    const frame = document.createElement('iframe');
    frame.className = 'lb-appearance-frame';
    frame.title = 'Appearance';
    frame.src = 'shipEditor.php?' + params.toString();
    overlay.append(frame);
    // a click beside the window cancels
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
    document.body.append(overlay);
    open = { overlay, frame, ship };
    frame.focus();
}
