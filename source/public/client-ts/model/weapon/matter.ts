// Port of client/model/weapon/matter.js (matter weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createMatterClasses(target: Window): Record<string, Any> {

    const Matter: Any = function Matter(this: Any, json: Any, ship: Any) {
        window.Weapon.call(this, json, ship);
    };
    Matter.prototype = Object.create(target.Weapon.prototype);
    Matter.prototype.constructor = Matter;

    const MatterCannon: Any = function MatterCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    MatterCannon.prototype = Object.create(Matter.prototype);
    MatterCannon.prototype.constructor = MatterCannon;

    const HeavyRailGun: Any = function HeavyRailGun(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    HeavyRailGun.prototype = Object.create(Matter.prototype);
    HeavyRailGun.prototype.constructor = HeavyRailGun;

    const RailGun: Any = function RailGun(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    RailGun.prototype = Object.create(Matter.prototype);
    RailGun.prototype.constructor = RailGun;

    const LightRailGun: Any = function LightRailGun(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    LightRailGun.prototype = Object.create(Matter.prototype);
    LightRailGun.prototype.constructor = LightRailGun;

    const MassDriver: Any = function MassDriver(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    MassDriver.prototype = Object.create(Matter.prototype);
    MassDriver.prototype.constructor = MassDriver;

    const GaussCannon: Any = function GaussCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    GaussCannon.prototype = Object.create(Matter.prototype);
    GaussCannon.prototype.constructor = GaussCannon;

    const HeavyGaussCannon: Any = function HeavyGaussCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    HeavyGaussCannon.prototype = Object.create(Matter.prototype);
    HeavyGaussCannon.prototype.constructor = HeavyGaussCannon;

    const RapidGatling: Any = function RapidGatling(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    RapidGatling.prototype = Object.create(Matter.prototype);
    RapidGatling.prototype.constructor = RapidGatling;

    const PairedGatlingGun: Any = function PairedGatlingGun(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    PairedGatlingGun.prototype = Object.create(Matter.prototype);
    PairedGatlingGun.prototype.constructor = PairedGatlingGun;

    const LtGatlingGun: Any = function LtGatlingGun(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    LtGatlingGun.prototype = Object.create(Matter.prototype);
    LtGatlingGun.prototype.constructor = LtGatlingGun;

    const MatterGun: Any = function MatterGun(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    MatterGun.prototype = Object.create(Matter.prototype);
    MatterGun.prototype.constructor = MatterGun;

    const GromeFlakCannon: Any = function GromeFlakCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    GromeFlakCannon.prototype = Object.create(Matter.prototype);
    GromeFlakCannon.prototype.constructor = GromeFlakCannon;

    const SlugCannon: Any = function SlugCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    SlugCannon.prototype = Object.create(Matter.prototype);
    SlugCannon.prototype.constructor = SlugCannon;

    const SingleSlugCannon: Any = function SingleSlugCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    SingleSlugCannon.prototype = Object.create(Matter.prototype);
    SingleSlugCannon.prototype.constructor = SingleSlugCannon;

    const UnreliableMatterCannon: Any = function UnreliableMatterCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    UnreliableMatterCannon.prototype = Object.create(Matter.prototype);
    UnreliableMatterCannon.prototype.constructor = UnreliableMatterCannon;

    const UltraMatterCannon: Any = function UltraMatterCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    UltraMatterCannon.prototype = Object.create(Matter.prototype);
    UltraMatterCannon.prototype.constructor = UltraMatterCannon;

    const SniperCannon: Any = function SniperCannon(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    SniperCannon.prototype = Object.create(Matter.prototype);
    SniperCannon.prototype.constructor = SniperCannon;

    const GlancingRam: Any = function GlancingRam(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    GlancingRam.prototype = Object.create(Matter.prototype);
    GlancingRam.prototype.constructor = GlancingRam;

    const WarriorRam: Any = function WarriorRam(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    WarriorRam.prototype = Object.create(Matter.prototype);
    WarriorRam.prototype.constructor = WarriorRam;

    // GTS_Triad
    const MatterBolt: Any = function MatterBolt(this: Any, json: Any, ship: Any) {
        Matter.call(this, json, ship);
    };
    MatterBolt.prototype = Object.create(Matter.prototype);
    MatterBolt.prototype.constructor = MatterBolt;

    MatterBolt.prototype.initializationUpdate = function () {
        delete this.data["Turns arming"];
        this.outputDisplay = "1/1";
        for (let shipId in window.gamedata.ships) {
            let ship = window.gamedata.ships[shipId];
            if (!ship || !ship.systems) continue;
            for (let fId in ship.systems) {
                let fighter = ship.systems[fId];
                if (!fighter || !fighter.systems) continue;
                for (let wId in fighter.systems) {
                    if (fighter.systems[wId] === this) {
                        let alive = 0;
                        for (let fId2 in ship.systems) {
                            let f = ship.systems[fId2];
                            if (f && !window.shipManager.systems.isDestroyed(ship, f)) {
                                alive++;
                            }
                        }
                        ship.offensivebonus = alive;
                        return this;
                    }
                }
            }
        }
        return this;
    };

    return { Matter, MatterCannon, HeavyRailGun, RailGun, LightRailGun, MassDriver, GaussCannon, HeavyGaussCannon, RapidGatling, PairedGatlingGun, LtGatlingGun, MatterGun, GromeFlakCannon, SlugCannon, SingleSlugCannon, UnreliableMatterCannon, UltraMatterCannon, SniperCannon, GlancingRam, WarriorRam, MatterBolt };
}
