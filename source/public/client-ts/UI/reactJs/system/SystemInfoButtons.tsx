import * as React from "react";
import styled from "styled-components"
import { Clickable } from "../styled";

import FiringModeSelector from "./FiringModeSelector";
import SelfRepairList, { type SelfRepairSystem } from "./SelfRepairList";
import StructureSelfRepairList from "./StructureSelfRepairList";  // GTS_Triad
import AdaptiveArmorList from "./AdaptiveArmorList";
import HyachComputerList from "./HyachComputerList";
import HyachSpecialistsList from "./HyachSpecialistsList";
import ShieldGeneratorList from "./ShieldGeneratorList";
import PowerCapacitor from "./PowerCapacitor";
import JumpEngineMenu from "./JumpEngineMenu";
import SystemActivation from "./SystemActivation";
import SystemPowerSettings from "./SystemPowerSettings";
import MineSettingsList from "./MineSettingsList";
import ProximityMineSettingsList from "./ProximityMineSettingsList";
import GraviticAugmenterMenu from "./GraviticAugmenterMenu";
import MinorThoughtPulsarMenu from "./MinorThoughtPulsarMenu";
import ApplyDamageMenu from "./ApplyDamageMenu";
import OfficersMenu from "./OfficersMenu";
import type { Ship } from "../../../model/ship";
import type { Fighter, ShipSystem, Weapon } from "../../../model/shipSystem";
import type { FireOrder } from "../../../types/entries";
import type { AdaptiveArmorSystem } from "./AdaptiveArmorList";
import type { HyachComputerSystem } from "./HyachComputerList";
import type { HyachSpecialistsSystem } from "./HyachSpecialistsList";
import type { MineControllerSystem } from "./MineSettingsList";
import type { ProximityMineSystem } from "./ProximityMineSettingsList";
import type { GraviticAugmenterSystem } from "./GraviticAugmenterMenu";
import type { PulsarSystem } from "./MinorThoughtPulsarMenu";
import type { JumpEngineSystem } from "./JumpEngineMenu";
import type { StructureSelfRepairSystem } from "./StructureSelfRepairList";
import { nullAsZero } from '../../../serverNumbers';

interface ButtonProps {
	img: string;
	$blend?: string;
}

interface SystemInfoButtonsProps {
	ship: Ship;
	selectedShip?: Ship | null; // passed by SystemInfoMenu (null from the lobby), read into a const and unused
	system: ButtonsSystem;
}

/** The current-class stepping hooks of the Adaptive Armor / Hyach panels; only the dead next/prevCurrClass handlers and the unused canAAdisplayCurrClass read them. */
interface CurrClassSystem extends ShipSystem {
	nextCurrClass(): void;
	prevCurrClass(): void;
	getCurrClass(): string;
}

/** Fields and hooks some system classes carry, read here behind a typeof check or as a flag. */
export interface ButtonsSystem extends ShipSystem {
	isSpentLocked?(): boolean; // GraviticAugmenter; typeof-tested
	getHeldVortex?(): unknown; // jumpEngine; typeof-tested
	canChangeShots?: boolean; // weapons with a variable shot count
	hideFiringModeSelector?: boolean; // weapons (WeaponData)
	orbitalMounted?: boolean; // systems mounted on a Kirishiac Orbital
}

const Container = styled.div`
    display: flex;
    flex-direction: column;
    width: fit-content;
`;

const ButtonRow = styled.div`
    display: flex;
    flex-wrap: wrap;
`;

const Button = styled.div<ButtonProps>`
	display: flex;
    width: 30px;
    height: 30px;
    background-image: url(${props => props.img});
	background-size: cover;
	align-items: center;
    justify-content: center;
    mix-blend-mode: ${props => props.$blend || 'normal'};
    ${Clickable}

    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
`;

//The comet drawn over the shields tells the Meteor Defence pair from the self-intercept pair.
const MeteorGlyph = styled.span`
    color: #ffd27a;
    font-size: 16px;
    line-height: 1;
    text-shadow: black 0 0 3px, black 0 0 3px;
    pointer-events: none;
`;

//...and the lightning bolt, the Storm Defence pair (EM_STORM_PLAN.md).
const StormGlyph = styled(MeteorGlyph)`
    color: #9fe3ff;
`;

class SystemInfoButtons extends React.Component<SystemInfoButtonsProps> {
	constructor(props: SystemInfoButtonsProps) {
		super(props);
	}

