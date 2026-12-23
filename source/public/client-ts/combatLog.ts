// Port of client/combatLog.js (published as window.combatLog on game.php).
//
// One object literal, as in the legacy file, same keys and order; createCombatLog() builds a fresh one per load.
// registerCombatLogBootstrap() repeats the jQuery ready handler(s) the legacy file registered after the object;
// they now run before the still-legacy files' ready handlers (nothing they touch is set up by those).
// Deliberate, commented change: `var fire`/`var weapon` declared inside logFireOrders' loop are read after it, so they are one `let` each before the loop.


// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { ShipSystem, Weapon } from './model/shipSystem';
import type { DamageEntry, FireOrder } from './types/entries';
import { getSystemArray, getSystemAt, itemAt, items, valuesOf } from './model/accessors';
import type { Ship } from './model/ship';
import { GROUPED_REPLAY_KINDS, groupedKindOf, type GroupedReplayKind } from './groupedReplayKinds';
type Any = any;

type DamageIndex = ReturnType<Window['weaponManager']['buildDamageIndex']>;
/** One victim's share of a fire group's damage: the rows weaponManager.getDamagesCausedBy fills. */
interface ShipDamages { ship: Ship; damages: DamageEntry[] }
/** One printed turn: replay.php's ships and their fire orders, grouped by groupByShipAndWeapon. */
interface CachedLog { allFireOrders: FireOrder[][]; ships: Ship[] }
/** replay.php's answer, as the log reads it (raw ship JSON, not Ship instances). */
interface ReplayResponse { ships: Ship[]; turn: number }
/** What the turn-stepper methods read through `this` (the combat log itself). */
interface TurnView { displayedTurn: number | null }

