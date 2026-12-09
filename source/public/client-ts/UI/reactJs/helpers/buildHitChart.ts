//Shared hit-chart builder (SHIPWINDOW_REDESIGN_PLAN.md Stage 1b): the single source for
//the per-section hit percentages so ShipInfo (text lines) and HitChartPanel (flyout
//tables) never drift. Returns [{ location, name, entries: [{ name, chance }] }] in
//hit-chart order; entries carry the d20 percentage per system with any retargeting
//prefix ("Structure:") stripped, exactly as both legacy renderers did.
import type { ShipBlueprint } from '../../../model/ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface HitChartEntry {
    name: string;
    chance: number;
}

export interface HitChartSection {
    location: number;
    name: string | undefined; // a location past the named ones (a SixSidedShip's 3..30, a base's 2+) has none
    entries: HitChartEntry[];
}

const buildHitChart = (ship: ShipBlueprint): HitChartSection[] => {
    if (!ship.hitChart) return [];

    const names = ["Primary", "Front", "Aft", "Port", "Starboard"];
    let toDo = 5; //(almost) always try to show all 5 sections, there may be holes

    if (ship.base && !ship.smallBase) {
        names[1] = "Sections";
        toDo = 2;
    } else if (ship.SixSidedShip) {
        names[31] = "Port Front";
        names[32] = "Port Aft";
        names[41] = "Starboard Front";
        names[42] = "Starboard Aft";
        toDo = 43;
    }

    const chart: HitChartSection[] = [];

    for (let i = 0; i < toDo; i++) {
        const section = ship.hitChart[i]; // read once so the compiler can follow the check (plain data)
        if (section === undefined) {
            continue; //no appropriate entry, skip it
        }

        const entries: HitChartEntry[] = [];
        let current: number | string = 0;

        for (const key in section) {
            const chance = Math.floor(((key as Any) - (current as Any)) / 20 * 100); // legacy subtracts the string keys (the d20 rolls); `-` makes them numbers
            current = key;

            let name = section[key] as string; // a key from for...in over the section itself
            const n = name.indexOf(":");
            if (n > 0) { //hide retargeting to a different section
                name = name.substring(n + 1);
            }

            entries.push({ name: name, chance: chance });
        }

        chart.push({ location: i, name: names[i], entries: entries });
    }

    return chart;
};

export default buildHitChart;
