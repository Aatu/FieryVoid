/**
 * The ts-client-fixes branch fixes bugs in the TS client that legacy still has (TYPESCRIPT_CLIENT_REFACTOR.md, "Fix first").
 * The comparison tests would then fail wherever they reach a fixed path. So that they keep guarding everything else, every
 * legacy source file the tests load goes through legacySource(), which applies the SAME fix to the legacy text, written
 * the legacy way. Each fix's own test (tests/client/fixes.*.test.ts) checks the fix against the UNPATCHED legacy
 * (rawLegacySource): the same answers wherever legacy worked, and the fixed behaviour where it hung, threw or was wrong.
 *
 * A patch whose `find` text no longer occurs exactly once throws: after a rebase onto master, upstream has changed that
 * code, and the fix (TS and patch) needs another look.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERVER_NUMBER_KEYS } from '../../../source/public/client-ts/serverNumbers';
import { baseSystemsFixes } from './legacyFixes/baseSystems';
import { criticalsFixes } from './legacyFixes/criticals';
import { hitChanceFixes } from './legacyFixes/hitChance';
import { powerFixes } from './legacyFixes/power';
import { movementFixes } from './legacyFixes/movement';
import { confirmFixes } from './legacyFixes/confirm';
import { ewFixes } from './legacyFixes/ew';
import { weaponOrdersFixes } from './legacyFixes/weaponOrders';
import { rendererFixes } from './legacyFixes/renderer';
import { deploymentFixes } from './legacyFixes/deployment';
import { weaponModelFixes } from './legacyFixes/weaponModel';
import { miscFixes } from './legacyFixes/misc';
import { ballisticFixes } from './legacyFixes/ballistic';
import { ajaxFixes } from './legacyFixes/ajax';
import { shipMovementUiFixes } from './legacyFixes/shipMovementUi';
import { fleetPickersFixes } from './legacyFixes/fleetPickers';
import { tooltipsFixes } from './legacyFixes/tooltips';
import { panelsFixes } from './legacyFixes/panels';
import { docsFixes } from './legacyFixes/docs';
import { lobbyEnhFixes } from './legacyFixes/lobbyEnh';
import { gamelobbyFixes } from './legacyFixes/gamelobby';
import { reactSystemFixes } from './legacyFixes/reactSystem';
import { reactWindowFixes } from './legacyFixes/reactWindow';
import { typesHolesFixes } from './legacyFixes/typesHoles';
import { tsFeaturesFixes } from './legacyFixes/tsFeatures';

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../legacy'); // the frozen legacy client

export interface LegacyFix {
    file: string; // relative to the legacy root (client/...)
    why: string;
    find: string;
    replace: string;
    after?: string; // the patch applies to the first `find` after this text (for code repeated in one file)
    count?: number; // or: every occurrence is patched, and there must be exactly this many
}

export const LEGACY_FIXES: LegacyFix[] = [
    // ---------------------------------------------------------------------------------------------- hangs
    {
        file: 'client/model/weapon/missile.js',
        why: 'MissileLauncher.changeFiringMode: no missileCount is ever sent (threw); the fallback step ran in while (true)',
        find: `    for (var i = 0; i < this.missileCount.length; i++) {
        if (next) {
            if (this.missileCount[i] > 0) {
                this.firingMode = i;
                return;
            } else {
                if (i == this.missileCount.length - 1) {`,
        replace: `    var missileCount = this.missileCount || [];
    for (var i = 0; i < missileCount.length; i++) {
        if (next) {
            if (missileCount[i] > 0) {
                this.firingMode = i;
                return;
            } else {
                if (i == missileCount.length - 1) {`
    },
    {
        file: 'client/model/weapon/missile.js',
        why: 'MissileLauncher.changeFiringMode: the step to the next mode runs once',
        find: `    while (true) {
        var mode = this.firingMode + 1;`,
        replace: `    {
        var mode = this.firingMode + 1;`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'ThirdspaceShieldGenerator.doPreset: break when no priority shield is left to mark (looped forever)',
        find: `			if (amountEachShield < 1 && totalShieldPool < noOfShieldsToCharge) {`,
        replace: `			var priorityStillToMark = !priorityShieldFound && shieldsToCharge.some(function (shield) { return shield.side == reinforceLocation; });
			if (amountEachShield < 1 && (totalShieldPool < noOfShieldsToCharge || !priorityStillToMark)) {`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'ThirdspaceShieldGenerator.doPreset: after the one-point remainder pass, what is left goes to shields with room',
        after: 'ThirdspaceShieldGenerator.prototype.doPreset',
        find: `		if (totalShieldPool > 0) {
			for (var j = 0; j < shieldsToCharge.length; j++) {
				var shield = shieldsToCharge[j];
				var amountToAdd = Math.min(1, totalShieldPool); // Distribute 1 unit at a time
				shield.currentHealth += amountToAdd;
				totalShieldPool -= amountToAdd;
				if (totalShieldPool <= 0) break;
			}
		}`,
        replace: `		if (totalShieldPool > 0) {
			for (var j = 0; j < shieldsToCharge.length; j++) {
				var shield = shieldsToCharge[j];
				var amountToAdd = Math.min(1, totalShieldPool); // Distribute 1 unit at a time
				shield.currentHealth += amountToAdd;
				totalShieldPool -= amountToAdd;
				if (totalShieldPool <= 0) break;
			}
		}
		while (totalShieldPool > 0) {
			var gave = false;
			for (var j = 0; j < shieldsToCharge.length; j++) {
				if (shieldsToCharge[j].currentHealth >= shieldsToCharge[j].maxhealth) continue;
				shieldsToCharge[j].currentHealth += 1;
				totalShieldPool -= 1;
				gave = true;
				if (totalShieldPool <= 0) break;
			}
			if (!gave) break;
		}`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'SelfRepair.getNextSystem: an index at or past the end counts as nothing displayed (looped forever)',
        find: `		var searchID = this.currentlyDisplayedSystem;`,
        replace: `		if (this.currentlyDisplayedSystem >= count) this.currentlyDisplayedSystem = -1;
		var searchID = this.currentlyDisplayedSystem;`
    },
    {
        file: 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js',
        why: 'HexTargetedWeaponFireAnimation: the mode cycle is bounded by the declared modes, as combatLog\'s',
        find: `            while (modeIteration != weapon.firingMode) { //will loop until correct mode is found`,
        replace: `            var modeGuard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
            while (modeIteration != weapon.firingMode && modeGuard-- > 0) { //will loop until correct mode is found`
    },
    {
        file: 'client/movement.js',
        why: 'movement.calculateTurndelayAtMove: memoised per top-level call (was exponential in speed changes)',
        find: `    calculateTurndelayAtMove: function calculateTurndelayAtMove(ship, setMoveNo) { //array of moves, ID of move for which delay should be counted
        var didTurn = false;`,
        replace: `    calculateTurndelayAtMove: function calculateTurndelayAtMove(ship, setMoveNo, memo) { //array of moves, ID of move for which delay should be counted
        if (!(memo instanceof Map)) memo = new Map();
        var known = memo.get(setMoveNo);
        if (known !== undefined) return known;
        var didTurn = false;`
    },
    {
        file: 'client/movement.js',
        why: 'movement.calculateTurndelayAtMove: the recursion shares the memo',
        find: `                var turndelayThen = shipManager.movement.calculateTurndelayAtMove(ship, moveNo - 1);`,
        replace: `                var turndelayThen = shipManager.movement.calculateTurndelayAtMove(ship, moveNo - 1, memo);`
    },
    {
        file: 'client/movement.js',
        why: 'movement.calculateTurndelayAtMove: the answer is memoised',
        find: `        return turndelay;
    }, //endof calculateTurndelayAtMove`,
        replace: `        memo.set(setMoveNo, turndelay);
        return turndelay;
    }, //endof calculateTurndelayAtMove`
    },
    // ---------------------------------------------------------------------------------------------- live crashes
    {
        file: 'client/model/weapon/plasma.js',
        why: 'HyperplasmaMatrix.doMultipleFireOrders: a leftover debug alert on every shot',
        find: `alert("HPM fired"); // ← add this line`,
        replace: ``
    },
    {
        file: 'client/model/weapon/plasma.js',
        why: 'doMultipleFireOrders called shot: the eligibility check reads the weapon itself (was an undeclared \`weapon\`)',
        count: 1,
        find: `if (!weaponManager.canWeaponCall(weapon)) continue;`,
        replace: `if (!weaponManager.canWeaponCall(this)) continue;`
    },
    {
        file: 'client/model/weapon/plasma.js',
        why: 'doMultipleFireOrders called shot: the parent of a called subsystem is looked up on the target (was an undeclared \`ship\`)',
        count: 1,
        find: `system = shipManager.systems.getSystem(ship, system.parentId);`,
        replace: `system = shipManager.systems.getSystem(target, system.parentId);`
    },
    {
        file: 'client/model/weapon/particle.js',
        why: 'doMultipleFireOrders called shot: the eligibility check reads the weapon itself (was an undeclared \`weapon\`)',
        count: 6,
        find: `if (!weaponManager.canWeaponCall(weapon)) continue;`,
        replace: `if (!weaponManager.canWeaponCall(this)) continue;`
    },
    {
        file: 'client/model/weapon/particle.js',
        why: 'doMultipleFireOrders called shot: the parent of a called subsystem is looked up on the target (was an undeclared \`ship\`)',
        count: 6,
        find: `system = shipManager.systems.getSystem(ship, system.parentId);`,
        replace: `system = shipManager.systems.getSystem(target, system.parentId);`
    },
    {
        file: 'client/model/weapon/pulse.js',
        why: 'doMultipleFireOrders called shot: the parent of a called subsystem is looked up on the target (was an undeclared \`ship\`)',
        count: 1,
        find: `system = shipManager.systems.getSystem(ship, system.parentId);`,
        replace: `system = shipManager.systems.getSystem(target, system.parentId);`
    },
    {
        file: 'client/model/weapon/molecular.js',
        why: 'doMultipleFireOrders called shot: the parent of a called subsystem is looked up on the target (was an undeclared \`ship\`)',
        count: 1,
        find: `system = shipManager.systems.getSystem(ship, system.parentId);`,
        replace: `system = shipManager.systems.getSystem(target, system.parentId);`
    },
    {
        file: 'client/model/weapon/special.js',
        why: 'doMultipleFireOrders called shot: the parent of a called subsystem is looked up on the target (was an undeclared \`ship\`)',
        count: 1,
        find: `system = shipManager.systems.getSystem(ship, system.parentId);`,
        replace: `system = shipManager.systems.getSystem(target, system.parentId);`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'StructureSelfRepair.getCurrentMaxRepairPoints: systems have no getRemainingHealth (threw); shipManager.systems has',
        find: `    return this.getRemainingHealth() * 10;`,
        replace: `    return shipManager.systems.getRemainingHealth(this) * 10;`
    },
    {
        file: 'client/model/weapon/customEscalation.js',
        why: 'EWGraviticTractingRod.validateTargetMoveHex: mathlib.checkLineOfSight does not exist (threw); isLoSBlocked, as gravitic.js',
        find: `mathlib.checkLineOfSight(targetShipHex, targetMoveHex, blockedHexes);`,
        replace: `mathlib.isLoSBlocked(targetShipHex, targetMoveHex, blockedHexes);`
    },
    {
        file: 'client/gamedata.js',
        why: 'gamedata.getSelectedShip: threw by design; the selection lives on the current phase strategy',
        find: `        throw new Error("This won't work anymore. Get ship from phase strategy");
`,
        replace: `        var director = window.webglScene && webglScene.phaseDirector;
        var strategy = director && director.phaseStrategy;
        return (strategy && strategy.selectedShip) || false;
`
    },
    {
        file: 'client/gamedata.js',
        why: 'gamedata.onCancelClicked: nothing selected, nothing to cancel',
        find: `            var ship = gamedata.getSelectedShip();
            shipManager.movement.deleteMove(ship);`,
        replace: `            var ship = gamedata.getSelectedShip();
            if (ship) shipManager.movement.deleteMove(ship);`
    },
    // ---------------------------------------------------------------------------------------------- wrong results
    {
        file: 'client/power.js',
        why: 'power.getBoost: a string amount concatenated',
        after: 'getBoost: function getBoost(system) {',
        find: `boost += power.amount;`,
        replace: `boost += Number(power.amount);`
    },
    {
        file: 'client/power.js',
        why: 'power.getBoostOnTurn: a string amount concatenated',
        after: 'getBoostOnTurn: function getBoostOnTurn(system, turn) {',
        find: `boost += power.amount;`,
        replace: `boost += Number(power.amount);`
    },
    {
        file: 'client/power.js',
        why: 'power.setOnline: removing from the end, so a removal does not skip the next entry',
        find: `		for (var i in system.power) {
			var power = system.power[i];
			if (power.turn != gamedata.turn) continue;

			if (power.type == 1) {
				system.power.splice(i, 1);`,
        replace: `		var keys = Object.keys(system.power).reverse();
		for (var k = 0; k < keys.length; k++) {
			var i = keys[k];
			var power = system.power[i];
			if (power.turn != gamedata.turn) continue;

			if (power.type == 1) {
				system.power.splice(Number(i), 1);`
    },
    {
        file: 'client/movement.js',
        why: 'movement.doRoll / doEmergencyRoll: the new move keeps the y offset (was the x offset)',
        count: 2,
        find: `            yOffset: lm.xOffset,`,
        replace: `            yOffset: lm.yOffset,`
    },
    {
        file: 'client/renderer/animationStrategy/AnimationStrategy.js',
        why: 'AnimationStrategy.removeAnimation: removes the given animation (compared each with itself, removing all)',
        find: `            return animation !== animation;`,
        replace: `            return animation !== toRemove;`
    },
    {
        file: 'client/combatLog.js',
        why: 'combatLog: the victim\'s damage row links the victim (linked the shooter)',
        find: `damageList += '<li><span class="shiplink victim" data-id="' + ship.id + '" >'`,
        replace: `damageList += '<li><span class="shiplink victim" data-id="' + victim.id + '" >'`
    },
    {
        file: 'client/UI/confirm.js',
        why: 'confirm.js dialogs remove only themselves (removed every .confirm, e.g. the error their own callback had just put up); 20 handlers, 2 commented-out lines',
        count: 22,
        find: `$(".confirm").remove();`,
        replace: `e.remove();`
    },
    // ---------------------------------------------------------------------------------------------- numbers at load
    {
        file: 'client/gamedata.js',
        why: 'gamedata.parseServerData: integer strings from the server become numbers, once (client-ts/serverNumbers.ts)',
        find: `    parseServerData: function parseServerData(serverdata) {
        if (serverdata == null) return;
`,
        replace: `    parseServerData: function parseServerData(serverdata) {
        if (serverdata == null) return;
        (function () {
            var keys = ${JSON.stringify(SERVER_NUMBER_KEYS)};
            var seen = [];
            var num = function (v) { return (typeof v === 'string' && /^-?\\d+$/.test(v)) ? Number(v) : v; };
            var walk = function (node) {
                if (node === null || typeof node !== 'object' || seen.indexOf(node) >= 0) return;
                seen.push(node);
                Object.keys(node).forEach(function (key) {
                    var v = node[key];
                    if (keys.indexOf(key) >= 0) {
                        if (typeof v === 'string') { node[key] = num(v); return; }
                        if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) v[i] = num(v[i]); }
                    }
                    walk(v);
                });
            };
            walk(serverdata);
        })();
`
    },
    // ---------------------------------------------------------------------------------------------- weapon parents
    {
        file: "client/model/weapon/customDevelopment.js",
        why: "PlasmaArray: calls and inherits Plasma (called Plasma, inherited Laser)",
        find: "var PlasmaArray = function PlasmaArray(json, ship) {\n    Plasma.call(this, json, ship);\n};\nPlasmaArray.prototype = Object.create(Laser.prototype);",
        replace: "var PlasmaArray = function PlasmaArray(json, ship) {\n    Plasma.call(this, json, ship);\n};\nPlasmaArray.prototype = Object.create(Plasma.prototype);",
    },
    {
        file: "client/model/weapon/customDevelopment.js",
        why: "PlasmaBolt: calls and inherits Plasma (called Plasma, inherited Laser)",
        find: "var PlasmaBolt = function PlasmaBolt(json, ship) {\n    Plasma.call(this, json, ship);\n};\nPlasmaBolt.prototype = Object.create(Laser.prototype);",
        replace: "var PlasmaBolt = function PlasmaBolt(json, ship) {\n    Plasma.call(this, json, ship);\n};\nPlasmaBolt.prototype = Object.create(Plasma.prototype);",
    },
    {
        file: "client/model/weapon/customDevelopment.js",
        why: "FusionBomb: calls and inherits Torpedo (called Torpedo, inherited Weapon)",
        find: "var FusionBomb = function  FusionBomb(json, ship) {\n    Torpedo.call(this, json, ship);\n};\nFusionBomb.prototype = Object.create(Weapon.prototype);",
        replace: "var FusionBomb = function  FusionBomb(json, ship) {\n    Torpedo.call(this, json, ship);\n};\nFusionBomb.prototype = Object.create(Torpedo.prototype);",
    },
    {
        file: "client/model/weapon/customDevelopment.js",
        why: "SeekerTorp: calls and inherits Torpedo (called Torpedo, inherited Weapon)",
        find: "var SeekerTorp = function  SeekerTorp(json, ship) {\n    Torpedo.call(this, json, ship);\n};\nSeekerTorp.prototype = Object.create(Weapon.prototype);",
        replace: "var SeekerTorp = function  SeekerTorp(json, ship) {\n    Torpedo.call(this, json, ship);\n};\nSeekerTorp.prototype = Object.create(Torpedo.prototype);",
    },
    {
        file: "client/model/weapon/customDevelopment.js",
        why: "HvySeekerTorp: calls and inherits Torpedo (called Torpedo, inherited Weapon)",
        find: "var HvySeekerTorp = function  HvySeekerTorp(json, ship) {\n    Torpedo.call(this, json, ship);\n};\nHvySeekerTorp.prototype = Object.create(Weapon.prototype);",
        replace: "var HvySeekerTorp = function  HvySeekerTorp(json, ship) {\n    Torpedo.call(this, json, ship);\n};\nHvySeekerTorp.prototype = Object.create(Torpedo.prototype);",
    },
    {
        file: "client/model/weapon/customDevelopment.js",
        why: "LaserCannonLance: calls and inherits Laser (called Laser, inherited Weapon)",
        find: "var LaserCannonLance = function  LaserCannonLance(json, ship) {\n    Laser.call(this, json, ship);\n};\nLaserCannonLance.prototype = Object.create(Weapon.prototype);",
        replace: "var LaserCannonLance = function  LaserCannonLance(json, ship) {\n    Laser.call(this, json, ship);\n};\nLaserCannonLance.prototype = Object.create(Laser.prototype);",
    },
    {
        file: "client/model/weapon/customNexus.js",
        why: "NexusParticleBolter: calls and inherits Particle (called Particle, inherited Weapon)",
        find: "var NexusParticleBolter = function NexusParticleBolter(json, ship) {\n    Particle.call(this, json, ship);\n};\nNexusParticleBolter.prototype = Object.create(Weapon.prototype);",
        replace: "var NexusParticleBolter = function NexusParticleBolter(json, ship) {\n    Particle.call(this, json, ship);\n};\nNexusParticleBolter.prototype = Object.create(Particle.prototype);",
    },
    {
        file: "client/model/weapon/customNexus.js",
        why: "NexusLtEnhPlasmaFtr: calls and inherits Plasma (called Plasma, inherited Weapon)",
        find: "var NexusLtEnhPlasmaFtr = function  NexusLtEnhPlasmaFtr(json, ship) {\n    Plasma.call(this, json, ship);\n};\nNexusLtEnhPlasmaFtr.prototype = Object.create(Weapon.prototype);",
        replace: "var NexusLtEnhPlasmaFtr = function  NexusLtEnhPlasmaFtr(json, ship) {\n    Plasma.call(this, json, ship);\n};\nNexusLtEnhPlasmaFtr.prototype = Object.create(Plasma.prototype);",
    },
    {
        file: "client/model/weapon/customNexus.js",
        why: "NexusSmallXrayLaser: calls and inherits Laser (called Plasma, inherited Weapon)",
        find: "var NexusSmallXrayLaser = function  NexusSmallXrayLaser(json, ship) {\n    Plasma.call(this, json, ship);\n};\nNexusSmallXrayLaser.prototype = Object.create(Weapon.prototype);",
        replace: "var NexusSmallXrayLaser = function  NexusSmallXrayLaser(json, ship) {\n    Laser.call(this, json, ship);\n};\nNexusSmallXrayLaser.prototype = Object.create(Laser.prototype);",
    },
    {
        file: "client/model/weapon/plasma.js",
        why: "FuserArray: calls and inherits Plasma (called Plasma, inherited Weapon)",
        find: "var FuserArray = function FuserArray(json, ship) {\r\n    Plasma.call(this, json, ship);\r\n};\r\nFuserArray.prototype = Object.create(Weapon.prototype);",
        replace: "var FuserArray = function FuserArray(json, ship) {\r\n    Plasma.call(this, json, ship);\r\n};\r\nFuserArray.prototype = Object.create(Plasma.prototype);",
    },
    {
        file: "client/model/weapon/pulse.js",
        why: "PairedLightBoltCannon: calls and inherits Particle (called Pulse, inherited Particle)",
        find: "var PairedLightBoltCannon = function PairedLightBoltCannon(json, ship) {\n    Pulse.call(this, json, ship);\n};\nPairedLightBoltCannon.prototype = Object.create(Particle.prototype);",
        replace: "var PairedLightBoltCannon = function PairedLightBoltCannon(json, ship) {\n    Particle.call(this, json, ship);\n};\nPairedLightBoltCannon.prototype = Object.create(Particle.prototype);",
    },
    {
        file: 'client/weaponManager.js',
        why: 'cancelFire: ballistics.updateList() reads a global that no longer exists (it threw before shipStatusChanged)',
        find: `        ballistics.updateList();\n`,
        replace: ``
    },
    {
        file: 'client/weaponManager.js',
        why: 'targetShip ram warning: any weapon that took an order, not the loop\'s last selected one (which threw with none selected)',
        find: `if (weapon.isRammingAttack && !weapon.designedToRam) {`,
        replace: `if (toUnselect.some(function (w) { return w.isRammingAttack && !w.designedToRam; })) {`
    },
    {
        file: 'client/weaponManager.js',
        why: 'isHidden: a Torvalus ship without a ShadingField (the Black Dagger has an AlphaShadingField) threw',
        find: `if (shadingField.active) {`,
        replace: `if (shadingField && shadingField.active) {`
    },
    {
        file: 'client/weaponManager.js',
        why: 'isHidden: a Cloaking ship without a CloakingDevice threw',
        find: `if (cloakingDevice.active) {`,
        replace: `if (cloakingDevice && cloakingDevice.active) {`
    },
    {
        file: 'client/model/weapon/supportWeapons.js',
        why: 'Shade Modulator mode 4: a target without a ShadingField threw instead of showing the error',
        find: `if(!shadingField.active){`,
        replace: `if(!shadingField || !shadingField.active){`
    },
    {
        file: 'client/renderer/icon/ShipIcon.js',
        why: 'getMovementAfter: the for...in key is a string, so i + 1 concatenated ("2" + 1 = "21")',
        count: 2,
        find: `this.movements[i + 1]`,
        replace: `this.movements[Number(i) + 1]`
    },
    {
        file: 'client/renderer/phaseStrategy/PhaseStrategy.js',
        why: 'deactivate: the callback went to getArray (which takes none), so side sprites and highlights were never cleared',
        find: `this.shipIconContainer.getArray(icon => {`,
        replace: `this.shipIconContainer.getArray().forEach(icon => {`
    },
    {
        file: 'client/renderer/animationStrategy/animation/effects/SystemDestroyedEffect.js',
        why: 'cleanUp: destroyedTexts reset to an object, so add()/render() after it threw',
        find: `this.destroyedTexts = {};`,
        replace: `this.destroyedTexts = [];`
    },
    {
        file: 'client/ew.js',
        why: 'buttonDeassignEW: a type string or "" has no entry to take back (it threw on .amount -=)',
        find: `        if (entry == "CCEW" || entry == "BDEW") {\n            return;\n        }\n`,
        replace: `        if (entry == "CCEW" || entry == "BDEW") {\n            return;\n        }\n        if (!entry || typeof entry !== 'object') return;\n`,
        count: 1
    },
    {
        file: 'client/ew.js',
        why: 'buttonDeassignEW: an entry not in ship.EW gave -1, and splice(-1, 1) removed the last row',
        find: `            var i = $.inArray(entry, ship.EW);\n            ship.EW.splice(i, 1);`,
        replace: `            var i = $.inArray(entry, ship.EW);\n            if (i >= 0) ship.EW.splice(i, 1);`
    },
    {
        file: 'client/ew.js',
        why: 'assignEW: another type string (or "") has no entry to add to (it threw on .amount++)',
        find: `        } else if (entry.type == "SOEW") {\n            return;\n        } else {\n            entry.amount++;`,
        replace: `        } else if (entry.type == "SOEW") {\n            return;\n        } else if (!entry || typeof entry !== 'object') {\n            return;\n        } else {\n            entry.amount++;`
    },
    {
        file: 'client/movement.js',
        why: 'doNormalTurn: an OSAT turn stored requiredThrust 0 (a number), and thrust calculations over the row threw on .slice',
        find: `requiredThrust = 0;`,
        replace: `requiredThrust = [];`
    },
    {
        file: 'client/ajaxInterface.js',
        why: '_doAjaxWithRetry: a throwing success handler never released the request queue',
        find: `if (options.success) options.success(data, textStatus, xhr);\n                deferred.resolve(data, textStatus, xhr);`,
        replace: `try { if (options.success) options.success(data, textStatus, xhr); } finally { deferred.resolve(data, textStatus, xhr); }`
    },
    {
        file: 'client/ajaxInterface.js',
        why: '_doAjaxWithRetry: a throwing error handler never released the request queue',
        find: `if (options.error) options.error(xhr, textStatus, errorThrown);\n                deferred.reject(xhr, textStatus, errorThrown);`,
        replace: `try { if (options.error) options.error(xhr, textStatus, errorThrown); } finally { deferred.reject(xhr, textStatus, errorThrown); }`
    },
    {
        file: 'client/movement.js',
        why: 'canPivot: agile ships may start the opposite pivot in both directions (precedence exempted only one side)',
        find: `if (right && isPivoting == "left" || !right && isPivoting == "right" && !ship.agile) {`,
        replace: `if ((right && isPivoting == "left" || !right && isPivoting == "right") && !ship.agile) {`
    },
    {
        file: 'client/combatLog.js',
        why: 'logDestroyedShip: a numeric name of a jumped ship has no toUpperCase',
        after: `        } else {\n            if (jumped) {`,
        find: `+ ship.name.toUpperCase() + '</span> <span style="color: #cc8500; font-weight: bold;">HAS JUMPED TO HYPERSPACE</span></span>';`,
        replace: `+ String(ship.name).toUpperCase() + '</span> <span style="color: #cc8500; font-weight: bold;">HAS JUMPED TO HYPERSPACE</span></span>';`
    },
    {
        file: 'client/combatLog.js',
        why: 'a missing fire.notes printed "undefined"',
        find: `html += '<span class="notes"> ' + fire.notes + '</span>';`,
        replace: `html += '<span class="notes"> ' + (fire.notes ?? '') + '</span>';`
    },
    {
        file: 'client/combatLog.js',
        why: 'groupByShipAndWeapon: an order whose shooter or weapon is unknown threw, losing the whole turn',
        find: `            const ship = gamedata.getShip(fire.shooterid);\n            const weapon = shipManager.systems.getSystem(ship, fire.weaponid);\n            const key =`,
        replace: `            const ship = gamedata.getShip(fire.shooterid);\n            const weapon = ship ? shipManager.systems.getSystem(ship, fire.weaponid) : null;\n            if (!weapon) return;\n            const key =`
    },
    {
        file: 'client/ajaxInterface.js',
        why: 'submitGamedata: a throwing construcGamedata left the blocking overlay and submiting up for good',
        find: `        const gd = ajaxInterface.construcGamedata();\n`,
        replace: `        let gd;\n        try {\n            gd = ajaxInterface.construcGamedata();\n        } catch (e) {\n            ajaxInterface.submiting = false;\n            ajaxInterface.hideBlockingOverlay();\n            window.confirm.exception({ error: "Could not send your orders: " + String(e) }, function () { });\n            return;\n        }\n`
    },
    {
        file: 'client/ajaxInterface.js',
        why: 'successSubmit: a null reply threw',
        after: `successSubmit: function successSubmit(data) {`,
        find: `        if (data.error) {`,
        replace: `        if (data && data.error) {`
    },
    {
        file: 'client/gamedata.js',
        why: 'ts-client-fixes 15: hasSlotSurrendered on an unknown slot is false (threw)',
        find: `        if (slot.surrendered !== null) {`,
        replace: `        if (slot && slot.surrendered !== null) {`
    },
    {
        file: 'client/gamedata.js',
        why: 'ts-client-fixes 15: setPhaseClass also removes phase5 and phase0',
        find: `        b.removeClass("phase-1");\n`,
        replace: `        b.removeClass("phase-1");\n        b.removeClass("phase5");\n        b.removeClass("phase0");\n`
    },
    {
        file: 'client/gamedata.js',
        why: 'ts-client-fixes 15: hasShipIdentityChanged skips a null ship entry (threw)',
        find: `            var json = jsonShips[i];\n            var existing`,
        replace: `            var json = jsonShips[i];\n            if (!json) continue;\n            var existing`
    },
    {
        file: 'client/gamedata.js',
        why: 'ts-client-fixes 15: shipNameSpan prints the name of a ship object without an id ([object Object])',
        find: `(label || ship || '')`,
        replace: `(label || (ship && typeof ship === 'object' ? ship.name : ship) || '')`
    },
    {
        file: 'client/gamedata.js',
        why: 'ts-client-fixes 16: the phase 3 confirm with warnings says FIRE ORDERS, as the one without (said FIRING ORDERS)',
        find: `COMMIT YOUR FIRING ORDERS?`,
        replace: `COMMIT YOUR FIRE ORDERS?`
    },
    {
        file: 'client/gamedata.js',
        why: 'ts-client-fixes 17: the Pre-Firing and Firing ammo-magazine checks include flights (each fighter\'s own magazine), as Initial Orders',
        find: `                //check for every magazine on board!
                for (var i in currShip.systems) if (currShip.systems[i].name == 'ammoMagazine') {
                    var currMagazine = currShip.systems[i];
                    var checkResult = currMagazine.doVerifyAmmoUsage(currShip);
                    if (!checkResult) ammoMagazineError.push(currShip);
                }
`,
        replace: `                if (!currShip.flight) {
                for (var i in currShip.systems) if (currShip.systems[i].name == 'ammoMagazine') {
                    var currMagazine = currShip.systems[i];
                    var checkResult = currMagazine.doVerifyAmmoUsage(currShip);
                    if (!checkResult) ammoMagazineError.push(currShip);
                }
                } else {
                    var flightCheckResult = true;
                    for (var j in currShip.systems) for (var i in currShip.systems[j].systems) if (currShip.systems[j].systems[i].name == 'ammoMagazine') {
                        if (!currShip.systems[j].systems[i].doVerifyAmmoUsageFighter(currShip.systems[j])) flightCheckResult = false;
                    }
                    if (!flightCheckResult) ammoMagazineError.push(currShip);
                }
`,
        count: 2
    },
    // one file per parallel fix worker, so their patches never conflict
    ...criticalsFixes, ...powerFixes, ...baseSystemsFixes, ...hitChanceFixes,
    ...movementFixes, ...confirmFixes, ...ewFixes, ...weaponOrdersFixes,
    ...rendererFixes, ...deploymentFixes, ...weaponModelFixes, ...miscFixes, ...ballisticFixes,
    ...ajaxFixes, ...shipMovementUiFixes, ...fleetPickersFixes, ...tooltipsFixes,
    ...panelsFixes, ...docsFixes, ...lobbyEnhFixes,
    ...gamelobbyFixes, ...reactSystemFixes, ...reactWindowFixes, ...typesHolesFixes,
    ...tsFeaturesFixes
];

function normalise(file: string): string {
    return file.replace(/\\/g, '/').replace(/^.*?(?:source\/public|tests\/client\/legacy)\//, '').replace(/^\.?\//, '');
}

/** Apply every fix for `file` (a path relative to the legacy root (client/...), or absolute) to its legacy text. */
export function applyLegacyFixes(file: string, code: string): string {
    const rel = normalise(file);
    for (const fix of LEGACY_FIXES) {
        if (fix.file !== rel) continue;
        if (fix.count !== undefined) {
            const parts = code.split(fix.find);
            if (parts.length - 1 !== fix.count) {
                throw new Error(`legacyFixes: expected ${fix.count} copies of the text to patch in ${rel}, found ${parts.length - 1} (${fix.why}) - did upstream change it?`);
            }
            code = parts.join(fix.replace);
            continue;
        }
        const from = fix.after === undefined ? 0 : code.indexOf(fix.after);
        if (from < 0) throw new Error(`legacyFixes: anchor not found in ${rel} (${fix.why})`);
        const at = code.indexOf(fix.find, from);
        const again = at < 0 ? -1 : code.indexOf(fix.find, at + 1);
        if (at < 0 || (fix.after === undefined && again >= 0)) {
            throw new Error(`legacyFixes: the text to patch is ${at < 0 ? 'gone' : 'not unique'} in ${rel} (${fix.why}) - did upstream change it?`);
        }
        code = code.slice(0, at) + fix.replace + code.slice(at + fix.find.length);
    }
    return code;
}

/** A legacy file's text with the fixes of this branch applied: what the comparison tests run. */
export function legacySource(file: string): string {
    const full = path.isAbsolute(file) ? file : path.join(PUBLIC_DIR, file);
    return applyLegacyFixes(full, fs.readFileSync(full, 'utf8'));
}

/** A legacy file's text as it is: what the fix tests compare against. */
export function rawLegacySource(file: string): string {
    return fs.readFileSync(path.isAbsolute(file) ? file : path.join(PUBLIC_DIR, file), 'utf8');
}
