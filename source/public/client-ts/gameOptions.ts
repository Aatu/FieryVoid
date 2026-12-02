/* Port of client/gameOptions.js (published as window.gameOptions on game.php).

   THE OPTIONS TAB'S PLAYER PREFERENCES — game.php's bottom log panel.

   The tab used to be SAVE FLEET and hold exactly one thing. It is OPTIONS now, and Save
   Fleet is the section at the bottom of it; this file owns everything ABOVE that: a list
   of checkboxes whose state follows the player from game to game.

   ⭐ ADDING AN OPTION IS ONE ENTRY IN `OPTIONS` AND NOTHING ELSE. The row, its label, its
   default, its persistence and the read-back through gameOptions.get() all fall out of
   that entry - there is no second place to register it and no markup to add to game.php,
   which is the whole point of building a list rather than hand-writing the first checkbox.

   PER PLAYER, NOT PER GAME, and stored in localStorage exactly like the log panel's other
   preferences (botPanel's heights, fleetList's filters, combatLog's filters). Nothing here
   is an ORDER - it changes only what this browser draws - so none of it goes to the server.
   ⚠️ localStorage throws outright in a few privacy configurations, so every access is
   wrapped and a failure just means the defaults stand.

   The legacy file is one IIFE; createGameOptions() is that IIFE, so each call gets its own
   state (the page uses one instance; tests use fresh ones). Calls back into the module go
   through window.gameOptions, as the legacy code's bare `gameOptions` did. */

interface CheckboxOption {
    key: string;
    type?: undefined;
    label: string;
    title: string;
    def: boolean;
    onChange?: (value: boolean) => void;
}

/* `type: "range"` rows (a slider, upstream 2026-12-02) carry min / max / step and keep a NUMBER. */
interface RangeOption {
    key: string;
    type: "range";
    label: string;
    title: string;
    min: number;
    max: number;
    step: number;
    def: number;
    onChange?: (value: number) => void;
}

type GameOption = CheckboxOption | RangeOption;

type OptionValue = boolean | number;

