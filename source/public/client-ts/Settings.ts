// Port of client/Settings.js (published as window.Settings, an instance created when the file
// loads, from localStorage "settings"). Keyboard shortcuts and a few view settings.
import { legacyPrototype } from './legacyCompat';

export interface KeyBinding {
    keyCode: number;
    shiftKey: boolean;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SettingsMap = Record<string, any>;

function key(keyCode: number): KeyBinding {
    return { keyCode, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };
}

export class Settings {
    declare settings: SettingsMap;
    // Own properties of every instance, as in the legacy constructor (not prototype methods).
    declare set: (key: string, value: unknown) => void;
    declare save: () => void;

    constructor(settings: SettingsMap) {
        this.settings = {
            ShowAllEW: settings.ShowAllEW || key(87),
            ShowFriendlyEW: settings.ShowFriendlyEW || key(88),
            ShowEnemyEW: settings.ShowEnemyEW || key(89),
            ShowAllBallistics: settings.ShowAllBallistics || key(66),
            ShowFriendlyBallistics: settings.ShowFriendlyBallistics || key(70),
            ShowEnemyBallistics: settings.ShowEnemyBallistics || key(69),
            ToggleLoS: settings.ToggleLoS || key(82),
            ToggleHexNumbers: settings.ToggleHexNumbers || key(72),
            ToggleBackground: settings.ToggleBackground || key(77),
            ToggleSound: settings.ToggleSound || key(83),
            TogglePlayPause: settings.TogglePlayPause || key(32),
            CloseAllWindows: settings.CloseAllWindows || key(27),
            ZoomLevelToStrategic: 0.2,
            // the 3D view's camera: which mouse button drags it sideways (pan) and which turns and tilts it
            // (MouseEvent.button: 0 left, 1 middle, 2 right; webglScene.mouseDown). Read live, no reload needed.
            CameraPanButton: validButton(settings.CameraPanButton, 0),
            CameraRotateButton: validButton(settings.CameraRotateButton, 2),
            // the view a game opens in: '2d' or '3d' (webglScene.init); V or the 2D/3D button still switch
            DefaultView: settings.DefaultView === '3d' ? '3d' : '2d'
        };

        this.set = function (this: Settings, key: string, value: unknown): void {
            if (this.settings[key] === undefined) {
                throw new Error("Unrecognized settings key '" + key + "'");
            }

            console.log("setting key", key, "to", value, typeof value);
            this.settings[key] = value;
        };

        this.save = function (this: Settings): void {
            localStorage.setItem("settings", JSON.stringify(this.settings));
        };
    }

    matchEvent(event: Partial<KeyBinding>): string | undefined {
        return Object.keys(this.settings).find(function (this: Settings, action: string) {

            const def = this.settings[action];
            if (!def || !def.keyCode) {
                return false;
            }

            return def.keyCode === event.keyCode
                && def.shiftKey === event.shiftKey
                && def.altKey === event.altKey
                && def.ctrlKey === event.ctrlKey
                && def.metaKey === event.metaKey;
        }, this);
    }
}

legacyPrototype(Settings, ['matchEvent']);

/** A stored mouse button (0, 1 or 2), else the default. */
function validButton(value: unknown, fallback: number): number {
    return value === 0 || value === 1 || value === 2 ? value : fallback;
}

function load(): SettingsMap {
    const settings = localStorage.getItem("settings") || "{}";
    return JSON.parse(settings);
}

/** What loading client/Settings.js did: read localStorage and build the instance. */
export function createSettings(): Settings {
    return new Settings(load());
}