	online(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.shipManager.power.onOnlineClicked(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	offline(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canOffline(ship, system)) {
			return;
		}

		window.shipManager.power.onOfflineClicked(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	allOnline(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.shipManager.power.onlineAll(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	allOffline(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canOffline(ship, system)) {
			return;
		}

		window.shipManager.power.offlineAll(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	overload(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.shipManager.power.onOverloadClicked(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	stopOverload(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.shipManager.power.onStopOverloadClicked(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	boost(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.shipManager.power.clickPlus(ship, system);
	}

	deboost(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.shipManager.power.clickMinus(ship, system);
	}

	addShots(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canAddShots(ship, system)) {
			return;
		}

		window.weaponManager.changeShots(ship, system, 1);
	}

	reduceShots(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canReduceShots(ship, system)) {
			return;
		}

		window.weaponManager.changeShots(ship, system, -1);
	}

	removeFireOrderMulti(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canRemoveFireOrderMulti(ship, system)) {
			return;
		}

		window.weaponManager.removeFiringOrderMulti(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		//        webglScene.customEvent('CloseSystemInfo');
	}

	removeFireOrder(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canRemoveFireOrder(ship, system)) {
			return;
		}

		window.weaponManager.removeFiringOrder(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}
	removeFireOrderAll(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canRemoveFireOrder(ship, system)) {
			return;
		}
		window.weaponManager.removeFiringOrderAll(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	allChangeFiringMode(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canChangeFiringMode(ship, system)) {
			return;
		}
		//change firing mode of self
		window.weaponManager.onModeClicked(ship, system as Weapon); // canChangeFiringMode checked system.weapon
		//check which mode was set
		var modeSet = system.firingMode;
		//set this mode on ALL similar weapons that aren't declared and can change firing mode
		var allWeapons: ShipSystem[] = [];
		if (ship.flight) {
			allWeapons = (ship.systems as Fighter[]) // a flight's systems are its craft
				.map(fighter => fighter.systems as ShipSystem[]) // each craft's systems arrive as an array
				.reduce((all, weapons) => all.concat(weapons), [] as ShipSystem[])
				.filter(system => system.weapon);
		} else {
			allWeapons = (ship.systems as ShipSystem[]).filter(system => system.weapon); // legacy filters systems as an array
		}
		//group by BASE displayName (trailing pairing letter stripped) so paired Kirishiac weapons
		//('Antigravity Beam A'/'...B', 'Hypergraviton Beam A'/'...B', etc.) all change together;
		//normal weapons (stable displayName) are unaffected. See weaponManager.stripPairingSuffix.
		var baseName = window.weaponManager.stripPairingSuffix(system.displayName);
		var similarWeapons = new Array<Weapon>();
		for (var i = 0; i < allWeapons.length; i++) {
			if (baseName === window.weaponManager.stripPairingSuffix((allWeapons[i] as ShipSystem).displayName)) { // i < length
				if (system.weapon) {
					similarWeapons.push(allWeapons[i] as Weapon); // filtered on .weapon above
				}
			}
		}
		for (var i = 0; i < similarWeapons.length; i++) {
			var weapon = similarWeapons[i] as Weapon; // i < length
			if (weapon.firingMode == modeSet) continue;
			if (!canChangeFiringMode(ship, weapon)) continue;
			var originalMode = weapon.firingMode; //so mode is properly reset for weapon that cannot have desired mode set for some reason!
			var iterations = 0;
			while (weapon.firingMode != modeSet && iterations < 2) {
				window.weaponManager.onModeClicked(ship, weapon);
				if (weapon.firingMode == 1) {
					iterations++; //if an entire iteration passed and mode wasn't found, then mode cannot be reached	
				}
			}
			//reset mode back if necessary! (this one is guaranteed to be available)
			if (weapon.firingMode != modeSet) while (weapon.firingMode != originalMode) {
				window.weaponManager.onModeClicked(ship, weapon);
			}
		}
		//webglScene.customEvent('CloseSystemInfo');
	}

	changeFiringMode(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canChangeFiringMode(ship, system)) {
			return;
		}
		window.weaponManager.onModeClicked(ship, system as Weapon); // canChangeFiringMode checked system.weapon
		//webglScene.customEvent('CloseSystemInfo');
	}



	selectAllWeapons(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.weaponManager.selectAllWeapons(ship, system as Weapon, "forceSelect"); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}

	deselectAllWeapons(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.weaponManager.selectAllWeapons(ship, system as Weapon, "forceDeselect"); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}

	/*declare this weapon to be eligible for defensive fire this turn*/
	declareSelfIntercept(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canSelfIntercept(ship, system)) {
			return;
		}
		window.weaponManager.onDeclareSelfInterceptSingle(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		if (system.canSplitShots) var finished: boolean | undefined = (system as Weapon).checkFinished(); //Do not close system info buttons if player can still selfintercept
		if (finished) window.webglScene.customEvent('CloseSystemInfo');
	}
	/*declare all similar undeclared weapons for defensive fire this turn*/
	declareSelfInterceptAll(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.weaponManager.onDeclareSelfInterceptSingleAll(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		if (system.canSplitShots) var finished: boolean | undefined = (system as Weapon).checkFinished();
		if (finished) window.webglScene.customEvent('CloseSystemInfo');
	}

	/*declare this weapon to be eligible for defensive fire this turn*/
	remSelfIntercept(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canRemIntercept(ship, system)) {
			return;
		}
		window.weaponManager.removeSelfInterceptSingle(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		//if(system.canSplitShots) var finished = system.checkFinished(); //Do not close system info buttons if player can still selfintercept
		//if(finished) webglScene.customEvent('CloseSystemInfo');
	}

	/*declare this weapon to defend against meteors this turn (Initial Orders) - METEOR_DEFENCE_PLAN.md*/
	declareMeteorDefence(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canMeteorDefence(ship, system)) {
			return;
		}
		window.weaponManager.onDeclareMeteorDefence(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}
	/*...and every similar eligible weapon on the unit (every craft's, for a flight)*/
	declareMeteorDefenceAll(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.weaponManager.onDeclareMeteorDefenceAll(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}

	remMeteorDefence(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canRemMeteorDefence(ship, system)) {
			return;
		}
		window.weaponManager.removeMeteorDefence(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}
	remMeteorDefenceAll(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		window.weaponManager.removeMeteorDefenceAll(ship, system as Weapon); // a weapon: rendered only behind a system.weapon predicate
		window.webglScene.customEvent('CloseSystemInfo');
	}

	/*EM_STORM_PLAN.md - Storm Defence, a standing order set or withdrawn in Deployment / Initial Orders: this EM shield takes
	  a storm strike on a side it faces. RMB = every EM shield on the unit. The rules live in client/emStorm.js.*/
	declareStormDefence(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canStormDefence(ship, system)) return;
		window.emStorm.declare(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}
	declareStormDefenceAll(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship } = this.props;
		window.emStorm.declareAll(ship);
		window.webglScene.customEvent('CloseSystemInfo');
	}
	remStormDefence(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		if (!canRemStormDefence(ship, system)) return;
		window.emStorm.withdraw(ship, system);
		window.webglScene.customEvent('CloseSystemInfo');
	}
	remStormDefenceAll(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship } = this.props;
		window.emStorm.withdrawAll(ship);
		window.webglScene.customEvent('CloseSystemInfo');
	}

	/* Dead code: activation is rendered via the <SystemActivation> component (see render()),
	   which owns its own doActivate/doDeactivate handlers. These methods were never bound to
	   any button and are kept commented for reference only.
	activate(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doActivate();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	deactivate(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDeactivate();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	*/


	//switch Adaptive Armor, Hyach Computer or Specialists display to next damage/FC class
	nextCurrClass(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		(system as CurrClassSystem).nextCurrClass(); // never bound to a button (AA, Computer, Specialists only)
		window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}

	prevCurrClass(e: React.MouseEvent) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		(system as CurrClassSystem).prevCurrClass(); // never bound to a button (AA, Computer, Specialists only)
		window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}


	/*
	//Adaptive Armor increase rating for current class
	AAincrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doIncrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	//Adaptive Armor decrease rating for current class
	AAdecrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	*/
	/*Adaptive Armor propagate setting for current damage type*/
	/*
	AApropagate(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		var dmgType = system.getCurrDmgType();
		var allocated = system.getCurrAllocated();
		//loop through all own units and increase setting for this dmg type until this level is achieved (or as high as possible otherwise)
		var allOwnAA = [];
		for (var i in gamedata.ships) {
			var otherUnit = gamedata.ships[i];
			if (otherUnit.userid != ship.userid) continue; //ignore other players' units
			if (shipManager.isDestroyed(otherUnit)) continue; //ignore destroyed units
			//now find AA controllers, if any...
			if (otherUnit.flight) {
				for (var iFtr = 0; iFtr < otherUnit.systems.length; iFtr++) {
					var ftr = otherUnit.systems[iFtr];
					if (ftr) for (var iSys = 0; iSys < ftr.systems.length; iSys++) {
						var ctrl = ftr.systems[iSys];
						if (ctrl) if (ctrl.displayName == "Adaptive Armor Controller") {
							allOwnAA.push(ctrl);
							break;//no point looking for SECOND AA Controller on a fighter
						}
					}
				}
	
			} else {
				for (var iSys = 0; iSys < otherUnit.systems.length; iSys++) {
					var ctrl = otherUnit.systems[iSys];
					if (ctrl.displayName == "Adaptive Armor Controller") {
						allOwnAA.push(ctrl);
						break;//no point looking for SECOND AA Controller on a ship
					}
				}
			}
		}
	
		//for each Controller: set allocated level to desired if possible
		for (var c = 0; c < allOwnAA.length; c++) {
			var ctrl = allOwnAA[c];
			ctrl.setCurrDmgType(dmgType); //set damage type to desired (or none)
			while (
				ctrl.getCurrAllocated() < allocated // level lower than desired
				&& ctrl.canIncrease() //level can be increased
			) {
				ctrl.doIncrease();
			}
		}
	
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	*/

	/*Hyach Computer increase rating for current class*/
	/*
	BFCPincrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doIncrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	BFCPdecrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	BFCPpropagate(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		var FCType = system.getCurrFCType();
		var allocated = system.getCurrAllocated();
		//loop through all own units and increase setting for this dmg type until this level is achieved (or as high as possible otherwise)
		var allOwnBFCP = [];
		for (var i in gamedata.ships) {
			var otherUnit = gamedata.ships[i];
			if (otherUnit.userid != ship.userid) continue; //ignore other players' units
			if (shipManager.isDestroyed(otherUnit)) continue; //ignore destroyed units
			//now find Hyach Computers, if any...
			if (otherUnit.flight) {
				for (var iFtr = 0; iFtr < otherUnit.systems.length; iFtr++) {
					var ftr = otherUnit.systems[iFtr];
					if (ftr) for (var iSys = 0; iSys < ftr.systems.length; iSys++) {
						var ctrl = ftr.systems[iSys];
						if (ctrl) if (ctrl.displayName == "Computer") {
							allOwnBFCP.push(ctrl);
							break;//no point looking for SECOND Computer on a fighter, actually Hyach should never have any, so just future proofing.
						}
					}
				}
	
			} else {
				for (var iSys = 0; iSys < otherUnit.systems.length; iSys++) {
					var ctrl = otherUnit.systems[iSys];
					if (ctrl.displayName == "Computer") {
						allOwnBFCP.push(ctrl);
						break;//no point looking for SECOND AA Controller on a ship
					}
				}
			}
		}
	
		//for each Computer: set allocated level to desired if possible
		for (var c = 0; c < allOwnBFCP.length; c++) {
			var ctrl = allOwnBFCP[c];
			ctrl.setCurrFCType(FCType); //set damage type to desired (or none)
			while (
				ctrl.getCurrAllocated() < allocated // level lower than desired
				&& ctrl.canIncrease() //level can be increased
			) {
				ctrl.doIncrease();
			}
		}
	
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	*/

	/*
	Specselect(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doSelect();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	Specunselect(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doUnselect();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	Specincrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doUse();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	Specdecrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	*/

	/*Thirdspace Shield increase health
	TSShieldIncrease25(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doIncrease25();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	TSShieldIncrease10(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doIncrease10();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	TSShieldIncrease5(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doIncrease5();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	TSShieldIncrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doIncrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	TSShieldDecrease(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	TSShieldDecrease5(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease5();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	TSShieldDecrease10(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease10();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	TSShieldDecrease25(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doDecrease25();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	TSShieldGenSelect(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doSelect();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	
	
	ThoughtShieldGenSelect(e) {
		e.stopPropagation(); e.preventDefault();
		const { ship, system } = this.props;
		system.doSelect();
		webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
	}
	*/


	override render() {
		const { ship, selectedShip, system } = this.props;

		if (!canDoAnything(ship, system)) {
			return null;
		}

		//Lobby: pre-battle damage is the only action, and the rows below read plumbing
		//that page does not load (weaponManager) - see the note on canDoAnything.
		if (window.gamedata.gamephase === -2) {
			return (
				<Container>
					<ApplyDamageMenu ship={ship} system={system} />
				</Container>
			);
		}

		return (
			<Container>
				{canSystemPowerSettings(ship, system) && <SystemPowerSettings ship={ship} system={system} />}
				<ButtonRow>
					{canAddShots(ship, system) && <Button title="More shots" onClick={this.addShots.bind(this)} img="./img/plussquare.png"></Button>}
					{canReduceShots(ship, system) && <Button title="Less shots" onClick={this.reduceShots.bind(this)} img="./img/minussquare.png"></Button>}
				</ButtonRow>

				{/* The weapon-order menu: the firing-mode grid plus the intercept pair and the
				    fire-order remove pair as CHILDREN of the same box, so none of them floats
				    loose above the styled menus. showModes=false drops the grid and its header
				    when there is no mode to pick (a live fire order usually rules the grid out). */}
				{canWeaponMenu(ship, system) && (
					<FiringModeSelector ship={ship} system={system as Weapon} showModes={Boolean(canChangeFiringMode(ship, system))}>
						{canSelfIntercept(ship, system) && <Button title="Allow interception (RMB = All systems selected)" onClick={this.declareSelfIntercept.bind(this)} onContextMenu={this.declareSelfInterceptAll.bind(this)} img="./img/addSelfIntercept.png"></Button>}
						{canRemIntercept(ship, system) && <Button title="Remove an intercept order" onClick={this.remSelfIntercept.bind(this)} onContextMenu={this.remSelfIntercept.bind(this)} img="./img/remSelfIntercept.png"></Button>}
						{canMeteorDefence(ship, system) && <Button title="Meteor Defence: commit this weapon to defend against meteors this turn - it cannot fire or intercept (RMB = all similar weapons)" onClick={this.declareMeteorDefence.bind(this)} onContextMenu={this.declareMeteorDefenceAll.bind(this)} img="./img/selfIntercept.png"><MeteorGlyph>☄</MeteorGlyph></Button>}
						{canRemMeteorDefence(ship, system) && <Button title="Remove Meteor Defence (RMB = all similar weapons)" onClick={this.remMeteorDefence.bind(this)} onContextMenu={this.remMeteorDefenceAll.bind(this)} img="./img/remSelfIntercept.png"><MeteorGlyph>☄</MeteorGlyph></Button>}
						{canRemoveFireOrderMulti(ship, system) && <Button title="Remove last fire order" onClick={this.removeFireOrderMulti.bind(this)} img="./img/unfiringSmall.png"></Button>}
						{canRemoveFireOrder(ship, system) && <Button title="Remove all fire orders (RMB = All weapons selected)" onClick={this.removeFireOrder.bind(this)} onContextMenu={this.removeFireOrderAll.bind(this)} img="./img/firing.png"></Button>}
					</FiringModeSelector>
				)}
				<ButtonRow>
					{canStormDefence(ship, system) && <Button title="Storm Defence: until withdrawn, this EM shield takes an EM storm strike on a side it faces (one per storm), going offline for that turn instead of a random system (RMB = all EM shields)" onClick={this.declareStormDefence.bind(this)} onContextMenu={this.declareStormDefenceAll.bind(this)} img="./img/selfIntercept.png"><StormGlyph>⚡</StormGlyph></Button>}
					{canRemStormDefence(ship, system) && <Button title="Withdraw Storm Defence (RMB = all EM shields)" onClick={this.remStormDefence.bind(this)} onContextMenu={this.remStormDefenceAll.bind(this)} img="./img/remSelfIntercept.png"><StormGlyph>⚡</StormGlyph></Button>}
				</ButtonRow>
				<ButtonRow>
					{canSelectAllWeapons(ship, system) && <Button title="Select all weapons of this type" onClick={this.selectAllWeapons.bind(this)} img="./img/selectAllWeapons.png" $blend="screen"></Button>}
					{canSelectAllWeapons(ship, system) && <Button title="Deselect all weapons of this type" onClick={this.deselectAllWeapons.bind(this)} img="./img/deselectAllWeapons.png" $blend="screen"></Button>}
				</ButtonRow>

				{canSystemActivation(ship, system) && <SystemActivation ship={ship} system={system} />}

				{/* Adaptive Armor List Integration */}
				{/* Adaptive Armor List Integration */}
				{canAA(ship, system) && <AdaptiveArmorList ship={ship} system={system as AdaptiveArmorSystem} />}

				{/* Legacy AA Controls - Commented out for revamp
				{canAAdisplayCurrClass(ship, system) && <Button title={getAAcurrClassName(ship, system)} img={getAAcurrClassImg(ship, system)}></Button>}
				{canAAdisplayCurrClass(ship, system) && <Button title="Previous" onClick={this.prevCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconPrev.png"></Button>}
				{canAAdisplayCurrClass(ship, system) && <Button title="Next" onClick={this.nextCurrClass.bind(this)} img="./img/systemicons/AAclasses/iconNext.png"></Button>}
				{canAAincrease(ship, system) && <Button onClick={this.AAincrease.bind(this)} img="./img/systemicons/AAclasses/iconPlus.png"></Button>}
				{canAAdecrease(ship, system) && <Button onClick={this.AAdecrease.bind(this)} img="./img/systemicons/AAclasses/iconMinus.png"></Button>}
				{canAApropagate(ship, system) && <Button title="Propagate setting" onClick={this.AApropagate.bind(this)} img="./img/systemicons/AAclasses/iconPropagate.png"></Button>}
                */}

				{canBFCP(ship, system) && <HyachComputerList system={system as unknown as HyachComputerSystem} ship={ship} />}
				{/*
				{canBFCPdisplayCurrClass(ship, system) && <Button title={getBFCPcurrClassName(ship, system)} img={getBFCPcurrClassImg(ship, system)}></Button>}
				{canBFCPdisplayCurrClass(ship, system) && <Button title="Next" onClick={this.nextCurrClass.bind(this)} img="./img/systemicons/BFCPclasses/iconNext.png"></Button>}
				{canBFCPincrease(ship, system) && <Button onClick={this.BFCPincrease.bind(this)} img="./img/systemicons/BFCPclasses/iconPlus.png"></Button>}
				{canBFCPdecrease(ship, system) && <Button onClick={this.BFCPdecrease.bind(this)} img="./img/systemicons/BFCPclasses/iconMinus.png"></Button>}
				{canBFCPpropagate(ship, system) && <Button title="Propagate setting" onClick={this.BFCPpropagate.bind(this)} img="./img/systemicons/BFCPclasses/iconPropagate.png"></Button>}
				*/}

				{canSpec(ship, system) && <HyachSpecialistsList system={system as HyachSpecialistsSystem} ship={ship} />}
				{/*
				{canSpecdisplayCurrClass(ship, system) && <Button title={getSpeccurrClassName(ship, system)} img={getSpeccurrClassImg(ship, system)}></Button>}
				{canSpecdisplayCurrClass(ship, system) && <Button title="Previous" onClick={this.prevCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconPrev.png"></Button>}
				{canSpecdisplayCurrClass(ship, system) && <Button title="Next" onClick={this.nextCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconNext.png"></Button>}
				{canSpecselect(ship, system) && <Button onClick={this.Specselect.bind(this)} img="./img/systemicons/Specialistclasses/select.png"></Button>}
				{canSpecunselect(ship, system) && <Button onClick={this.Specunselect.bind(this)} img="./img/systemicons/Specialistclasses/unselect.png"></Button>}
				{canSpecincrease(ship, system) && <Button onClick={this.Specincrease.bind(this)} img="./img/systemicons/Specialistclasses/iconPlus.png"></Button>}
				{canSpecdecrease(ship, system) && <Button onClick={this.Specdecrease.bind(this)} img="./img/systemicons/Specialistclasses/iconMinus.png"></Button>}
				*/}

				{canMineSettings(ship, system) && <MineSettingsList system={system as MineControllerSystem} ship={ship} />}
				{canProxMineSettings(ship, system) && <ProximityMineSettingsList system={system as ProximityMineSystem} ship={ship} />}

				{canGraviticAugmenter(ship, system) && <GraviticAugmenterMenu system={system as GraviticAugmenterSystem} ship={ship} />}

				{canMinorThoughtPulsar(ship, system) && <MinorThoughtPulsarMenu system={system as PulsarSystem} ship={ship} />}


				{(canTSShield(ship, system) || canTSShieldGen(ship, system)) && <ShieldGeneratorList system={system} ship={ship} />}
				{/*
				{canTSShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease25.bind(this)} img="./img/systemicons/ShieldGenclasses/iconPlus25.png"></Button>}
				{canTSShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease10.bind(this)} img="./img/systemicons/ShieldGenclasses/iconPlus10.png"></Button>}
				{canTSShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease5.bind(this)} img="./img/systemicons/ShieldGenclasses/iconPlus5.png"></Button>}
				{canTSShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease.bind(this)} img="./img/systemicons/BFCPclasses/iconPlus.png"></Button>}
				{canTSShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease.bind(this)} img="./img/systemicons/BFCPclasses/iconMinus.png"></Button>}
				{canTSShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease5.bind(this)} img="./img/systemicons/ShieldGenclasses/iconMinus5.png"></Button>}
				{canTSShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease10.bind(this)} img="./img/systemicons/ShieldGenclasses/iconMinus10.png"></Button>}
				{canTSShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease25.bind(this)} img="./img/systemicons/ShieldGenclasses/iconMinus25.png"></Button>}
				{canTSShieldGendisplayCurrClass(ship, system) && <Button title={getTSShieldGencurrClassName(ship, system)} img={getTSShieldGencurrClassImg(ship, system)}></Button>}
				{canTSShieldGendisplayCurrClass(ship, system) && <Button title="Previous" onClick={this.prevCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconPrev.png"></Button>}
				{canTSShieldGendisplayCurrClass(ship, system) && <Button title="Next" onClick={this.nextCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconNext.png"></Button>}
				{canTSShieldGenSelect(ship, system) && <Button onClick={this.TSShieldGenSelect.bind(this)} img="./img/systemicons/Specialistclasses/select.png"></Button>}
				*/}

				{(canThoughtShield(ship, system) || canThoughtShieldGen(ship, system)) && <ShieldGeneratorList system={system} ship={ship} />}
				{/*
				{canThoughtShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease25.bind(this)} img="./img/systemicons/ShieldGenclasses/iconPlus25.png"></Button>}
				{canThoughtShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease10.bind(this)} img="./img/systemicons/ShieldGenclasses/iconPlus10.png"></Button>}
				{canThoughtShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease5.bind(this)} img="./img/systemicons/ShieldGenclasses/iconPlus5.png"></Button>}
				{canThoughtShieldIncrease(ship, system) && <Button onClick={this.TSShieldIncrease.bind(this)} img="./img/systemicons/BFCPclasses/iconPlus.png"></Button>}
				{canThoughtShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease.bind(this)} img="./img/systemicons/BFCPclasses/iconMinus.png"></Button>}
				{canThoughtShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease5.bind(this)} img="./img/systemicons/ShieldGenclasses/iconMinus5.png"></Button>}
				{canThoughtShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease10.bind(this)} img="./img/systemicons/ShieldGenclasses/iconMinus10.png"></Button>}
				{canThoughtShieldDecrease(ship, system) && <Button onClick={this.TSShieldDecrease25.bind(this)} img="./img/systemicons/ShieldGenclasses/iconMinus25.png"></Button>}
				{canThoughtShieldGendisplayCurrClass(ship, system) && <Button title={getTSShieldGencurrClassName(ship, system)} img={getTSShieldGencurrClassImg(ship, system)}></Button>}
				{canThoughtShieldGendisplayCurrClass(ship, system) && <Button title="Previous" onClick={this.prevCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconPrev.png"></Button>}
				{canThoughtShieldGendisplayCurrClass(ship, system) && <Button title="Next" onClick={this.nextCurrClass.bind(this)} img="./img/systemicons/Specialistclasses/iconNext.png"></Button>}
				{canThoughtShieldGenSelect(ship, system) && <Button onClick={this.TSShieldGenSelect.bind(this)} img="./img/systemicons/Specialistclasses/select.png"></Button>}
				*/}


				{canSelfRepairList(ship, system) && <SelfRepairList ship={ship} system={system as SelfRepairSystem} readOnly={!canEditSelfRepairList(ship, system)} />}

				{canStructureSelfRepairList(ship, system) && <StructureSelfRepairList ship={ship} system={system as StructureSelfRepairSystem} readOnly={!canEditStructureSelfRepairList(ship, system)} />}   {/* GTS_Triad */}

				{canPowerCapacitor(ship, system) && <PowerCapacitor ship={ship} system={system} />}

				{canJumpEngineMenu(ship, system) && <JumpEngineMenu ship={ship} system={system as JumpEngineSystem} />}

				{canOfficersMenu(ship, system) && <OfficersMenu ship={ship} system={system} />}

			</Container>
		)
	}
}

// Check if this is a touch device, the system is a weapon, and it can be fired this phase
const canSelectAllWeapons = (ship: Ship, system: ButtonsSystem) => {
	if (!window.matchMedia("(pointer: coarse)").matches) return false;
	if (!system.weapon) return false;
	if (isHoldingVortex(ship, system)) return false; //JUMP_POINTS_PLAN.md Stage 5 - see isHoldingVortex

	if (window.gamedata.gamephase != 3 && !system.ballistic && !system.preFires) return false;
	if (window.gamedata.gamephase != 1 && system.ballistic) return false;
	if (window.gamedata.gamephase != 5 && system.preFires) return false;

	return true;
};

//can do something with Adaptive Armor Controller
const canAA = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === 1) && (system.name == 'adaptiveArmorController');
const canAAdisplayCurrClass = (ship: Ship, system: ButtonsSystem) => canAA(ship, system) && (system as CurrClassSystem).getCurrClass() != ''; // unused
/*
const getAAcurrClassImg = (ship, system) => './img/systemicons/AAclasses/' + system.getCurrClass() + '.png';
const getAAcurrClassName = (ship, system) => system.getCurrClass();
const canAAincrease = (ship, system) => canAA(ship, system) && system.canIncrease() != '';
const canAAdecrease = (ship, system) => canAA(ship, system) && system.canDecrease() != '';
const canAApropagate = (ship, system) => canAA(ship, system) && system.canPropagate() != '';
*/

//Gravitic Augmenter's own green menu (handles its own mode-cycling + activation/targeting):
// modes 1 & 2 in Initial Orders (phase 1), mode 3 rotation menu in Pre-Firing (phase 5).
//Modes 1 & 2 (Initial Orders): once an order exists the green menu hides and the standard
//"remove fire order" button (canRemoveFireOrder) handles cancellation.
//Mode 3 (Pre-Firing): the green menu stays visible after targeting so the player can still
//adjust the rotation; the standard remove button handles cancellation alongside it.
const canGraviticAugmenter = (ship: Ship, system: ButtonsSystem) => system.name === 'GraviticAugmenter' && window.gamedata.isMyShip(ship) &&
	!system.stowed && //docked with its Orbital - stowed, cannot activate any mode
	!window.shipManager.power.isOffline(ship, system) &&
	//A spent & locked Augmenter (already committed a Mode 1/2 order in Initial Orders) is done for
	//the turn — don't re-offer its green menu (e.g. "Engage Gravity Shifting") in Pre-Firing.
	!(typeof system.isSpentLocked === 'function' && system.isSpentLocked()) &&
	((window.gamedata.gamephase === 1 && !window.weaponManager.hasFiringOrder(ship, system)) ||
	 (window.gamedata.gamephase === 5));

//Minor Thought Pulsar's own free thrust-allocation menu (replaces its old firing-mode presets).
//Shown in the Firing phase for my own units when the weapon is a live, powered Minor Thought Pulsar
//(before OR after targeting, so the player can pre-set the allocation and then adjust it).
const canMinorThoughtPulsar = (ship: Ship, system: ButtonsSystem) => system.name === 'MinorThoughtPulsar' &&
	window.gamedata.gamephase === 3 && window.gamedata.isMyShip(ship) &&
	!system.stowed &&
	!window.shipManager.systems.isDestroyed(ship, system) &&
	!window.shipManager.power.isOffline(ship, system);

const canMineSettings = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === -1) && (ship.mine) && (ship.spawned == -1 && window.gamedata.turn == 1 || ship.spawned == window.gamedata.turn - 1) && (system.name == 'CaptorMine' || system.name == 'MineControllerDEW');

const canProxMineSettings = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === -1) && (ship.mine) && (ship.spawned == -1 && window.gamedata.turn == 1 || ship.spawned == window.gamedata.turn - 1) && (system.name == 'ProximityMine');

//can do something with Hyach Computer
//OFFICERS_PLAN.md Stage 26: in the Firing phase too, while a point may be allocated there (an Expert Software Engineer's, or a Computer Specialist's reshuffle)
const canBFCP = (ship: Ship, system: ButtonsSystem) => (system.name == 'hyachComputer')
	&& (window.gamedata.gamephase === 1 || (window.gamedata.gamephase === 3 && typeof (system as unknown as HyachComputerSystem).firingMode === 'function' && (system as unknown as HyachComputerSystem).firingMode() !== null)); // HyachComputer.firingMode is a method

/*const canBFCPdisplayCurrClass = (ship, system) => canBFCP(ship, system) && system.getCurrClass() != '';
const getBFCPcurrClassImg = (ship, system) => './img/systemicons/BFCPclasses/' + system.getCurrClass() + '.png';
const getBFCPcurrClassName = (ship, system) => system.getCurrClass();
const canBFCPincrease = (ship, system) => canBFCP(ship, system) && system.canIncrease() != '';
const canBFCPdecrease = (ship, system) => canBFCP(ship, system) && system.canDecrease() != '';
const canBFCPpropagate = (ship, system) => canBFCP(ship, system) && system.canPropagate() != '';
*/

//can do something with Hyach Specialists
//const canSpec = (ship, system) => (gamedata.gamephase === 1) && system.name === 'hyachSpecialists';
const canSpec = (ship: Ship, system: ButtonsSystem) => system.name === 'hyachSpecialists';
/*const canSpecdisplayCurrClass = (ship, system) => canSpec(ship, system) && system.getCurrClass() != '';
const getSpeccurrClassImg = (ship, system) => './img/systemicons/Specialistclasses/' + system.getCurrClass() + '.png';
const getSpeccurrClassName = (ship, system) => system.getCurrClass();
const canSpecselect = (ship, system) => canSpec(ship, system) && system.canSelect() != '';
const canSpecunselect = (ship, system) => canSpec(ship, system) && system.canUnselect() != '';
const canSpecincrease = (ship, system) => canSpec(ship, system) && system.canUse() != '';
const canSpecdecrease = (ship, system) => canSpec(ship, system) && system.canDecrease() != '';*/

//can do something with Thirdspace Shields
const canTSShield = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === 1) && system.name === 'ThirdspaceShield';
/*const canTSShieldIncrease = (ship, system) => canTSShield(ship, system) && system.canIncrease() != '';
const canTSShieldDecrease = (ship, system) => canTSShield(ship, system) && system.canDecrease() != '';*/
//can do something with Thirdspace Shield Generator
const canTSShieldGen = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === 1) && system.name === 'ThirdspaceShieldGenerator';
/*const canTSShieldGendisplayCurrClass = (ship, system) => canTSShieldGen(ship, system) && system.getCurrClass() != '';
const getTSShieldGencurrClassImg = (ship, system) => './img/systemicons/ShieldGenclasses/' + system.getCurrClass() + '.png';
const getTSShieldGencurrClassName = (ship, system) => system.getCurrClass();
const canTSShieldGenSelect = (ship, system) => canTSShieldGen(ship, system) && system.canSelect() != '';*/

//can do something with Thought Shields
const canThoughtShield = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === 1) && system.name === 'ThoughtShield';
/*const canThoughtShieldIncrease = (ship, system) => canThoughtShield(ship, system) && system.canIncrease() != '';
const canThoughtShieldDecrease = (ship, system) => canThoughtShield(ship, system) && system.canDecrease() != '';*/
//can do something with Thirdspace Shield Generator
const canThoughtShieldGen = (ship: Ship, system: ButtonsSystem) => (window.gamedata.gamephase === 1) && system.name === 'ThoughtShieldGenerator';
/*const canThoughtShieldGendisplayCurrClass = (ship, system) => canThoughtShieldGen(ship, system) && system.getCurrClass() != '';
const getThoughtShieldGencurrClassImg = (ship, system) => './img/systemicons/ShieldGenclasses/' + system.getCurrClass() + '.png';
const getThoughtShieldGencurrClassName = (ship, system) => system.getCurrClass();
const canThoughtShieldGenSelect = (ship, system) => canThoughtShieldGen(ship, system) && system.canSelect() != '';*/

