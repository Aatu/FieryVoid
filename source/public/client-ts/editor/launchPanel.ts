// Ship editor: the Hangar operations panel's (#seHangar, shipEditor.ts) two tabs, the launch (#seLaunch) and the docking (#seDock), one each from
// editLaunch (path 'launch' / 'dock'). How the shown carrier's fighters fly out of its hangar, or back into it
// (the launch played backwards, with settings of its own: "dock"), in the replay (renderer/hangarLaunch3D.ts),
// and a test of it. Everything below goes for both (the docking's ids seDock..., its entry key "dock").
//
// - The path's settings (shipModelCatalog.ts LaunchSettings) shown are the ship's: its own (the class's
//   entry, "launch": only what differs from the defaults) over the defaults, saved with the rest of its
//   entry by the model panel's Save; Save defaults makes the values shown the defaults (the file's
//   "_default" entry) and drops the ship's own. A change shows at once, in a test playing too.
// - Test animation: one of the faction's fighters that has a 3D model, picked at random, as a flight
//   of `count` fighters in the game's formation, launched out of the picked hangar in the picked
//   direction (from the ship's nose) by the replay's own HangarLaunch. It ends in its place over the
//   ship (stacked over it, as a flight in the carrier's hex is in the game) until the next test.
import { Object3D } from 'three';
import { HangarDock, HangarLaunch, type LaunchFlightIcon, type LaunchPlan } from '../renderer/hangarLaunch3D';
import type { ModelledIcon } from '../renderer/shipModels3D';
import { DEFAULT_ENTRY, DEFAULT_PATH, LAUNCH_KEYS, LAUNCH_LIMITS, type HangarPath, type LaunchSettings, type ShipModelCatalog } from '../renderer/shipModelCatalog';
import type { EditorShip, EditorSystem, ShipEditorView } from './shipEditor';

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

type SystemLike = EditorSystem;

/** A ship's hangars (its systems named "hangar"), by id. */
export function hangarsOf(ship: EditorShip | null): SystemLike[] {
    const systems = ship?.systems;
    if (!systems) return [];
    return (Array.isArray(systems) ? systems : Object.values(systems)).filter((s) => s?.name === 'hangar');
}

/**
 * The directions a hangar launches in (0..5, hex sides clockwise from the ship's facing, as the game's
 * Hangar::$direction): its list to pick from if it has one (a bay opening to several sides), else its one.
 */
export function launchDirections(hangar: EditorSystem | undefined): number[] {
    if (!hangar) return [0];
    return hangar.directions?.length ? [...hangar.directions] : [hangar.direction ?? 0];
}

/** The settings that differ from `b, to keep in the file. */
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
        return { mesh: sprite, hide: () => { sprite.visible = false; }, show: () => { sprite.visible = true; } };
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

