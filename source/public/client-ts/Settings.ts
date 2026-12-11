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
            ZoomLevelToStrategic: 0.2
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

function load(): SettingsMap {
    const settings = localStorage.getItem("settings") || "{}";
    return JSON.parse(settings);
}

/** What loading client/Settings.js did: read localStorage and build the instance. */
export function createSettings(): Settings {
    return new Settings(load());
}