//Self Repair queue menu. Shown for my own SelfRepair systems in EVERY phase so the player can
//review the priorities they set (it was too easy to forget them once phase 1 passed). It is only
//EDITABLE in Initial Orders (phase 1); in any other phase the list opens VIEW-ONLY (see
//canEditSelfRepairList -> readOnly prop, which disables the inputs/buttons/row-dragging).
const canSelfRepairList = (ship: Ship, system: ButtonsSystem) => window.gamedata.isMyShip(ship) && (system.name == 'SelfRepair');
//Editable only in Initial Orders; elsewhere the menu is view-only.
const canEditSelfRepairList = (ship: Ship, system: ButtonsSystem) => canSelfRepairList(ship, system) && window.gamedata.gamephase === 1;

const canStructureSelfRepairList = (ship: Ship, system: ButtonsSystem) => window.gamedata.isMyShip(ship) && (system.name == 'StructureSelfRepair' || system.name == 'CoopStructureSelfRepair');   // GTS_Triad
const canEditStructureSelfRepairList = (ship: Ship, system: ButtonsSystem) => canStructureSelfRepairList(ship, system) && window.gamedata.gamephase === 1;    // GTS_Triad

/* Pre-battle damage (PREBATTLE_DAMAGE_PLAN.md §5.2): allocate damage/destruction to a
   BOUGHT ship in the gamelobby. gamephase -2 is the lobby and nothing else, and in the
   lobby userid 0 marks the STORE blueprint (ShipWindowManager.isLeftSide uses the same
   test) - so this can never light up in game.php, where every other can* predicate
   already requires a positive gamephase.
   Flights are excluded: their damage is per-fighter ORDINAL and is edited in
   FighterDamageMenu instead (a fighter's individual weapons are not damageable).
   MINES likewise: a bulk purchase is one object plus a count, its damage is per-copy
   ORDINAL, and only its Structure can take any - so it gets MineDamageMenu (opened from
   the section health bar) and no per-system menu at all. canApplyMineDamage is what says
   the bar is still clickable for them. */
