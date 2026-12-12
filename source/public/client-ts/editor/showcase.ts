// Ship editor's showcase (shipEditor.php?showcase=<faction>): every ship of one faction that has a 3D
// model, together on the board in formation, in the editor's 3D view (ShipEditorView) - to look at,
// nothing to edit.
//
// - The formation: the ships (not fighters) in a wedge facing right, the biggest at its point and the
//   rest down its two arms by size, alternately right and left; the fighters, one flight of
//   SHOWCASE_FIGHTERS per class in the game's flight formation, in a line behind it.
// - The faction's palette (factionPalette.ts): every material of its models, with the faction's default colour.
// - Laid out first by the ships' image sizes (canvasSize), then again by their models' real lengths
//   once every model is in, and the camera fitted to it each time.
import { Object3D } from 'three';
import { ShipEditorView, flatImage, shipsFromReply, type EditorShip } from './shipEditor';
import { formationPoint } from './launchPanel';
import { shipModelCatalog } from '../renderer/shipModelCatalog';
import type { ModelledIcon } from '../renderer/shipModels3D';
import { editPalette } from './factionPalette';

/** Fighters in each showcased flight. */
export const SHOWCASE_FIGHTERS = 6;
/** A flight's length across the board (game units): its formation's spread and a fighter. */
const FLIGHT_LENGTH = 90;
/** Room between two ships (game units). */
const GAP = 25;
/** How wide a ship is for its length (across the board): the wedge's arms step out by this much. */
const BEAM = 0.45;
/** How far back each pair in the wedge sits, for their lengths. */
const STAGGER = 0.55;

export interface Placed { x: number; y: number }

/**
 * The formation for ships of these lengths (game units, the ships biggest first) and flights of
 * flightLength: the ships' places, then the flights'. Facing right (+x); the wedge's point at x 0.
 */
export function showcaseFormation(shipLengths: readonly number[], flightCount: number, flightLength = FLIGHT_LENGTH): { ships: Placed[]; flights: Placed[] } {
    const ships: Placed[] = [];
    // each arm: where its last ship is, and that ship's length
    const arms = [{ x: 0, y: 0, length: shipLengths[0] ?? 0 }, { x: 0, y: 0, length: shipLengths[0] ?? 0 }];
    shipLengths.forEach((length, i) => {
        if (i === 0) return void ships.push({ x: 0, y: 0 });
        const side = i % 2 === 1 ? 0 : 1; // the arms take turns
        const arm = arms[side]!;
        const pair = (arm.length + length) / 2;
        const x = arm.x - pair * STAGGER - GAP;
        const out = Math.abs(arm.y) + pair * BEAM + GAP;
        const y = side === 0 ? -out : out;
        ships.push({ x, y });
        arms[side] = { x, y, length };
    });
    const tail = Math.min(0, ...ships.map((p, i) => p.x - (shipLengths[i] ?? 0) / 2));
    const flights: Placed[] = [];
    const x = (ships.length ? tail - GAP * 2 : 0) - flightLength / 2;
    const step = flightLength + GAP;
    for (let i = 0; i < flightCount; i++) flights.push({ x, y: (i - (flightCount - 1) / 2) * step });
    return { ships, flights };
}

/** A ship's icon in the showcase (as ShipEditorView.show's): its image flat until its model is in. */
function shipIcon(ship: EditorShip, faction: string, id: number, onLoad: () => void): ModelledIcon {
    const size = ship.canvasSize ?? 200;
    const mesh = new Object3D();
    const sprite = flatImage(ship.imagePath, size / 2, onLoad);
    mesh.add(sprite);
    return { ship: { ...ship, faction, id }, mesh, size, shipSprite: { mesh: sprite } };
}

/** A flight's icon: SHOWCASE_FIGHTERS fighters in the game's formation (as the launch panel's test flight). */
function flightIcon(fighter: EditorShip, faction: string, id: number): ModelledIcon {
    const mesh = new Object3D();
    const fighterSprites = Array.from({ length: SHOWCASE_FIGHTERS }, (_, location) => {
        const sprite = new Object3D();
        const at = formationPoint(location);
        sprite.position.set(at.x, at.y, 0);
        mesh.add(sprite);
        return { mesh: sprite };
    });
    return { ship: { id, phpclass: fighter.phpclass, faction, canvasSize: fighter.canvasSize }, mesh, size: (fighter.canvasSize ?? 200) / 2, shipSprite: null, fighterSprites };
}

