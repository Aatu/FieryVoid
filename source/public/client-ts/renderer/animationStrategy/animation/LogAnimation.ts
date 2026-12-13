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

            if (lastCurrentTime > (total as number)) {
                //moving backwards in time
                tryToHideNext.call(this);
            } else {
                tryToShowNext.call(this);
            }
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
    legacyPrototype(LogAnimation, ['render', 'addLogEntryFire', 'addLogEntryDestroyed', 'addLogEntryMove', 'cleanUp', 'addLogEntryGrouped']); // addLogEntryGrouped: TS-only, last

    function tryToHideNext(this: LogAnimation): void {
        if (this.nextToHide && this.currentTime < this.nextToHide.time) {
            if (this.nextToHide.fire) {
                window.combatLog.removeFireOrders(this.nextToHide.displayed);
            } else if (this.nextToHide.ship) {
                window.combatLog.removeFireOrders(this.nextToHide.displayed);
            } else if (this.nextToHide.grouped) {
                window.combatLog.removeFireOrders(this.nextToHide.displayed);
            }

            calculateDisplay.call(this);
        }
    }

    function tryToShowNext(this: LogAnimation): void {
        if (this.nextToDisplay && this.currentTime > this.nextToDisplay.time) {
            if (this.nextToDisplay.fire) {
                this.nextToDisplay.displayed = window.combatLog.logFireOrders(this.nextToDisplay.fire);
            } else if (this.nextToDisplay.ship) {
                this.nextToDisplay.displayed = window.combatLog.logDestroyedShip(this.nextToDisplay.ship, this.nextToDisplay.jumped);
            } else if (this.nextToDisplay.grouped) {
                this.nextToDisplay.displayed = window.combatLog.logGroupedEntry(this.nextToDisplay.grouped.kind, this.nextToDisplay.grouped.rows);
            }

            calculateDisplay.call(this);
        }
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