/* ⭐ Has the player already readied this fleet? Once they have, the fleet has been POSTed
   and nothing authored afterwards is ever submitted - so every pre-battle damage editor
   closes, exactly as buying, editing and removing units already do.
   Asked of gamedata (gamelobby.js) rather than restated here, so this and the lobby's own
   "You have already confirmed your fleet" refusals cannot drift apart. The typeof guard is
   for game.php, whose gamedata has no such method - though the gamephase === -2 test in
   front of every caller means it is never reached there. */
const fleetIsCommitted = () =>
	typeof window.gamedata.fleetIsCommitted === 'function' && window.gamedata.fleetIsCommitted();

export const canApplyPreBattleDamage = (ship: Ship, system: ButtonsSystem) =>
	window.gamedata.gamephase === -2 && !fleetIsCommitted() && ship && ship.userid != 0
	&& !ship.flight && !ship.mine && !isPseudoSystem(system);

/* Per-system enhancements (WEAPON_ENHANCEMENTS_PLAN.md §6.1): the damage predicate PLUS a
   live offer for this system. The offer list is generated server-side and already encodes
   the hull-age gate, the Ancient-weapon gate and the pseudo-system filter (D3/D6), so there
   is nothing to re-derive here - if the server offered nothing, there is nothing to show.

   ⚠️ The two predicates are DELIBERATELY ASYMMETRIC on `destroyed`, and must stay that way:
   canApplyPreBattleDamage has to keep passing for a destroyed system, because you must be
   able to un-destroy what you just destroyed (SystemIcon's destroyed short-circuit still
   opens this menu) - while this one must NOT, because you cannot refit a wreck (D11). Do
   not "tidy" them into one predicate.

   fleetIsCommitted() is inherited from the predicate above: a refit bought after Ready is
   never submitted but WOULD be charged locally. */