/** Saves the launch or docking defaults (the file's "_default" entry) through shipEditorSave.php. */
async function postDefaults(path: HangarPath, launch: Partial<LaunchSettings>): Promise<{ ok: boolean; message: string }> {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phpclass: DEFAULT_ENTRY, model: null, [path]: Object.keys(launch).length ? launch : null })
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
    /** The launch (default) or the docking. */
    path?: HangarPath;
    /** Before a test: the other tab's test flight taken away (one test flight on the board at a time). */
    beforeTest?: () => void;
}) {
    const { view, catalog } = options;
    const path: HangarPath = options.path ?? 'launch';
    const prefix = path === 'dock' ? 'seDock' : 'seLaunch';
    const $ = (id: string) => document.getElementById(id.replace(/^seLaunch/, prefix))!;
    const panel = $('seLaunch');
    const hangarSelect = $('seLaunchHangar') as HTMLSelectElement;
    const countInput = $('seLaunchCount') as HTMLInputElement;
    const directionSelect = $('seLaunchDirection') as HTMLSelectElement;
    // a docking test flight faces the ship's way: no direction to pick
    if (path === 'dock') $('seLaunchDirectionRow').hidden = true;
    const inputs = Object.fromEntries(LAUNCH_KEYS.map((key) => [key, $('seLaunch_' + key) as HTMLInputElement])) as Record<keyof LaunchSettings, HTMLInputElement>;
    const status = $('seLaunchStatus');
    const saveDefaultsButton = $('seLaunchSaveDefaults') as HTMLButtonElement;
    saveDefaultsButton.hidden = !options.canSave;
    countInput.value = String(DEFAULT_TEST_FIGHTERS);

    let ship: EditorShip | null = null;
    let test: { icon: ModelledIcon & LaunchFlightIcon; launch: HangarLaunch | HangarDock } | null = null;

    const setStatus = (text: string, error = false) => {
        status.textContent = text;
        status.classList.toggle('is-error', error);
    };
    /** The settings shown: the ship's own over the defaults. */
    const shown = (): LaunchSettings => (ship ? catalog.pathSettings(path, ship.phpclass) : catalog.defaultPath(path));

    const fill = () => {
        const settings = shown();
        const ownEntry = ship ? catalog.entry(ship.phpclass) : null;
        for (const key of LAUNCH_KEYS) {
            // the field being typed in keeps what is typed (a half-typed "0." is not rewritten)
            if (document.activeElement !== inputs[key]) inputs[key].value = String(settings[key]);
            // a ship's own settings need its entry (a model)
            inputs[key].disabled = !ownEntry;
            inputs[key].classList.toggle('is-own', ownEntry?.[path]?.[key] !== undefined);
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
        fillDirections();
    };

    /** The picked hangar's launch direction(s): a choice only when it has several. */
    const fillDirections = () => {
        const hangar = hangarsOf(ship).find((h) => String(h.id) === hangarSelect.value);
        const directions = launchDirections(hangar);
        directionSelect.textContent = '';
        for (const d of directions) directionSelect.append(new Option(d === 0 ? 'Ahead' : `${d * 60}° (side ${d})`, String(d)));
        directionSelect.disabled = directions.length < 2;
    };
    hangarSelect.addEventListener('change', fillDirections);

    /** The inputs into the catalog; a value half typed or out of range waits. */
    const change = () => {
        const settings = { ...shown() };
        for (const key of LAUNCH_KEYS) {
            const value = Number(inputs[key].value.trim().replace(',', '.')); // a dot or a comma, whatever the locale
            const [min, max] = LAUNCH_LIMITS[key];
            if (inputs[key].value.trim() === '' || !Number.isFinite(value) || value < min || value > max) {
                setStatus(`${key}: ${min} to ${max}`, true);
                return;
            }
            settings[key] = value;
        }
        const entry = ship ? catalog.entry(ship.phpclass) : null;
        if (!ship || !entry) return;
        const own = launchDiff(settings, catalog.defaultPath(path));
        if (Object.keys(own).length) entry[path] = own;
        else delete entry[path];
        catalog.set(ship.phpclass, entry);
        options.onChange();
        setStatus('Not saved (Save, bottom right)');
        fill();
        view.requestRender();
    };
    for (const key of LAUNCH_KEYS) inputs[key].addEventListener('input', change);
    for (const key of LAUNCH_KEYS) inputs[key].addEventListener('blur', () => fill()); // tidied once typed

    /** The ship's own settings dropped: it uses the defaults. */
    const dropOwn = (): boolean => {
        const entry = ship ? catalog.entry(ship.phpclass) : null;
        if (!ship || !entry?.[path]) return false;
        delete entry[path];
        catalog.set(ship.phpclass, entry);
        options.onChange();
        return true;
    };

    $('seLaunchReset').addEventListener('click', () => {
        if (dropOwn()) setStatus('This ship uses the defaults - not saved');
        fill();
    });

    // the values shown become the defaults: this ship then has none of its own
    saveDefaultsButton.addEventListener('click', async () => {
        const settings = shown();
        saveDefaultsButton.disabled = true;
        setStatus('Saving…');
        const defaults = launchDiff(settings, { ...DEFAULT_PATH[path] });
        const result = await postDefaults(path, defaults);
        saveDefaultsButton.disabled = false;
        if (!result.ok) return setStatus(result.message, true);
        catalog.setDefaultPath(path, defaults);
        const hadOwn = dropOwn();
        fill();
        setStatus(hadOwn ? 'Defaults saved - this ship now uses them' : 'Defaults saved');
    });

    const endTest = () => {
        if (!test) return;
        test.launch.cleanUp();
        view.removeIcon(test.icon);
        view.animate(null);
        test = null;
    };

    const runTest = () => {
        options.beforeTest?.();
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
            facing: -Number(directionSelect.value) * 60, // as the game's -hexFacingToAngle
            carrierFacing: 0,
            settings: () => catalog.pathSettings(path, shown.phpclass),
            canFly: () => true,
            animated: true
        };
        // docking: the flight starts in its place (as the launch ends) and flies back into the hangar
        const launch = path === 'dock'
            ? new HangarDock(0, {
                flightIcon: icon, carrierIcon: carrierIcon as never, hangarId, whole: true,
                sprites: icon.fighterSprites as unknown as { hide(): void; show(): void }[],
                settings: plan.settings, canFly: () => true, animated: true
            }, () => view.shipModels)
            : new HangarLaunch(0, plan, null, () => view.shipModels);
        if (path === 'dock') {
            // the docking flight faces the way the ship does, whatever way the hangar opens (its path follows its facing)
            icon.setPosition(plan.at);
            icon.setFacing(0);
            icon.show();
        }
        test = { icon, launch };
        view.addIcon(icon);
        setStatus(`${path === 'dock' ? 'Docking' : 'Launching'} ${fighter.shipClass}`);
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

    /** A new ship (null: none): the panel follows it; its test flight went with the old scene. */
    const setShip = (picked: EditorShip | null) => {
        test = null;
        ship = picked;
        if (!picked) panel.hidden = true;
        fillHangars();
        fill();
        setStatus('');
    };

    /** Shown (its tab in the Hangar operations panel, #seHangar), filled for the ship. */
    const open = () => {
        if (!ship) return;
        panel.hidden = false;
        fillHangars();
        fill();
    };

    /** Its tab left. */
    const close = () => { panel.hidden = true; };

    return { setShip, open, close, endTest };
}
