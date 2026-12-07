// Ship editor: the hangar launch panel (#seLaunch). How the shown carrier's fighters fly out of its
// hangar in the replay (renderer/hangarLaunch3D.ts), and a test of it.
//
// - The path's settings (shipModelCatalog.ts LaunchSettings) for "This ship" go into the class's entry
//   ("launch": only what differs from the defaults); for "Defaults" into the file's "_default" entry.
//   The panel's Save saves what is shown (its label says which): the ship's whole entry (the model
//   panel's Save), or the defaults. A change shows at once, in a test playing too.
// - Test animation: one of the faction's fighters that has a 3D model, picked at random, as a flight
//   of `count` fighters in the game's formation, launched out of the picked hangar in the picked
//   direction (from the ship's nose) by the replay's own HangarLaunch. It ends in its place over the
//   ship (stacked over it, as a flight in the carrier's hex is in the game) until the next test.
import { Object3D } from 'three';
import { HangarLaunch, type LaunchFlightIcon, type LaunchPlan } from '../renderer/hangarLaunch3D';
import type { ModelledIcon } from '../renderer/shipModels3D';
import { DEFAULT_ENTRY, DEFAULT_LAUNCH, LAUNCH_KEYS, LAUNCH_LIMITS, type LaunchSettings, type ShipModelCatalog } from '../renderer/shipModelCatalog';
import type { EditorShip, ShipEditorView } from './shipEditor';

/** The game's flight formation: each fighter's place by its location, [direction (degrees), distance]
 *  - as shipManager.getFighterPosition (ships.ts), which the editor's page does not load. */
const FORMATION: readonly (readonly [number, number])[] = [
    [0, 19], [300, 13], [60, 13], [180, 12], [250, 21], [110, 21], [180, 29], [230, 32], [130, 32], [0, 35], [295, 28], [65, 28]
];

/** A fighter's place in the flight (location 0..11), as the game's (mathlib.getPointInDirection, rounded). */
export function formationPoint(location: number): { x: number; y: number } {
    const [direction, distance] = FORMATION[location] ?? [0, 0];
    const a = -direction * Math.PI / 180;
    return { x: Math.round(distance * Math.cos(a)), y: Math.round(distance * Math.sin(a)) };
}

export const MAX_TEST_FIGHTERS = FORMATION.length;
export const DEFAULT_TEST_FIGHTERS = 6;

type SystemLike = { id: number; name?: string; displayName?: string };

/** A ship's hangars (its systems named "hangar"), by id. */
export function hangarsOf(ship: EditorShip | null): SystemLike[] {
    const systems = ship?.systems;
    if (!systems) return [];
    return (Array.isArray(systems) ? systems : Object.values(systems)).filter((s) => s?.name === 'hangar');
}

/** The settings that differ from `base`, to keep in the file. */
export function launchDiff(settings: LaunchSettings, base: LaunchSettings): Partial<LaunchSettings> {
    const out: Partial<LaunchSettings> = {};
    for (const key of LAUNCH_KEYS) if (settings[key] !== base[key]) out[key] = settings[key];
    return out;
}

/** A test flight's icon: the parts HangarLaunch and ShipModels3D use. */
function testFlight(fighter: EditorShip, count: number): ModelledIcon & LaunchFlightIcon {
    const mesh = new Object3D();
    const formation = new Object3D();
    mesh.add(formation);
    mesh.visible = false; // until its models are in and it launches
    const fighterSprites = Array.from({ length: count }, (_, location) => {
        const sprite = new Object3D();
        const at = formationPoint(location);
        sprite.position.set(at.x, at.y, 0);
        formation.add(sprite);
        return { mesh: sprite };
    });
    return {
        ship: { id: -1, phpclass: fighter.phpclass, canvasSize: fighter.canvasSize },
        mesh, size: (fighter.canvasSize ?? 200) / 2, shipSprite: null, fighterSprites,
        hide: () => { mesh.visible = false; },
        show: () => { mesh.visible = true; },
        setPosition: (p) => { mesh.position.x = p.x; mesh.position.y = p.y; },
        getPosition: () => ({ x: mesh.position.x, y: mesh.position.y }),
        setFacing: (degrees) => { formation.rotation.z = degrees * Math.PI / 180; },
        getFacing: () => formation.rotation.z * 180 / Math.PI
    };
}