export const canApplySystemEnhancements = (ship: Ship, system: ButtonsSystem) =>
	canApplyPreBattleDamage(ship, system)
	&& Boolean(window.systemEnhancements)
	&& !window.shipManager.systems.isDestroyed(ship, system)
	&& window.systemEnhancements.offersFor(ship, system).length > 0;

/* A bought lobby mine: the section health bar opens the synthetic per-copy editor.
   Guarded on the mine having structure worth dialling - a 1-box proximity mine has
   nothing to edit, since any damage at all would destroy it and a destroyed mine is
   simply one you did not buy. */
export const canApplyMineDamage = (ship: Ship) =>
	window.gamedata.gamephase === -2 && !fleetIsCommitted() && ship && ship.userid != 0
	&& Boolean(ship.mine) && window.battleDamage.mineMaxHealth(ship) > 1;

//A system with no structure of its own, hidden from the icon grid, or untargetable by
//construction (RammingAttack and friends) is an ABILITY, not a box on the SCS.
//orbitalMounted: a Kirishiac Orbital's weapon / Self Repair / refit module is untargetable by
//RULE (no called shots), not by construction - a real box, so it may be pre-damaged.
//⚠️ Deliberately NOT mirrored in Enhancements::systemMayBeEnhanced: mounted systems get no
//enhancement offers (user ruling 2026-10-18), and canApplySystemEnhancements also needs an offer.
const isPseudoSystem = (system: ButtonsSystem) => !system
	|| !(system.maxhealth > 0)
	|| (system.isTargetable === false && !system.orbitalMounted)
	|| Boolean(system.hideInShipWindow)
	|| Array.isArray(system.systems);   //a fighter unit inside a flight

