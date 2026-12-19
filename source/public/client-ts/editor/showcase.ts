// Ship editor's showcase (shipEditor.php?showcase=<faction>): every ship of one faction together on the board
// in formation, in the editor's 3D view (ShipEditorView) - to look at, nothing to edit. A ship with a 3D model
// shows it; one without shows its flat 2D image and is tagged "No model" in the list (user 2026-12-19: to see
// what still needs a model).
//
// - The formation: the ships (not fighters) in rows facing right, biggest first; the fighters, one flight
//   of SHOWCASE_FIGHTERS per class in the game's flight formation, in a row under them. Each on a hex's
//   centre.
// - The faction's palette (factionPalette.ts): every material of its models, with the faction's default colour.
// - Laid out first by the ships' image sizes (canvasSize), then again by their models' real lengths
//   once every model is in, and the camera fitted to it each time.
import { Object3D } from 'three';
import { FLAT_PICK, ShipEditorView, flatImage, shipIsCustom, shipsFromReply, type EditorShip } from './shipEditor';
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
/** How wide a ship is for its length (across the board): a row's height. */
const BEAM = 0.45;
/** The rows' width for their height: about the view's shape. */
const ASPECT = 1.6;
/** The board's hexes (Config.HEX_SIZE, pointy-topped as the editor's grid): a column's width, a row's height. */
const HEX_SIZE = 50;
const HEX_WIDTH = HEX_SIZE * Math.sqrt(3);
const HEX_ROW = HEX_SIZE * 1.5;

export interface Placed { x: number; y: number }

/** A hex's centre on the board (axial q, r round the origin's hex, as the editor's grid). */
const hexCentre = (q: number, r: number): Placed => ({ x: HEX_WIDTH * (q + r / 2), y: HEX_ROW * r });

/** How many rings out from the origin's hex a board point is. */
function hexRing(x: number, y: number): number {
    const r = y / HEX_ROW, q = x / HEX_WIDTH - r / 2;
    return Math.ceil(Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)));
}

/**
 * The layout for ships of these lengths (game units, the ships biggest first) and flights of flightLength: the
 * ships' places, then the flights'. Rows of ships, facing right (+x), filled biggest first to about ASPECT times as
 * wide as they are tall; the flights in a row of their own under them. Every one at a hex's centre, the rows centred
 * round the origin.
 */
export function showcaseFormation(shipLengths: readonly number[], flightCount: number, flightLength = FLIGHT_LENGTH): { ships: Placed[]; flights: Placed[] } {
    const items = [...shipLengths, ...Array<number>(flightCount).fill(flightLength)];
    const isFlight = (i: number) => i >= shipLengths.length;
    const beam = (i: number) => (isFlight(i) ? flightLength : items[i]! * BEAM);
    // the rows' width: the ships' room all told laid out about ASPECT wide
    const room = shipLengths.reduce((sum, l) => sum + (l + GAP) * (l * BEAM + GAP), 0);
    const width = Math.max(Math.sqrt(room * ASPECT), ...shipLengths);
    // into rows: a ship that would take its row past the width starts the next; the flights their own row
    const rows: number[][] = [];
    items.forEach((length, i) => {
        const row = rows[rows.length - 1];
        const used = row ? row.reduce((sum, j) => sum + items[j]! + GAP, 0) : 0;
        const fresh = !row || (isFlight(i) && !isFlight(row[0]!)) || (row.length && used + length > width);
        if (fresh) rows.push([i]);
        else row.push(i);
    });
    // each row's hex row: far enough under the last for both rows' beams
    const rowAt: number[] = [];
    rows.forEach((row, k) => {
        if (!k) return void rowAt.push(0);
        const half = (r: number[]) => Math.max(...r.map(beam)) / 2;
        rowAt.push(rowAt[k - 1]! + Math.max(1, Math.ceil((half(rows[k - 1]!) + half(row) + GAP) / HEX_ROW)));
    });
    const shift = Math.round(rowAt[rowAt.length - 1]! / 2); // the rows centred round the origin's row
    const places: Placed[] = [];
    rows.forEach((row, k) => {
        // in hex columns along the row, each far enough on from the last for both lengths
        const columns = [0];
        for (let n = 1; n < row.length; n++) {
            const pair = (items[row[n - 1]!]! + items[row[n]!]!) / 2 + GAP;
            columns.push(columns[n - 1]! + Math.max(1, Math.ceil(pair / HEX_WIDTH)));
        }
        const r = shift - rowAt[k]!; // the first row on top (+y)
        // the row centred: its middle as near x 0 as the row's hexes allow
        const q0 = Math.round(-columns[columns.length - 1]! / 2 - r / 2);
        // biggest on the right (the way they face), as the wedge had its point
        row.forEach((i, n) => (places[i] = hexCentre(q0 + columns[columns.length - 1]! - columns[n]!, r)));
    });
    return { ships: places.slice(0, shipLengths.length), flights: places.slice(shipLengths.length) };
}

/**
 * The showcase's ships (not fighters), biggest image first, and its fighters, by name; and how many of all of
 * them have no 3D model (hasModel).
 */