/** Saves the launch defaults (the file's "_default" entry) through shipEditorSave.php. */
async function postDefaults(launch: Partial<LaunchSettings>): Promise<{ ok: boolean; message: string }> {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phpclass: DEFAULT_ENTRY, model: null, launch: Object.keys(launch).length ? launch : null })
        });
        const body = await response.json().catch(() => ({})) as { error?: string };
        return response.ok ? { ok: true, message: 'Defaults saved' } : { ok: false, message: body.error ?? `Not saved (${response.status})` };
    } catch (error) {
        return { ok: false, message: 'Not saved: ' + String(error) };
    }
}

export function editLaunch(options: {
    view: ShipEditorView;
    catalog: ShipModelCatalog;
    canSave: boolean;
    /** The shown faction's ships (its fighters among them). */
    factionShips: () => readonly EditorShip[];
    /** The ship's entry changed (the model panel's Save has something to write). */
    onChange: () => void;
    /** Saves the shown ship's entry (the model panel's Save). */
    saveShip: () => Promise<void>;
}) {
    const { view, catalog } = options;
    const $ = (id: string) => document.getElementById(id)!;
    const panel = $('seLaunch');
    const hangarSelect = $('seLaunchHangar') as HTMLSelectElement;
    const countInput = $('seLaunchCount') as HTMLInputElement;
    const directionSelect = $('seLaunchDirection') as HTMLSelectElement;
    const scopeSelect = $('seLaunchScope') as HTMLSelectElement;
    const inputs = Object.fromEntries(LAUNCH_KEYS.map((key) => [key, $('seLaunch_' + key) as HTMLInputElement])) as Record<keyof LaunchSettings, HTMLInputElement>;
    const status = $('seLaunchStatus');
    const saveButton = $('seLaunchSave') as HTMLButtonElement;
    saveButton.hidden = !options.canSave;
    countInput.value = String(DEFAULT_TEST_FIGHTERS);

    let ship: EditorShip | null = null;
    let test: { icon: ModelledIcon & LaunchFlightIcon; launch: HangarLaunch } | null = null;

    const setStatus = (text: string, error = false) => {
        status.textContent = text;
        status.classList.toggle('is-error', error);
    };
    const editingDefaults = () => scopeSelect.value === 'default';
    /** The settings being edited: the ship's (over the defaults), or the defaults. */
    const shown = (): LaunchSettings => (editingDefaults() || !ship ? catalog.defaultLaunch() : catalog.launchSettings(ship.phpclass));

    const fill = () => {
        saveButton.textContent = editingDefaults() ? 'Save defaults' : 'Save this ship';
        const settings = shown();
        const ownEntry = ship ? catalog.entry(ship.phpclass) : null;
        for (const key of LAUNCH_KEYS) {
            inputs[key].value = String(settings[key]);
            // a ship's own settings need its entry (a model)
            inputs[key].disabled = !editingDefaults() && !ownEntry;
            inputs[key].classList.toggle('is-own', !editingDefaults() && ownEntry?.launch?.[key] !== undefined);
        }
    };

    const fillHangars = () => {
        hangarSelect.textContent = '';
        const hangars = hangarsOf(ship);
        for (const hangar of hangars) {
            const set = ship && catalog.systemPosition(ship.phpclass, hangar.id) !== null;
            hangarSelect.append(new Option(`${hangar.displayName ?? 'Hangar'} #${hangar.id}${set ? '' : ' (no position)'}`, String(hangar.id)));
        }
        // the first with a position
        const positioned = hangars.find((h) => ship && catalog.systemPosition(ship.phpclass, h.id) !== null);
        if (positioned) hangarSelect.value = String(positioned.id);
        if (!hangars.length) hangarSelect.append(new Option('No hangar', ''));
    };

    /** The inputs into the catalog; a value half typed or out of range waits. */
    const change = () => {
        const settings = { ...shown() };
        for (const key of LAUNCH_KEYS) {
            const value = Number(inputs[key].value);
            const [min, max] = LAUNCH_LIMITS[key];
            if (inputs[key].value.trim() === '' || !Number.isFinite(value) || value < min || value > max) {
                setStatus(`${key}: ${min} to ${max}`, true);
                return;
            }
            settings[key] = value;
        }
        if (editingDefaults()) {
            catalog.setDefaultLaunch(launchDiff(settings, { ...DEFAULT_LAUNCH }));
            setStatus('Defaults not saved');
        } else {
            const entry = ship ? catalog.entry(ship.phpclass) : null;
            if (!ship || !entry) return;
            const own = launchDiff(settings, catalog.defaultLaunch());
            if (Object.keys(own).length) entry.launch = own;
            else delete entry.launch;
            catalog.set(ship.phpclass, entry);
            options.onChange();
            setStatus('Not saved (the model panel\'s Save)');
        }
        fill();
        view.requestRender();
    };
    for (const key of LAUNCH_KEYS) inputs[key].addEventListener('input', change);
    scopeSelect.addEventListener('change', () => { fill(); setStatus(''); });

    $('seLaunchReset').addEventListener('click', () => {
        if (editingDefaults()) {
            catalog.setDefaultLaunch({});
            setStatus('Defaults back to the code\'s - not saved');
        } else {
            const entry = ship ? catalog.entry(ship.phpclass) : null;
            if (!ship || !entry?.launch) return;
            delete entry.launch;
            catalog.set(ship.phpclass, entry);
            options.onChange();
            setStatus('This ship uses the defaults - not saved');
        }
        fill();
    });

    saveButton.addEventListener('click', async () => {
        saveButton.disabled = true;
        if (editingDefaults()) {
            setStatus('Saving…');
            const defaults = launchDiff(catalog.defaultLaunch(), { ...DEFAULT_LAUNCH });
            const result = await postDefaults(defaults);
            setStatus(result.ok && !Object.keys(defaults).length ? 'Saved: the defaults are the code\'s' : result.message, !result.ok);
        } else {
            await options.saveShip();
            setStatus('Saved with the model panel (its status says how it went)');
        }
        saveButton.disabled = false;
    });

    const endTest = () => {
        if (!test) return;
        test.launch.cleanUp();
        view.removeIcon(test.icon);
        view.animate(null);
        test = null;
    };

    const runTest = () => {
        endTest();
        const carrierIcon = view.shipIcon;
        const models = view.shipModels;
        if (!ship || !carrierIcon || !models) return;
        if (!catalog.settingsFor(ship.phpclass)) return setStatus('This ship has no 3D model.', true);
        const hangars = hangarsOf(ship);
        if (!hangars.length) return setStatus('This ship has no hangar.', true);
        const hangarId = Number(hangarSelect.value);
        if (catalog.systemPosition(ship.phpclass, hangarId) === null) {
            return setStatus('The hangar\'s position is not set: set it in Manage system locations.', true);
        }
        const fighters = options.factionShips().filter((s) => s.flight && catalog.settingsFor(s.phpclass));
        if (!fighters.length) return setStatus('No fighter of this faction has a 3D model.', true);
        const fighter = fighters[Math.floor(Math.random() * fighters.length)]!;
        const count = Math.min(MAX_TEST_FIGHTERS, Math.max(1, Math.round(Number(countInput.value) || DEFAULT_TEST_FIGHTERS)));
        const icon = testFlight(fighter, count);
        const shown = ship;
        const plan: LaunchPlan = {
            flightIcon: icon,
            carrierIcon: carrierIcon as never, // only its model is read (no riding along here)
            hangarId,
            at: { x: 0, y: 0 },
            facing: -Number(directionSelect.value),
            carrierFacing: 0,
            settings: () => catalog.launchSettings(shown.phpclass),
            canFly: () => true,
            animated: true
        };
        const launch = new HangarLaunch(0, plan, null, () => view.shipModels);
        test = { icon, launch };
        view.addIcon(icon);
        setStatus(`Launching ${fighter.shipClass}`);
        let start: number | null = null;
        view.animate((now) => {
            if (start === null) {
                // the fighters' models first (the first sync loads them)
                if (models.modelLength({ ship: icon.ship, fighterSprite: icon.fighterSprites[0]! }) === null) return true;
                start = now;
            }
            const elapsed = now - start;
            launch.render(0, elapsed);
            return elapsed <= launch.flyMs() + 100;
        });
    };
    $('seLaunchTest').addEventListener('click', runTest);
    $('seLaunchClose').addEventListener('click', () => { panel.hidden = true; });

    /** A new ship (null: none): the panel follows it; its test flight went with the old scene. */
    const setShip = (picked: EditorShip | null) => {
        test = null;
        ship = picked;
        if (!picked) panel.hidden = true;
        fillHangars();
        fill();
        setStatus('');
    };

    const open = () => {
        if (!ship) return;
        panel.hidden = false;
        fillHangars();
        fill();
    };

    return { setShip, open };
}