/* ⚠️ The gamelobby (gamephase -2) does NOT load client/weaponManager.js, and several
   predicates below dereference `weaponManager` with no phase guard in front of it
   (canAddShots, canRemoveFireOrderMulti, canRemoveFireOrder, canSelfIntercept…). Walking
   them there is a ReferenceError, not a `false`. Pre-battle damage is the only action the
   lobby offers and every other predicate requires a positive gamephase anyway, so answer
   the question directly instead of evaluating them. Same branch in hasStyledMenu and in
   render() below - all three walk the same list. */
export const canDoAnything = (ship: Ship, system: ButtonsSystem) => {
	//EITHER lobby editor opens the menu - see hasStyledMenu, which walks the same pair.
	if (window.gamedata.gamephase === -2) {
		return canApplyPreBattleDamage(ship, system) || canApplySystemEnhancements(ship, system);
	}

	return canOffline(ship, system) || canOnline(ship, system)
		|| canOverload(ship, system) || canStopOverload(ship, system) || canBoost(ship, system)
		|| canDeBoost(ship, system) || canAddShots(ship, system) || canReduceShots(ship, system) || canRemoveFireOrderMulti(ship, system)
		|| canRemoveFireOrder(ship, system) || canChangeFiringMode(ship, system)
		|| canSelfIntercept(ship, system) || canRemIntercept(ship, system) || canMeteorDefence(ship, system) || canRemMeteorDefence(ship, system)
		|| canStormDefence(ship, system) || canRemStormDefence(ship, system)
		|| canAA(ship, system) || canBFCP(ship, system) || canSpec(ship, system) || canTSShield(ship, system)
		|| canThoughtShield(ship, system) || canTSShieldGen(ship, system) || canThoughtShieldGen(ship, system)
		|| canSelfRepairList(ship, system) || canActivate(ship, system) || canDeactivate(ship, system) || canPowerCapacitor(ship, system) || canJumpEngineMenu(ship, system) || canSystemActivation(ship, system) || canSelectAllWeapons(ship, system)
		|| canMineSettings(ship, system) || canProxMineSettings(ship, system) || canGraviticAugmenter(ship, system) || canMinorThoughtPulsar(ship, system)
		|| canOfficersMenu(ship, system);
};

//powerLocked: system may not be voluntarily powered down right now (Antigravity Beam while its Kirishiac Orbital is deployed)
//OFFICERS_PLAN.md Stage 36: a flight's weapon an Expert Electrician may shunt is switched off here too (officers.mayShunt)
const canOffline = (ship: Ship, system: ButtonsSystem) => window.gamedata.gamephase === 1 && (system.canOffLine || system.powerReq > 0 || (window.officers && window.officers.mayShunt(ship, system))) && !system.powerLocked && !window.shipManager.power.isOffline(ship, system) && !window.shipManager.power.getBoost(system) && !window.weaponManager.hasFiringOrder(ship, system);

// A system forced offline by a cooldown / forced-shutdown crit cannot be powered back
// on by the player (it auto-recovers when the crit expires); onOnlineClicked/onlineAll
// also reject it at the source.
// JUMP_POINTS_PLAN.md Stage 5: a ship maintaining a jump point stays dark for the WHOLE turn, so a
// system it shut down cannot be powered back on until Maintain is switched off. setOnline refuses
// it at the source too; this is what makes the button read as unavailable rather than warn on click.
const canOnline = (ship: Ship, system: ButtonsSystem) => window.gamedata.gamephase === 1 && window.shipManager.power.isOffline(ship, system) && !window.shipManager.power.isForcedOffline(ship, system) && !window.shipManager.power.isVortexLockedOffline(ship, system);

//change December 2021: can start overloading even if no Power is available, to be balanced at end of turn
const canOverload = (ship: Ship, system: ButtonsSystem) => window.gamedata.gamephase === 1 && !window.shipManager.power.isOffline(ship, system) && system.weapon && system.overloadable && !window.shipManager.power.isOverloading(ship, system) /*&& shipManager.power.canOverload(ship, system)*/;

const canStopOverload = (ship: Ship, system: ButtonsSystem) => window.gamedata.gamephase === 1 && system.weapon && system.overloadable && window.shipManager.power.isOverloading(ship, system) && ((system as Weapon).overloadshots >= (system as Weapon).extraoverloadshots || (system as Weapon).overloadshots == 0); // a weapon here (system.weapon checked first)

const canBoost = (ship: Ship, system: ButtonsSystem) => system.boostable && window.gamedata.gamephase === 1 && window.shipManager.power.canBoost(ship, system) && (!system.isScanner() || system.id == window.shipManager.power.getHighestSensorsId(ship)) && system.name !== 'ThirdspaceShieldGenerator' && system.name !== 'powerCapacitor' && system.name !== 'PowerCapacitor';