export function createCombatLog() {
return {

    displayedTurn: null as number | null,
    critsShown: {} as Record<string, number[]>, // ship id -> ids of the systems whose crit or dropout is already printed
    critAnimations: {} as Record<string, Array<number | string>>, // ship id -> system ids (AllWeaponFireAgainstShipAnimation) //Just a convenient place to have this array for AllWeaponFireAgainstShipAnimation to use
    logCache: {} as Record<string, CachedLog>, // key: turn number, value: processed fire order data

    /* ── PRINTED-LOG VIEW STATE (LOG_PANEL_REDESIGN_PLAN.md Stage 2b/2c) ──────────
       Sort and filters are PURE PRESENTATION and are applied in showLog ONLY. They must
       never reach groupByShipAndWeapon, which is the canonical RESOLUTION order shared
       with the replay animation. Remembered across sessions, so a player who always
       reads by attacker does not re-pick it every game. */
    sortMode: 'resolution',
    sideFilter: 'all',
    hitsOnly: false,
    findText: '',
    hiddenCount: 0,

    // Damage lists longer than this start collapsed - one alpha strike against a big hull
    // can otherwise be thirty lines and push every other entry off a 150px panel.
    //Commented out below for now, but I'll keep the idea in for now.
    COLLAPSE_ROWS_OVER: 4,

    /* ⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md Item 1 - WHICH FIRE ORDERS ARE HYPERSPACE EVENTS, and
       which WAY through hyperspace each one goes. The value is a CSS class suffix, not a colour:
       logPanel.css owns the two literals (#e1b000 / #00b8e6), which are the same values the map
       markers use. See the note at the header in logFireOrders for why this exists.

         leaving  - out of the battle. A yellow jump point opening or closing (JumpVortex), a ship
                    completing its jump (HyperspaceJump), and a drive failing while it tried
                    (JumpFailure). The arrival path never writes any of the three.
         arriving - into the battle. A blue doorway opening or closing (JumpVortexExit), including
                    an Ancient / Shadow / BSG / Star Wars hull phasing in through one of its own.

       ⚠️ A DAMAGECLASS ADDED HERE MUST ALSO BE ADDED TO weaponManager.doShortLogText, or the entry
       will head HYPERSPACE: and then go on to describe itself as a Ramming Attack that hit. */
    HYPERSPACE_LOG_KINDS: {
        'JumpVortex': 'leaving',
        'HyperspaceJump': 'leaving',
        'JumpFailure': 'leaving',
        'JumpVortexExit': 'arriving'
    } as Record<string, string>,

    /* ⭐ A LOG LINE NEVER SHARES AN ENTRY WITH A DIFFERENT KIND OF LOG LINE. Both groupings - the printed
       log's groupByShipAndWeapon and the replay stream's (AllWeaponFireAgainstShipAnimation) - key on the
       shooter, the weapon's class and the mode, and most log lines ride their unit's own Ramming Attack. So
       an Inadequate Hangar report, a Political Officer's speech and a hangar escape on one carrier in one
       turn folded into ONE entry, printed under whichever order came last (a speech heads "SPEECH!:" and
       drops the ship name the others' sentences continue from). logKindKey is the suffix both keys add:
         - a log-line kind (weaponManager.doShortLogText) adds its damage class, so different kinds part.
           Orders of ONE kind still group, and some kinds rely on it: a terrain crash into a flight is one
           order per fighter with the text on the first, and inadequate-landing damage links to whichever of
           the carrier's Inadequate Hangar orders DBManager::submitDamages finds first;
         - a kind listed here adds its order id, so every order is its own entry. Only for kinds whose every
           order is a complete sentence with 0 shots (so no damage ever links to it).
       Ordinary fire adds '' and groups exactly as it always has. */
    STANDALONE_LOG_KINDS: {
        'HangarEscape': true,
        'PoliticalSpeech': true,
        'RedlineLanding': true,
        'WarLeader': true,
        'AnalystScan': true,
        'LuckyCaptain': true,
        'EMStorm': true, //EM_STORM_PLAN.md: one complete sentence per unit, 0 shots
        'GravityWellPull': true //GRAVITY_WELL_PLAN.md: one sentence per unit pulled, 0 shots
    } as Record<string, boolean>,

    logKindKey: function logKindKey(fire?: FireOrder, shooter?: Ship) {
        if (!fire || !window.weaponManager.doShortLogText(fire, shooter)) return '';
        if (window.combatLog.STANDALONE_LOG_KINDS[fire.damageclass]) return '-' + fire.id;
        return '-' + fire.damageclass;
    },

    /* ⭐ SERVER-AUTHORED pubnotes CANNOT COLOUR A SHIP NAME, BECAUSE THE COLOUR IS PER-VIEWER.
       gamedata.getShipLogColorCss answers in the READER's terms - green for mine, blue for an
       ally, red for an enemy in a 2-team game, the absolute team palette for an observer - and
       the server has no idea who is reading. So a handler that wants a unit named in a pubnotes
       row (EdfExposure is the first) emits a BARE link span:

           <span class="shiplink" data-id="123">Traveler</span>

       and this fills the style in on the way to the DOM, exactly as the FIRE:/at <target> parts
       of an ordinary entry are coloured. The inline style wins over `#log .shiplink`'s flat
       #deebff, and the span joins the same markup the panel already treats as a ship name (the
       collapse handler skips clicks on it, and it is what a real link handler would hook).

       ⚠️ Cheap by design - one indexOf on notes that already exist, and no work at all for the
       overwhelming majority of pubnotes, which name no ship. An unknown id is left exactly as
       it came so a stale note can never blank a name. */
    colourShipLinksInNotes: function colourShipLinksInNotes(notes?: string) {
        if (!notes || notes.indexOf('shiplink') === -1) return notes;

        return notes.replace(/<span class="shiplink" data-id="(\d+)">/g, function (whole, id: string) {
            let linked = window.gamedata.getShip(parseInt(id, 10));
            if (!linked) return whole;
            return '<span class="shiplink" data-id="' + id + '" style="'
                 + window.gamedata.getShipLogColorCss(linked) + '">';
        });
    },

    PREF_KEY: 'fv.combatLog.view',

    // Clears the LIVE replay stream only (#logLive). The printed log (#LogActual) owns its
    // own lifecycle via showCurrent / showLog and must not be touched here.
    onTurnStart: function onTurnStart() {
        /* ONE selector, and not a class selector at that. This used to be a pair -
           $('#log > .logentry') plus $('#log > ul') - because logFireOrders emitted its
           damage <ul> as a SIBLING of the .logentry div, so removing the entries left
           orphaned damage lists with their "FIRE:" headers stripped off. The <ul> is
           nested inside its entry now (Stage 2e) and the live stream has a container of
           its own, so emptying that container is the whole job. */
        window.$('#logLive').empty();
        window.combatLog.updateTurnControls();
    },

    logDestroyedShip: function logDestroyedShip(ship: Ship, jumped?: boolean) {

        // a jump heads HYPERSPACE:, in the leaving yellow, as the other hyperspace lines (logFireOrders)
        let html = '<div class="logentry"><span class="destroyed">';

        // When the name is only a number, it might not be interpreted as a string.
        // In that case, the toUpperCase goes wrong.
        // Make certain the name is a string.
        if (typeof ship.name == 'string' || (ship.name as Any) instanceof String) {
            if (jumped) {
                html += '<span class="logheader hyperspace leaving">HYPERSPACE: </span>' + '<span class="shiplink" data-id="' + ship.id + '" >' + (ship.name as Any).toUpperCase() + '</span> <span style="color: #cc8500; font-weight: bold;">HAS JUMPED TO HYPERSPACE</span></span>';
            } else {
                html += '<span class="shiplink" data-id="' + ship.id + '" >' + ship.name.toUpperCase() + '</span> IS DESTROYED</span>';
            }
        } else {
            if (jumped) { // ts-client-fixes: String() - a numeric name has no toUpperCase (legacy threw here, in the branch meant for it)
                html += '<span class="logheader hyperspace leaving">HYPERSPACE: </span>' + '<span class="shiplink" data-id="' + ship.id + '" >' + String(ship.name).toUpperCase() + '</span> <span style="color: #cc8500; font-weight: bold;">HAS JUMPED TO HYPERSPACE</span></span>';
            } else {
                html += '<span class="shiplink" data-id="' + ship.id + '" >' + ship.name + '</span> IS DESTROYED</span>';
            }
        }

        let element = window.$(html).appendTo("#logLive");  //Changed to append - DK

        window.combatLog.scrollLiveToBottom();
        return element;

    },

    /** "HANGAR OPERATIONS: <carrier> launched <flight> (6x Frazi)" - the replay's launch (ReplayAnimationStrategy.animateHangarLaunches). */
    logHangarLaunch: function logHangarLaunch(carrier: Ship, flight: Ship) {
        const craft = Object.values(flight.systems ?? {}) as { displayName?: string; destroyed?: boolean }[];
        const name = craft[0]?.displayName ?? flight.shipClass;
        const count = craft.filter((c) => !c.destroyed).length || craft.length;
        const html = '<div class="logentry" style="' + window.combatLog.logRailStyle(carrier) + '">'
            + '<span class="logheader hangar" style="' + window.gamedata.getShipLogColorCss(carrier) + '">HANGAR OPERATIONS: </span>'
            + '<span class="shiplink" data-id="' + carrier.id + '" >' + carrier.name + '</span> launched '
            + '<span class="shiplink" data-id="' + flight.id + '" >' + flight.name + '</span> (' + count + 'x ' + name + ')</div>';
        const element = window.$(html).appendTo("#logLive");
        window.combatLog.scrollLiveToBottom();
        return element;
    },

    /* #logLive is the box that actually scrolls. This used to be
       $("#log").scrollTop($("#log")[0].scrollHeight) and was a NO-OP: #log was
       overflow-y:visible, and a box that does not clip cannot scroll, so the live stream
       simply overflowed the panel instead of following the newest entry. */
    scrollLiveToBottom: function scrollLiveToBottom() {
        let live = document.getElementById("logLive");
        if (live) live.scrollTop = live.scrollHeight;
    },

    /* The 3px allegiance rail on a log entry, from the SAME source as the "FIRE:" header's
       colour - so the rail follows getShipLogColorCss through all three of its arms
       (observer / 2-team participant / 3+-team participant) instead of being a second,
       CSS-only gate that only 2-team games would ever see. See arch_team_colour_logic. */
    logRailStyle: function logRailStyle(ship: Ship) {
        if (!ship) return '';
        let m = /color\s*:\s*([^;]+)/.exec(window.gamedata.getShipLogColorCss(ship));
        return m ? 'border-left-color:' + m[1] + ';' : '';
    },

    /* The craft an Energy Draining Field dropped out of `target` THIS turn, as coloured name
       spans ready for the log's fighter row. Empty for every order that is not a drain report,
       and for every game without a Walker in it, which is what keeps it free.

       ⚠️ `crit.turn == fire.turn` EXACTLY, not shipManager.criticals.hasCriticalOnTurn: a
       DisengagedFighter is PERMANENT (turnend 0) and that helper's test is `crit.turn <= turn`,
       so it answers true for every turn after the craft left - which would re-list the same
       fighters under every later drain report.

       ⚠️ Deduped through combatLog.critsShown, the same tracker the damage path uses, so a craft
       that dropped out under fire is never also claimed by the field (and vice versa - whichever
       entry renders first wins). The two cannot overlap today, because
       EdfExposure::rollDropouts skips a craft already destroyed or disengaged, but entries are
       printed in sort order and the guard costs one array lookup. */
    getEdfDropoutNames: function getEdfDropoutNames(fire?: FireOrder, target?: Ship) {
        if (!fire || fire.damageclass !== 'EdfExposure') return [];
        if (!target || !target.systems) return [];
        if (!target.flight && !(target.flightSize > 0)) return [];

        let names: string[] = [];
        for (const craft of valuesOf(target.systems)) {
            if (!craft || !craft.criticals) continue;
            if (window.combatLog.critsShown[target.id]?.includes(craft.id)) continue;

            let dropped = false;
            for (const crit of valuesOf(craft.criticals)) {
                if (crit.phpclass === 'DisengagedFighter' && Number(crit.turn) === Number(fire.turn)) {
                    dropped = true;
                    break;
                }
            }
            if (!dropped) continue;

            names.push('<span class="critical">' + window.shipManager.systems.getDisplayName(craft) + '</span>');
            if (!window.combatLog.critsShown[target.id]) window.combatLog.critsShown[target.id] = [];
            (window.combatLog.critsShown[target.id] as number[]).push(craft.id); // set just above
        }
        return names;
    },

    // damageIndex is optional: showLog builds one for the whole printed log so each order is a
    // map lookup instead of a full fleet sweep. The replay path (LogAnimation) renders one group
    // at a time and passes none, which keeps the original sweep.
    // asRow: one ROW of a grouped kind's entry (logGroupedEntry) - no header label (the entry's own header names the
    // kind), wrapped as a .loggroupedrow rather than a .logentry, and always returned as markup.
    logFireOrders: function logFireOrders(orders?: FireOrder | FireOrder[], printedLog: boolean = false, ships: Ship[] | null = null, damageIndex: DamageIndex | null = null, asRow: boolean = false) {

        orders = ([] as FireOrder[]).concat(orders as FireOrder | FireOrder[]); // TYPE-ODDITY: undefined would make a one-element [undefined]; every caller passes orders

        //fire.x != "null" && otherFire.x == fire.x && fire.y != "null"
        let count = 0;
        let ship = window.gamedata.getShip((orders[0] as FireOrder).shooterid); // a group has at least one order
        let target = window.gamedata.getShip((orders[0] as FireOrder).targetid);

        // The terrain's own return damage from a collision is bookkeeping rather than an attack -
        // see weaponManager.isTerrainReturnDamage. The replay path already filters it out before it
        // reaches an animation or a log entry; this catches the PRINTED log, which reads fire orders
        // straight from replay.php and so never passes through that filter.
        if (orders.every(function (fire: FireOrder) { return window.weaponManager.isTerrainReturnDamage(fire); })) {
            return null;
        }

        let shots = 0;
        let shotshit = 0;
        let shotsintercepted = 0;
        /*let's count orders as well!*/
        let ordersC = 0;
        let ordersChit = 0;
        let ordersCintercepted = 0;

        let damages = Array();
        let lowC = 100000;
        let highC = -100000;
        let notes = "";
        let notesSeen: string[] = [];
        let totalInterceptPenalty = 0;
        let totalInterceptorsCount = 0;
        let tooltipTextParts: string[] = [];
        let rollsTooltipTextParts: string[] = [];
        let shotIndex = 1;

        // ts-client-fixes: the loop below switches the LIVE weapon into each order's mode to print it; every weapon goes back to
        // the mode it was in once the header is written (printing a past turn re-armed the player's weapon in that turn's mode)
        const modesBefore = new Map<Any, Any>();
        const restoreModes = () => modesBefore.forEach(function (mode: Any, w: Any) {
            let guard = w.firingModes ? Object.keys(w.firingModes).length : 1;
            while (mode != w.firingMode && guard-- > 0) w.changeFiringMode();
        });
        let fire: Any, weapon: Any; // fire: a FireOrder, weapon: a Weapon, both assigned in the loop (definite-assignment analysis can't follow). Legacy declared both with var inside the loop and reads them after it
        for (let a in orders) {

            count++;
            fire = orders[a];

            weapon = window.shipManager.systems.getSystem(ship, fire.weaponid);


            //Defensive: an order naming a mode this weapon does not declare made the loop below
            //spin forever and hang the tab. The Chameleon fire-order remap can produce exactly that
            //(a Twin Array in mode 2 substituted by a single-mode Plasma Accelerator) and is clamped
            //server-side, but nothing structurally prevents another source of it, and the cost of
            //being wrong here is the whole page. changeFiringMode() cycles, so the number of
            //declared modes is a complete bound: if it has not matched after one full cycle, it
            //never will.
            if (!weapon) continue;
            if (!modesBefore.has(weapon)) modesBefore.set(weapon, weapon.firingMode); // ts-client-fixes: put back below
            let modeIteration = fire.firingMode; //change weapons data to reflect mode actually used
            if (modeIteration != weapon.firingMode) {
                let modeGuard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
                while (modeIteration != weapon.firingMode && modeGuard-- > 0) { //loops until the correct mode is found
                    weapon.changeFiringMode();
                }
            }

            shots += fire.shots;
            shotshit += fire.shotshit;
            shotsintercepted += fire.intercepted;
            if (fire.shots > 0) ordersC += 1;
            if (fire.shotshit > 0) ordersChit += 1;
            if (fire.intercepted > 0) ordersCintercepted += 1;
            window.weaponManager.getDamagesCausedBy(fire, damages, ships, damageIndex);
            let needed = fire.needed;
            //if (needed < 0) needed = 0; //I skip this - if intercepted below 0, let's show it.
            if (fire.shots > 0) { //ignore hit chance of purely technical fire orders
                if (needed < lowC) lowC = needed;
                if (needed > highC) highC = needed;

                let interceptPenalty = 0;
                let interceptorsCount = 0;

                if (fire.notes) {
                    let match = fire.notes.match(/Interception: (\d+) sources:(\d+)/);
                    if (match) {
                        interceptPenalty = parseInt(match[1], 10);
                        interceptorsCount = parseInt(match[2], 10);
                    }
                }

                totalInterceptPenalty += interceptPenalty;
                totalInterceptorsCount += interceptorsCount;

                if (interceptorsCount > 0) {
                    let wWord = interceptorsCount === 1 ? "shot" : "shots";
                    tooltipTextParts.push("Shot " + shotIndex + ": -" + interceptPenalty + "% (" + interceptorsCount + " intercepting " + wWord + ")");
                } else {
                    tooltipTextParts.push("Shot " + shotIndex + ": No interception");
                }
                shotIndex++;

                let rollRegex = /rolled: (\d+), needed: (\d+)/g;
                let rollMatch;
                while ((rollMatch = rollRegex.exec(fire.notes)) !== null) {
                    let rolled = parseInt(rollMatch[1]!, 10);
                    let needed = parseInt(rollMatch[2]!, 10);
                    let rollText = "Shot " + (rollsTooltipTextParts.length + 1) + ": " + rolled;
                    if (rolled <= needed) {
                        rollText = "<span style='color: limegreen; font-weight: bold;'>" + rollText + "</span>";
                    }
                    rollsTooltipTextParts.push(rollText);
                }
            }

            /* A grouped kind's row (asRow) prints each DIFFERENT note once: three Defensive webs from one weapon all say
               the same sentence (user 2026-12-13). Ordinary entries still print every order's note - a repeat there
               can be news ("intercepted" twice). */
            if (fire.pubnotes && !(asRow && notesSeen.indexOf(fire.pubnotes) !== -1)) {
                notes += fire.pubnotes + " ";
                notesSeen.push(fire.pubnotes);
            }
        }

        // The FIRE: header is keyed on the shooter; see gamedata.getShipLogColorCss
        // for the observer / 2-team / 3+-team rule it follows.
        let fireColor = window.gamedata.getShipLogColorCss(ship);

        /* ⭐⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md §2 (Item 1, user request 2026-09-17) - A HYPERSPACE
           EVENT IS NOT FIRE, AND THE HEADER SAYS SO.

           Opening a jump point, closing one, and leaving through one are not shots - they are log
           lines wearing a fire order's clothes (writeVortexLogOrder / doHyperspaceJump), which is
           why doShortLogText already suppresses the "firing 1x Ramming Attack" wording for every
           one of them. The header was the last place the entry still claimed to be an attack.

           ⭐ THE COLOUR FOLLOWS THE MAP MARKER, and that is the whole rule: #e1b000 is the yellow
           BallisticIconContainer paints a departure jump point in, #00b8e6 is the blue it paints an
           arrival one in. A player reading the log is looking at the same two colours on the map.
           Do not introduce a third blue or a second yellow for this - both values are quoted in
           tactical.css and logPanel.css already, and the rule those files state holds here.

           ⚠️ THIS IS THE ONE HEADER THAT IS NOT TEAM-COLOURED. Every other entry takes the
           SHOOTER's allegiance colour (fireColor above). Trading that away is deliberate and it is
           affordable for exactly one reason: the 3px allegiance rail on the entry comes from the
           same source and is untouched, so the owner of the event is still readable at a glance.
           If the rail is ever restyled, this decision has to be revisited with it. */
        let hyperspaceKind = window.combatLog.HYPERSPACE_LOG_KINDS[fire.damageclass] || null;
        /* OFFICERS_PLAN.md Stage 25 - an Expert Political Officer's speech is not fire either: "SPEECH:", in the shooter's colour, and
           then its sentence as the server wrote it ("The Political Officer on-board <ship> begins ...") - it names the ship itself, so
           the shooter's name is not printed ahead of it. */
        //Stage 34: an Expert War Leader's ability is told the same way, under "WAR LEADER!:" - its sentence names his ship
        let isWarLeader = fire.damageclass === 'WarLeader';
        //Stage 35: an Expert Analyst's cargo scan the same way, under "CARGO SCAN:" - its sentence names his ship
        let isAnalyst = fire.damageclass === 'AnalystScan';
        //Stage 37: a Lucky Captain's feat the same way, under "LUCKY CAPTAIN:" - its sentence names his ship
        let isLucky = fire.damageclass === 'LuckyCaptain';
        //EM_STORM_PLAN.md: what an EM storm did to a unit, under "EM STORM:" - its sentence names the unit (EMStorm::logResult)
        let isStorm = fire.damageclass === 'EMStorm';
        //GRAVITY_WELL_PLAN.md: a Gravity Well's pull, or a unit falling in, under "GRAVITY WELL:" - its sentence names the unit
        let isGravity = fire.damageclass === 'GravityWellPull' || fire.damageclass === 'GravityWellCollision';
        let isSpeech = fire.damageclass === 'PoliticalSpeech' || isWarLeader || isAnalyst || isLucky || isStorm || isGravity;
        let headerLabel = hyperspaceKind ? 'HYPERSPACE: ' : (isWarLeader ? 'WAR LEADER!: ' : (isAnalyst ? 'CARGO SCAN: '
            : (isLucky ? 'LUCKY CAPTAIN: ' : (isStorm ? 'EM STORM: ' : (isGravity ? 'GRAVITY WELL: ' : (isSpeech ? 'SPEECH!: ' : 'FIRE: '))))));
        let headerClass = hyperspaceKind ? 'logheader hyperspace ' + hyperspaceKind : 'logheader fire';
        //The hyperspace colours live in logPanel.css, keyed off the class - an inline literal here
        //would be a fourth copy of two values the stylesheets already own.
        let headerStyle = hyperspaceKind ? '' : fireColor;

        /* The entry's OPENING TAG is assembled at the very bottom of this function, not
           here: the collapse class depends on how many damage rows come out of the loop
           below, and the rail colour is easier to read next to the header colour it comes
           from. `html` is the entry's INNER markup from this point on. */
        let html = (asRow ? '' : '<span class="' + headerClass + '" style="' + headerStyle + '">' + headerLabel + '</span>') + '<span>';
        if (!isSpeech) html += '<span class="shiplink" data-id="' + ship.id + '" >' + ship.name + '</span>';

        let counttext = count > 1 ? count + "x " : "";

        let tooltipAttr = "";
        if (totalInterceptorsCount > 0) {
            let wWord = totalInterceptorsCount === 1 ? "shot" : "shots";
            let summaryText = 'Interception: ' + totalInterceptorsCount + " " + wWord + ' applied a -' + totalInterceptPenalty + '% hit penalty.';
            let tooltipText = summaryText;

            // If there's more than one shot, append the per-shot breakdown
            if (shotIndex > 2) {
                tooltipText += "\n" + tooltipTextParts.join("\n");
            }

            tooltipAttr = ' class="intercept-tooltip" data-tooltip="' + tooltipText + '"';
        } else {
            tooltipAttr = '';
        }

        let rollsTooltipAttr = "";
        if (rollsTooltipTextParts.length > 0) {
            let rollsTooltipText = "Dice Rolls";
            rollsTooltipText += "\n" + rollsTooltipTextParts.join("\n");
            rollsTooltipAttr = ' class="intercept-tooltip" data-tooltip="' + rollsTooltipText + '"';
        }

        let chancetext = "";
        if (lowC !== 100000) {
            if (lowC == highC) chancetext = "<span" + tooltipAttr + ">Chance to hit: " + lowC + "%</span>";
            else chancetext = "<span" + tooltipAttr + ">Chance to hit: " + lowC + "% - " + highC + "%</span>";
        }

        if (!target) chancetext = "";

        let intertext = "";
        if (shotsintercepted > 0) {
            if (ordersC != shots) {
                intertext = ', <span>' + ordersCintercepted + '(' + shotsintercepted + ') intercepted</span>';
            } else {
                intertext = ', <span>' + shotsintercepted + ' intercepted</span>';
            }
        }

        let targettext = "";
        if (target) {
            // Same helper as the FIRE: header above, so shooter and target read
            // consistently within one log line.
            let targetColor = window.gamedata.getShipLogColorCss(target);
            targettext = '<span> at </span><span class="shiplink target" data-id="' + target.id + '" style="' + targetColor + 'font-weight:normal;">' + target.name + '</span>';
        }

        let shottext = "";
        //if (target) shottext = ', ' + shotshit + '/' + shots + ' shots hit' + intertext + '.';
        //if (target) shottext = ', ' + ordersChit + '(' +shotshit + ')/' + ordersC + '(' +shots + ') shots hit' + intertext + '.';
        if (target) {
            let shotContent = "";
            if (ordersC != shots) {
                shotContent = ordersChit + '(' + shotshit + ')/' + ordersC + '(' + shots + ') shots hit';
            } else {
                shotContent = shotshit + '/' + shots + ' shots hit';
            }

            if (rollsTooltipAttr !== "") {
                shottext = ', <span' + rollsTooltipAttr + '>' + shotContent + '</span>' + intertext + '.';
            } else {
                shottext = ', ' + shotContent + intertext + '.';
            }
        }

        let notestext = "";
        if (notes) notestext = '<span class="pubotes">' + window.combatLog.colourShipLinksInNotes(notes) + '</span>';

        let shortText = false;
        if (window.weaponManager.doShortLogText(fire, ship)) shortText = true;

        // A crash into a fighter flight is split server-side into one fire order per fighter, but
        // only the first carries the "COLLISION!" pubnotes and DBManager::submitDamages hangs every
        // fighter's damage off that same first order. In short form the rest have nothing left to
        // say, so drop them rather than print a bare "FIRE: <terrain>" line. The replay path calls
        // this one group at a time, so it is that path these empties would otherwise show up in.
        if (shortText && !notes && damages.length === 0 && fire.damageclass === "TerrainCrash") {
            restoreModes();
            return null;
        }

        //Some orders don't need the full log text, e.g. Reactor overload, hyperspace jump.
        if (shortText) {
            html += notestext;
        } else {
            if (window.mathlib.arrayIsEmpty(weapon.missileArray)) {
                html += ' firing ' + counttext + weapon.displayName + ' (' + weapon.firingModes[weapon.firingMode] + ') ' + targettext + '. ' + chancetext + shottext + notestext;
            } else {
                html += ' firing ' + counttext + weapon.missileArray[weapon.firingMode].displayName + targettext + '. ' + chancetext + shottext + notestext;
            }
        }

        html += '<span class="notes"> ' + (fire.notes ?? '') + '</span>'; // ts-client-fixes: a missing note printed "undefined"
        restoreModes();
        //  html += damagehtml;
        html += '</span>';

        /* THE DAMAGE LIST IS A CHILD OF THE ENTRY, NOT A SIBLING (Stage 2e). It used to be
           emitted after the entry's </div>, which is what forced onTurnStart to run two
           selectors and made a per-entry collapse impossible - there was no element that
           contained an entry AND its damage. Built into its own string so the row count is
           known before the entry's opening tag is written. */
        let damageList = "";
        let damageRows = 0;

        if (damages.length > 0) {
            damageList += "<ul>";

            for (let i in damages) {
                let victim = damages[i].ship;
                let totaldam = 0;
                let armour = 0;
                let criticalshtml = ""; //Needs to be outside of damage block below to prevent overwriting.
                // Combined "Fighters disengaged / destroyed:" row. Collected as two
                // lists of coloured name spans so disengaged (orange) always lists
                // before destroyed (red) regardless of damage-entry processing order;
                // joined with the header at emit time.
                let disengagedFighters: string[] = [];
                let destroyedFighters: string[] = [];
                let damagehtml = "";
                // Capacity spent soaking this fire order by shield projections (Thirdspace /
                // Thought / Trek) and by Shadow diffuser tendrils. Each reported on its own line -
                // see the exclusion below.
                let shieldAbsorbed = 0;
                let tendrilAbsorbed = 0;
                for (let a in damages[i].damages) {

                    let d = damages[i].damages[a];

                    // A shield projection or a diffuser tendril records what it absorbed as a damage
                    // entry on ITSELF, tagged with its own class (the absorbDamage() of
                    // ThirdspaceShield / ThoughtShield / TrekShieldProjection / DiffuserTendril).
                    // That is absorber capacity spent, not damage to the ship, so it must stay out
                    // of the ship's damage total - and out of the criticals and destroyed-systems
                    // lists, which these systems never join. Each gets its own line below, so a
                    // fully absorbed shot no longer reads as if nothing happened.
                    if (d.damageclass === "ThirdspaceShield"
                        || d.damageclass === "ThoughtShield"
                        || d.damageclass === "TrekShieldProjection") {
                        shieldAbsorbed += Number(d.damage); // never string-concatenate a JSON value
                        continue;
                    }
                    // A fighter's Shield Projection (TrekShieldFtr) and diffuser tendril (TendrilFtr) keep
                    // their capacity in individual notes, so their row is a LOG-ONLY marker: damage 0,
                    // the absorbed amount carried in `shields` (see their absorbDamage()).
                    if (d.damageclass === "TrekShieldFtr") {
                        shieldAbsorbed += Number(d.shields) || 0;
                        continue;
                    }
                    if (d.damageclass === "Tendril") {
                        tendrilAbsorbed += Number(d.damage);
                        continue;
                    }
                    if (d.damageclass === "TendrilFtr") {
                        tendrilAbsorbed += Number(d.shields) || 0;
                        continue;
                    }

                    let system = window.shipManager.systems.getSystem(window.gamedata.getShip(d.shipid), d.systemid);
                    // A damage row whose ship or system cannot be resolved on this page must not be
                    // able to kill the whole log: sufferedCritThisTurn() dereferences .criticals
                    // immediately, so one unresolvable row threw a TypeError out of logFireOrders
                    // and the viewer lost EVERY entry, including their own shots. Mirrors the null
                    // guards on the server-side damage/critical loaders. (Seen with Chameleon
                    // phantom rows, which are stored under a negative shipid that no client knows —
                    // fixed at source in stripForJsonDisguised, guarded here as well.)
                    if (!system) continue;
                    let damageDone = d.damage - d.armour;
                    let damageStopped = d.armour;
                    /*healing is up, so negative values are just fine
                    if (damageDone < 0) {
                        damageStopped = d.damage;
                        damageDone = 0;
                    }
                    */
                    /*if (d.damage-d.armour<=0) continue;*/

                    totaldam += damageDone; //d.damage-d.armour;
                    armour += damageStopped; //d.armour;
                    let comma = ",";

                    //New section to create critical entries when damage is done but system no destroyed.
                    let firstCrit = "";
                    let hasCrit = window.shipManager.criticals.sufferedCritThisTurn(system, d.turn);

                    if (hasCrit && damageDone > 0) {
                        // Fighter craft have no .ship back-reference (the Fighter
                        // constructor never sets it), so the "System criticals:"
                        // path below — which keys its dedupe tracker on
                        // system.ship.id — can't handle them. A fighter that took
                        // enough damage to DROP OUT gets a DisengagedFighter crit
                        // this turn; add it to the combined fighters list in ORANGE
                        // (.critical), deduped against the owning flight (d.shipid).
                        // Destroyed fighters get added in RED by the block below.
                        if (!system.ship) {
                            let droppedOut = window.shipManager.criticals.hasCriticalOnTurn(system, "DisengagedFighter", d.turn);
                            if (droppedOut && !window.combatLog.critsShown[d.shipid]?.includes(system.id)) {
                                disengagedFighters.push('<span class="critical">' + window.shipManager.systems.getDisplayName(system) + '</span>');

                                if (!window.combatLog.critsShown[d.shipid]) {
                                    window.combatLog.critsShown[d.shipid] = [];
                                }
                                (window.combatLog.critsShown[d.shipid] as number[]).push(system.id); // set just above
                            }
                            continue; //Fighter handled (or a non-dropout fighter crit); skip the ship-system path.
                        }
                        if (criticalshtml.length == 0) {
                            firstCrit = " System criticals: ";
                            comma = "";
                        }
                        if (!window.combatLog.critsShown[system.ship.id]?.includes(system.id)) {
                            criticalshtml += firstCrit + '<span class="critical">' + comma + ' ' + window.shipManager.systems.getDisplayName(system) + '</span>';
                        }

                        if (!window.combatLog.critsShown[system.ship.id]) {
                            window.combatLog.critsShown[system.ship.id] = [];
                        }
                        if (!(window.combatLog.critsShown[system.ship.id] as number[]).includes(system.id)) { // set just above
                            (window.combatLog.critsShown[system.ship.id] as number[]).push(system.id);
                        }
                    }


                    if (!d.destroyed) {
                        continue;
                    }

                    // Destroyed fighter craft (no .ship back-reference) join the
                    // combined fighters list in RED (.damage), after the orange
                    // disengaged names. Ship systems keep the "Systems destroyed:" list.
                    if (!system.ship) {
                        destroyedFighters.push('<span class="damage">' + window.shipManager.systems.getDisplayName(system) + '</span>');
                        continue;
                    }

                    let firstDam = "";

                    if (damagehtml.length == 0) {
                        firstDam = " Systems destroyed: ";
                        comma = "";
                    }

                    damagehtml += firstDam + '<span class="damage">' + comma + ' ' + window.shipManager.systems.getDisplayName(system) + '</span>';

                }

                //if (totaldam > 0){ //display fire orders that did no damage, too! - MS
                //          html += '<li><span class="shiplink victim" data-id="'+ship.id+'" >' + victim.name + '</span> damaged for ' + totaldam + '(+ ' + armour + ' armour). '+ damagehtml+'</li>';

                if (fire.damageclass == "HyperspaceJump") continue; //Do not show damage to Primary Structure when jumping to Hyperspace. 

                // ts-client-fixes: the victim's id (legacy linked the shooter)
                damageList += '<li><span class="shiplink victim" data-id="' + victim.id + '" >' + victim.name + '</span> damaged for ' + totaldam + ' (total armour mitigation: ' + armour + ').</li>';
                damageRows++;

                if (shieldAbsorbed > 0) {
                    damageList += '<li><span class="shieldabsorb">Shields absorbed ' + shieldAbsorbed + ' damage.</span></li>';
                    damageRows++;
                }

                if (tendrilAbsorbed > 0) {
                    damageList += '<li><span class="shieldabsorb">Tendrils absorbed ' + tendrilAbsorbed + ' damage.</span></li>';
                    damageRows++;
                }

                if (criticalshtml.length > 1) {
                    damageList += '<li>' + criticalshtml + '</li>';
                    damageRows++;
                }

                // Disengaged (orange) first, then destroyed (red), in one row.
                let fighterNames = disengagedFighters.concat(destroyedFighters);
                if (fighterNames.length > 0) {
                    damageList += '<li> Fighters disengaged / destroyed: ' + fighterNames.join(', ') + '</li>';
                    damageRows++;
                }

                if (damagehtml.length > 1) {
                    damageList += '<li>' + damagehtml + '</li>';
                    damageRows++;
                }
                //}
            }

            damageList += "</ul>";
        }

        /* Walkers of Sigma-957 (Stage 4d): an Energy Draining Field dropout leaves NO damage
           entry behind - the craft is disengaged by a critical alone - so the loop above never
           sees it and the flight's losses would only ever be the count inside the drain
           sentence. Emit the same "Fighters disengaged / destroyed:" row a dropout from gunfire
           gets, so the two read identically wherever a player looks for them. */
        let edfDropouts = window.combatLog.getEdfDropoutNames(orders[0], target);
        if (edfDropouts.length > 0) {
            let edfRow = '<li> Fighters disengaged / destroyed: ' + edfDropouts.join(', ') + '</li>';
            //The damage loop above opens its own <ul> only when there ARE damages, which for a
            //drain report there never are - so open one here when it did not.
            damageList = damageList
                ? damageList.replace(/<\/ul>$/, edfRow + '</ul>')
                : '<ul>' + edfRow + '</ul>';
            damageRows++;
        }
        
        if (asRow) {
            let rowUnit = window.combatLog.groupedRowUnit(orders) as Ship; // the shooter at least, which is looked up above
            return '<div class="loggroupedrow fire-' + (orders[0] as FireOrder).id + '" style="' + window.combatLog.logRailStyle(rowUnit) + '">'
                + html + damageList + '</div>';
        }

        let entryClass = 'logentry fire-' + (orders[0] as FireOrder).id;
        /*//Removed as I found that collapsed rows were a bit annoying - DK
        if (damageRows > combatLog.COLLAPSE_ROWS_OVER) {
            // One alpha strike can be thirty rows; start those folded and let the entry be
            // clicked open. The count goes in the affordance so the fold is never silent.
            entryClass += ' collapsible collapsed';
            html += '<span class="logexpand" role="button" tabindex="0">'
                + damageRows + ' damage lines</span>';
        }*/

        html = '<div class="' + entryClass + '" style="' + window.combatLog.logRailStyle(ship) + '">'
            + html + damageList + '</div>';

        /* Stage 2d: the printed path RETURNS its markup and showLog joins the lot in one
           assignment. It used to do `targetDiv.innerHTML += html` per fire group, which
           reparses the entire container once per group - O(n^2) on a busy turn. */
        if (printedLog) {
            return html;
        }

        let element = window.$(html).appendTo("#logLive");
        window.combatLog.scrollLiveToBottom();
        return element;
    },

    removeFireOrders: function removeFireOrders(element: unknown) { // what logFireOrders / logDestroyedShip returned: a jQuery set, or null
        window.jQuery(element as JQuery).remove();
    },

    /* The grouped replay kind (groupedReplayKinds.ts) an order belongs to, or null. Shooter and weapon are looked up the
       way logFireOrders looks them up, so the printed log (raw replay.php ships) and the replay agree. */
    groupedKindOfOrder: function groupedKindOfOrder(fire: FireOrder): GroupedReplayKind | null {
        if (!fire) return null;
        let shooter = window.gamedata.getShip(fire.shooterid);
        let weapon = shooter ? window.shipManager.systems.getSystem(shooter, fire.weaponid) as Weapon | null : null;
        return groupedKindOf(fire, shooter, weapon);
    },

    /* The unit a grouped kind's row REPORTS: the unit it struck (dust's victim - not the Dust Zone, which is nobody's;
       an EM Storm row's target is the unit itself), else the shooter (a Defensive Plasma Web aims at a hex). The row's
       allegiance rail and the printed log's Mine / Enemy filter both follow it. */
    groupedRowUnit: function groupedRowUnit(group: FireOrder[]): Ship | null {
        let first = group[0] as FireOrder; // a group has at least one order
        return window.gamedata.getShip(first.targetid) || window.gamedata.getShip(first.shooterid) || null;
    },

    /* A grouped entry's header colour, inline as a FIRE: header's is. Terrain (EM Storm, Dust) has none: logPanel.css gives
       it the terrain's map colour by `.grouped-<key>`, and an inline colour would beat that. A ship's fire (a Defensive
       Plasma Web) takes its shooters' team colour - when every row's shooter agrees; fired by both sides, it has none
       (the stylesheet's neutral) and each row's rail still says whose it is. */
    groupedHeaderStyle: function groupedHeaderStyle(kind: GroupedReplayKind, rows: FireOrder[][]): string {
        if (kind.terrain) return '';
        let style: string | null = null;
        for (const group of rows) {
            let shooter = window.gamedata.getShip((group[0] as FireOrder).shooterid); // a group has at least one order
            let css = shooter ? window.gamedata.getShipLogColorCss(shooter) : '';
            if (style === null) style = css;
            else if (style !== css) return '';
        }
        return style || '';
    },

    /* ⭐ ONE ENTRY FOR A WHOLE GROUPED KIND (plans/GROUPED_REPLAY_EFFECTS_PLAN.md): "EM STORM: 5 units", then one row per
       group (shooter, weapon, mode, target - groupByShipAndWeapon's grouping), each rendered by logFireOrders as a row.
       Printed path: returns the markup. Live replay stream: appends it to #logLive and returns the element for
       removeFireOrders. Null when no row has anything to say. */
    logGroupedEntry: function logGroupedEntry(kind: GroupedReplayKind, rows: FireOrder[][], printedLog: boolean = false, ships: Ship[] | null = null, damageIndex: DamageIndex | null = null) {
        let rowsHtml: string[] = [];
        rows.forEach(function (group: FireOrder[]) {
            let row = window.combatLog.logFireOrders(group, true, ships, damageIndex, true);
            if (row) rowsHtml.push(row as string); // the row path returns markup
        });
        if (rowsHtml.length === 0) return null;

        let count = rowsHtml.length;
        let headerStyle = window.combatLog.groupedHeaderStyle(kind, rows);
        let html = '<div class="logentry loggrouped grouped-' + kind.key + '">'
            + '<span class="logheader grouped"' + (headerStyle ? ' style="' + headerStyle + '"' : '') + '>' + kind.label + ': </span>'
            + '<span class="loggroupedcount">' + count + (count === 1 ? ' unit' : ' units') + '</span>'
            + rowsHtml.join('') + '</div>';

        if (printedLog) return html;

        let element = window.$(html).appendTo("#logLive");
        window.combatLog.scrollLiveToBottom();
        return element;
    },

    logAmmoExplosion: function logAmmoExplosion(ship: Ship, system: ShipSystem) {

        let dmg;

        let damages = "Systems damaged: ";
        let destroyed = "Systems destroyed: ";

        if (system.displayName == "Bomb Rack") {
            dmg = 35;
        } else if (system.displayName == "Reload Rack") {
            dmg = 120;
        } else dmg = 70;

        for (let i = 0; i < getSystemArray(ship).length; i++) {
            if (getSystemAt(ship, i) === undefined) continue; // a gap in the system ids
            let sys = getSystemAt(ship, i);
            for (const entry of items(sys.damage)) {
                if (entry.destroyed == 1) {
                    if (entry.fireorderid == -1 && entry.turn == window.gamedata.turn) {
                        destroyed += '<span class="damage">' + window.shipManager.systems.getDisplayName(sys) + '</span>';
                        destroyed += ', ';
                        break;
                    } else break;
                }
            }
        }

        let html = '<div class="logentry">';
        html += '<span class="shiplink" data-id="' + ship.id + '" >' + ship.name + '</span>';
        html += ' suffered ' + dmg + ' damage due to exploding ammunition from its ' + system.displayName + '.';

        /*         if (damages.length >15){
                    var length = damages.length;
                     damages = damages.substring(0, length-2);
                     html +=  '<li>' + damages + '</li>';
                 }
         */if (destroyed.length > 15) {
            let length = destroyed.length;
            destroyed = destroyed.substring(0, length - 2);
            html += '<li>' + destroyed + '</li>';
        }

        html += '</span></div></ul>';

        window.$(html).prependTo("#logLive");
    },

    logSubReactorExplosion: function logSubReactorExplosion(ship: Ship, system: ShipSystem) {
        let html = '<div class="logentry">';
        html += '<span class="shiplink" data-id="' + ship.id + '" >' + ship.name + '</span>';
        html += ' lost parts of its outer structure due to a chain reaction after a reactor exploded.';
        html += '</span></div></ul>';

        window.$(html).prependTo("#logLive");
    },

    /*
    logCriticals: function logCriticals(ship, string) {

        var html = '<div class="logentry">';
        html += '<span class="shiplink" data-id="' + ship.id + '" >' + ship.name + '</span>';
        html += string;
        html += '</span></div></ul>';

        $(html).prependTo("#logLive");
    },
    */

    logMoves: function logMoves(ship: Ship) {

        let e = window.$('.logentry.' + ship.id + ' .move.t' + window.gamedata.turn);
        if (e.length > 0) return;

        let start: Any = window.shipManager.movement.getFirstMoveOfTurn(ship); // TYPE-ODDITY: moves carry no x/y; the log prints undefined
        let end: Any = window.shipManager.movement.getLastCommitedMove(ship); // same

        if (!start || !end) return;

        let html = '<div class="logentry ' + ship.id + '" data-shipid="' + ship.id + '"><span class="logheader move t' + window.gamedata.turn + '">MOVE: </span> <span class="shiplink" data-id="' + ship.id + '" >' + ship.name + '</span>';
        html += '<span> From (' + start.x + ',' + start.y + ') to (' + end.x + ',' + end.y + ') </span></div>';
        let log = window.$(html);
        //var details = $('<ul><li><span> From ('+start.x+','+start.y+') to ('+end.x+','+end.y+') </span></ul></li>')

        //$(details).prependTo("#logLive");
        window.$(log).prependTo("#logLive");
    },

    getDisplayTurn: function getDisplayTurn(this: TurnView) {
        if (this.displayedTurn === null) {
            return window.gamedata.turn;
        } else {
            return this.displayedTurn;
        }
    },

    /* The turn stepper's three cells are a single control with collapsed borders, so the
       arrows are DISABLED at the ends of the range rather than hidden - taking a middle
       cell out of the flow would break the control in half. "Live" is the only cell that
       still comes and goes, because it is a separate control and has nothing to say while
       the current turn is on screen.

       Also writes the panel readout, which appears in the head bar when the panel is tall
       enough for one and at the right-hand end of the control bar otherwise - see
       botPanel.setMeta. */
    updateTurnControls: function updateTurnControls() {
        let turn = window.combatLog.getDisplayTurn();
        let live = (window.combatLog.displayedTurn === null || window.combatLog.displayedTurn >= window.gamedata.turn);

        let el: Any = document.getElementById('combatLogTurnLabel'); // a label, then buttons (.disabled), then a div: one variable for several element kinds
        if (el) el.textContent = 'TURN ' + turn;

        el = document.getElementById('previousTurnButton');
        if (el) el.disabled = (turn <= 1);

        el = document.getElementById('nextTurnButton');
        if (el) el.disabled = live;

        el = document.getElementById('currentTurnButton');
        if (el) el.style.display = live ? 'none' : '';

        /* The filter run comes off the bar while there is no print to filter - see the note
           on #combatLogButtons.no-print in logPanel.css. #LogActual's inline display is the
           whole test: showLog sets it to block and showCurrent to none, and they are its only
           two writers, so there is no third state to account for. This is the right home for
           it because every transition between the two views already ends here - showLog and
           showCurrent both finish by calling this, and initPhase calls it on every phase
           change. */
        let bar = document.getElementById('combatLogButtons');
        let print = document.getElementById('LogActual');
        if (bar) bar.classList.toggle('no-print', !print || print.style.display === 'none');

        //The Mine chip is gated on gamedata, which is why it is refreshed from HERE:
        //gamedata.initPhase calls updateTurnControls on every phase change, and that is the
        //first moment the slot map can answer "is this viewer a player".
        window.combatLog.syncSideControl();

        /* The readout used to open with "TURN n" as well. That made sense in the head bar,
           which stood alone; in the control bar it sits a few centimetres from a stepper
           that already says TURN n in mono, so it was a repeat costing ~55px of a row the
           panel cannot spare. The phase, and what the filters are hiding, are the two
           things nothing else on the bar says. */
        if (window.botPanel && window.botPanel.setMeta) {
            let meta = window.combatLog.phaseLabel();
            if (window.combatLog.hiddenCount > 0) meta += ' · ' + window.combatLog.hiddenCount + ' HIDDEN';
            window.botPanel.setMeta('log', meta);
        }
    },

    /* Whether the Mine and Enemy chips can mean anything for this viewer. Split out of the
       control bar's syncControls because they are the one control whose answer depends on GAMEDATA
       rather than on view state - and gamedata is not populated when syncControls first
       runs.

       ⭐ IT SHOWS AS WELL AS HIDES, and it refuses to answer early. The old version only
       ever called .hide(), from a syncControls that runs at DOM-ready - when gamedata.slots
       is still empty, so isPlayerInGame() says "not a player" and the control went away for
       everyone, permanently. That is the Mine chip flashing on load and vanishing; the
       All | Mine | Enemy segment it replaced had exactly the same bug, which is why no
       player ever saw that control either.

       An empty slot map means the payload has not arrived, NOT that this viewer is an
       observer, so answer nothing and let a later call decide. updateTurnControls calls
       this and gamedata.initPhase calls updateTurnControls on every phase change including
       the first, so there is always a later call. */
    syncSideControl: function syncSideControl() {
        if (!window.gamedata || !window.gamedata.slots) return;
        if (!Object.keys(window.gamedata.slots).length) return;
        if (typeof window.gamedata.isPlayerInGame !== 'function') return;

        let isPlayer = window.gamedata.isPlayerInGame();

        /* BOTH ENDS TOGETHER. Mine and Enemy are one filter drawn as two chips (see the note
           in combatLog.php), so an observer gets both or neither - hiding one and leaving the
           other up would offer half a control that cannot mean anything either way. */
        ['combatLogMineOnly', 'combatLogEnemyOnly'].forEach(function (id) {
            let el = document.getElementById(id);
            if (el) el.style.display = isPlayer ? '' : 'none';
        });

        /* An OBSERVER is on nobody's side, so "mine" would filter EVERY group away - there is
           no unit in the game isMyorMyTeamShip will say yes to - and "enemy" would filter none
           of them away, which is a switch that does nothing. Same two-arm reasoning as every
           other allegiance surface here (arch_team_colour_logic). */
        if (!isPlayer) window.combatLog.sideFilter = 'all';
    },

    phaseLabel: function phaseLabel() {
        switch (window.gamedata.gamephase) {
            case -1: return 'DEPLOYMENT';
            case 1: return 'INITIAL ORDERS';
            case 2: return 'MOVEMENT';
            case 3: return 'FIRING';
            case 4: return 'FIRE RESOLUTION';
            case 5: return 'PRE-FIRING';
            default: return 'TURN ' + window.gamedata.turn;
        }
    },

    showPrevious: function showPrevious(this: TurnView) {
        if (this.displayedTurn === null) this.displayedTurn = window.gamedata.turn;
        let turn = this.displayedTurn - 1;
        if (turn < 1) return;
        this.displayedTurn = turn;

        window.combatLog.onTurnStart(); // Clear leftover live replay messages before showing the print.
        window.combatLog.fetchAndShowCombatLog();
    },

    showNext: function showNext(this: TurnView) {
        if (this.displayedTurn === null) this.displayedTurn = window.gamedata.turn;
        let turn = this.displayedTurn + 1; //Get the turn we want.

        if (turn >= window.gamedata.turn) { //Can't go forward past the current turn.
            window.combatLog.showCurrent();
            return;
        }
        this.displayedTurn = turn; //Set new displayedTurn for further requests.
        window.combatLog.onTurnStart(); // Clear leftover live replay messages before showing the print.
        window.combatLog.fetchAndShowCombatLog();
    },

    showCurrent: function showCurrent(this: TurnView) {
        this.displayedTurn = window.gamedata.turn;

        document.getElementById('LogActual')!.style.display = 'none';
        document.getElementById('LogActual')!.innerHTML = '';  //Reset Combat Log text
        window.combatLog.hiddenCount = 0;
        window.combatLog.updateTurnControls();
        return;
    },

    /*
    fetchAndShowCombatLog: function fetchAndShowCombatLog() {
        var turn = this.displayedTurn;
    
        // Check if this turn's data is already cached
        if (combatLog.logCache[turn]) {
            combatLog.showLog(combatLog.logCache[turn]);
            return;
        }
    
        jQuery.ajax({
            type: 'GET',
            url: 'replay.php',
            dataType: 'json',
            data: {
                turn: turn,
                gameid: gamedata.gameid,
                time: new Date().getTime() // prevent caching by browser
            },
            success: function (data) {
                var allFireOrders = combatLog.groupByShipAndWeapon(
                    weaponManager.getAllFireOrdersForLogPrint(data.ships, data.turn)
                );
    
                // Store in cache
                combatLog.logCache[turn] = allFireOrders;
    
                combatLog.showLog(allFireOrders);
            }.bind(this),
            error: ajaxInterface.errorAjax
        });
    },
    */

    //New version using ajaxWithRetry()
    fetchAndShowCombatLog: function fetchAndShowCombatLog(this: TurnView) {
        let turn = this.displayedTurn as number; // TYPE-ODDITY: null before the first step; showPrevious / showNext / rerender call this after one

        // Check if this turn's data is already cached
        if (window.combatLog.logCache[turn]) {
            window.combatLog.showLog((window.combatLog.logCache[turn] as CachedLog).allFireOrders, (window.combatLog.logCache[turn] as CachedLog).ships); // checked just above
            return;
        }

        // Nothing is cached, so the container is about to sit there showing the PREVIOUS turn's
        // print until the response arrives. Blank it now: showLog overwrites it wholesale anyway,
        // and a stale turn on screen reads as if it belonged to the turn being requested. The
        // cached branch above returns first, so it still renders in one synchronous step.
        document.getElementById('LogActual')!.innerHTML = '';

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'replay.php',
            dataType: 'json',
            data: {
                turn: turn,
                gameid: window.gamedata.gameid,
                time: new Date().getTime() // prevent browser caching
            },
            success: function (data: ReplayResponse) {
                let allFireOrders = window.combatLog.groupByShipAndWeapon(
                    window.weaponManager.getAllFireOrdersForLogPrint(data.ships, data.turn)
                );

                // Store in cache
                window.combatLog.logCache[turn] = { allFireOrders: allFireOrders, ships: data.ships };

                window.combatLog.showLog(allFireOrders, data.ships);
            }.bind(this),
            error: window.ajaxInterface.errorAjax
        });
    },

    groupByShipAndWeapon: function groupByShipAndWeapon(incomingFire: FireOrder[]) {
        const grouped: Record<string, FireOrder[]> = {};

        incomingFire.forEach(function (fire: FireOrder) {
            if (fire.type === "intercept" || fire.type === "selfIntercept") return;
            //A Meteor Defence declaration is not a shot: its result is told by the swarm's collision entry.
            if (fire.type === "meteorDefence") return;

            const ship = window.gamedata.getShip(fire.shooterid);
            const weapon = (ship ? window.shipManager.systems.getSystem(ship, fire.weaponid) : null) as Weapon | null;
            if (!weapon) return; // ts-client-fixes: an order whose shooter or weapon is unknown is skipped (legacy threw, losing the whole turn's log)
            const key = `${fire.shooterid}-${weapon.constructor.name}-${fire.firingMode}-${fire.targetid}` + window.combatLog.logKindKey(fire, ship);

            grouped[key] = grouped[key] || [];
            grouped[key].push(fire);
        });

        const groupedKeys = Object.keys(grouped);

        groupedKeys.sort(function (a, b) {
            const obj1 = (grouped[a] as FireOrder[])[0] as FireOrder; // keys of grouped; each group has an order
            const obj2 = (grouped[b] as FireOrder[])[0] as FireOrder;

            const s1 = window.gamedata.getShip(obj1.shooterid);
            const s2 = window.gamedata.getShip(obj2.shooterid);
            const w1 = window.shipManager.systems.getSystem(s1, obj1.weaponid) as Weapon; // TYPE-ODDITY: assumes the fire order's weapon exists (null would throw)
            const w2 = window.shipManager.systems.getSystem(s2, obj2.weaponid) as Weapon; // TYPE-ODDITY: assumes the fire order's weapon exists (null would throw)
            /*    
                        // Sort by resolution order first
                        if (obj1.resolutionOrder !== obj2.resolutionOrder) {
                            return obj1.resolutionOrder - obj2.resolutionOrder;
                        }
                
                        // Fighters after ships
                        if (s1.flight !== s2.flight) {
                            return s1.flight ? 1 : -1;
                        }
            */
            // Weapon priority
            if (w1.priority !== w2.priority) {
                return w1.priority - w2.priority;
            }

            // Fallback: shooter ID and fire order ID
            let val = s1.id - s2.id;
            if (val === 0) val = (obj1.id as number) - (obj2.id as number); // replay.php's orders: database ids
            return val;
        });

        return groupedKeys.map(function (key) {
            return grouped[key] as FireOrder[]; // a key of grouped
        });
    },

    /* ── SORT (Stage 2c) ─────────────────────────────────────────────────────────
       A PURE function over the group array, applied in showLog only. groupByShipAndWeapon
       above stays the canonical RESOLUTION order because the replay animation reads the
       same grouping; nothing here may reach it.

       With DAMAGE cut (user, 2026-08-31) this reads nothing but the two ship names, so it
       needs no damage index and no second sweep of the fire orders. Ties fall back to the
       group's original index, which keeps the sort STABLE - i.e. within one attacker the
       resolution order survives. */
    sortGroups: function sortGroups(groups: FireOrder[][], mode: string) {
        if (mode !== 'attacker' && mode !== 'target') return groups;

        let nameOf = function (group: FireOrder[], which: string) {
            let id = which === 'attacker' ? (group[0] as FireOrder).shooterid : (group[0] as FireOrder).targetid; // a group has at least one order
            let s = window.gamedata.getShip(id);
            return s && s.name ? String(s.name).toLowerCase() : '￿'; //no target sorts last
        };

        return groups
            .map(function (g: FireOrder[], i: number) { return { g: g, i: i, key: nameOf(g, mode) }; })
            .sort(function (a: { g: FireOrder[]; i: number; key: string }, b: { g: FireOrder[]; i: number; key: string }) {
                if (a.key !== b.key) return a.key < b.key ? -1 : 1;
                return a.i - b.i;
            })
            .map(function (e: { g: FireOrder[] }) { return e.g; });
    },

    /* ── FILTERS (Stage 2c) ──────────────────────────────────────────────────────
       A pre-render .filter() on the group array, and like the sort it lives only on the
       printed path. gamedata.isMyorMyTeamShip is safe here even though the printed log
       carries its OWN raw ships from replay.php: logFireOrders resolves the shooter
       through gamedata.getShip on both paths, so the object this tests is the same one
       the entry is drawn from.

       "Mine" is MY SIDE, allies included - the same isMyorMyTeamShip the rest of this panel
       gates on, not isMyShip - and "Enemy" is its exact complement, so between them and "all"
       the three states partition the turn with nothing able to fall down the middle. `enemy`
       was dropped on 2026-08-31 with the segment it was a chip of and came back as a toggle of
       its own on 2026-09-02 - see the note in combatLog.php. */
    // sideUnitOf: whose group it is for the Mine / Enemy filter - the shooter unless told otherwise. A grouped kind's
    // rows pass groupedRowUnit (the unit the row reports: dust's victim, not the Dust Zone).
    filterGroups: function filterGroups(groups: FireOrder[][], sideUnitOf?: (group: FireOrder[]) => Ship | null) {
        let side = window.combatLog.sideFilter;
        let find = (window.combatLog.findText || '').trim().toLowerCase();
        let hitsOnly = window.combatLog.hitsOnly;

        if (side === 'all' && !find && !hitsOnly) return groups;

        return groups.filter(function (group: FireOrder[]) {
            let shooter = window.gamedata.getShip((group[0] as FireOrder).shooterid); // a group has at least one order

            if (side !== 'all') {
                //An observer is on nobody's side, so isMyorMyTeamShip is false for every
                //unit and "mine" would empty the log. The controls are hidden for observers
                //(see the init block below), but guard the state anyway.
                let owner = sideUnitOf ? sideUnitOf(group) : shooter;
                if (!owner) return false;
                let friendly = window.gamedata.isMyorMyTeamShip(owner);
                if (side === 'mine' && !friendly) return false;
                if (side === 'enemy' && friendly) return false;
            }

            if (hitsOnly) {
                let hit = group.some(function (fire: FireOrder) { return fire.shotshit > 0; });
                if (!hit) return false;
            }

            if (find) {
                let target = window.gamedata.getShip((group[0] as FireOrder).targetid);
                let weapon = shooter ? window.shipManager.systems.getSystem(shooter, (group[0] as FireOrder).weaponid) : null;
                let hay = [
                    shooter && shooter.name,
                    target && target.name,
                    weapon && weapon.displayName
                ].join(' ').toLowerCase();
                if (hay.indexOf(find) === -1) return false;
            }

            return true;
        });
    },

    showLog: function showLog(allFireOrders: FireOrder[][], ships: Ship[] | null = null) {
        /* GROUPED KINDS (plans/GROUPED_REPLAY_EFFECTS_PLAN.md) come out first: each is ONE entry pinned above the ordinary
           fire, in GROUPED_REPLAY_KINDS order, and the filters and the sort act on its ROWS. A row counts as a fire group
           for "N hidden", and a kind whose rows are all filtered out prints nothing. */
        let kindRows = new Map<GroupedReplayKind, FireOrder[][]>();
        let ordinary: FireOrder[][] = [];
        allFireOrders.forEach(function (group: FireOrder[]) {
            let kind = window.combatLog.groupedKindOfOrder(group[0] as FireOrder); // a group has at least one order
            if (!kind) {
                ordinary.push(group);
                return;
            }
            if (!kindRows.has(kind)) kindRows.set(kind, []);
            (kindRows.get(kind) as FireOrder[][]).push(group); // set just above
        });

        let groups = window.combatLog.filterGroups(ordinary);
        groups = window.combatLog.sortGroups(groups, window.combatLog.sortMode);

        // One reverse map of damage entries by fire order id for the whole print, built from the
        // same ship set logFireOrders will be handed (the printed log carries its own raw ships
        // from replay.php, not gamedata.ships). Lives only for this call.
        let damageIndex = window.weaponManager.buildDamageIndex(ships as Ship[]); // null falls back to gamedata.ships there

        let visibleCount = groups.length;
        let groupedParts: string[] = [];
        GROUPED_REPLAY_KINDS.forEach(function (kind: GroupedReplayKind) {
            let rows = kindRows.get(kind);
            if (!rows) return;
            rows = window.combatLog.sortGroups(window.combatLog.filterGroups(rows, window.combatLog.groupedRowUnit), window.combatLog.sortMode);
            visibleCount += rows.length;
            let entry = window.combatLog.logGroupedEntry(kind, rows, true, ships, damageIndex);
            if (entry) groupedParts.push(entry as string); // the printed path returns markup
        });
        window.combatLog.hiddenCount = allFireOrders.length - visibleCount;

        /* Stage 2d: ONE assignment. logFireOrders returns its markup on the printed path
           now, so this joins the lot instead of doing innerHTML += per fire group - which
           reparsed the whole container once per group, O(n^2) on a busy turn. */
        /* NO "Turn N:" HEADING (user, 2026-08-31). The turn stepper in the control bar
           directly above says which turn this is, and the heading plus its two <br>s cost
           three lines of a panel that only has about six. updateTurnControls at the foot
           of this function is what keeps that stepper honest. */
        let parts: string[] = [];

        if (allFireOrders.length === 0) {
            parts.push('<span class="noCombatLog">No fire orders were made this turn!</span>');
        } else if (visibleCount === 0) {
            //Never let a filter read as an empty turn.
            parts.push('<span class="noCombatLog">Every fire group this turn is hidden by the current filters.</span>');
        }

        parts.push(...groupedParts);

        groups.forEach(function (logEntry: FireOrder[]) { // allFireOrders is an array of other arrays
            let entry = window.combatLog.logFireOrders(logEntry, true, ships, damageIndex);
            if (entry) parts.push(entry as string); // the printed path returns markup
        });

        //The count is ALWAYS shown while anything is filtered out, so a filter left on
        //from a previous turn can never be mistaken for a quiet turn.
        if (window.combatLog.hiddenCount > 0) {
            parts.push('<div class="logfiltered">' + window.combatLog.hiddenCount
                + (window.combatLog.hiddenCount === 1 ? ' fire group' : ' fire groups')
                + ' hidden by the current filters.</div>');
        }

        let target = document.getElementById('LogActual') as HTMLElement; // on game.php; legacy throws without it
        target.innerHTML = parts.join('');
        target.style.display = 'block';

        window.combatLog.critsShown = {}; //Empty crti tracker for next print.
        window.combatLog.updateTurnControls();
    },

    /* Re-draw the printed log from the cache after a sort or filter change. Deliberately
       does NOTHING while the print is not on screen: a filter click must not turn the live
       replay view into a turn print behind the player's back. */
    rerender: function rerender() {
        let target = document.getElementById('LogActual');
        if (!target || target.style.display === 'none') {
            window.combatLog.updateTurnControls();
            return;
        }
        window.combatLog.fetchAndShowCombatLog();
    },

    /* View preferences survive a reload - a player who reads by attacker should not have
       to re-pick it every game. The find box is deliberately NOT remembered: a stale text
       filter looks exactly like an empty turn. */
    loadPrefs: function loadPrefs() {
        try {
            let raw = window.localStorage.getItem(window.combatLog.PREF_KEY);
            if (!raw) return;
            let p = JSON.parse(raw);
            if (p.sortMode) window.combatLog.sortMode = p.sortMode;
            //Validated, not trusted: a value nothing filters on is a filter with no chip lit to
            //explain it. `enemy` is legal again as of 2026-09-02, so a browser still holding one
            //from before it was dropped on 2026-08-31 simply gets it honoured.
            if (p.sideFilter === 'mine' || p.sideFilter === 'enemy' || p.sideFilter === 'all') window.combatLog.sideFilter = p.sideFilter;
            window.combatLog.hitsOnly = !!p.hitsOnly;
        } catch (e) { /* defaults stand */ }
    },

    savePrefs: function savePrefs() {
        try {
            window.localStorage.setItem(window.combatLog.PREF_KEY, JSON.stringify({
                sortMode: window.combatLog.sortMode,
                sideFilter: window.combatLog.sideFilter,
                hitsOnly: window.combatLog.hitsOnly
            }));
        } catch (e) { /* the choice still applies for this session */ }
    }

};
}