export function showcaseShips<T extends { shipClass: string; canvasSize?: number; flight?: boolean; phpclass: string }>(
    all: readonly T[], hasModel: (phpclass: string) => boolean
): { ships: T[]; fighters: T[]; missing: number } {
    const size = (s: T) => s.canvasSize ?? 200;
    return {
        ships: all.filter((s) => !s.flight).sort((a, b) => size(b) - size(a) || a.shipClass.localeCompare(b.shipClass)),
        fighters: all.filter((s) => s.flight).sort((a, b) => a.shipClass.localeCompare(b.shipClass)),
        missing: all.filter((s) => !hasModel(s.phpclass)).length
    };
}

/** A ship's icon in the showcase (as ShipEditorView.show's): its image flat until its model is in. */
function shipIcon(ship: EditorShip, faction: string, id: number, onLoad: () => void): ModelledIcon {
    const size = ship.canvasSize ?? 200;
    const mesh = new Object3D();
    const sprite = flatImage(ship.imagePath, size / 2, onLoad);
    sprite.userData[FLAT_PICK] = true; // clicked and hovered while there is no model over it
    mesh.add(sprite);
    return { ship: { ...ship, faction, id }, mesh, size, shipSprite: { mesh: sprite } };
}

/** A flight's icon: SHOWCASE_FIGHTERS fighters in the game's formation (as the launch panel's test flight). A flight
    without a model: its flat image instead, a flight's length across (its fighters' sprites would stay empty). */
function flightIcon(fighter: EditorShip, faction: string, id: number, onLoad: () => void): ModelledIcon {
    const mesh = new Object3D();
    if (!shipModelCatalog.settingsFor(fighter.phpclass)) {
        const flat = flatImage(fighter.imagePath, FLIGHT_LENGTH, onLoad);
        flat.userData[FLAT_PICK] = true;
        mesh.add(flat);
        return { ship: { id, phpclass: fighter.phpclass, faction, canvasSize: fighter.canvasSize }, mesh, size: FLIGHT_LENGTH, shipSprite: null };
    }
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
    const hasModel = (phpclass: string) => Boolean(shipModelCatalog.settingsFor(phpclass));
    const all = shipsFromReply(reply, faction);
    const { ships, fighters, missing } = showcaseShips(all, hasModel);
    const size = (s: EditorShip) => s.canvasSize ?? 200;

    info.textContent = '';
    if (!all.length) info.append(Object.assign(document.createElement('p'), { className: 'lb-picker-empty', textContent: 'This faction has no ships.' }));
    else info.append(Object.assign(document.createElement('p'), {
        className: 'se-showcase-count',
        textContent: missing ? `${all.length - missing} of ${all.length} have a 3D model` : `All ${all.length} have a 3D model`
    }));
    // each ship opens in the editor: its row here, or its model on the board (onPick)
    const editorUrl = (phpclass: string) => `shipEditor.php?faction=${encodeURIComponent(faction)}&ship=${encodeURIComponent(phpclass)}`;
    for (const s of [...ships, ...fighters]) {
        const link = document.createElement('a');
        link.className = 'lb-faction se-showcase-ship';
        link.href = editorUrl(s.phpclass);
        link.append(Object.assign(document.createElement('span'), { className: 'lb-faction-name', textContent: s.shipClass }),
            Object.assign(document.createElement('span'), { className: 'lb-faction-tag', textContent: [s.flight ? 'Fighters' : '', hasModel(s.phpclass) ? '' : 'No model'].filter(Boolean).join(' · ') }));
        link.classList.toggle('se-showcase-ship--nomodel', !hasModel(s.phpclass));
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

    // hovering a ship: a plain tooltip with its class, and "(custom)" as the editor's ship list marks one (user 2026-12-19)
    const byClass = new Map([...ships, ...fighters].map((s) => [s.phpclass, s]));
    const tip = Object.assign(document.createElement('div'), { className: 'se-showcase-tip' });
    tip.hidden = true;
    document.body.append(tip);
    view.onHover = (icon, event) => {
        const ship = icon?.ship.phpclass ? byClass.get(icon.ship.phpclass) : undefined;
        if (!ship) return void (tip.hidden = true);
        tip.textContent = ship.shipClass + (shipIsCustom(ship, faction) ? ' (custom)' : '');
        tip.style.left = event.clientX + 14 + 'px';
        tip.style.top = event.clientY + 16 + 'px';
        tip.hidden = false;
    };
    $('seView').addEventListener('mouseleave', () => { tip.hidden = true; });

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
        // the grid reaches past the formation: its corners' hexes' rings, and two more
        const area = place() ?? { minX: 0, maxX: 0, minY: 0, maxY: 0 };
        view.gridRings = Math.max(...[area.minX, area.maxX].flatMap((x) => [area.minY, area.maxY].map((y) => hexRing(x, y)))) + 2;
        view.show(null);
        const models = view.shipModels!;
        models.stackPlace = null; // each in its own place: no stacking
        let id = 1;
        icons = ships.map((s) => shipIcon(s, faction, id++, () => view.requestRender()));
        flights = fighters.map((s) => flightIcon(s, faction, id++, () => view.requestRender()));
        palette.setModels(null);
        const fitted = place();
        for (const icon of [...icons, ...flights]) view.addIcon(icon);
        if (fitted) view.fit(fitted, inset());
        // once every model is in: laid out again by the models' real lengths (once)
        const started = performance.now();
        view.animate((now) => {
            if (laidOut) return false;
            // a ship without a model keeps its image's length
            const real = icons.map((icon, i) => (hasModel(ships[i]!.phpclass) ? models.modelLength(icon) : lengths[i]!));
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