const canDeBoost = (ship: Ship, system: ButtonsSystem) => window.gamedata.gamephase === 1 && Boolean(window.shipManager.power.getBoost(system)) && system.name !== 'ThirdspaceShieldGenerator' && system.name !== 'powerCapacitor' && system.name !== 'PowerCapacitor';
/* Code for boosting systems in other phases.  Not longer need anymore since Shading Field got converted to notes
const isBoostPhase = (system) => {
	// If boostOtherPhases is an array, check if the current gamephase is included
	if (system.boostOtherPhases.length > 0) {
		return system.boostOtherPhases.includes(gamedata.gamephase);
	}
	
	// Default: only in phase 1
	return gamedata.gamephase === 1;
};
	
const canBoost = (ship, system) =>
	system.boostable &&
	isBoostPhase(system) &&
	shipManager.power.canBoost(ship, system) &&
	(!system.isScanner() || system.id === shipManager.power.getHighestSensorsId(ship));
	
const canDeBoost = (ship, system) =>
	isBoostPhase(system) && 
	shipManager.power.canDeboost(ship, system) && 
	Boolean(shipManager.power.getBoost(system));
*/
//getFiringOrder returns whichever current-turn order it finds first, INTERCEPT orders included, so
//without this guard the +/- shots buttons would offer to edit a manual interception's shot count.
//Interception resolution ignores ->shots entirely, so it was only ever cosmetic - but the buttons
//should not appear for an order they cannot change.
const isShotEditableOrder = (ship: Ship, system: ButtonsSystem) => {
	const fire = window.weaponManager.getFiringOrder(ship, system);
	return fire && fire.type !== 'intercept' && fire.type !== 'selfIntercept' ? fire : null;
};

const canAddShots = (ship: Ship, system: ButtonsSystem) => {
	if (isHoldingVortex(ship, system)) return false;
	if (!system.weapon || !system.canChangeShots || !window.weaponManager.hasFiringOrder(ship, system)) return false;
	const fire = isShotEditableOrder(ship, system);
	return Boolean(fire) && (fire as FireOrder).shots < nullAsZero((system as Weapon).maxVariableShots); // null compared as 0; fire checked by Boolean(), a weapon (checked above)
};

const canReduceShots = (ship: Ship, system: ButtonsSystem) => {
	if (isHoldingVortex(ship, system)) return false;
	if (!system.weapon || !system.canChangeShots || !window.weaponManager.hasFiringOrder(ship, system)) return false;
	const fire = isShotEditableOrder(ship, system);
	return Boolean(fire) && (fire as FireOrder).shots > 1; // fire checked by Boolean()
};

/* JUMP_POINTS_PLAN.md Stage 5 - a Jump Engine that is HOLDING a vortex open shows none of the
   fire-order controls. It cannot declare anything (one vortex per ship at a time, enforced in
   Firing::getVortexDeclarationBlock), and the order it does hold is the Maintain declaration -
   which is cancelled by throwing the Maintain toggle to OFF, not by a generic "remove fire order"
   button that would leave the ship's systems shut down with nothing holding them that way.

   Deliberately gated on HOLDING A VORTEX, not on being a jump engine: on the turn a vortex is
   DECLARED there is no unit yet, and the ordinary remove-and-redeclare idiom is still how the
   player re-aims it (plan section 3.5). */
const isHoldingVortex = (ship: Ship, system: ButtonsSystem) => system.name === 'jumpEngine'
	&& typeof system.getHeldVortex === 'function' && Boolean(system.getHeldVortex());

const canRemoveFireOrderMulti = (ship: Ship, system: ButtonsSystem) => system.weapon && window.weaponManager.hasOrderForMode(system as Weapon) && system.canSplitShots && !isHoldingVortex(ship, system); // behind system.weapon
//A "spent & locked" Gravitic Augmenter (order committed, outside its declaration phase) must not
//offer a remove button — e.g. its ballistic Mode 1/2 order reads as active in the Firing phase via
//hasFiringOrder's phase-3 branch, but Initial-Orders support cannot be un-fired mid-turn.
const canRemoveFireOrder = (ship: Ship, system: ButtonsSystem) => system.weapon && window.weaponManager.hasFiringOrder(ship, system)
	&& !(typeof system.isSpentLocked === 'function' && system.isSpentLocked())
	&& !isHoldingVortex(ship, system);

//The Gravitic Augmenter cycles its own modes inside its green menu, and the Minor Thought Pulsar
//replaces firing modes entirely with its free thrust-allocation menu — both opt out of the generic
//firing-mode selector grid. So does anything carrying hideFiringModeSelector: the Jump Engine's
//seven "modes" are the vortex FACING (JUMP_POINTS_PLAN.md section 3.1), which is chosen on the map
//as part of the declaration, not by picking a letter out of a grid.
/* ⭐ WALKERS_OF_SIGMA_PLAN.md 3.14g (Stage 19, user report 2026-09-12) - A SHIP RIDING A DOCKING
   BAY OFFERS NO WEAPON MENU AT ALL.

   D49 says it can be shot and cannot shoot, and both halves of that were already enforced
   (weaponManager.selectWeapon refuses the selection, Firing::withdrawFireFromDockingRiders drops
   anything that gets past it) - but the FIRING MODE SELECTOR still opened. It is the one weapon
   control in this menu that does NOT ask whether a fire order exists: it gates on the phase, the
   mode count and `hideFiringModeSelector` alone, so every sibling control vanished on its own
   (they all read hasFiringOrder / hasOrderForMode, which is empty on a rider) and this one did not.

   ⚠️ THE INTERCEPT PAIR GOES WITH IT, and that is deliberate rather than collateral. Both it and
   the fire-order remove pair are CHILDREN of `<FiringModeSelector>` (see canWeaponMenu), so
   suppressing the block suppresses them - immaterial for the remove pair, which a rider can never
   light up anyway (it holds no fire orders), and the whole point for the intercept pair, because
   interception is firing, which is exactly the reading the Ancient-jump precedent already takes
   (Firing::automateIntercept hands a jumping unit no interceptors either). The server half now
   matches: see the isJumpingUnarmed line there. */
const isDockingRiderUnit = (ship: Ship) => !!(window.shipManager && window.shipManager.isDockingRider(ship));

const canChangeFiringMode = (ship: Ship, system: ButtonsSystem) => system.weapon && !ship.mine && !system.stowed && !system.hideFiringModeSelector && !isDockingRiderUnit(ship) && system.name !== 'GraviticAugmenter' && system.name !== 'MinorThoughtPulsar' && ((window.gamedata.gamephase === 1 && system.ballistic) || (window.gamedata.gamephase === 5 && system.preFires) || (window.gamedata.gamephase === 3 && !system.ballistic && !system.preFires)) && (!window.weaponManager.hasFiringOrder(ship, system) || system.multiModeSplit) && !window.weaponManager.hasMeteorDefence(ship, system as Weapon) && (Object.keys((system as Weapon).firingModes).length > 1); // behind system.weapon

//can declare eligibility for interception: charged, recharge time >1 turn, intercept rating >0, no firing order
const canSelfIntercept = (ship: Ship, system: ButtonsSystem) => system.weapon && !isDockingRiderUnit(ship) && window.weaponManager.canSelfInterceptSingle(ship, system as Weapon); // behind system.weapon
//Non-split weapons hold only a single order, so their self-intercept is cancelled via the
//"remove fire order" button sitting beside this one in the same box; only split-capable weapons
//need a dedicated intercept-remove button to peel off one of several orders.
const canRemIntercept = (ship: Ship, system: ButtonsSystem) => system.weapon && system.canSplitShots && !isDockingRiderUnit(ship) && window.weaponManager.canRemInterceptSingle(ship, system as Weapon); // behind system.weapon

/* The firing-mode box is the whole weapon-order menu, not just the mode grid: the intercept pair
   and the fire-order remove pair are rendered as its children, so any one of the five predicates
   is reason enough to draw it. The grid's own gate (canChangeFiringMode) still decides showModes,
   which is what keeps the "Select Firing Mode" header off a box that is only hosting buttons. */
const canWeaponMenu = (ship: Ship, system: ButtonsSystem) => canChangeFiringMode(ship, system) || canSelfIntercept(ship, system)
	|| canRemIntercept(ship, system) || canMeteorDefence(ship, system) || canRemMeteorDefence(ship, system)
	|| canRemoveFireOrderMulti(ship, system) || canRemoveFireOrder(ship, system);

/* METEOR_DEFENCE_PLAN.md - declare, or withdraw, a weapon's defence against meteors. Initial Orders only,
   and only while a Meteor Swarm is on the map; weaponManager holds the rules. Both sit in the same box as
   the intercept pair, which is the closest thing they are. */