// What else loading client/combatLog.js did: its jQuery ready handler(s), registered by the loader.
export function registerCombatLogBootstrap(): void {
    /* ── The combat log's control bar (LOG_PANEL_REDESIGN_PLAN.md Stage 2b/2f) ──────────
       Everything here is view state. Not one line of it reaches groupByShipAndWeapon or the
       replay animation - see the note on combatLog.sortGroups. */
    window.jQuery(function () {   //legacy: $(function ...); the same function on the page

        window.combatLog.loadPrefs();

        /* Paint the controls from the (possibly remembered) state, and hide the ones that
           cannot mean anything for this viewer. Called again on every tab show because
           gamedata is not necessarily populated at DOM-ready. */
        let syncControls = function syncControls() {
            //Two controls, one state - see the note in combatLog.php. Only one of them is ever
            //on screen, but both are painted so a viewport change never shows a stale one.
            window.$("#combatLogSort").val(window.combatLog.sortMode);
            window.$("#combatLogSortSeg .fv-log-chip").each(function () {
                window.$(this).attr("aria-pressed", window.$(this).data("sort") === window.combatLog.sortMode ? "true" : "false");
            });
            window.combatLog.syncSideControl();
            window.$("#combatLogMineOnly").attr("aria-pressed", window.combatLog.sideFilter === 'mine' ? "true" : "false");
            window.$("#combatLogEnemyOnly").attr("aria-pressed", window.combatLog.sideFilter === 'enemy' ? "true" : "false");
            window.$("#combatLogHitsOnly").attr("aria-pressed", window.combatLog.hitsOnly ? "true" : "false");

            if (window.gamedata && window.gamedata.turn) window.combatLog.updateTurnControls();
        };

        let applySort = function applySort(mode: string) {
            window.combatLog.sortMode = mode;
            syncControls();
            window.combatLog.savePrefs();
            window.combatLog.rerender();
        };

        window.$("#combatLogSort").on("change", function (this: HTMLSelectElement) { applySort(this.value); });
        window.$("#combatLogSortSeg").on("click", ".fv-log-chip", function (this: HTMLElement) {
            applySort(String(window.$(this).data("sort")));
        });

        /* TWO CHIPS, ONE STATE. Pressing an unlit chip takes the state off the other one;
           pressing the lit one drops back to 'all'. It repaints through syncControls rather
           than setting aria-pressed on `this` the way the old lone Mine toggle could, because
           the chip that LOSES the state is not the chip that was clicked - painting only the
           clicked one would leave Mine lit while Enemy filtered. */
        let applySide = function applySide(want: string) {
            window.combatLog.sideFilter = (window.combatLog.sideFilter === want) ? 'all' : want;
            syncControls();
            window.combatLog.savePrefs();
            window.combatLog.rerender();
        };

        window.$("#combatLogMineOnly").on("click", function () { applySide('mine'); });
        window.$("#combatLogEnemyOnly").on("click", function () { applySide('enemy'); });

        window.$("#combatLogHitsOnly").on("click", function () {
            window.combatLog.hitsOnly = !window.combatLog.hitsOnly;
            window.$(this).attr("aria-pressed", window.combatLog.hitsOnly ? "true" : "false");
            window.combatLog.savePrefs();
            window.combatLog.rerender();
        });

        //Not debounced on purpose: the filter runs over the cached group array for one turn,
        //which is tens of entries, and a keystroke delay on a find box reads as lag.
        window.$("#combatLogFind").on("input search", function (this: HTMLInputElement) {
            window.combatLog.findText = this.value;
            window.combatLog.rerender();
        });

        window.$("#log").on("onshow", syncControls);
        syncControls();

        /* A long damage list starts folded (Stage 2f). Clicking anywhere in the entry opens
           it, except on a ship name - those are marked up as links and will one day behave
           like ones. */
        window.$("#combatLogContainer").on("click", ".logentry.collapsible", function (this: HTMLElement, e) {
            if (window.$(e.target).closest(".shiplink").length) return;
            window.$(this).toggleClass("collapsed");
        });

        /* Left / right step turns WHILE THE PANEL HAS FOCUS - never globally, so the map keeps
           its own arrow keys, and never while the player is typing in the find box. */
        window.$(document).on("keydown", function (e) {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            let panel = document.getElementById("logcontainer");
            if (!panel || !document.activeElement || !panel.contains(document.activeElement)) return;
            if (!window.$("#logTab").hasClass("selected")) return;
            let tag = document.activeElement.tagName;
            if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
            e.preventDefault();
            if (e.key === "ArrowLeft") window.combatLog.showPrevious();
            else window.combatLog.showNext();
        });
    });

    window.jQuery(function () {   //legacy: $(function ...); the same function on the page
        window.$(document).on('mouseenter touchstart', '.intercept-tooltip', function (this: HTMLElement, e) {
            let tooltip = window.$('#custom-intercept-tooltip');
            if (!tooltip.length) {
                tooltip = window.$('<div id="custom-intercept-tooltip" class="custom-intercept-tooltip"></div>').appendTo('body');
            }
            let raw = String(window.$(this).data('tooltip') || '');
            let lines = raw.split('\n');
            let $header = window.$('<div class="hctt-header"></div>').text(lines[0] || '');
            tooltip.empty().append($header);
            for (let i = 1; i < lines.length; i++) {
                tooltip.append(window.$('<div class="hctt-row"></div>').html(itemAt(lines, i)));
            }
            let rect = this.getBoundingClientRect();
            let topPos = rect.top - (tooltip.outerHeight() as number) - 5; // TYPE-ODDITY: outerHeight/outerWidth are undefined on an empty set (NaN here); the element exists
            if (topPos < 0) topPos = rect.bottom + 5;
            let leftPos = rect.left + rect.width / 2 - (tooltip.outerWidth() as number) / 2;
            if (leftPos < 0) leftPos = 5;
            if (leftPos + (tooltip.outerWidth() as number) > window.innerWidth) leftPos = window.innerWidth - (tooltip.outerWidth() as number) - 5;
            tooltip.css({ top: topPos + 'px', left: leftPos + 'px' }).show();
        }).on('mouseleave touchend touchmove', '.intercept-tooltip', function (this: HTMLElement, e) {
            window.$('#custom-intercept-tooltip').hide();
        });
    });
}