/** Builds the showcase page for the faction. */
export async function startShowcase(faction: string): Promise<void> {
    const $ = (id: string) => document.getElementById(id)!;
    const panel = document.querySelector('.se-panel');
    const inset = () => (panel ? panel.getBoundingClientRect().right : 0);
    const view = new ShipEditorView($('seView'), inset());
    $('seShowcaseFaction').textContent = faction;
    const info = $('seShowcaseList');
    info.textContent = 'Loading…';

    const [reply] = await Promise.all([
        fetch('gamelobbyloader.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ faction }) }).then((r) => r.json()),
        shipModelCatalog.load()
    ]);
    const modelled = shipsFromReply(reply, faction).filter((s) => shipModelCatalog.settingsFor(s.phpclass));
    const size = (s: EditorShip) => s.canvasSize ?? 200;
    const ships = modelled.filter((s) => !s.flight).sort((a, b) => size(b) - size(a) || a.shipClass.localeCompare(b.shipClass));
    const fighters = modelled.filter((s) => s.flight).sort((a, b) => a.shipClass.localeCompare(b.shipClass));

    info.textContent = '';
    if (!modelled.length) info.append(Object.assign(document.createElement('p'), { className: 'lb-picker-empty', textContent: 'No ship of this faction has a 3D model.' }));
    // each ship opens in the editor: its row here, or its model on the board (onPick)
    const editorUrl = (phpclass: string) => `shipEditor.php?faction=${encodeURIComponent(faction)}&ship=${encodeURIComponent(phpclass)}`;
    for (const s of [...ships, ...fighters]) {
        const link = document.createElement('a');
        link.className = 'lb-faction se-showcase-ship';
        link.href = editorUrl(s.phpclass);
        link.append(Object.assign(document.createElement('span'), { className: 'lb-faction-name', textContent: s.shipClass }),
            Object.assign(document.createElement('span'), { className: 'lb-faction-tag', textContent: s.flight ? 'Fighters' : '' }));
        info.append(link);
    }
    const palette = editPalette({
        faction, catalog: shipModelCatalog, view,
        canSave: Boolean((window as unknown as { editorCanSave?: boolean }).editorCanSave),
        shipClasses: new Map([...ships, ...fighters].map((s) => [s.phpclass, s.shipClass]))
    });

    view.onPick = (icon) => {
        if (icon.ship.phpclass) location.href = editorUrl(icon.ship.phpclass);
    };

    let lengths = ships.map((s) => size(s) / 2); // the image's ship, roughly, until the models are in
    let laidOut = false;
    let icons: ModelledIcon[] = [];
    let flights: ModelledIcon[] = [];

    /** Puts the icons in their places and the camera over them (lengths: the ships'). */
    const place = () => {
        const formation = showcaseFormation(lengths, flights.length);
        icons.forEach((icon, i) => icon.mesh.position.set(formation.ships[i]!.x, formation.ships[i]!.y, 0));
        flights.forEach((icon, i) => icon.mesh.position.set(formation.flights[i]!.x, formation.flights[i]!.y, 0));
        const all = [
            ...formation.ships.map((p, i) => ({ ...p, half: lengths[i]! / 2 })),
            ...formation.flights.map((p) => ({ ...p, half: FLIGHT_LENGTH / 2 }))
        ];
        if (!all.length) return;
        const area = {
            minX: Math.min(...all.map((p) => p.x - p.half)), maxX: Math.max(...all.map((p) => p.x + p.half)),
            minY: Math.min(...all.map((p) => p.y - p.half)), maxY: Math.max(...all.map((p) => p.y + p.half))
        };
        return area;
    };

    const build = () => {
        // the grid reaches past the formation (a hex row is 75 units)
        const area = place() ?? { minX: 0, maxX: 0, minY: 0, maxY: 0 };
        view.gridRings = Math.ceil(Math.max(...[area.minX, area.maxX, area.minY, area.maxY].map(Math.abs)) / 75) + 2;
        view.show(null);
        const models = view.shipModels!;
        models.stackPlace = null; // each in its own place: no stacking
        let id = 1;
        icons = ships.map((s) => shipIcon(s, faction, id++, () => view.requestRender()));
        flights = fighters.map((s) => flightIcon(s, faction, id++));
        palette.setModels(null);
        const fitted = place();
        for (const icon of [...icons, ...flights]) view.addIcon(icon);
        if (fitted) view.fit(fitted, inset());
        // once every model is in: laid out again by the models' real lengths (once)
        const started = performance.now();
        view.animate((now) => {
            if (laidOut) return false;
            const real = icons.map((icon) => models.modelLength(icon));
            // a model that never comes (a missing file, one that fails to load) keeps its first place; the faction
            // colours list the materials of those that came
            if (real.some((l) => l === null)) {
                if (now - started < 20000) return true;
                laidOut = true;
                palette.setModels(view.sceneRoot);
                return false;
            }
            laidOut = true;
            palette.setModels(view.sceneRoot);
            lengths = real as number[];
            const area2 = place();
            if (area2) view.fit(area2, inset());
            return false;
        });
    };
    build();

    // background picker, as the editor's: the scene rebuilt (the rim light takes the picture's colour)
    const backgroundSelect = $('seBackground') as HTMLSelectElement;
    for (const map of (window as unknown as { editorMaps?: string[] }).editorMaps ?? []) backgroundSelect.append(new Option(map.replace(/\.jpg$/, ''), map));
    backgroundSelect.addEventListener('change', () => {
        $('background').style.backgroundImage = `url(img/maps/${backgroundSelect.value})`;
        laidOut = false;
        build();
    });
}