const canMeteorDefence = (ship: Ship, system: ButtonsSystem) => system.weapon && window.weaponManager.canDeclareMeteorDefence(ship, system as Weapon); // behind system.weapon
const canRemMeteorDefence = (ship: Ship, system: ButtonsSystem) => system.weapon && window.weaponManager.canRemoveMeteorDefence(ship, system as Weapon); // behind system.weapon
//EM_STORM_PLAN.md - window.emStorm is game.php's alone (the lobby never has a storm to declare against)
const canStormDefence = (ship: Ship, system: ButtonsSystem) => !!(window.emStorm && window.emStorm.canDeclare(ship, system));
const canRemStormDefence = (ship: Ship, system: ButtonsSystem) => !!(window.emStorm && window.emStorm.canWithdraw(ship, system));

//GraviticAugmenter excluded: its Activate/Deactivate lives in its own green menu, not the generic SystemActivation box.
//jumpEngine joins the exclusions: its activation pair is the Maintain toggle, which JumpEngineMenu
//renders as a labelled row of its own (JUMP_POINTS_PLAN.md Stage 5). A bare Activate button beside
//it would be the same switch twice, unlabelled.
const canActivate = (ship: Ship, system: ButtonsSystem) => system.canActivate && typeof system.canActivate === 'function' && system.canActivate() && system.name !== 'powerCapacitor' && system.name !== 'PowerCapacitor' && system.name !== 'GraviticAugmenter' && system.name !== 'jumpEngine'; //Used to manually fire weapons/systems that don't need to target e.g. Second Sight/Thoughwave
const canDeactivate = (ship: Ship, system: ButtonsSystem) => system.canDeactivate && typeof system.canDeactivate === 'function' && system.canDeactivate() && system.name !== 'powerCapacitor' && system.name !== 'PowerCapacitor' && system.name !== 'GraviticAugmenter' && system.name !== 'jumpEngine';

//JUMP_POINTS_PLAN.md Stage 5 - the Maintain panel. Shown while the engine COULD be told to maintain
//(canMaintainVortex: phase 1, my ship, engine alive and powered, a vortex of ours open and in range,
//and not on the turn the four-turn cap closes it) and while it already IS, so the player can change
//their mind before committing.
//WALKERS §3.18 (Stage 20): and while a Walker drive holds an abduction order this turn - for everyone who
//can see it, so the opponent can read the power level; only the owner's copy has live buttons.
const canJumpEngineMenu = (ship: Ship, system: ButtonsSystem) => system.name === 'jumpEngine'
	&& typeof system.canMaintainVortex === 'function'
	&& (system.canMaintainVortex() || system.canDeactivate()
		|| (typeof system.getAbductionOrder === 'function' && Boolean(system.getAbductionOrder())));

/* OFFICERS_PLAN.md Stage 10 - the Officers menu: Initial Orders, the player's own ship, and an officer posted here
   who may be moved (or has just been ordered to). officers.canManage holds the whole rule. */
const canOfficersMenu = (ship: Ship, system: ButtonsSystem) => Boolean(window.officers) && window.officers.canManage(ship, system);

const canPowerCapacitor = (ship: Ship, system: ButtonsSystem) => {
	if (system.name === 'powerCapacitor' || system.name === 'PowerCapacitor') {
		//console.log("canPowerCapacitor TRUE");
		return true;
	}
	//console.log("canPowerCapacitor FALSE: ", system.name);
	return false;
}

export const canSystemPowerSettings = (ship: Ship, system: ButtonsSystem) => {
	return canOffline(ship, system) || canOnline(ship, system) ||
		canOverload(ship, system) || canStopOverload(ship, system) ||
		(system.boostable && (canBoost(ship, system) || canDeBoost(ship, system)));
};

export const canSystemActivation = (ship: Ship, system: ButtonsSystem) => {
	if (canPowerCapacitor(ship, system)) return false;//power capacitor is handled by its own component
	if (system.name === 'GraviticAugmenter') return false;//handled by its own green menu, not the generic activation box
	/* JUMP_POINTS_PLAN.md Stage 6 - and neither is the Jump Engine, for the same reason. Its
	   canActivate/canDeactivate pair IS the Maintain toggle, which JumpEngineMenu draws as a
	   labelled blue "Jump Point" panel; the generic box would draw the same switch a second time
	   as a RED "Fire / Don't Fire" weapon menu, because a jump engine is a Weapon subclass.
	   ⚠️ The canActivate/canDeactivate helpers further up already carry this exclusion - this is
	   the one that was missed, and it is the one the <SystemActivation> component reads
	   (user report 2026-08-22). */
	if (system.name === 'jumpEngine') return false;

	if (system.canActivate && typeof system.canActivate === 'function' && system.canActivate()) return true;
	if (system.canDeactivate && typeof system.canDeactivate === 'function' && system.canDeactivate()) return true;

	return false;
};

export const hasStyledMenu = (ship: Ship, system: ButtonsSystem) => {
	//see the note on canDoAnything: no weaponManager in the lobby. The menu opens if EITHER
	//lobby editor has something to offer - the enhancement half can pass where the damage
	//half does not, and vice versa (they are asymmetric on `destroyed`).
	if (window.gamedata.gamephase === -2) {
		return canApplyPreBattleDamage(ship, system) || canApplySystemEnhancements(ship, system);
	}

	return canAA(ship, system) ||
		canBFCP(ship, system) ||
		canSpec(ship, system) ||
		canMineSettings(ship, system) ||
		canProxMineSettings(ship, system) ||
		canGraviticAugmenter(ship, system) ||
		canMinorThoughtPulsar(ship, system) ||
		(canTSShield(ship, system) || canTSShieldGen(ship, system)) ||
		(canThoughtShield(ship, system) || canThoughtShieldGen(ship, system)) ||
		canSelfRepairList(ship, system) ||
		canStructureSelfRepairList(ship, system) ||    // GTS_Triad
		canPowerCapacitor(ship, system) ||
		canSystemPowerSettings(ship, system) ||
		canSystemActivation(ship, system) ||
		canWeaponMenu(ship, system) ||
		canOfficersMenu(ship, system);
};


export default SystemInfoButtons;

/* //Replaced with FiringModeSelecter component - DK 1.2.26
const getFiringModes = (ship, system, changeFiringMode, allChangeFiringMode) => {
	if (system.parentId >= 0) {
		let parentSystem = shipManager.systems.getSystem(ship, system.parentId);
	
		if (parentSystem.parentId >= 0) {
			parentSystem = shipManager.systems.getSystem(ship, parentSystem.parentId);
			//$(".parentsystem_" + parentSystem.id).addClass("modes");
			//let modebutton = $(".mode", $(".parentsystem_" + parentSystem.id));
		} else {
			//$(".parentsystem_" + parentSystem.id).addClass("modes");
			//let modebutton = $(".mode", systemwindow);
		}
	
		console.log(parentSystem.firingModes[parentSystem.firingMode]);
		//modebutton.html("<span>" + parentSystem.firingModes[parentSystem.firingMode].substring(0, 1) + "</span>");
	} else {
		
		console.log(system.firingModes, system.firingMode);

		const firingMode = system.firingModes[system.firingMode + 1] ? system.firingModes[system.firingMode + 1] : system.firingModes[1];

		let img = '';

		if (system.iconPath) {
			img = `./img/systemicons/${system.iconPath}`;
		} else {
			img = `./img/systemicons/${system.name}.png`;
		}
		
		var textTitle = "set mode " + firingMode + " (R = mass)"; 
		return <Button title={textTitle} onClick={changeFiringMode} onContextMenu={allChangeFiringMode}  img={img}>{firingMode.substring(0, system.modeLetters)}</Button>;
	}
}

/*getFiringModesCurr - display current firing mode (no effect on click)* /
const getFiringModesCurr = (ship, system) => {
	if (system.parentId >= 0) { //...obsolete...
		/*
		let parentSystem = shipManager.systems.getSystem(ship, system.parentId);	
		if (parentSystem.parentId >= 0) {
			parentSystem = shipManager.systems.getSystem(ship, parentSystem.parentId);
		} else {
		}
		* /
	} else {
		const firingMode = system.firingModes[system.firingMode] ? system.firingModes[system.firingMode] : system.firingModes[1];
		let img = '';
		if (system.iconPath) {
			img = `./img/systemicons/${system.iconPath}`;
		} else {
			img = `./img/systemicons/${system.name}.png`;
		}
		
		var textTitle = "current mode: " + firingMode; 
		return <Button title={textTitle} img={img}>{firingMode.substring(0, system.modeLetters)}</Button>;
	}
} //endof getFiringModesCurr
*/