export function createGameOptions() {

    const PREF_KEY = "fv.gameOptions.v1";

    /* ⚠️ THE RENDER IS DEFERRED, THE READ IS NOT. Icons are built inside webglScene.init,
       and a badge can be asked about before jQuery's ready callback has drawn a single
       row - so the values load lazily on the first get() rather than at render time. */
    let values: Record<string, OptionValue> | null = null;

    const OPTIONS: GameOption[] = [
        {
            key: "showIniOverlay",
            label: "Show Initiative Overlay during Movement phase",
            title: "The movement-group number drawn over every unit that has not moved yet",
            def: true,
            onChange: repaintIniOverlay
        },
        {
            key: "playSoundEffects",
            label: "Play sound during Replay",
            title: "Replay sound effects. When off, every replay starts muted - the speaker button on the map still turns them on for that replay",
            def: true,
            onChange: applySoundEffects
        },
        {
            key: "hideMapBackground",
            label: "Never show background",
            title: "Every game opens with the background/terrain images switched off, as the Disable Background button on the map does - that button still turns it back on for the session",
            def: false,
            onChange: applyMapBackground
        },
        /* A SLIDER, not a checkbox (user, 2026-12-02: "a manual toggle field so I can adjust
           further"). `type: "range"` rows carry min / max / step and keep a NUMBER; the card's
           size is this percentage x the screen-size step x the map-zoom shrink (ShipTooltip
           applyScale). */
        {
            key: "shipTooltipSize",
            type: "range",
            label: "Ship tooltip size",
            title: "Size of the ship tooltip card. 100% is the normal size; the card still shrinks a little as the map zooms out",
            min: 60,
            max: 130,
            step: 5,
            def: 100,
            onChange: applyShipTooltipSize
        },
        /* The system card's slider (user, 2026-12-02), under the ship card's. 100% is the card's
           standing 0.75 zoom (SystemCard CARD_ZOOM, where its body text is already 9px - so the
           floor is 80% here, not 60%). Read at every layout(), so the next card shown takes it;
           there is no card open while the player is on the Options tab, so no onChange. */
        {
            key: "systemCardSize",
            type: "range",
            label: "System tooltip size",
            title: "Size of the system tooltip card (hovering a system in a ship window). 100% is the normal size",
            min: 80,
            max: 150,
            step: 5,
            def: 100
        },
        /*{
            key: "translucentShipTooltips",
            label: "See-through ship tooltips (90% opacity)",
            title: "Ship tooltips are drawn at 90% opacity, so the map shows through them. Off: solid",
            def: true,
            onChange: applyShipTooltipOpacity
        }*/
    ];

    function byKey(key: string): GameOption | null {
        for (let i = 0; i < OPTIONS.length; i++) {
            if (OPTIONS[i]!.key === key) return OPTIONS[i]!;
        }
        return null;
    }

    function load(): void {
        const loaded: Record<string, OptionValue> = {};
        values = loaded;
        for (let i = 0; i < OPTIONS.length; i++) {
            loaded[OPTIONS[i]!.key] = OPTIONS[i]!.def;
        }

        try {
            const raw = window.localStorage.getItem(PREF_KEY);
            if (!raw) return;
            const saved = JSON.parse(raw);
            for (const k in loaded) {
                //Only a value of the option's own kind overrides the default: a key written by
                //an older version, or one that has since been retired, must not turn into `false`.
                const option = byKey(k);
                if (isRange(option)) {
                    if (typeof saved[k] === "number" && isFinite(saved[k])) loaded[k] = toRangeValue(option, saved[k]);
                } else if (typeof saved[k] === "boolean") {
                    loaded[k] = saved[k];
                }
            }
        } catch { /* defaults stand */ }
    }

    function isRange(option: GameOption | null): option is RangeOption {
        return !!option && option.type === "range";
    }

    //Clamped to the slider's ends and snapped to its step, so a hand-edited or out-of-date
    //stored number can never size the card to something the slider cannot show.
    function toRangeValue(option: RangeOption, value: unknown): number {
        let n = Number(value);
        if (!isFinite(n)) return option.def;
        n = Math.min(Math.max(n, option.min), option.max);
        return option.min + Math.round((n - option.min) / option.step) * option.step;
    }

    function save(): void {
        try {
            window.localStorage.setItem(PREF_KEY, JSON.stringify(values));
        } catch { /* a preference that cannot be remembered still works this session */ }
    }

    /* The initiative badge is drawn by MovementPhaseStrategy, which is the only thing that
       knows the "one badge per hex, lowest group wins" rule - so the toggle asks IT to
       repaint rather than reaching into the icons itself. Every other phase has already
       cleared the badges (deactivate does it), so there is nothing to repaint there and the
       missing method is the correct answer, not a guard against one.

       ⚠️ requestRender (arch_render_loop_idle_gating): the render loop is idle-gated, so a
       scene mutation made outside the animation list paints nothing until a frame is asked
       for. */
    function repaintIniOverlay(): void {
        const director = window.webglScene && window.webglScene.phaseDirector;
        const strategy = director && director.phaseStrategy;

        if (strategy && typeof strategy.refreshNotMovedMarkers === "function") {
            strategy.refreshNotMovedMarkers();
        }

        if (window.webglScene && window.webglScene.requestRender) {
            window.webglScene.requestRender();
        }
    }

    /* The same switch the speaker button in the map's EW strip throws: gamedata.playAudio,
       which every effect sound checks as it fires. "soundToggled" is how that button learns
       the value changed under it (ReplayPhaseStrategy.onToggleSound raises the same event).

       The button stays a per-replay override and does NOT write back here - this option is
       the standing preference, applied on replay ENTRY by ReplayPhaseStrategy.activate. */
    function applySoundEffects(value: boolean): void {
        if (!window.gamedata) return;
        window.gamedata.playAudio = value;
        window.dispatchEvent(new CustomEvent("soundToggled"));
    }

    /* The same switch the Disable Background button in the map's EW strip throws. That
       button owns #background and the image it restores, so this asks IT to set the state
       rather than touching the element - otherwise the button would not light up.

       Like the sound option, the button stays a per-session override and does NOT write
       back here. EwButtons applies the standing preference itself when it mounts, which is
       later than anything in this file runs, so there is no load-time call to make here. */
    function applyMapBackground(value: boolean): void {
        window.dispatchEvent(new CustomEvent("BackgroundPreferenceChanged", { detail: { off: value } }));
    }

    /* Resizes every card at once (one CSS variable on <html>), then re-anchors the open card and
       the hex picker it may be docked to, as a map zoom would - their size just changed. */
    function applyShipTooltipSize(): void {
        if (!window.ShipTooltip || typeof window.ShipTooltip.applyScale !== "function") return;
        window.ShipTooltip.applyScale();

        const director = window.webglScene && window.webglScene.phaseDirector;
        const strategy = director && director.phaseStrategy;
        if (strategy && typeof strategy.repositionTooltip === "function") strategy.repositionTooltip();
        if (strategy && typeof strategy.repositionSelectFromShips === "function") strategy.repositionSelectFromShips();
    }

    /* A card reads this as it is built (ShipTooltip's constructor); this repaints the ones
       already open - the pinned card the player is looking at while they flip the box.
       Unused while its option above is commented out; kept with it. */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    function applyShipTooltipOpacity(value: boolean): void {
        if (window.ShipTooltip && typeof window.ShipTooltip.applyTranslucency === "function") {
            window.ShipTooltip.applyTranslucency(value);
        }
    }
    void applyShipTooltipOpacity;

    return {

        PREF_KEY: PREF_KEY,

        //Reading an unregistered key is a coding error, not a missing preference: answering
        //`undefined` would silently read as "off" at the call site and switch a feature off
        //for everybody. The registered default is the only honest answer.
        get: function get(key: string): OptionValue {
            if (values === null) load();
            if (!(key in values!)) {
                throw new Error("Unrecognized game option '" + key + "'");
            }
            return values![key]!;
        },

        set: function set(key: string, value: unknown): void {
            if (values === null) load();
            const option = byKey(key);
            if (!option) {
                throw new Error("Unrecognized game option '" + key + "'");
            }

            if (isRange(option)) {
                const num = toRangeValue(option, value);
                if (values![key] === num) return;
                values![key] = num;
                save();
                if (option.onChange) option.onChange(num);
                return;
            }

            const bool = !!value;
            if (values![key] === bool) return;

            values![key] = bool;
            save();
            if (option.onChange) option.onChange(bool);
        },

        /* Draws every registered option into #gameOptionsList. The checkbox carries the key
           on itself, so the change handler is one delegated binding rather than one per row
           - and a row added to OPTIONS later needs no wiring of its own. */
        render: function render(): void {
            const $ = window.$;
            const list = $("#gameOptionsList");
            if (!list.length) return;
            if (values === null) load();

            let html = "";
            for (let i = 0; i < OPTIONS.length; i++) {
                const option = OPTIONS[i]!;
                if (isRange(option)) {
                    //Label first, then the slider and its live readout - a slider is read left
                    //to right, where a checkbox leads its own label.
                    html += "<label class='fv-opt-row fv-opt-row--range' title='" + option.title + "'>"
                        + "<span class='fv-opt-label'>" + option.label + "</span>"
                        + "<input type='range' class='fv-opt-range' data-option='" + option.key + "'"
                        + " min='" + option.min + "' max='" + option.max + "' step='" + option.step + "'"
                        + " value='" + values![option.key] + "'>"
                        + "<output class='fv-opt-value'>" + values![option.key] + "%</output>"
                        + "</label>";
                    continue;
                }
                html += "<label class='fv-opt-row' title='" + option.title + "'>"
                    + "<input type='checkbox' class='fv-opt-check' data-option='" + option.key + "'"
                    + (values![option.key] ? " checked" : "") + ">"
                    + "<span class='fv-opt-label'>" + option.label + "</span>"
                    + "</label>";
            }

            list.html(html);

            if (!list.attr("data-fv-bound")) {
                list.attr("data-fv-bound", "1");
                list.on("change", ".fv-opt-check", function (this: HTMLInputElement) {
                    window.gameOptions.set(String($(this).data("option")), this.checked);
                });
                //"input", not "change": the card resizes WHILE the thumb is dragged, so the
                //player sees the size they are choosing.
                list.on("input", ".fv-opt-range", function (this: HTMLInputElement) {
                    const key = String($(this).data("option"));
                    window.gameOptions.set(key, this.value);
                    $(this).siblings(".fv-opt-value").text(window.gameOptions.get(key) + "%");
                });
            }
        }
    };
}

export type GameOptions = ReturnType<typeof createGameOptions>;

export const gameOptions = createGameOptions();

/* What else loading client/gameOptions.js did: the game.php bootstrap. The generic data-select
   handler in UI/botPanel.js switches the panels and fires "onshow" on the one it reveals;
   savedFleets.js binds its own "onshow" to the same #gameoptions element for the Save Fleet
   section below these rows. */
export function registerGameOptionsBootstrap(): void {
    window.jQuery(function () {
        if (!window.$("#gameOptionsList").length) return;   //lobby, or any page without the panel
        window.gameOptions.render();
    });
}
