// Port of client/model/weapon/customTrek.js (Star Trek custom weapons and systems; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from '../ship';
import type { ShipSystem, Weapon } from '../shipSystem';
type Any = any;

export function createCustomTrekClasses(target: Window): Record<string, Any> {
    const TrekLtPhaseCannon: Any = function TrekLtPhaseCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekLtPhaseCannon.prototype = Object.create(target.Weapon.prototype);
    TrekLtPhaseCannon.prototype.constructor = TrekLtPhaseCannon;

    const TrekFtrPhaseCannon: Any = function TrekFtrPhaseCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekFtrPhaseCannon.prototype = Object.create(target.Weapon.prototype);
    TrekFtrPhaseCannon.prototype.constructor = TrekFtrPhaseCannon;

    const TrekFtrPhaser: Any = function TrekFtrPhaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekFtrPhaser.prototype = Object.create(target.Weapon.prototype);
    TrekFtrPhaser.prototype.constructor = TrekFtrPhaser;

    const TrekPhaseCannon: Any = function TrekPhaseCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhaseCannon.prototype = Object.create(target.Weapon.prototype);
    TrekPhaseCannon.prototype.constructor = TrekPhaseCannon;

    const TrekHvyPhaseCannon: Any = function TrekHvyPhaseCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekHvyPhaseCannon.prototype = Object.create(target.Weapon.prototype);
    TrekHvyPhaseCannon.prototype.constructor = TrekHvyPhaseCannon;


    const TrekPhasedPulseAccelerator: Any = function TrekPhasedPulseAccelerator(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhasedPulseAccelerator.prototype = Object.create(target.Weapon.prototype);
    TrekPhasedPulseAccelerator.prototype.constructor = TrekPhasedPulseAccelerator;

    const TrekPhasedPulseCannon: Any = function TrekPhasedPulseCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhasedPulseCannon.prototype = Object.create(target.Weapon.prototype);
    TrekPhasedPulseCannon.prototype.constructor = TrekPhasedPulseCannon;


    const TrekPhotonicTorp: Any = function TrekPhotonicTorp(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhotonicTorp.prototype = Object.create(target.Weapon.prototype);
    TrekPhotonicTorp.prototype.constructor = TrekPhotonicTorp;

    const TrekSpatialTorp: Any = function TrekSpatialTorp(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekSpatialTorp.prototype = Object.create(target.Weapon.prototype);
    TrekSpatialTorp.prototype.constructor = TrekSpatialTorp;


    const TrekWarpDrive: Any = function TrekWarpDrive(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
    };
    TrekWarpDrive.prototype = Object.create(target.ShipSystem.prototype);
    TrekWarpDrive.prototype.constructor = TrekWarpDrive;

    const TrekImpulseDrive: Any = function TrekImpulseDrive(this: Any, json: Any, ship: Ship) {
        window.Engine.call(this, json, ship);
    };
    TrekImpulseDrive.prototype = Object.create(target.Engine.prototype);
    TrekImpulseDrive.prototype.constructor = TrekImpulseDrive;

    const TrekShieldProjection: Any = function TrekShieldProjection(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
        this.defensiveType = "none";
    };
    TrekShieldProjection.prototype = Object.create(target.ShipSystem.prototype);
    TrekShieldProjection.prototype.constructor = TrekShieldProjection;
    TrekShieldProjection.prototype.getDefensiveHitChangeMod = function (target: Ship, shooter: Ship, weapon: Weapon) {
        //this is made to be a shield just to display arc visually, no actual protection
        return 0;
    };

    const TrekShieldProjector: Any = function TrekShieldProjector(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
        this.defensiveType = "none";
    };
    TrekShieldProjector.prototype = Object.create(target.ShipSystem.prototype);
    TrekShieldProjector.prototype.constructor = TrekShieldProjector;
    TrekShieldProjector.prototype.hasMaxBoost = function () {
        return true;
    };
    TrekShieldProjector.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };
    TrekShieldProjector.prototype.getDefensiveHitChangeMod = function (target: Ship, shooter: Ship, weapon: Weapon) {
        //this is made to be a shield just to display arc visually, no actual protection
        return 0;
    };

    const TrekShieldFtr: Any = function TrekShieldFtr(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
    };
    TrekShieldFtr.prototype = Object.create(target.ShipSystem.prototype);
    TrekShieldFtr.prototype.constructor = TrekShieldFtr;


    const TrekPhotonTorp: Any = function TrekPhotonTorp(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhotonTorp.prototype = Object.create(target.Weapon.prototype);
    TrekPhotonTorp.prototype.constructor = TrekPhotonTorp;

    const TrekPhaser: Any = function TrekPhaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhaser.prototype = Object.create(target.Weapon.prototype);
    TrekPhaser.prototype.constructor = TrekPhaser;

    const TrekPhaserLance: Any = function TrekPhaserLance(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhaserLance.prototype = Object.create(target.Weapon.prototype);
    TrekPhaserLance.prototype.constructor = TrekPhaserLance;

    const TrekLightPhaser: Any = function TrekLightPhaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekLightPhaser.prototype = Object.create(target.Weapon.prototype);
    TrekLightPhaser.prototype.constructor = TrekLightPhaser;

    const TrekLightPhaserLance: Any = function TrekLightPhaserLance(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekLightPhaserLance.prototype = Object.create(target.Weapon.prototype);
    TrekLightPhaserLance.prototype.constructor = TrekLightPhaserLance;

    const HvyPlasmaProjector: Any = function HvyPlasmaProjector(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    HvyPlasmaProjector.prototype = Object.create(target.Weapon.prototype);
    HvyPlasmaProjector.prototype.constructor = HvyPlasmaProjector;

    const LtPlasmaProjector: Any = function LtPlasmaProjector(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LtPlasmaProjector.prototype = Object.create(target.Weapon.prototype);
    LtPlasmaProjector.prototype.constructor = LtPlasmaProjector;

    const TrekPlasmaBurst: Any = function TrekPlasmaBurst(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPlasmaBurst.prototype = Object.create(target.Weapon.prototype);
    TrekPlasmaBurst.prototype.constructor = TrekPlasmaBurst;
    TrekPlasmaBurst.prototype.hasMaxBoost = function () {
        return true;
    };
    TrekPlasmaBurst.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };
    TrekPlasmaBurst.prototype.initBoostableInfo = function () {
        switch (window.shipManager.power.getBoost(this)) {
            case 0:
                this.data["Damage"] = '2-12';
                this.data["Boostlevel"] = '0';
                break;
            case 1:
                this.data["Damage"] = '4 - 24';
                this.data["Boostlevel"] = '1';
                break;

            default:
                this.data["Damage"] = '2-12';
                this.data["Boostlevel"] = '0';
                break;
        }
        return this;
    };


    const TrekFtrPhotonTorpedo: Any = function TrekFtrPhotonTorpedo(this: Any, json: Any, ship: Ship) {
        window.FighterMissileRack.call(this, json, ship);
    };
    TrekFtrPhotonTorpedo.prototype = Object.create(target.FighterMissileRack.prototype);
    TrekFtrPhotonTorpedo.prototype.constructor = TrekFtrPhotonTorpedo;

    const TrekFtrPhotonTorpedoAmmo: Any = function TrekFtrPhotonTorpedoAmmo(this: Any, json: Any, ship: Ship) {
        window.Ammo.call(this, json, ship);
        this.range = 10;
        this.distanceRange = 20;
        this.hitChanceMod = 0;
    };
    TrekFtrPhotonTorpedoAmmo.prototype = Object.create(target.Ammo.prototype);
    TrekFtrPhotonTorpedoAmmo.prototype.constructor = TrekFtrPhotonTorpedoAmmo;



    const TrekEarlyFighterDisabler: Any = function TrekEarlyFighterDisabler(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekEarlyFighterDisabler.prototype = Object.create(target.Weapon.prototype);
    TrekEarlyFighterDisabler.prototype.constructor = TrekEarlyFighterDisabler;

    const TrekFighterDisabler: Any = function TrekFighterDisabler(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekFighterDisabler.prototype = Object.create(target.Weapon.prototype);
    TrekFighterDisabler.prototype.constructor = TrekFighterDisabler;


    const TrekLightDisabler: Any = function TrekLightDisabler(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekLightDisabler.prototype = Object.create(target.Weapon.prototype);
    TrekLightDisabler.prototype.constructor = TrekLightDisabler;

    const TrekMediumDisabler: Any = function TrekMediumDisabler(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekMediumDisabler.prototype = Object.create(target.Weapon.prototype);
    TrekMediumDisabler.prototype.constructor = TrekMediumDisabler;


    const CloakingDevice: Any = function CloakingDevice(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
    };
    CloakingDevice.prototype = Object.create(target.ShipSystem.prototype);
    CloakingDevice.prototype.constructor = CloakingDevice;

    CloakingDevice.prototype.initializationUpdate = function () {
        if (this.active) {
            this.outputDisplay = "CLOAK";
        } else {
            this.outputDisplay = '-';
        }
        let power = this.powerReq;

        if (window.gamedata.gamephase == -1) {
            let ship = this.ship;
            if (window.shipManager.power.isOfflineOnTurn(ship, this, window.gamedata.turn)) this.active = false;
        }

        if (power == 0) {
            this.data["Power Used"] = 'None';
        } else {
            this.data["Power Used"] = this.powerReq;
        }
        return this;
    }

    CloakingDevice.prototype.canActivate = function () {
        let ship = this.ship;
        if (window.gamedata.gamephase == -1 && !this.active && !window.shipManager.power.isOfflineOnTurn(ship, this, window.gamedata.turn)) return true;

        return false;
    };

    CloakingDevice.prototype.canDeactivate = function () {
        if (window.gamedata.gamephase == -1 && this.active) return true;

        return false;
    };

    CloakingDevice.prototype.doActivate = function () {
        this.active = true;
    };

    CloakingDevice.prototype.doDeactivate = function () {
        this.active = false;
    };

    CloakingDevice.prototype.doIndividualNotesTransfer = function () {

        if (window.gamedata.gamephase == -1) {
            let active = this.active; //Was shaded this turn.		
            this.individualNotesTransfer = Array();
            if (active) {
                this.individualNotesTransfer.push(1);
            }
        }
    };

    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): the Pre-Turn toggle.
    CloakingDevice.prototype.draftStateKeys = ['active'];
    CloakingDevice.prototype.draftStatePhases = [-1];
    CloakingDevice.prototype.afterDraftRestore = function () {
        this.initializationUpdate();   //outputDisplay
    };

    /*What the server's checkStealthNextPhase (customTrek.php) will record when the
      Deployment/Pre-Turn phase advances, judged against the CURRENT cloak toggle: an
      uncloaked ship is marked detected by every enemy team, a cloaked one only by teams
      whose scanner rating reaches it with line of sight. Called only through
      shipManager.getStealthToggleForecast, which owns the phase/ownership gating.*/
    CloakingDevice.prototype.forecastDetectionTrek = function (ship: Ship) {
        //A cloak that cannot work at all can't hide the ship, whatever the toggle says.
        if (window.shipManager.systems.isDestroyed(ship, this)) return true;
        if (window.shipManager.power.isOffline(ship, this)) return true;
        if (!this.active) return true; //Not cloaked: the server marks it detected by every enemy team.

        return window.shipManager.isDetectedByAnyEnemy(ship, CloakingDevice.prototype.getDetectionRating);
    };

    /*How far one enemy unit can see a cloaked ship. Mirrors CloakingDevice::isDetected
      (customTrek.php): scanner output (ELINT scanners included - ElintScanner extends
      Scanner server-side), x1.5 for bases and ELINT ships, unmodified for everyone else;
      a fighter flight uses half its offensive bonus. Disabled ships see nothing.*/
    CloakingDevice.prototype.getDetectionRating = function (otherShip: Ship) {
        if (otherShip.flight) return Math.ceil((otherShip.offensivebonus || 0) / 2);
        if (window.shipManager.isDisabled(otherShip)) return 0;

        let scanners = window.shipManager.systems.getScannerList(otherShip, true);

        let totalDetection = 0;
        for (let i = 0; i < scanners.length; i++) {
            if (window.shipManager.systems.isDestroyed(otherShip, scanners[i])) continue;
            if (window.shipManager.power.isOfflineOnTurn(otherShip, scanners[i], window.gamedata.turn)) continue;
            totalDetection += scanners[i].output;
        }

        if (otherShip.base || window.shipManager.hasSpecialAbility(otherShip, "ELINT")) {
            return Math.floor(totalDetection * 1.5);
        }

        return Math.floor(totalDetection);
    };

    CloakingDevice.prototype.isDetectedTrek = function (ship: Ship) {
        if (window.gamedata.gamephase == -1 && window.gamedata.turn == 1) return true;  //Do not hide in Turn 1 Deployment Phase.  
        if (window.shipManager.isDestroyed(ship)) return true;//It's blown up, assume revealed.       
        if (this.detected === true) return true; // Fallback support for boolean legacy saves
    	let myTeam = window.gamedata.getPlayerTeam();    
        if (Array.isArray(this.detectedNew) && this.detectedNew.includes(myTeam)) return true; // Already detected by our team.

    	if (myTeam === undefined) { // A third player viewing, only show detected ships if ALL teams can see them
            let enemyTeams = [];
            for (const slot of Object.values(window.gamedata.slots || {})) {
                if (slot.team !== ship.team && enemyTeams.indexOf(slot.team) === -1) {
                    enemyTeams.push(slot.team);
                }
            }

            let allOthersDetected = (enemyTeams.length > 0);
            for (let j = 0; j < enemyTeams.length; j++) {
                let teamId = enemyTeams[j];
                if (!Array.isArray(this.detectedNew) || this.detectedNew.indexOf(teamId) === -1) {
                    allOthersDetected = false;
                    break;
                }
            }

            if (allOthersDetected) return true;
    	}	    

        if (window.shipManager.systems.isDestroyed(ship, this)) return true;
        if (window.shipManager.power.isOffline(ship, this)) return true;

        /* //Check server side at end of Movement
        if (gamedata.gamephase != 3 && gamedata.gamephase != 5) return false;  //Cannot only try to detect at start of Firing Phase (and Initial Phase should be handled on server via detected value).

        // Check all enemy ships to see if any can detect this ship
        for (const otherShip of gamedata.ships) {
            if (otherShip.team === ship.team) continue; // Skip friendly ships
            if (gamedata.isTerrain(otherShip.shipSizeClass, otherShip.userid)) continue; //Skip Terrain 
            if (shipManager.isDestroyed(otherShip)) continue; //Skip destroyed

            let totalDetection = 0;

            if (!otherShip.flight) {
                if (shipManager.isDisabled(otherShip)) continue; //Skip disabled ships               
                // Not a fighter — use scanner systems for detection
                const scanners = shipManager.systems.getScannerList(otherShip, true);

                for (const scanner of scanners) {
                    if (!shipManager.systems.isDestroyed(otherShip, scanner) && !shipManager.power.isOfflineOnTurn(otherShip, scanner, gamedata.turn)) {
                        totalDetection += scanner.output;
                    }
                }

                // Apply detection multiplier based on ship type
                if (otherShip.base) {
                    totalDetection = Math.floor(totalDetection * 1.5);
                } else if (shipManager.hasSpecialAbility(otherShip, "ELINT")) {
                    //Then add any Detect Stealth bonus here.
                    var bonusDSEW = ew.getEWByType("Detect Stealth", otherShip);
                    totalDetection += bonusDSEW;
                } else {
                    totalDetection = Math.floor(totalDetection * 0.5);
                }
            } else {
                // Fighter unit — use offensive bonus
                if (otherShip.offensivebonus) totalDetection = Math.ceil(otherShip.offensivebonus / 3);
            }

            // Get distance to the stealth ship and check line of sight
            const distance = parseFloat(mathlib.getDistanceBetweenShipsInHex(ship, otherShip));
            var loSBlocked = false;
            //var blockedLosHex = weaponManager.getBlockedHexes(); //Check if there are any hexes that block LoS
            var blockedLosHex = gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.        
            var shipPos = shipManager.getShipPosition(ship);
            var otherShipPos = shipManager.getShipPosition(otherShip);
            loSBlocked = mathlib.isLoSBlocked(shipPos, otherShipPos, blockedLosHex); // Defaults to false (LoS NOT blocked)            

            // If within detection range, the ship is revealed
            if (totalDetection >= distance && !loSBlocked) { //In range and LoS not blocked.
                this.detected = true;
                return true; //Just return, if one ship can see the stealthed ship then all can.
            }
        }
        */
        // No one detected the ship
        return false;
    };


    const TrekEarlyDisruptor: Any = function TrekEarlyDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekEarlyDisruptor.prototype = Object.create(target.Weapon.prototype);
    TrekEarlyDisruptor.prototype.constructor = TrekEarlyDisruptor;

    const TrekLightDisruptorArray: Any = function TrekLightDisruptorArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekLightDisruptorArray.prototype = Object.create(target.Weapon.prototype);
    TrekLightDisruptorArray.prototype.constructor = TrekLightDisruptorArray;

    const TrekLightDisruptor: Any = function TrekLightDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekLightDisruptor.prototype = Object.create(target.Weapon.prototype);
    TrekLightDisruptor.prototype.constructor = TrekLightDisruptor;

    const TrekEarlyLightDisruptor: Any = function TrekEarlyLightDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekEarlyLightDisruptor.prototype = Object.create(target.Weapon.prototype);
    TrekEarlyLightDisruptor.prototype.constructor = TrekEarlyLightDisruptor;

    const TrekMedDisruptor: Any = function TrekMedDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekMedDisruptor.prototype = Object.create(target.Weapon.prototype);
    TrekMedDisruptor.prototype.constructor = TrekMedDisruptor;

    const TrekEarlyMedDisruptor: Any = function TrekEarlyMedDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekEarlyMedDisruptor.prototype = Object.create(target.Weapon.prototype);
    TrekEarlyMedDisruptor.prototype.constructor = TrekEarlyMedDisruptor;

    const TrekDisruptorCannon: Any = function TrekDisruptorCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekDisruptorCannon.prototype = Object.create(target.Weapon.prototype);
    TrekDisruptorCannon.prototype.constructor = TrekDisruptorCannon;

    const TrekKlingonLauncher: Any = function TrekKlingonLauncher(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    TrekKlingonLauncher.prototype = Object.create(target.Torpedo.prototype);
    TrekKlingonLauncher.prototype.constructor = TrekKlingonLauncher;
    TrekKlingonLauncher.prototype.calculateSpecialRangePenalty = function (distance: Any) {
        let distancePenalized = Math.max(0, distance - 10); //ignore first 10 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };

    const CombatTransporter: Any = function CombatTransporter(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CombatTransporter.prototype = Object.create(target.Weapon.prototype);
    CombatTransporter.prototype.constructor = CombatTransporter;

    const MicroJumpSystem: Any = function MicroJumpSystem(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
        //this.defensiveType = "Blink";
    };
    MicroJumpSystem.prototype = Object.create(target.Weapon.prototype);
    MicroJumpSystem.prototype.constructor = MicroJumpSystem;
    /*
    MicroJumpSystem.prototype.getDefensiveHitChangeMod = function (target, shooter, weapon) {
        if (weapon.ballistic && this.fireOrders.length > 0 && gamedata.gamephase == 3) {
            var fireOrder = this.fireOrders[0];

            const notes = fireOrder.notes; // e.g. "shooter: 2,-2 target: 2,0 dis: 2"

            // Default distance
            let dis = 0;

            // Try to extract the number after "dis:"
            const match = notes.match(/dis:\s*(\d+)/);

            if (match) {
                dis = parseInt(match[1], 10);
            }

            const mod = dis * 2;
            return mod;
        } else {
            return 0;
        }

    };
    */
    MicroJumpSystem.prototype.isPosOnSpecialArc = function (shooter: Ship, target: Any) {
        let shooterPos = window.shipManager.getShipPosition(shooter);
        let targetCompassHeading = window.mathlib.getCompassHeadingOfPoint(shooterPos, target);
        let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);

        if (Object.values(window.gamedata.blockedHexes).some((h: Any) => h.q === target.q && h.r === target.r)) {
            let html = "You cannot Warp Jump onto Terrain!";
            (confirm as Any).warning(html);
            return false;

        }

        const hexDirections = [0, 60, 120, 180, 240, 300];

        function isInArc(angle: Any, start: Any, end: Any) {
            if (start <= end) {
                return angle >= start && angle <= end;
            } else {
                // arc wraps around 0
                return angle >= start || angle <= end;
            }
        }

        //No roll flipping, as side direction are symmetrical :)    
        const validDirections = hexDirections.filter(dir =>
            isInArc(dir, this.startArc, this.endArc)
        );

        const tolerance = 0.5; // degrees

        for (let dir of validDirections) {
            let absoluteDir = window.mathlib.addToDirection(dir, shooterFacing);
            let delta = Math.abs(targetCompassHeading - absoluteDir);
            delta = delta > 180 ? 360 - delta : delta;

            if (delta <= tolerance) {
                return true;
            }
        }

        return false;
    };

    const TrekPhotonTorpKelly: Any = function TrekPhotonTorpKelly(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhotonTorpKelly.prototype = Object.create(target.Weapon.prototype);
    TrekPhotonTorpKelly.prototype.constructor = TrekPhotonTorpKelly;


    const TrekPhaserKelly: Any = function TrekPhaserKelly(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhaserKelly.prototype = Object.create(target.Weapon.prototype);
    TrekPhaserKelly.prototype.constructor = TrekPhaserKelly;

    TrekPhaserKelly.prototype.hasMaxBoost = function () {
    	return true;
    };

    TrekPhaserKelly.prototype.getMaxBoost = function () {
    	return this.maxBoostLevel;
    };

    TrekPhaserKelly.prototype.initBoostableInfo = function () {
    	switch (window.shipManager.power.getBoost(this)) {
    		case 0:
    			this.data["Damage"] = '6 - 36';
    			this.data["Boostlevel"] = '0';
    			break;
    		case 1:
    			this.data["Damage"] = '7 - 42';
    			this.data["Boostlevel"] = '1';
    			break;
    		case 2:
    			this.data["Damage"] = '8 - 48';
    			this.data["Boostlevel"] = '2';
    			break;
    		case 3:
    			this.data["Damage"] = '9 - 54';
    			this.data["Boostlevel"] = '3';
    			break;
    		case 4:
    			this.data["Damage"] = '10 - 60';
    			this.data["Boostlevel"] = '4';
    			break;
    		case 5:
    			this.data["Damage"] = '11 - 66';
    			this.data["Boostlevel"] = '5';
    			break;
    		case 6:
    			this.data["Damage"] = '12 - 72';
    			this.data["Boostlevel"] = '6';
    			break;            
    		default:
    			this.data["Damage"] = '6 - 36';
    			this.data["Boostlevel"] = '0';
    			break;
    	}
    	return this;
    };




    const TrekPhaserKellyType7: Any = function TrekPhaserKellyType7(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
        //Part-way through a Sustained sequence (S1) the phaser is committed to Sustained mode - a Normal
        //shot would throw away the second Sustained shot. Rebuilt from the server's overloadshots on every
        //gamedata update, so it lifts itself once the sequence ends.
        if (this.isSustainLocked()) this.hideFiringModeSelector = true;
    };
    TrekPhaserKellyType7.prototype = Object.create(target.Weapon.prototype);
    TrekPhaserKellyType7.prototype.constructor = TrekPhaserKellyType7;

    TrekPhaserKellyType7.prototype.isSustainLocked = function () {
        return this.overloadshots > 0 && this.overloadshots < this.extraoverloadshotsArray[1];
    };

    TrekPhaserKellyType7.prototype.initializationUpdate = function () {
        let ship = this.ship;
        if (window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0) {
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
            this.data["Current Target"] = target.name;
        } else {
            delete this.data["Current Target"];
        }

        return this;
    };

    TrekPhaserKellyType7.prototype.hasMaxBoost = function () {
    	return true;
    };

    TrekPhaserKellyType7.prototype.getMaxBoost = function () {
    	return this.maxBoostLevel;
    };

    TrekPhaserKellyType7.prototype.initBoostableInfo = function () {
    	switch (window.shipManager.power.getBoost(this)) {
    		case 0:
    			this.data["Damage"] = '7 - 42';
    			this.data["Boostlevel"] = '0';
    			break;
    		case 1:
    			this.data["Damage"] = '8 - 48';
    			this.data["Boostlevel"] = '2';
    			break;
    		case 2:
    			this.data["Damage"] = '9 - 54';
    			this.data["Boostlevel"] = '3';
    			break;
    		case 3:
    			this.data["Damage"] = '10 - 60';
    			this.data["Boostlevel"] = '4';
    			break;
    		case 4:
    			this.data["Damage"] = '11 - 66';
    			this.data["Boostlevel"] = '5';
    			break;
    		case 5:
    			this.data["Damage"] = '12 - 72';
    			this.data["Boostlevel"] = '6';
    			break;  
    		case 6:
    			this.data["Damage"] = '13 - 78';
    			this.data["Boostlevel"] = '7';
    			break;     
    		case 7:
    			this.data["Damage"] = '14 - 84';
    			this.data["Boostlevel"] = '8';
    			break;                                 
    		default:
    			this.data["Damage"] = '7 - 42';
    			this.data["Boostlevel"] = '0';
    			break;
    	}
    	return this;
    };

    const TrekPhaserKellyType4: Any = function TrekPhaserKellyType4(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TrekPhaserKellyType4.prototype = Object.create(target.Weapon.prototype);
    TrekPhaserKellyType4.prototype.constructor = TrekPhaserKellyType4;

    TrekPhaserKellyType4.prototype.initializationUpdate = function () {
    	switch (this.turnsloaded) {
    		case 0:
    			this.data["Damage"] = '4 - 24';
    			break;
    		case 1:
    			this.data["Damage"] = '2 - 12';
    			break;
    		case 2:
    			this.data["Damage"] = '4 - 24';
    			break;          
    		default:
    			this.data["Damage"] = '4 - 24';
    			break;
    	}
    	return this;
    };

    const TrekShieldProjectionKelly: Any = function TrekShieldProjectionKelly(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
        this.defensiveType = "none";
    };
    TrekShieldProjectionKelly.prototype = Object.create(target.ShipSystem.prototype);
    TrekShieldProjectionKelly.prototype.constructor = TrekShieldProjectionKelly;
    TrekShieldProjectionKelly.prototype.getDefensiveHitChangeMod = function (target: Ship, shooter: Ship, weapon: Weapon) {
        //this is made to be a shield just to display arc visually, no actual protection
        return 0;
    };

    const TrekPhotonTorpMultiKelly: Any = function TrekPhotonTorpMultiKelly(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    TrekPhotonTorpMultiKelly.prototype = Object.create(target.Torpedo.prototype);
    TrekPhotonTorpMultiKelly.prototype.constructor = TrekPhotonTorpMultiKelly;

    TrekPhotonTorpMultiKelly.prototype.initializationUpdate = function() {
    	if(this.fireOrders.length == 0){
    		this.data["Number of shots"] = this.turnsloaded;
    		this.maxVariableShots = this.turnsloaded; 
    	}else{
    		this.data["Number of shots"] = this.maxVariableShots;
    	}
    	return this;
    };

    TrekPhotonTorpMultiKelly.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

    	//Don't add Firing Order and give player error message if they are out of ammo.
    	if(this.data["Number of shots"] <= 0){
    		(confirm as Any).error("A Photon Launcher does not have enough ammo to target another shot.");		
    		return; //No more shots to allocated!
    	}

    	for (let s = 0; s < this.guns; s++) {
    		let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);

    		let calledid = -1; //Ballistic Topredo CANNOT make called shots.

    	    let damageClass = this.data["Weapon type"].toLowerCase();
    	    let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;

    	    let fire = {
    	        id: fireid,
    	        type: 'ballistic',
    	        shooterid: shooter.id,
    	        targetid: target.id,
    	        weaponid: this.id,
    	        calledid: calledid,
    	        turn: window.gamedata.turn,
    	        firingMode: this.firingMode,
    	        shots: this.defaultShots,
    	        x: "null",
    	        y: "null",
    	        damageclass: damageClass,
    	        chance: chance,
    			hitmod: 0,	        
    	        notes: "Split"	        
    	        };

    		this.maxVariableShots -= fire.shots; 

        	return fire;
    	}
    };

    TrekPhotonTorpMultiKelly.prototype.checkFinished = function () {
    	if(this.fireOrders.length == this.turnsloaded) return true; 
        return false;
    };

    const MicroJumpSystemKelly: Any = function MicroJumpSystemKelly(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MicroJumpSystemKelly.prototype = Object.create(target.Weapon.prototype);
    MicroJumpSystemKelly.prototype.constructor = MicroJumpSystemKelly;

    MicroJumpSystemKelly.prototype.isPosOnSpecialArc = function (shooter: Ship, target: Any) {
        let shooterPos = window.shipManager.getShipPosition(shooter);
        let targetCompassHeading = window.mathlib.getCompassHeadingOfPoint(shooterPos, target);
        let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);

        if (Object.values(window.gamedata.blockedHexes).some((h: Any) => h.q === target.q && h.r === target.r)) {
            let html = "You cannot Warp Jump onto Terrain!";
            (confirm as Any).warning(html);
            return false;

        }

        const hexDirections = [0, 60, 120, 180, 240, 300];

        function isInArc(angle: Any, start: Any, end: Any) {
            if (start <= end) {
                return angle >= start && angle <= end;
            } else {
                // arc wraps around 0
                return angle >= start || angle <= end;
            }
        }

        //No roll flipping, as side direction are symmetrical :)    
        const validDirections = hexDirections.filter(dir =>
            isInArc(dir, this.startArc, this.endArc)
        );

        const tolerance = 0.5; // degrees

        for (let dir of validDirections) {
            let absoluteDir = window.mathlib.addToDirection(dir, shooterFacing);
            let delta = Math.abs(targetCompassHeading - absoluteDir);
            delta = delta > 180 ? 360 - delta : delta;

            if (delta <= tolerance) {
                return true;
            }
        }

        return false;
    };

    return { TrekLtPhaseCannon, TrekFtrPhaseCannon, TrekFtrPhaser, TrekPhaseCannon, TrekHvyPhaseCannon, TrekPhasedPulseAccelerator, TrekPhasedPulseCannon, TrekPhotonicTorp, TrekSpatialTorp, TrekWarpDrive, TrekImpulseDrive, TrekShieldProjection, TrekShieldProjector, TrekShieldFtr, TrekPhotonTorp, TrekPhaser, TrekPhaserLance, TrekLightPhaser, TrekLightPhaserLance, HvyPlasmaProjector, LtPlasmaProjector, TrekPlasmaBurst, TrekFtrPhotonTorpedo, TrekFtrPhotonTorpedoAmmo, TrekEarlyFighterDisabler, TrekFighterDisabler, TrekLightDisabler, TrekMediumDisabler, CloakingDevice, TrekEarlyDisruptor, TrekLightDisruptorArray, TrekLightDisruptor, TrekEarlyLightDisruptor, TrekMedDisruptor, TrekEarlyMedDisruptor, TrekDisruptorCannon, TrekKlingonLauncher, CombatTransporter, MicroJumpSystem, TrekPhotonTorpKelly, TrekPhaserKelly, TrekPhaserKellyType7, TrekPhaserKellyType4, TrekShieldProjectionKelly, TrekPhotonTorpMultiKelly, MicroJumpSystemKelly };
}
