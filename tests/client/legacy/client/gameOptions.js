"use strict";

/* THE OPTIONS TAB'S PLAYER PREFERENCES — game.php's bottom log panel.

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
   wrapped and a failure just means the defaults stand. */
window.gameOptions = (function () {

    var PREF_KEY = "fv.gameOptions.v1";

    /* ⚠️ THE RENDER IS DEFERRED, THE READ IS NOT. Icons are built inside webglScene.init,
       and a badge can be asked about before jQuery's ready callback has drawn a single
       row - so the values load lazily on the first get() rather than at render time. */
    var values = null;

    var OPTIONS = [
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
           standing 0.75 zoom (SystemCard.js CARD_ZOOM, where its body text is already 9px - so the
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

    function byKey(key) {
        for (var i = 0; i < OPTIONS.length; i++) {
            if (OPTIONS[i].key === key) return OPTIONS[i];
        }
        return null;
    }

    function load() {
        values = {};
        for (var i = 0; i < OPTIONS.length; i++) {
            values[OPTIONS[i].key] = OPTIONS[i].def;
        }

        try {
            var raw = window.localStorage.getItem(PREF_KEY);
            if (!raw) return;
            var saved = JSON.parse(raw);
            for (var k in values) {
                //Only a value of the option's own kind overrides the default: a key written by
                //an older version, or one that has since been retired, must not turn into `false`.
                var option = byKey(k);
                if (isRange(option)) {
                    if (typeof saved[k] === "number" && isFinite(saved[k])) values[k] = toRangeValue(option, saved[k]);
                } else if (typeof saved[k] === "boolean") {
                    values[k] = saved[k];
                }
            }
        } catch (e) { /* defaults stand */ }
    }

    function isRange(option) {
        return !!option && option.type === "range";
    }

    //Clamped to the slider's ends and snapped to its step, so a hand-edited or out-of-date
    //stored number can never size the card to something the slider cannot show.
    function toRangeValue(option, value) {
        value = Number(value);
        if (!isFinite(value)) return option.def;
        value = Math.min(Math.max(value, option.min), option.max);
        return option.min + Math.round((value - option.min) / option.step) * option.step;
    }

    function save() {
        try {
            window.localStorage.setItem(PREF_KEY, JSON.stringify(values));
        } catch (e) { /* a preference that cannot be remembered still works this session */ }
    }

    /* The initiative badge is drawn by MovementPhaseStrategy, which is the only thing that
       knows the "one badge per hex, lowest group wins" rule - so the toggle asks IT to
       repaint rather than reaching into the icons itself. Every other phase has already
       cleared the badges (deactivate does it), so there is nothing to repaint there and the
       missing method is the correct answer, not a guard against one.

       ⚠️ requestRender (arch_render_loop_idle_gating): the render loop is idle-gated, so a
       scene mutation made outside the animation list paints nothing until a frame is asked
       for. */
    function repaintIniOverlay() {
        var director = window.webglScene && webglScene.phaseDirector;
        var strategy = director && director.phaseStrategy;

        if (strategy && typeof strategy.refreshNotMovedMarkers === "function") {
            strategy.refreshNotMovedMarkers();
        }

        if (window.webglScene && webglScene.requestRender) {
            webglScene.requestRender();
        }
    }

    /* The same switch the speaker button in the map's EW strip throws: gamedata.playAudio,
       which every effect sound checks as it fires. "soundToggled" is how that button learns
       the value changed under it (ReplayPhaseStrategy.onToggleSound raises the same event).

       The button stays a per-replay override and does NOT write back here - this option is
       the standing preference, applied on replay ENTRY by ReplayPhaseStrategy.activate. */
    function applySoundEffects(value) {
        if (!window.gamedata) return;
        gamedata.playAudio = value;
        window.dispatchEvent(new CustomEvent("soundToggled"));
    }

    /* The same switch the Disable Background button in the map's EW strip throws. That
       button owns #background and the image it restores, so this asks IT to set the state
       rather than touching the element - otherwise the button would not light up.

       Like the sound option, the button stays a per-session override and does NOT write
       back here. EwButtons applies the standing preference itself when it mounts, which is
       later than anything in this file runs, so there is no load-time call to make here. */
    function applyMapBackground(value) {
        window.dispatchEvent(new CustomEvent("BackgroundPreferenceChanged", { detail: { off: value } }));
    }

    /* Resizes every card at once (one CSS variable on <html>), then re-anchors the open card and
       the hex picker it may be docked to, as a map zoom would - their size just changed. */
    function applyShipTooltipSize() {
        if (!window.ShipTooltip || typeof ShipTooltip.applyScale !== "function") return;
        ShipTooltip.applyScale();

        var director = window.webglScene && webglScene.phaseDirector;
        var strategy = director && director.phaseStrategy;
        if (strategy && typeof strategy.repositionTooltip === "function") strategy.repositionTooltip();
        if (strategy && typeof strategy.repositionSelectFromShips === "function") strategy.repositionSelectFromShips();
    }

    /* A card reads this as it is built (ShipTooltip's constructor); this repaints the ones
       already open - the pinned card the player is looking at while they flip the box. */
    function applyShipTooltipOpacity(value) {
        if (window.ShipTooltip && typeof ShipTooltip.applyTranslucency === "function") {
            ShipTooltip.applyTranslucency(value);
        }
    }

    return {

        PREF_KEY: PREF_KEY,

        //Reading an unregistered key is a coding error, not a missing preference: answering
        //`undefined` would silently read as "off" at the call site and switch a feature off
        //for everybody. The registered default is the only honest answer.
        get: function get(key) {
            if (values === null) load();
            if (!(key in values)) {
                throw new Error("Unrecognized game option '" + key + "'");
            }
            return values[key];
        },

        set: function set(key, value) {
            if (values === null) load();
            var option = byKey(key);
            if (!option) {
                throw new Error("Unrecognized game option '" + key + "'");
            }

            value = isRange(option) ? toRangeValue(option, value) : !!value;
            if (values[key] === value) return;

            values[key] = value;
            save();
            if (option.onChange) option.onChange(value);
        },

        /* Draws every registered option into #gameOptionsList. The checkbox carries the key
           on itself, so the change handler is one delegated binding rather than one per row
           - and a row added to OPTIONS later needs no wiring of its own. */
        render: function render() {
            var list = $("#gameOptionsList");
            if (!list.length) return;
            if (values === null) load();

            var html = "";
            for (var i = 0; i < OPTIONS.length; i++) {
                var option = OPTIONS[i];
                if (isRange(option)) {
                    //Label first, then the slider and its live readout - a slider is read left
                    //to right, where a checkbox leads its own label.
                    html += "<label class='fv-opt-row fv-opt-row--range' title='" + option.title + "'>"
                        + "<span class='fv-opt-label'>" + option.label + "</span>"
                        + "<input type='range' class='fv-opt-range' data-option='" + option.key + "'"
                        + " min='" + option.min + "' max='" + option.max + "' step='" + option.step + "'"
                        + " value='" + values[option.key] + "'>"
                        + "<output class='fv-opt-value'>" + values[option.key] + "%</output>"
                        + "</label>";
                    continue;
                }
                html += "<label class='fv-opt-row' title='" + option.title + "'>"
                    + "<input type='checkbox' class='fv-opt-check' data-option='" + option.key + "'"
                    + (values[option.key] ? " checked" : "") + ">"
                    + "<span class='fv-opt-label'>" + option.label + "</span>"
                    + "</label>";
            }

            list.html(html);

            if (!list.attr("data-fv-bound")) {
                list.attr("data-fv-bound", "1");
                list.on("change", ".fv-opt-check", function () {
                    gameOptions.set(String($(this).data("option")), this.checked);
                });
                //"input", not "change": the card resizes WHILE the thumb is dragged, so the
                //player sees the size they are choosing.
                list.on("input", ".fv-opt-range", function () {
                    var key = String($(this).data("option"));
                    gameOptions.set(key, this.value);
                    $(this).siblings(".fv-opt-value").text(gameOptions.get(key) + "%");
                });
            }
        }
    };
})();

/* game.php bootstrap. The generic data-select handler in UI/botPanel.js switches the panels
   and fires "onshow" on the one it reveals; savedFleets.js binds its own "onshow" to the
   same #gameoptions element for the Save Fleet section below these rows. */
jQuery(function () {
    if (!$("#gameOptionsList").length) return;   //lobby, or any page without the panel
    gameOptions.render();
});
