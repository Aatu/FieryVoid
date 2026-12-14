// Port of client/renderer/animationStrategy/animation/LogAnimation.js (published as
// window.LogAnimation). Shows and hides combat-log entries in step with the replay clock, in either
// direction. combatLog is still legacy, read from window at call time.
import { inheritLegacyConstructor, legacyPrototype } from '../../../legacyCompat';
import type { AnimationConstructor } from './Animation';
import type { Ship } from '../../../model/ship';
import type { FireOrder, MovementEntry } from '../../../types/entries';
import type { GroupedReplayKind } from '../../../groupedReplayKinds';

interface LogEntry {
    time: number;
    displayed: unknown; // the combat log's own handle (element, markup or null), handed back to removeFireOrders
    fire?: FireOrder | FireOrder[]; // one order (hex-targeted fire) or a group (logFireOrders takes either: [].concat)
    grouped?: { kind: GroupedReplayKind; rows: FireOrder[][] }; // a whole grouped kind as ONE entry (combatLog.logGroupedEntry)
    ship?: Ship;
    jumped?: boolean;
    movement?: MovementEntry;
    /** Whether it is in the log now (render). */
    shown?: boolean;
    /** A hangar launch: the carrier (ship) launched this flight. */
    launched?: Ship;
}

export function createLogAnimation(Animation: AnimationConstructor) {

    class LogAnimation extends Animation {
        declare entries: LogEntry[];
        declare nextToDisplay: LogEntry | null;
        declare nextToHide: LogEntry | null;
        declare currentTime: number;

        constructor() {
            super();
            this.entries = [];
            this.nextToDisplay = null;
            this.nextToHide = null;
            this.currentTime = 0;
        }

        override render(now: number, total: number): void {

            const lastCurrentTime = this.currentTime;
            this.currentTime = total as number;

            // every entry due this frame, not just one: two at the same time (a carrier's flights launched
            // together), or several passed in one slow frame or a jump, were otherwise skipped for good, or left
            // shown after a jump back (ts-client-fixes: legacy showed or hid one entry per frame, the nearest)
            if (lastCurrentTime > (total as number)) {
                //moving backwards in time: the shown entries now in the future, latest first
                const due = this.entries.filter((e) => e.shown && (total as number) < e.time).sort((a, b) => b.time - a.time);
                for (const entry of due) hide(entry);
            } else {
                const due = this.entries.filter((e) => !e.shown && (total as number) > e.time).sort((a, b) => a.time - b.time);
                for (const entry of due) show(entry);
            }
            calculateDisplay.call(this);
        }

        addLogEntryFire(fire: FireOrder | FireOrder[], time: number): void {
            this.entries.push({ time: time, fire: fire, displayed: null });
            calculateDisplay.call(this);
        }

        //plans/GROUPED_REPLAY_EFFECTS_PLAN.md: a whole grouped kind (EM Storm, Dust...) as ONE entry, a row per group of orders.
        addLogEntryGrouped(kind: GroupedReplayKind, rows: FireOrder[][], time: number): void {
            this.entries.push({ time: time, grouped: { kind: kind, rows: rows }, displayed: null });
            calculateDisplay.call(this);
        }

        addLogEntryDestroyed(ship: Ship, time: number, jumped: boolean): void {
            this.entries.push({ time: time, ship: ship, displayed: null, jumped: jumped });
            calculateDisplay.call(this);
        }

        addLogEntryLaunch(carrier: Ship, flight: Ship, time: number): void {
            this.entries.push({ time: time, ship: carrier, launched: flight, displayed: null });
            calculateDisplay.call(this);
        }

        addLogEntryMove(movement: MovementEntry, time: number): void {
            this.entries.push({ time: time, movement: movement, displayed: null });
            calculateDisplay.call(this);
        }

        override cleanUp(): void {
            this.entries.forEach(function (entry) {
                if (entry.fire || entry.ship || entry.grouped) {
                    window.combatLog.removeFireOrders(entry.displayed);
                }
            });
            window.combatLog.critsShown = {}; //Empty crits shown array
            window.combatLog.critAnimations = {}; //Empty crit animations shown array
        }
    }

    inheritLegacyConstructor(LogAnimation);
    legacyPrototype(LogAnimation, ['render', 'addLogEntryFire', 'addLogEntryDestroyed', 'addLogEntryLaunch', 'addLogEntryMove', 'cleanUp', 'addLogEntryGrouped']); // addLogEntryGrouped: TS-only, last

    function hide(entry: LogEntry): void {
        if (entry.fire || entry.ship || entry.grouped) window.combatLog.removeFireOrders(entry.displayed);
        entry.displayed = null;
        entry.shown = false;
    }

    function show(entry: LogEntry): void {
        if (entry.fire) {
            entry.displayed = window.combatLog.logFireOrders(entry.fire);
        } else if (entry.launched && entry.ship) {
            entry.displayed = window.combatLog.logHangarLaunch(entry.ship, entry.launched);
        } else if (entry.ship) {
            entry.displayed = window.combatLog.logDestroyedShip(entry.ship, entry.jumped);
        } else if (entry.grouped) {
            entry.displayed = window.combatLog.logGroupedEntry(entry.grouped.kind, entry.grouped.rows);
        }
        entry.shown = true;
    }

    function calculateDisplay(this: LogAnimation): void {

        let next: LogEntry | null = null;
        let nextTime: number | null = null;

        let last: LogEntry | null = null;
        let lastTime: number | null = null;

        this.entries.forEach(function (this: LogAnimation, entry: LogEntry) {

            const timeDiff = entry.time - this.currentTime;

            if (timeDiff > 0) {
                if (nextTime === null || timeDiff < nextTime - this.currentTime) {
                    next = entry;
                    nextTime = entry.time;
                }
            } else {
                if (lastTime === null || timeDiff > lastTime - this.currentTime) {
                    last = entry;
                    lastTime = entry.time;
                }
            }
        }, this);

        this.nextToDisplay = next;
        this.nextToHide = last;
    }

    return LogAnimation;
}
