// Ported from client/lobbyEnhancements.js (TYPESCRIPT_CLIENT_LOG.md, batch 46), lobby page: the object literal is
// createLobbyEnhancements(). Bare global reads are `window.` reads.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { ShipBlueprint } from './model/ship';
import type { EnhancementOption } from './types/enhancements';
import type { LobbyWindow } from './types/gamedata';
import { getFighters, getSystemArray } from './model/accessors';
import type { ShipSystem } from './model/shipSystem';
import { nullAsZero } from './serverNumbers';

// The lobby's own gamedata (types/gamedata.ts): shadows the global's TYPE only; no JS is emitted.
declare const window: LobbyWindow;
type Any = any;

export function createLobbyEnhancements() {
    return {

	/*Single entry point (ship-window redesign Stage 3): apply purchased enhancements
	  to a fleet ship/flight exactly ONCE per ship build. The stat changes below are
	  cumulative mutations (`+=`), so re-running them would compound - previously that
	  was held off by the per-enhancement `*Enh` marker flags while the window-open
	  path called setEnhancements* on every open. Those markers stay as a second line
	  of defence, but callers should now only ever use apply():

	  - gamelobby.js onShipContextMenu: apply on window open (no-op after the first).
	  - gamelobby.js edit-confirm: resetEnhancementMarkers* first (systems were reset
	    to blueprint values, markers and this flag cleared), then apply() re-applies.

	  The enhancement tooltip is rebuilt from scratch here rather than appended inside
	  setEnhancements* - the old append ran on EVERY window open (it sat outside the
	  marker guards) so tooltips duplicated, and its line separator was written to
	  `this` instead of the ship so the lines ran together. Building fresh from
	  enhancementOptions fixes both.*/
	apply: function apply(ship: ShipBlueprint) {
		if (!ship || !ship.enhancementOptions) return;
		if (ship.enhancementsApplied) return;
		ship.enhancementsApplied = true;

		let tooltipParts = [];
		for (let entry of ship.enhancementOptions) {
			// ID, readableName, numberTaken, limit, price, priceStep
			//officers never enter this tooltip (OFFICERS_PLAN.md D4) - the gold box counts them from
			//officers.listFor instead ("Officers (n)"). ⚠️ MIRROR PAIR with the officer skip in
			//Enhancements::setEnhancementsShip / setEnhancementsFighter (EXP_MOTIV included).
			if (window.officers && window.officers.isOfficerId(entry[0])) continue;
			let line = this.describeTaken(entry);
			if (line !== null) tooltipParts.push(line);
		}
		/* ONE line for the per-system refits, last, after the ship-level ones
		   (WEAPON_ENHANCEMENTS_PLAN.md §6.4). A line per refit would push the `enh` grid
		   panel past the section cluster it is meant to sit beside - a dozen refits is an
		   ordinary purchase. The detail lives in each system's own SystemInfo tooltip, which
		   is where the player is already looking when they care.
		   ⚠️ MIRROR PAIR with the same line in Enhancements::setEnhancementsShip (PHP), so
		   the lobby and the in-game tooltip agree. */
		if (window.systemEnhancements) {
			let sysEnhLine = window.systemEnhancements.summaryLine(ship);
			if (sysEnhLine) tooltipParts.push(sysEnhLine);
		}
		ship.enhancementTooltip = tooltipParts.join("<br>");

		if (ship.flight) {
			this.setEnhancementsFighter(ship);
		} else {
			this.setEnhancementsShip(ship);
		}
	},

	/*One BOUGHT enhancement rendered for a human, or null if this one was not taken.
	  Choice-valued options (index 7 = the list of things that can be picked) store an INDEX in
	  numberTaken rather than a count, so the usual "name (n)" would read "Disguised as (31)" -
	  render the pick instead, which also matches the wording the server writes into the in-game
	  enhancement tooltip, so the lobby and the game agree.*/
	describeTaken: function describeTaken(entry: EnhancementOption) {
		let count = entry[2];
		if (!(count > 0)) return null;

		if (Array.isArray(entry[7])) {
			let choice = entry[7][count];
			if (!choice || typeof choice !== 'object' || !choice[0]) return null; //a plain-number choice has no [0] (legacy read undefined); index 0, or out of range = "None" = nothing taken
			return entry[1] + ": " + choice[1];
		}

		//Extra Tendrils: numberTaken is a CAPACITY in fives, not a number of tendrils, so the
		//generic line would read "(2)" where the player bought a 10-capacity pair. Same wording
		//the server writes into the in-game tooltip (Enhancements::setEnhancementsShip), so the
		//lobby and the game agree.
		if (entry[0] === 'SHAD_TEND') {
			return "Extra Tendrils: " + (count * 5) + " Capacity";
		}

		return entry[1] + (count > 1 ? " (" + count + ")" : ""); //count in plain brackets, no "x"
	},

	/* An enhancement a flight buys CRAFT BY CRAFT: its count is how many craft carry it, so it costs price x count, is never
	   scaled by the flight's size, and never counts more craft than the size bought (confirm.enhRowCost, enhRowMax and
	   clampEnhRowsToSize; gamedata.enhancementLines). The Ramming Prow, fitted from the first craft on
	   (Enhancements::setEnhancementsFighter). */
	CRAFT_COUNTED: ['RAM_PROW'],
	isCraftCounted: function isCraftCounted(enhID: string) {
		return this.CRAFT_COUNTED.indexOf(enhID) !== -1;
	},

	/* A flight's ballistic ordnance (its ammunition rows and missile rows) is bought for every craft but those with a Ramming Prow,
	   whose ballistic weapons cannot be used (user, 2026-11-01) - so it is priced per craft x ordnanceCraft, not x the flight's size.
	   ⚠️ MIRROR PAIR with Enhancements::ordnanceCraft (PHP), which loads only those craft (and BuyingGamePhase, their racks). */
	isOrdnance: function isOrdnance(enhID: string) {
		return /^(AMMO_|MINE_)/.test(String(enhID));
	},
	prowCount: function prowCount(ship: ShipBlueprint) {
		for (let entry of ((ship && ship.enhancementOptions) || [])) {
			if (entry[0] === 'RAM_PROW') return Math.max(0, parseInt(entry[2], 10) || 0);
		}
		return 0;
	},
	ordnanceCraft: function ordnanceCraft(size: number | string, prows: number | string) {
		return Math.max(0, (parseInt(size, 10) || 0) - (parseInt(prows, 10) || 0));
	},

	/* The Ramming Prow is only for "scenarios where ramming is specifically allowed" - offered when the game's Desperate rules
	   cover this team (rules.desperate: -1 both teams, else the team's number - the reading weaponManager's ramming warning uses). */
	ramProwAllowed: function ramProwAllowed(team: number | string | null) {
		let desperate = (window.gamedata && window.gamedata.rules) ? window.gamedata.rules.desperate : undefined;
		if (desperate === undefined || desperate === null) return false;
		desperate = parseInt(desperate, 10);
		return desperate === -1 || desperate === parseInt(team, 10);
	},

	/* ---------------------------------------------------------------- EDF tooltip mirror */

	/* "5 hexes (91 hexes covered)".
	   ⚠️ MIRROR PAIR with EnergyDrainingField::describeEdfRadius (PHP) - same wording, same
	   arithmetic. A centred hex disc of radius r holds 1 + 3r(r+1) hexes. */
	describeEdfRadius: function describeEdfRadius(radius: number | string | undefined) {
		let r = Math.max(0, parseInt(radius, 10) || 0);
		let hexes = 1 + (3 * r * (r + 1));
		return r + ' hex' + (r === 1 ? '' : 'es') + ' (' + hexes + ' hexes covered)';
	},

	/* ⭐ THE reason a refit can look like it did nothing. A system's SystemInfo tooltip renders
	   `system.data` VERBATIM, and data is baked into the STATIC BLUEPRINT at generation time -
	   long before anybody buys anything. In GAME the server re-sends the recomputed data for the
	   enhanced system; here in the lobby there is no round trip, so the two numeric entries are
	   rewritten in place, exactly as systemEnhancements.syncInterceptData does for a weapon.
	   ⚠️ MIRROR PAIR with EnergyDrainingField::setSystemDataWindow (PHP), which owns the KEY
	   NAMES and the formatting. That method deliberately keeps every number out of the "Special"
	   prose so this mirror stays two short lines.
	   ⚠️ The boosted radius is radius + boostRadiusBonus, and after this refit has spent the bonus
	   down it is simply the radius - which is the rule, not a rounding error. */
	syncEdfFieldData: function syncEdfFieldData(system: ShipSystem) {
		if (!system || !system.data) return;
		system.data["Field radius"] = this.describeEdfRadius(system.radius);
		if (system.variable) {
			system.data["Boosted radius"] =
				this.describeEdfRadius((parseInt(system.radius, 10) || 0)
					+ (parseInt(system.boostRadiusBonus, 10) || 0)) + ' (double power)';
		}
	},

	/* ELITE / POOR CREW - the jump delay, ±20% per level. $levels is the SIGNED crew quality:
	   positive Elite (delay shortens), negative Poor (delay lengthens).

	   ⚠⚠ MIRROR PAIR with JumpEngine::applyCrewJumpDelayModifier (PHP), which owns the rule.
	   Three things have to stay identical or the lobby will advertise a recharge the game does not
	   give: the COMPOUNDING per level (0.8 twice is 0.64, not 0.6), the ROUNDING (halves up, which
	   is PHP round() on a positive number and Math.round() here), and the FLOOR at 1.

	   ⚠ The server's $hasJumpRecharge guard - the Star Trek Nacelle, whose 4th constructor
	   argument is an impulse rating rather than a jump delay - has NO client-side twin, because
	   the flag is protected and never rides the blueprint. It does not need one: this only
	   rewrites loadingtime/turnsloaded, which a Nacelle's tooltip does not use as a jump delay,
	   and the authoritative number in game is derived server-side from $delay. */
	applyCrewJumpDelay: function applyCrewJumpDelay(ship: ShipBlueprint, levels: number) {
		levels = parseInt(levels, 10) || 0;
		if (levels === 0) return;
		let factor = (levels > 0) ? 0.8 : 1.2;
		let steps = Math.abs(levels);
		for (let system of getSystemArray(ship)) {
			if (system.name != "jumpEngine") continue;
			let delay = parseInt(system.loadingtime, 10) || 0;
			if (delay <= 0) continue;
			for (let i = 0; i < steps; i++) delay = Math.max(1, Math.round(delay * factor));
			system.loadingtime = delay;
			system.turnsloaded = delay;
		}
	},

	/* JUMP ACCELERATOR - the delay rule, "-33%": x 0.67 with fractions of 0.5 or more rounding up,
	   in whole numbers, floored at 1 (SHIP_ENHANCEMENTS_PLAN.md D13).
	   ⚠️ MIRROR PAIR with JumpEngine::getAcceleratedJumpDelay (PHP) - the same integer expression, so
	   the two ends cannot round differently. */
	acceleratedJumpDelay: function acceleratedJumpDelay(delay: number) {
		return Math.max(1, Math.floor(((parseInt(delay, 10) || 0) * 67 + 50) / 100));
	},

	/* The Jump Accelerator's delay, run by the post-pass AFTER the crew levels (D14), on the drives the
	   JUMP_ACC case fitted. Written to loadingtime/turnsloaded like applyCrewJumpDelay; skipped on a
	   delay of 0 or less, as the server skips it.
	   ⚠️ MIRROR PAIR with JumpEngine::applyJumpAcceleratorDelay (PHP). */
	applyJumpAcceleratorDelay: function applyJumpAcceleratorDelay(ship: ShipBlueprint) {
		for (let system of getSystemArray(ship)) {
			if (system.name != "jumpEngine" || !system.jumpAccelerated) continue;
			let delay = parseInt(system.loadingtime, 10) || 0;
			if (delay <= 0) continue;
			system.loadingtime = this.acceleratedJumpDelay(delay);
			system.turnsloaded = system.loadingtime;
		}
	},

	/* The sentence the server appends to an accelerated drive's tooltip (JumpEngine::setSystemDataWindow).
	   ⚠️ MIRROR PAIR - same words, so the lobby shows what the game will. */
	JUMP_ACC_TEXT: "<br>Jump Accelerator: jump delay reduced by 33%, range +2, power draw doubled, and the reactor loses power equal to the normal draw. On the turn it OPENS a jump point the chance of failure is doubled (max 100%).",

	/* "The strongest system of a kind" (SHIP_ENHANCEMENTS_PLAN.md §4.2 R1): highest `field`,
	   strictly (>), so on a tie the FIRST in construction order keeps it, and a system has to beat
	   `floor` (default -1) to be picked at all. null when nothing qualifies; callers keep their own
	   guard. Ask at the moment of application, never cache the answer - an earlier row can move the
	   field.
	   ⚠️ MIRROR PAIR with Enhancements::strongestSystem (PHP). */
	strongestOf: function strongestOf(systems: ShipSystem[], field: 'output' | 'maxhealth', floor?: number) {
		let best = null;
		let bestValue = (floor === undefined) ? -1 : floor;
		for (let system of systems) {
			if (system[field] > bestValue) {
				bestValue = system[field];
				best = system;
			}
		}
		return best;
	},

	/* Elite and Poor Crew's stat block, written once (§4.2 R2). `step` is +levels for Elite Crew and
	   -levels for Poor Crew; `critMod` is the one asymmetry (Elite -1 per level, Poor +2 per level).
	   ⚠️ MIRROR PAIR with Enhancements::applyCrewStats (PHP) - same lines, same numbers. Before
	   R6/R7 the lobby had drifted on three of them: Elite's critical modifier (-2 per level here,
	   -1 on the server), Poor's reactor (-1 here, -2 on the server) and Poor's thrusters (left
	   alone here, -1 on the server). */
	applyCrewStats: function applyCrewStats(ship: ShipBlueprint, step: number, critMod: number) {
		ship.forwardDefense -= step;
		ship.sideDefense -= step;
		ship.iniativebonus += step * 5;
		ship.critRollMod += critMod;
		ship.toHitBonus += step;

		let scanner = this.strongestOf(window.shipManager.systems.getScannerList(ship), "output");
		if (scanner && scanner.output > 0) scanner.output += step;

		let engine = this.strongestOf(getSystemArray(ship).filter(function (s) { return s.name == "engine"; }), "output");
		if (engine && engine.output > 0) {
			engine.output += step * 2;
			engine.data["Own thrust"] += step * 2;
		}

		//the biggest reactor rather than the strongest - any malus would be on the main reactor as well
		let reactor = this.strongestOf(getSystemArray(ship).filter(function (s) { return s.name == "reactor"; }), "maxhealth", -1000);
		if (reactor) reactor.output += step * 2;

		for (let system of getSystemArray(ship)) {
			if (system.name == "thruster") system.output += step;
		}
	},

	setEnhancementsShip: function setEnhancementsShip(ship: ShipBlueprint) {

		// Ammo magazine is necessary for some options
		let ammoMagazine = null;
		for (let magazine of getSystemArray(ship)) {
			if (magazine.name === 'ammoMagazine') {
				ammoMagazine = magazine;
				break;
			}
		}
		let totalRounds = 0; //Counter to check and update total round used in magazine (where it matters).
		let totalRoundsInt = 0;
		let crewJumpElite = 0; //crew levels for the jump-delay post-pass after the loop (§4.2 R3)
		let crewJumpPoor = 0;
		let jumpAccelerated = false; //a Jump Accelerator was fitted - its delay is the post-pass's too (§2.3.2)

		/* Rows in the GAME's order - enhid ascending, the order a game loads tac_enhancements in -
		   not the blueprint's display order (options first, then ID descending). Two rows that both
		   pick "the strongest" system, with Poor Crew between them, otherwise picked DIFFERENT
		   systems here and in game: Tratharti with Elite x2 + Poor x2 showed engines 2 / 8 in the
		   lobby and 6 / 4 in game. Found by tests/replay/enhancementsDifferential.js (§4.2 R7).
		   A copy, so the buy dialog's rows still render in enhancementOptions order. */
		let rows = ship.enhancementOptions.slice().sort(function (a, b) {
			return a[0] < b[0] ? -1 : (a[0] > b[0] ? 1 : 0);
		});

		/* Advanced Engine Module: its Engine is picked HERE, before any row has moved an output.
		   ⚠️ MIRROR PAIR with the same pick in Enhancements::setEnhancementsShip (PHP) - same engine,
		   same moment (SHIP_ENHANCEMENTS_PLAN.md §2.1.2). */
		let advEngTarget = null;
		for (let entry of rows) {
			if (entry[0] === 'ADV_ENG' && entry[2] > 0) {
				advEngTarget = this.strongestOf(getSystemArray(ship).filter(function (s) { return s.name == "engine"; }), "output");
				break;
			}
		}

		for (let entry of rows) {
			// ID, readableName, numberTaken, limit, price, priceStep
			let enhID = entry[0];
			let enhCount = entry[2];
			let enhDescription = entry[1];
			if (enhCount > 0) {
				//tooltip now built fresh in apply() - the append here ran on every
				//window open (unguarded by the markers) and duplicated lines:
				//if (ship.enhancementTooltip !== "") this.enhancementTooltip += "<br>";
				//ship.enhancementTooltip += enhDescription;
				//if (enhCount > 1) ship.enhancementTooltip += ` (x${enhCount})`;

				switch (enhID) {
					/*case 'DEPLOY': // Delayed
						if(!ship.deployEnh && enhCount > 1){
								ship.notes += "<br>Deploys on Turn " + enhCount + "";
							}
							ship.deployEnh = true;
					break;		
					*/
					/* WALKERS OF SIGMA-957 - Extended Draining Field (WALKERS_OF_SIGMA_PLAN.md
					   Stage 5). ⚠️ MIRROR PAIR with Enhancements::setEnhancementsShip (PHP).

					   TWO fields move and the second one is the rule: the radius goes UP and
					   boostRadiusBonus comes DOWN by the same amount, floored at 0, so a VARIABLE
					   field's double-power radius does not move - "a vessel with a Variable Energy
					   Draining Field may only increase the radius of the normal-power field, and
					   does not change the radius of the double-power field". Once the bonus
					   reaches 0 the normal field has caught the boosted one up and double power
					   buys nothing further, which is exactly what the rule describes. Harmless on
					   a fixed field, whose bonus is never read. */
					/* Advanced Engine Module: the picked engine boosts one Efficiency step cheaper, never
					   below 1. The lobby has no "lost" state - an engine given a pre-battle critical still
					   shows the module here (plan D2, not warned about - rare).
					   ⚠️ MIRROR PAIR with Enhancements::setEnhancementsShip's ADV_ENG case (PHP). */
					case 'ADV_ENG':
						if (!ship.advEngEnh) {
							if (advEngTarget && advEngTarget.boostable) {
								advEngTarget.boostEfficiency = Math.max(1, (parseInt(advEngTarget.boostEfficiency, 10) || 0) - 1);
								if (advEngTarget.data) advEngTarget.data["Efficiency"] = advEngTarget.boostEfficiency;
							}
						}
						ship.advEngEnh = true;
						break;

					case 'EDF_RANGE':
						if (!ship.edfRangeEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "EnergyDrainingField") {
									system.radius = (parseInt(system.radius, 10) || 0) + enhCount;
									system.boostRadiusBonus = Math.max(0,
										(parseInt(system.boostRadiusBonus, 10) || 0) - enhCount);
									//`this` - setEnhancementsShip is only ever reached as
									//this.setEnhancementsShip(ship) from apply(), the same way
									//apply() already calls this.describeTaken().
									this.syncEdfFieldData(system);
								}
							}
						}
						ship.edfRangeEnh = true;
						break;

					case 'ELITE_CREW':
						if (!ship.eliteEnh) {
							this.applyCrewStats(ship, enhCount, -enhCount);
							// Jump delay -20% per level: the post-pass after this loop (§4.2 R3)
							crewJumpElite += enhCount;
						}
						ship.eliteEnh = true;
						break;

					case 'ELT_MRN':
						if (!ship.elMrnEnhShip) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "GrapplingClaw") {
									system.eliteMarines = enhCount;
									system.data["Elite"] = "Yes";
								}
							}
						}
						ship.elMrnEnhShip = true;
						break;

					case 'EXT_MRN':
						if (!ship.exMrnEnhShip) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "GrapplingClaw") {
									system.ammunition += enhCount;
									system.data["Ammunition"] += enhCount;
								}
							}
						}
						ship.exMrnEnhShip = true;
						break;

					case 'GUNSIGHT'://Gunsights: allows Particle Repeaters to split their shots.  
						if (!ship.gunsightEnh) {
							//ship.notes += "<br>Repeater Gunsights";
						}
						ship.gunsightEnh = true;
						break;

					case 'HANG_F'://Hangar Conversion to Fighter slot, no actual need to change anything here.
						if (!ship.hangFEnh) {
							//ship.notes += "<br>Fighter Conversion (" + enhCount + ")";
						}
						ship.hangFEnh = true;
						break;

					case 'HANG_AS'://Hangar Conversion to Assault Shuttle slot, no actual need to change anything here.
						if (!ship.hangASEnh) {
							//ship.notes += "<br>Shuttle Conversion (" + enhCount + ")";
						}
						ship.hangASEnh = true;
						break;

					case 'OFF_TROOP'://Expert Troop Leader (OFFICERS_PLAN.md Stage 27): every Bulkhead +1 box - officers.troopBulkheads
						if (!ship.troopEnh && window.officers) window.officers.troopBulkheads(ship, 1);
						ship.troopEnh = true;
						break;

					case 'HANG_BP'://Default Shuttle slot to Breaching Pod slot
						if (!ship.hangBPEnh) {
							//ship.notes += "<br>Breaching Pod Conversion (" + enhCount + ")";
							/*if(Object.keys(ship.fighters).includes("Breaching Pods")){
								ship.fighters["Breaching Pods"] += 1;
							}else{
								//ship.fighters.push("Breaching Pods");
								ship.fighters["Breaching Pods"]	= 1;							
							}*/
								
						}
						ship.hangBPEnh = true;
						break;

					case 'HANG_MSW'://Default Shuttle unit to Minesweeping Shuttle
						if (!ship.hangMswEnh) {
							//ship.notes += "<br>Minesweeping Shuttle Conversion (" + enhCount + ")";
						}
						ship.hangMswEnh = true;
						break;

					case 'HANG_ORD'://Stage 15: Extra Ordnance Reserve (carrier missile reload pool)
						if (!ship.hangOrdEnh) {
							//ship.notes += "<br>Extra Ordnance Reserve (" + enhCount + " pts)";
						}
						ship.hangOrdEnh = true;
						break;

					case 'MAR_CONT'://Stage 17 ext: Extra Marine Contingents (ship-level marine pool)
						if (!ship.marContEnh) {
							//ship.notes += "<br>Extra Marine Contingents (" + enhCount + ")";
						}
						ship.marContEnh = true;
						break;


					case 'IFF_SYS':
						if (!ship.iffEnh) {
							ship.IFFSystem = true;
							//ship.notes += "<br>IFF System";
						}
						ship.iffEnh = true;
						break;

					case 'IMPR_ENG':
						if (!ship.engEnh) {
							let strongestEng = this.strongestOf(getSystemArray(ship).filter(function (s) { return s.name == "engine"; }), "output");
							if (strongestEng && strongestEng.output > 0) {
								strongestEng.output += enhCount;
								strongestEng.data["Own thrust"] += enhCount;
							}
						}
						ship.engEnh = true;
						break;

					case 'IMPR_PSY':
						if (!ship.psyEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "PsychicField") {
									system.data["Range"] += enhCount;
									system.range += enhCount;
								}
							}
						}
						ship.psyEnh = true;
						break;

					case 'IMPR_REA':
						if (!ship.reaEnh) {
							let strongestReact = this.strongestOf(getSystemArray(ship).filter(function (s) { return s.name == "reactor"; }), "maxhealth");
							if (strongestReact && strongestReact.maxhealth > 0) {
								let addedPower = 0;
								if (ship.Enormous === true) {
									addedPower = 4;
								} else {
									addedPower = ship.shipSizeClass;
								}
								strongestReact.output += enhCount * addedPower;
							}
						}
						ship.reaEnh = true;
						break;

					case 'IMPR_SENS':
						if (!ship.sensEnh) {
							let strongestScan = this.strongestOf(window.shipManager.systems.getScannerList(ship), "output");
							if (strongestScan && strongestScan.output > 0) {
								strongestScan.output += enhCount;
							}
						}
						ship.sensEnh = true;
						break;

					case 'IMPR_SR':
						if (!ship.srEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "SelfRepair") {
									system.output += enhCount;
								}
							}
						}
						ship.srEnh = true;
						break;

					case 'IMPR_THSD':
						if (!ship.thsdEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "ThirdspaceShield") {
									system.output += enhCount;
								}
								if (system.name == "ThirdspaceShieldGenerator") {
									system.output += enhCount;
								}
							}
						}
						ship.thsdEnh = true;
						break;

					case 'IMPR_TS':
						if (!ship.tsEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "ThoughtShield") {
									system.output += enhCount;
								}
								if (system.name == "ThoughtShieldGenerator") {
									system.output += enhCount;
								}
							}
						}
						ship.tsEnh = true;
						break;

					case 'IPSH_EETH':
						if (!ship.eethEnh) {
							ship.iniativebonus -= enhCount * 5;
							ship.turndelaycost += 0.1;
							for (let system of getSystemArray(ship)) {
								if (system.name == "reactor") {
									system.output = Math.round(system.output * 1.25);
									system.critRollMod += 4;
								} else if (system.name == "engine") {
									system.output += 2;
									system.data["Own thrust"] += 1;
									system.critRollMod += 4;
								}
							}
							//ship.notes += "<br>Eethan Refit";
						}
						ship.eethEnh = true;
						break;

					case 'IPSH_ESSAN':
						if (!ship.essanEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "scanner") {
									system.output -= 1;
									system.maxhealth -= 2;
								} else if (system.name == "engine") {
									system.output += 1;
									system.data["Own thrust"] += 1;
									system.maxhealth += 2;
								} else if (system.name == "structure") {
									if ((system.armour as number) < 5) (system.armour as number) += 1; // a ship system's armour is a number (flight craft: an array)
								}
							}
							//ship.notes += "<br>Essan Refit";
						}
						ship.essanEnh = true;
						break;

					/* Jump Accelerator (SHIP_ENHANCEMENTS_PLAN.md §2.3): range +2, power draw doubled, the
					   reactor -2P (-P on a fixed-power reactor, whose doubled draw already charges the extra
					   P - §2.3.3), and the drive's tooltip rows. The jump delay is the
					   post-pass's, after the crew levels (D14). A legacy drive's range is 0 (markLegacy), which
					   is how one is told apart here - its server flag never reaches a blueprint.
					   ⚠️ MIRROR PAIR with Enhancements::setEnhancementsShip's JUMP_ACC case and
					   JumpEngine::applyJumpAccelerator / setSystemDataWindow (PHP). */
					case 'JUMP_ACC':
						if (!ship.jumpAccEnh && !(ship.factionAge >= 3)) {
							let reactor = getSystemArray(ship).find(function (s) { return s.name == "reactor"; });
							for (let system of getSystemArray(ship)) {
								if (system.name != "jumpEngine" || !((system.range as number) > 0)) continue; // TYPE-ODDITY: jump engines carry a range
								let oldRange = parseInt(system.range, 10) || 0;
								let draw = parseInt(system.powerReq, 10) || 0;
								system.jumpAccelerated = true; //the flag the server's payload carries
								system.range = oldRange + 2;
								system.powerReq = draw * 2;
								if (reactor) reactor.output -= reactor.fixedPower ? draw : 2 * draw;
								if (system.data) {
									system.data["Range"] = system.range;
									system.data["Power Used"] = system.powerReq > 0 ? system.powerReq : 'None';
									if (typeof system.data["Special"] === 'string') {
										system.data["Special"] = system.data["Special"]
											.replace("within " + oldRange + " hexes", "within " + system.range + " hexes")
											+ this.JUMP_ACC_TEXT;
									}
								}
								jumpAccelerated = true;
							}
						}
						ship.jumpAccEnh = true;
						break;

					case 'MARK_FERV':
						if (!ship.fervEnh) {
							ship.toHitBonus += enhCount; //ts-client-fixes: as the server (Enhancements.php MARK_FERV), +1 per level, ship-level
							ship.iniativebonus += enhCount * 10;
							ship.forwardDefense += enhCount * 2;
							ship.sideDefense += enhCount * 2;
							ship.fervEnh = true;
							//ship.notes += "<br>Markab Fervor";
						}
						break;

					case 'MINE_ACC':
						if (!ship.mineAccEnh) {
							/*for (let system of ship.systems) { //in Lobby weapon's firecontrol defaults to normal, not mine's accuracy as it will in game.
								if(system.weapon){
									if(system.fireControl[0] !== null) system.fireControl[0] += 1;
									if(system.fireControl[1] !== null) system.fireControl[1] += 1;
									if(system.fireControl[2] !== null) system.fireControl[2] += 1;
								}																	
							}*/
							//ship.notes += "<br>Improved Accuracy";
						}
						ship.mineAccEnh = true;
						break;

					case 'MINE_ARM':
						if (!ship.mineArmEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name === "structure") {
									(system.armour as number) += enhCount; // structure: a number (the array form is fighters')
								}
							}
							//ship.notes += "<br>Improved Armour";
						}
						ship.mineArmEnh = true;
						break;

					case 'MINE_DMG':
						if (!ship.mineDmgEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name === "ProximityMine" || system.name === "CaptorMine") {
									system.minDamage = nullAsZero(system.minDamage) + enhCount; // null added as 0
									system.maxDamage = nullAsZero(system.maxDamage) + enhCount;
									if (system.data && system.data["Damage"] !== undefined) {
										if (system.minDamage === system.maxDamage) {
											system.data["Damage"] = system.maxDamage;
										} else {
											system.data["Damage"] = system.minDamage + "-" + system.maxDamage;
										}
									}
								}
							}
							//ship.notes += "<br>Improved Damage";
						}
						ship.mineDmgEnh = true;
						break;

					case 'MINE_RANG':
						if (!ship.mineRangEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name === "CaptorMine") {
									system.range += enhCount;
									if (system.data && system.data["Range"] !== undefined) {
										system.data["Range"] = system.range;
									}
								} else if (system.name === "MineControllerDEW") {
									system.rangeSetting += enhCount;
									if (system.data && system.data["Max Range"] !== undefined && system.data["Max Range"] !== "?") {
										system.data["Max Range"] = system.rangeSetting;
									}
								}
							}
							//ship.notes += "<br>Improved Range";
						}
						ship.mineRangEnh = true;
						break;

					case 'MINE_SIGN':
						if (!ship.mineSignEnh) {
							ship.signature += enhCount;
							if (ship.mineType == 'DEW') ship.detectedSignature += enhCount;
						}
						ship.mineSignEnh = true;
						break;

					case 'POOR_CREW':
						if (!ship.poorEnh) {
							this.applyCrewStats(ship, -enhCount, enhCount * 2);
							// Jump delay +20% per level: the post-pass after this loop (§4.2 R3)
							crewJumpPoor += enhCount;

							// Hangar launch/dock rate halved per level. A hangar's output is the
							// shared launch+land budget per turn; its CAPACITY in boxes is
							// untouched, so the carrier still holds a full complement. ceil() and
							// the <= 1 guard match Enhancements::halveHangarRate - a catapult has
							// no output budget at all and must not be handed one.
							for (let system of getSystemArray(ship)) {
								if (system.name != "hangar") continue;
								for (let lvl = 0; lvl < enhCount; lvl++) {
									let out = parseInt(system.output, 10) || 0;
									if (out <= 1) break;
									system.output = Math.ceil(out / 2);
								}
							}
							//ship.notes += "<br>Poor Crew (" + enhCount + ")";
						}
						ship.poorEnh = true;
						break;

					case 'SHAD_DIFF':
						if (!ship.diffEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name == "EnergyDiffuser") {
									system.output += enhCount;
								}
							}
						}
						ship.diffEnh = true;
						break;

					case 'SHAD_FTRL':
						if (!ship.ftrlEnh) {
							// Stage S: integrated-fighter (ShadowHangar) ships BUY their
							// fighters here — structure is only lost dynamically when a
							// fighter is destroyed (Fighter Bomb), NOT on selection.
							// Mirrors the server gate (Enhancements::shipHasShadowHangar):
							// only LEGACY plain-Hangar Shadow ships statically shave structure.
							let hasShadowHangar = getSystemArray(ship).some(
								(s) => s && s.name == "hangar" && s.isShadowHangar
							);
							if (hasShadowHangar) {
								//ship.notes += "<br>" + enhCount + " integrated fighter(s)";
							} else {
								let struct = window.shipManager.systems.getStructureSystem(ship, 0);
								if (struct) {
									struct.maxhealth -= enhCount;
									//ship.notes += "<br>" + enhCount + " fighter(s) spawned";
								}
							}
						}
						ship.ftrlEnh = true;
						break;

					case 'SPARK_CURT':
						if (!ship.sparkEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name === "SparkField") {
									system.output = system.baseOutput as number; // TYPE-ODDITY: set on the systems this branch handles
									system.data["Spark Curtain"] = "Yes";
								}
							}
							//ship.notes += "<br>Spark Curtain";
						}
						ship.sparkEnh = true;
						break;

					case 'SLUGGISH':
						if (!ship.slugEnh) {
							ship.iniativebonus -= enhCount * 5;
							//ship.notes += "<br>Sluggish (" + enhCount + ")";
						}
						ship.slugEnh = true;
						break;

					case 'VOR_AMETHS': // Vorlon Amethyst Skin (for ship)
						if (!ship.amethsEnh) {
							let AActrl = null;
							for (let system of getSystemArray(ship)) {
								if (system.name === 'adaptiveArmorController') {
									AActrl = system;
									break;
								}
							}

							if (AActrl) {
								AActrl.AAtotal += enhCount;
								AActrl.output = AActrl.AAtotal as number; // TYPE-ODDITY: marine controllers carry AAtotal
								AActrl.data["Adaptive Armor"] = 0 + "/" + AActrl.AAtotal;
								AActrl.data[" - per weapon type"] = Math.floor((AActrl.AAtotal as number) / 2);
								AActrl.data[" - preassigned"] = 0 + "/" + Math.floor((AActrl.AAtotal as number) / 2);
							}
							//ship.notes += "<br>Amethyst skin";
						}
						ship.amethsEnh = true;
						break;

					case 'VOR_AZURS': // Vorlon Azure Skin (for ship) - +1 Shield rating
						if (!ship.azursEnh) {
							for (let system of getSystemArray(ship)) {
								if (system.name === "eMShield") {
									system.output += enhCount;
								}
							}
							//ship.notes += "<br>Azure skin";
						}
						ship.azursEnh = true;
						break;

					case 'VOR_CRIMS': // Vorlon Crimson Skin (for ship) - Power Capacitor gains +2 storage points and +1 recharge point
						if (!ship.crimsEnh) {
							let capacitor = null;
							for (let system of getSystemArray(ship)) {
								if (system.name === 'powerCapacitor') {
									capacitor = system;
									break;
								}
							}

							if (capacitor) {
								capacitor.output += enhCount;
								capacitor.data["Power stored/max"] = (capacitor.powerMax as number) + (2 * enhCount); // TYPE-ODDITY: capacitors carry powerMax
							}
							//ship.notes += "<br>Crimson skin";
						}
						ship.crimsEnh = true;
						break;

					case 'VULN_CRIT': // Vulnerable to Criticals: +1 Crit roll mod
						if (!ship.vulnEnh) {
							ship.critRollMod += enhCount;
							//ship.notes += "<br>Vulnerable to Criticals (" + enhCount + ")";
						}
						ship.vulnEnh = true;
						break;
					// Add more cases as necessary

				}//end of non-ammo enhancements list

				//If there's a magazine, let's check if any missiles were bought!
				if (ammoMagazine != null) {

					switch (enhID) {

						case 'AMMO_B': //Basic Missile - Shouldn't ever be purchasable an an enhancement, but here we are.					
							if (!ship.ammoBEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Basic Missile: ")) {
									special = special.replace(/(- Basic Missile: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Missile: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.ammoBEnh = true;
							break;

						case 'AMMO_L': //Long Range Missile
							if (!ship.ammoLEnh) {
								ammoMagazine.data["Special"] += "<br>- Long Range Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoLEnh = true;
							break;

						case 'AMMO_H': //Heavy Missile
							if (!ship.ammoHEnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHEnh = true;
							break;

						case 'AMMO_F': //Flash Missile
							if (!ship.ammoFEnh) {
								ammoMagazine.data["Special"] += "<br>- Flash Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoFEnh = true;
							break;

						case 'AMMO_A': //Antifighter Missile
							if (!ship.ammoAEnh) {
								ammoMagazine.data["Special"] += "<br>- Antifighter Missile: " + enhCount;
								totalRounds += enhCount;
								totalRoundsInt += enhCount;
							}
							ship.ammoAEnh = true;
							break;

						case 'AMMO_P': //Piercing Missile
							if (!ship.ammoPEnh) {
								ammoMagazine.data["Special"] += "<br>- Piercing Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoPEnh = true;
							break;

						case 'AMMO_D': //Light Missile						
							if (!ship.ammoDEnh) {
								ammoMagazine.data["Special"] += "<br>- Light Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoDEnh = true;
							break;

						case 'AMMO_I': //Interceptor Missile 						
							if (!ship.ammoIEnh) {
								ammoMagazine.data["Special"] += "<br>- Interceptor Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoIEnh = true;
							break;

						case 'AMMO_C': //Chaff Missile						
							if (!ship.ammoCEnh) {
								ammoMagazine.data["Special"] += "<br>- Chaff Missile: " + enhCount;
								totalRounds += enhCount;
								totalRoundsInt += enhCount;
							}
							ship.ammoCEnh = true;
							break;

						case 'AMMO_J': //Jammer Missile						
							if (!ship.ammoJEnh) {
								ammoMagazine.data["Special"] += "<br>- Jammer Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoJEnh = true;
							break;

						case 'AMMO_K': //Starburst Missile						
							if (!ship.ammoKEnh) {
								ammoMagazine.data["Special"] += "<br>- Starburst Missile: " + enhCount;
								totalRounds += enhCount * 2; //Each missile takes up 2 slots
							}
							ship.ammoKEnh = true;
							break;

						case 'AMMO_M': //Multiwarhead Missile						
							if (!ship.ammoMEnh) {
								ammoMagazine.data["Special"] += "<br>- Multiwarhead Missile: " + enhCount;
								totalRounds += enhCount * 2; //Each missile takes up 2 slots
							}
							ship.ammoMEnh = true;
							break;

						case 'AMMO_KK': //Kinetic Missile						
							if (!ship.ammoKKEnh) {
								ammoMagazine.data["Special"] += "<br>- Kinetic Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoKKEnh = true;
							break;

						case 'AMMO_S': //Stealth Missile						
							if (!ship.ammoSEnh) {
								ammoMagazine.data["Special"] += "<br>- Stealth Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoSEnh = true;
							break;

						case 'AMMO_HM': //Homing Missile
							if (!ship.ammoHMEnh) {
								ammoMagazine.data["Special"] += "<br>- Homing Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHMEnh = true;
							break;

						case 'AMMO_X': //HARM Missile						
							if (!ship.ammoXEnh) {
								ammoMagazine.data["Special"] += "<br>- HARM Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoXEnh = true;
							break;

						case 'AMMO_Z': //Antimine Missile						
							if (!ship.ammoZEnh) {
								ammoMagazine.data["Special"] += "<br>- Antimine Missile: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoZEnh = true;
							break;

						case 'MINE_BLB': //Ballistic Launcher Basic Mine						
							if (!ship.ammoBLBEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Basic Mine: ")) {
									special = special.replace(/(- Basic Mine: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Mine: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.ammoBLBEnh = true;
							break;

						case 'MINE_BLH': //Ballistic Launcher Heavy Mine						
							if (!ship.ammoBLHEnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Mine: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoBLHEnh = true;
							break;

						case 'MINE_BLW': //Ballistic Launcher Wide-Range Mine						
							if (!ship.ammoBLWEnh) {
								ammoMagazine.data["Special"] += "<br>- Wide-range Mine: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoBLWEnh = true;
							break;

						case 'MINE_MLB': //Abbai Mine Launcher Basic Mine													
							if (!ship.ammoMLBEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Basic Mine: ")) {
									special = special.replace(/(- Basic Mine: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Mine: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.ammoMLBEnh = true;
							break;

						case 'MINE_MLW': //Abbai Mine Launcher Wide-Ranged Mine						
							if (!ship.ammoMLWEnh) {
								ammoMagazine.data["Special"] += "<br>- Wide-range Mine: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoMLWEnh = true;
							break;

						case 'MINE_AML': //Chouka Mine Launcher Vedas-A Mine -- GTS													
							if (!ship.ammoAMLEnh) {
								//ts-client-fixes: the server's own name (AmmoVedasA), not "Basic Mine" - the three Vedas mines overwrote one line
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Vedas-A: ")) {
									special = special.replace(/(- Vedas-A: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Vedas-A: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.ammoAMLEnh = true;
							break;

						case 'MINE_BML': //Chouka Mine Launcher Vedas-B Mine -- GTS													
							if (!ship.ammoBMLEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Vedas-B: ")) {
									special = special.replace(/(- Vedas-B: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Vedas-B: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.ammoBMLEnh = true;
							break;

						case 'MINE_CML': //Chouka Mine Launcher Vedas-C Mine -- GTS													
							if (!ship.ammoCMLEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Vedas-C: ")) {
									special = special.replace(/(- Vedas-C: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Vedas-C: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.ammoCMLEnh = true;
							break;

						//AMMO TYPES FOR DIRECT FIRE WEAPONS					
						case 'SHELL_HBSC': //Standard Ammo for Heavy Railgun						
							if (!ship.shellHBEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Basic Heavy Shell: ")) {
									special = special.replace(/(- Basic Heavy Shell: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Heavy Shell: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.shellHBEnh = true;
							break;

						case 'SHELL_MBSC': //Standard Ammo for Medium Railgun						
							if (!ship.shellMBEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Basic Medium Shell: ")) {
									special = special.replace(/(- Basic Medium Shell: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Medium Shell: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.shellMBEnh = true;
							break;

						case 'SHELL_LBSC': //Standard Ammo for Light Railgun						
							if (!ship.shellLBEnh) {
								//May need a different method as Basic entry already exists in Special data.
								let special = ammoMagazine.data["Special"];
								if (special.includes("- Basic Light Shell: ")) {
									special = special.replace(/(- Basic Light Shell: )\d+/, `$1${enhCount}`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Light Shell: " + enhCount;
								}
								totalRounds += enhCount;
							}
							ship.shellLBEnh = true;
							break;

						case 'SHELL_HFLH': //Flash Ammo for Heavy Railgun						
							if (!ship.ammoHFEnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Flash Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHFEnh = true;
							break;

						case 'SHELL_MFLH': //Flash Ammo for Medium Railgun						
							if (!ship.ammoMFEnh) {
								ammoMagazine.data["Special"] += "<br>- Medium Flash Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoMFEnh = true;
							break;

						case 'SHELL_LFLH': //Flash Ammo for Light Railgun						
							if (!ship.ammoLFEnh) {
								ammoMagazine.data["Special"] += "<br>- Light Flash Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoLFEnh = true;
							break;

						case 'SHELL_HSCT': //Scatter Ammo for Heavy Railgun						
							if (!ship.ammoHSEnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Scatter Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHSEnh = true;
							break;

						case 'SHELL_MSCT': //Scatter Ammo for Medium Railgun						
							if (!ship.ammoMSEnh) {
								ammoMagazine.data["Special"] += "<br>- Medium Scatter Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoMSEnh = true;
							break;

						case 'SHELL_LSCT': //Scatter Ammo for Light Railgun						
							if (!ship.ammoLSEnh) {
								ammoMagazine.data["Special"] += "<br>- Light Scatter Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoLSEnh = true;
							break;

						case 'SHELL_HHVY': //Heavy Ammo for Heavy Railgun						
							if (!ship.ammoHHEnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Heavy Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHHEnh = true;
							break;

						case 'SHELL_MHVY': //Heavy Ammo for Medium Railgun						
							if (!ship.ammoMHEnh) {
								ammoMagazine.data["Special"] += "<br>- Medium Heavy Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoMHEnh = true;
							break;

						case 'SHELL_LHVY': //Heavy Ammo for Light Railgun						
							if (!ship.ammoLHEnh) {
								ammoMagazine.data["Special"] += "<br>- Light Heavy Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoLHEnh = true;
							break;

						case 'SHELL_HLR': //Long Range Ammo for Heavy Railgun						
							if (!ship.ammoHLREnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Long Range Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHLREnh = true;
							break;

						case 'SHELL_MLR': //Long Range Ammo for Medium Railgun						
							if (!ship.ammoMLREnh) {
								ammoMagazine.data["Special"] += "<br>- Medium Long Range Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoMLREnh = true;
							break;

						case 'SHELL_HULR': //Ultra Long Range Ammo for Heavy Railgun						
							if (!ship.ammoHULREnh) {
								ammoMagazine.data["Special"] += "<br>- Heavy Ultra Long Range Shell: " + enhCount;
								totalRounds += enhCount;
							}
							ship.ammoHULREnh = true;
							break;
					}//endof ammo listings.

				}//endof if(ammoMagazine) check.		


			}//end of enhCount > 0 check

		}//end of loop through enhancements.

		/* THE JUMP-DELAY POST-PASS (§4.2 R3): Elite levels, then Poor levels, then the Jump
		   Accelerator (D14), after every row, in the one written-down order. Every rule that scales
		   the jump delay rounds it, so the order changes the answer. ⚠️ MIRROR PAIR with the post-pass
		   at the end of Enhancements::setEnhancementsShip (PHP). */
		this.applyCrewJumpDelay(ship, crewJumpElite);
		this.applyCrewJumpDelay(ship, -crewJumpPoor);
		if (jumpAccelerated) this.applyJumpAcceleratorDelay(ship);

		// Insert update to Total Rounds here.
		if (ammoMagazine != null) {
			let specialText = ammoMagazine.data["Special"];
			if (specialText.includes("Total rounds: ")) { // There will be a number immediately after this text e.g. Total rounds: 180/220        
				// Extract both the numbers before and after the oblique (`/`)
				let match = specialText.match(/Total rounds: (\d+)\/(\d+)/);
				if (match) {
					let extractedValueBefore = parseInt(match[1], 10); // Number before `/`
					let extractedValueAfter = parseInt(match[2], 10); // Number after `/`

					// Update the number before the `/` (e.g., add new ammo)
					let excess = (extractedValueBefore + totalRounds) - extractedValueAfter;
					if (excess > 0) {
						extractedValueBefore = extractedValueAfter;
						let remainingExcess = excess;

						// Try to deduct from Interceptor first if applicable
						if (totalRoundsInt > 0 && ammoMagazine.ammoCountArray && ammoMagazine.ammoCountArray['Interceptor']) {
							let startingInt = ammoMagazine.ammoCountArray['Interceptor'];
							let intSize = ammoMagazine.ammoSizeArray && ammoMagazine.ammoSizeArray['Interceptor'] ? ammoMagazine.ammoSizeArray['Interceptor'] : 1;

							let currentIntMatch = specialText.match(/- Interceptor Missile: (\d+)/);
							if (currentIntMatch) {
								let currentInt = parseInt(currentIntMatch[1], 10);
								let minInt = Math.floor(startingInt / 4); //Deduct from this pool until 25% remain.
								let availableDeduct = currentInt - minInt;

								if (availableDeduct > 0) {
									let maxIntDeductFromEnh = Math.ceil(totalRoundsInt / intSize);
									let deductCount = Math.min(Math.min(Math.ceil(remainingExcess / intSize), availableDeduct), maxIntDeductFromEnh);
									currentInt -= deductCount;
									remainingExcess -= deductCount * intSize;
									specialText = specialText.replace(/- Interceptor Missile: \d+/, "- Interceptor Missile: " + currentInt);
								}
							}
						}

						// Deduct from basic ammo
						if (remainingExcess > 0) {
							let basicMatch = specialText.match(/- ([^:]+): (\d+)(?: \(size: (\d+)\))?/);
							if (basicMatch) {
								let basicName = basicMatch[1];
								// Ensure we don't accidentally match Interceptor as "Basic" if it's the only one left
								if (basicName !== "Interceptor Missile") {
									let basicCount = parseInt(basicMatch[2], 10);
									let basicSize = basicMatch[3] ? parseInt(basicMatch[3], 10) : 1;
									let deductCount = Math.ceil(remainingExcess / basicSize);
									let actualDeduct = Math.min(basicCount, deductCount);
									let newBasicCount = basicCount - actualDeduct;

									remainingExcess -= actualDeduct * basicSize;
									specialText = specialText.replace(new RegExp("- " + basicName + ": \\d+"), "- " + basicName + ": " + newBasicCount);
								}
							}
						}

						// Deduct any remainder from Interceptor (if basic ran out)
						if (remainingExcess > 0) {
							let currentIntMatch = specialText.match(/- Interceptor Missile: (\d+)/);
							if (currentIntMatch) {
								let currentInt = parseInt(currentIntMatch[1], 10);
								if (currentInt > 0) {
									let intSize = 1; // User confirmed intSize is 1
									let deductCount = Math.ceil(remainingExcess / intSize);
									let actualDeduct = Math.min(currentInt, deductCount);
									let newIntCount = currentInt - actualDeduct;

									remainingExcess -= actualDeduct * intSize;
									specialText = specialText.replace(/- Interceptor Missile: \d+/, "- Interceptor Missile: " + newIntCount);
								}
							}
						}
					} else {
						extractedValueBefore += totalRounds;
					}

					// Replace the old value with the new total
					specialText = specialText.replace(/(Total rounds: )\d+/, `$1${extractedValueBefore}`);
					ammoMagazine.data["Special"] = specialText;
					ammoMagazine.output = extractedValueBefore;
				}
			}
		}
	},

	setEnhancementsFighter: function setEnhancementsFighter(flight: ShipBlueprint) {

		let totalRounds = 0; //Initialise

		for (let entry of flight.enhancementOptions) {
			// ID, readableName, numberTaken, limit, price, priceStep
			let enhID = entry[0];
			let enhCount = entry[2];
			let enhDescription = entry[1];

			if (enhCount > 0) {

				//tooltip now built fresh in apply() (see setEnhancementsShip):
				//if (flight.enhancementTooltip !== "") this.enhancementTooltip += "<br>";
				//flight.enhancementTooltip += enhDescription;
				//if (enhCount > 1) flight.enhancementTooltip += ` (x${enhCount})`;

				switch (enhID) {
					/*
					case 'DEPLOY': // Expert Motivator
						if(!flight.deployEnh && enhCount > 1){
							flight.notes += "<br>Deploys on Turn " + enhCount + "";
						}
						flight.deployEnh = true;
					break;
					*/
					case 'ELT_MAR': // Elite marines, mark every Marines system as Elite.
						if (!flight.elMarEnhFlight) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "Marines") {
										sys.data["Elite"] = "Yes";
									}
								});
							});
						}
						flight.elMarEnhFlight = true;
						break;

					case 'ELITE_SW': // Elite Pilot (SW)
						if (!flight.swEnh) {
							flight.pivotcost = 1;
							flight.offensivebonus += enhCount;
							flight.iniativebonus += enhCount * 5;
							flight.forwardDefense -= enhCount;
							flight.sideDefense -= enhCount;
							flight.notes += "<br>Elite Pilot";
						}
						flight.swEnh = true;
						break;

					//EXP_MOTIV (Expert Motivator) is an officer since OFFICERS_PLAN.md Stage 4: listed by
					//officers.listFor (the Officers line, the insignia on the first craft), not here

					case 'EXT_AMMO': // Extra ammo
						if (!flight.exAmmoEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "PairedGatlingGun" ||
										sys.name == "LtGatlingGun" ||
										sys.name == "MatterGun" ||
										sys.name == "SlugCannon" ||
										sys.name == "GatlingGunFtr" ||
										sys.name == "NexusAutogun" ||
										sys.name == "NexusMinigunFtr" ||
										sys.name == "NexusShatterGunFtr" ||
										sys.name == "NexusLightDefenseGun") {
										sys.data["Ammunition"] += enhCount;
									}
								});
							});
						}
						flight.exAmmoEnh = true;
						break;

					case 'EXT_HAMMO': // Extra heavy ammo
						if (!flight.exHAmmoEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "NexusAutocannonFtr" ||
										sys.name == "NexusLightGasGunFtr") {
										sys.data["Ammunition"] += enhCount;
									}
								});
							});
						}
						flight.exHAmmoEnh = true;
						break;

					case 'EXT_MAR': // Extra marines
						if (!flight.exMarEnhFlight) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "Marines") {
										sys.data["Ammunition"] += enhCount;
									}
								});
							});
						}
						flight.exMarEnhFlight = true;
						break;

					case 'FTR_FERV': // Markab Religious Fervor
						if (!flight.fervEnhFlight) {
							flight.offensivebonus += enhCount;
							flight.iniativebonus += enhCount * 10;
							flight.forwardDefense += enhCount * 2;
							flight.sideDefense += enhCount * 2;
							flight.critRollMod -= enhCount * 3;
							flight.notes += "<br>Markab Fervor";
						}
						flight.fervEnhFlight = true;
						break;

					case 'IMPR_OB': // Improved Targeting Computer
						if (!flight.obEnh) {
							flight.offensivebonus += enhCount;
							flight.notes += "<br>Improved Targeting Computer";
						}
						flight.obEnh = true;
						break;

					case 'IMPR_THR': // Improved Thrust
						if (!flight.thrEnh) {
							flight.freethrust += enhCount;
						}
						flight.thrEnh = true;
						break;

					case 'NAVIGATOR': // Navigator
						if (!flight.navEnh) {
							flight.notes += "<br>Navigator";
						}
						flight.navEnh = true;
						break;

					case 'POOR_TRAIN': // Poor Training
						if (!flight.poorTrEnh) {
							flight.critRollMod += enhCount * 2;
							flight.offensivebonus -= enhCount;
							flight.freethrust -= enhCount;
							flight.iniativebonus -= enhCount * 5;
							flight.forwardDefense += enhCount;
							flight.sideDefense += enhCount;
							flight.notes += "<br>Poor Training";
						}
						flight.poorTrEnh = true;
						break;

					case 'SHAD_CTRL': // Shadow fighter deployed without carrier control
						if (!flight.shadCtrlEnh) {
							flight.offensivebonus -= enhCount * 2;
							flight.iniativebonus -= enhCount * 3 * 5;
							flight.notes += "<br>Uncontrolled";
						}
						flight.shadCtrlEnh = true;
						break;

					case 'VOR_AZURF': // Vorlon Azure Skin Coloring
						if (!flight.azurfEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "FtrShield") {
										sys.data["Basic Strength"] += enhCount;
									}
								});
							});
							flight.notes += "<br>Azure Skin Coloring";
						}
						flight.azurfEnh = true;
						break;

					//consumable ammunition - add to ALL missile magazines on flight!
					case 'AMMO_FB': //Basic Fighter Missile
						if (!flight.fbEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "ammoMagazine") {
										let special = sys.data["Special"];
										if (special.includes("- Basic Missile: ")) {
											special = special.replace(/(- Basic Missile: )\d+/, `$1${enhCount}`);
											sys.data["Special"] = special;
										} else {
											sys.data["Special"] += "<br>- Basic Missile: " + enhCount;
										}
									}
								});
							});
							totalRounds += enhCount; //once: each magazine gets these rounds (was summed over every magazine, then added to each)
						}
						flight.fbEnh = true;
						break;

					case 'AMMO_FH': //Heavy Fighter Missile
						if (!flight.fhEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "ammoMagazine") {
										sys.data["Special"] += "<br>- Heavy Missile: " + enhCount;
									}
								});
							});
							totalRounds += enhCount; //once: each magazine gets these rounds (was summed over every magazine, then added to each)
						}
						flight.fhEnh = true;
						break;

					case 'AMMO_FL': //Long Range Fighter Missile
						if (!flight.flEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "ammoMagazine") {
										sys.data["Special"] += "<br>- Long Range Missile: " + enhCount;
									}
								});
							});
							totalRounds += enhCount; //once: each magazine gets these rounds (was summed over every magazine, then added to each)
						}
						flight.flEnh = true;
						break;

					case 'AMMO_FY': //Dogfight Fighter Missile
						if (!flight.fyEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "ammoMagazine") {
										let special = sys.data["Special"];
										if (special.includes("- Dogfight Missile: ")) { //For some fighter Dogfight are the default
											special = special.replace(/(- Dogfight Missile: )\d+/, `$1${enhCount}`);
											sys.data["Special"] = special;
										} else {
											sys.data["Special"] += "<br>- Dogfight Missile: " + enhCount;
										}
									}
								});
							});
							totalRounds += enhCount; //once: each magazine gets these rounds (was summed over every magazine, then added to each)
						}
						flight.fyEnh = true;
						break;

					case 'AMMO_FD': //Dropout Fighter Missile
						if (!flight.fdEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "ammoMagazine") {
										sys.data["Special"] += "<br>- Dropout Missile: " + enhCount;
									}
								});
							});
							totalRounds += enhCount; //once: each magazine gets these rounds (was summed over every magazine, then added to each)
						}
						flight.fdEnh = true;
						break;

					case 'AMMO_DUM': //Dummy Fighter Missile
						if (!flight.fdumEnh) {
							getFighters(flight).forEach((ftr) => {
								getSystemArray(ftr).forEach((sys: ShipSystem) => {
									if (sys.name == "ammoMagazine") {
										sys.data["Special"] += "<br>- Dummy Missile: " + enhCount;
									}
								});
							});
							totalRounds += enhCount; //once: each magazine gets these rounds (was summed over every magazine, then added to each)
						}
						flight.fdumEnh = true;
						break;

				}//end of swtich function
			}
		}//end of loop through fighter enhancement options.

		// Insert update to Total Rounds here.
		getFighters(flight).forEach((ftr) => {
			getSystemArray(ftr).forEach((sys: ShipSystem) => {
				if (sys.name == "ammoMagazine") {
					let specialText = sys.data["Special"];
					if (specialText.includes("Total rounds: ")) { // There will be a number immediately after this text e.g. Total rounds: 180/220        
						// Extract both the numbers before and after the oblique (`/`)
						let match = specialText.match(/Total rounds: (\d+)\/(\d+)/);
						if (match) {
							let extractedValueBefore = parseInt(match[1], 10); // Number before `/`
							let extractedValueAfter = parseInt(match[2], 10); // Number after `/`

							// Update the number before the `/` (e.g., add new ammo)
							let excess = (extractedValueBefore + totalRounds) - extractedValueAfter;
							if (excess > 0) {
								extractedValueBefore = extractedValueAfter;
								// Deduct from basic ammo
								let basicMatch = specialText.match(/- ([^:]+): (\d+)(?: \(size: (\d+)\))?/);
								if (basicMatch) {
									let basicName = basicMatch[1];
									let basicCount = parseInt(basicMatch[2], 10);
									let basicSize = basicMatch[3] ? parseInt(basicMatch[3], 10) : 1;
									let deductCount = Math.ceil(excess / basicSize);
									let newBasicCount = Math.max(0, basicCount - deductCount);
									specialText = specialText.replace(new RegExp("- " + basicName + ": \\d+"), "- " + basicName + ": " + newBasicCount);
								}
							} else {
								extractedValueBefore += totalRounds;
							}

							// Replace the old value with the new total
							specialText = specialText.replace(/(Total rounds: )\d+/, `$1${extractedValueBefore}`);
							sys.data["Special"] = specialText;
							sys.output = extractedValueBefore;
						}
					}
				}
			});
		});

	},//end of setEnhancementsFighter()	


	resetEnhancementMarkersShip: function resetEnhancementMarkersShip(ship: ShipBlueprint) {

		//let apply() run again (systems/stats are being reset to blueprint values)
		ship.enhancementsApplied = false;
		ship.enhancementTooltip = "";

		for (let entry of ship.enhancementOptions) {
			let enhID = entry[0];
			//We're just finding the relevant enh and reseting update marker, as during Edit process all systems stats will be reset to defaults.
			switch (enhID) {
				case 'ADV_ENG':
					ship.advEngEnh = false;
					break;
				case 'EDF_RANGE':
					ship.edfRangeEnh = false;
					break;

				case 'ELITE_CREW':
					ship.eliteEnh = false;
					break;

				case 'ELT_MRN':
					ship.elMrnEnhShip = false;
					break;

				case 'EXT_MRN':
					ship.exMrnEnhShip = false;
					break;

				case 'GUNSIGHT'://ts-client-fixes: was never reset, so it was not re-applied after an edit
					ship.gunsightEnh = false;
					break;

				case 'HANG_F'://Hangar Conversion to Fighter slot, no actual need to change anything here.
					ship.hangFEnh = false;
					break;

				case 'HANG_AS'://Hangar Conversion to Assault Shuttle slot, no actual need to change anything here.
					ship.hangASEnh = false;
					break;

				case 'HANG_BP'://Default Shuttle slot to Breaching Pod slot
					ship.hangBPEnh = false;
					break;

				case 'OFF_TROOP'://Expert Troop Leader (Stage 27): systems were reset to the blueprint's boxes
					ship.troopEnh = false;
					break;

				case 'HANG_MSW'://Default Shuttle unit to Minesweeping Shuttle
					ship.hangMswEnh = false;
					break;

				case 'HANG_ORD'://Stage 15: Extra Ordnance Reserve (carrier missile reload pool)
					ship.hangOrdEnh = false;
					break;

				case 'MAR_CONT'://Stage 17 ext: Extra Marine Contingents (ship-level marine pool)
					ship.marContEnh = false;
					break;

				case 'IFF_SYS':
					ship.iffEnh = false;
					break;

				case 'IMPR_ENG':
					ship.engEnh = false;
					break;

				case 'IMPR_PSY':
					ship.psyEnh = false;
					break;

				case 'IMPR_REA':
					ship.reaEnh = false;
					break;

				case 'IMPR_SENS':
					ship.sensEnh = false;
					break;

				case 'IMPR_SR':
					ship.srEnh = false;
					break;

				case 'IMPR_THSD':
					ship.thsdEnh = false;
					break;

				case 'IMPR_TS':
					ship.tsEnh = false;
					break;

				case 'IPSH_EETH':
					ship.eethEnh = false;
					break;

				case 'IPSH_ESSAN':
					ship.essanEnh = false;
					break;

				case 'JUMP_ACC':
					ship.jumpAccEnh = false;
					break;

				case 'MARK_FERV':
					ship.fervEnh = false;
					break;

				//ts-client-fixes: the mine enhancements were never reset, so an edit (systems and signature
				//back to the blueprint's) lost them
				case 'MINE_ACC':
					ship.mineAccEnh = false;
					break;

				case 'MINE_ARM':
					ship.mineArmEnh = false;
					break;

				case 'MINE_DMG':
					ship.mineDmgEnh = false;
					break;

				case 'MINE_RANG':
					ship.mineRangEnh = false;
					break;

				case 'MINE_SIGN':
					ship.mineSignEnh = false;
					break;

				case 'POOR_CREW':
					ship.poorEnh = false;
					break;

				case 'SHAD_DIFF':
					ship.diffEnh = false;
					break;

				case 'SHAD_FTRL':
					ship.ftrlEnh = false;
					break;

				case 'SPARK_CURT':
					ship.sparkEnh = false;
					break;

				case 'SLUGGISH':
					ship.slugEnh = false;
					break;

				case 'VOR_AMETHS': // Vorlon Amethyst Skin (for ship)
					ship.amethsEnh = false;
					break;

				case 'VOR_AZURS': // Vorlon Azure Skin (for ship) - +1 Shield rating
					ship.azursEnh = false;
					break;

				case 'VOR_CRIMS': // Vorlon Crimson Skin (for ship) - Power Capacitor gains +2 storage points and +1 recharge point
					ship.crimsEnh = false;
					break;

				case 'VULN_CRIT': // Vulnerable to Criticals: +1 Crit roll mod
					ship.vulnEnh = false;
					break;
				// Add more cases as necessary				
			}

			// Ammo magazine is necessary for some options
			let ammoMagazine = null;
			for (let magazine of getSystemArray(ship)) {
				if (magazine.name === 'ammoMagazine') {
					ammoMagazine = magazine;
					break;
				}
			}
			//If there's a magazine, let's check if any missiles were bought!
			if (ammoMagazine != null) {

				switch (enhID) {

					case 'AMMO_B': //Basic Missile - Shouldn't ever be purchasable an an enhancement, but here we are.					
						ship.ammoBEnh = false;
						break;

					case 'AMMO_L': //Long Range Missile
						ship.ammoLEnh = false;
						break;

					case 'AMMO_H': //Heavy Missile
						ship.ammoHEnh = false;
						break;

					case 'AMMO_F': //Flash Missile
						ship.ammoFEnh = false;
						break;

					case 'AMMO_A': //Antifighter Missile
						ship.ammoAEnh = false;
						break;

					case 'AMMO_P': //Piercing Missile
						ship.ammoPEnh = false;
						break;

					case 'AMMO_D': //Light Missile						
						ship.ammoDEnh = false;
						break;

					case 'AMMO_I': //Interceptor Missile 						
						ship.ammoIEnh = false;
						break;

					case 'AMMO_C': //Chaff Missile						
						ship.ammoCEnh = false;
						break;

					case 'AMMO_J': //Jammer Missile						
						ship.ammoJEnh = false;
						break;

					case 'AMMO_K': //Starburst Missile						
						ship.ammoKEnh = false;
						break;

					case 'AMMO_M': //Multiwarhead Missile						
						ship.ammoMEnh = false;
						break;

					case 'AMMO_KK': //Kinetic Missile						
						ship.ammoKKEnh = false;
						break;

					case 'AMMO_S': //Stealth Missile						
						ship.ammoSEnh = false;
						break;

					case 'AMMO_HM': //Homing Missile
						ship.ammoHMEnh = false;
						break;

					case 'AMMO_X': //HARM Missile						
						ship.ammoXEnh = false;
						break;

					case 'AMMO_Z': //Antimine Missile (ts-client-fixes: was never reset)
						ship.ammoZEnh = false;
						break;

					case 'MINE_BLB': //Ballistic Launcher Basic Mine										
						ship.ammoBLBEnh = false;
						break;

					case 'MINE_BLH': //Ballistic Launcher Heavy Mine						
						ship.ammoBLHEnh = false;
						break;

					case 'MINE_BLW': //Ballistic Launcher Wide-Range Mine						
						ship.ammoBLWEnh = false;
						break;

					case 'MINE_MLB': //Abbai Mine Launcher Basic Mine													
						ship.ammoMLBEnh = false;
						break;

					case 'MINE_MLW': //Abbai Mine Launcher Wide-Ranged Mine						
						ship.ammoMLWEnh = false;
						break;

					//ts-client-fixes: the Chouka mines were never reset
					case 'MINE_AML': //Chouka Mine Launcher Vedas-A Mine -- GTS
						ship.ammoAMLEnh = false;
						break;

					case 'MINE_BML': //Chouka Mine Launcher Vedas-B Mine -- GTS
						ship.ammoBMLEnh = false;
						break;

					case 'MINE_CML': //Chouka Mine Launcher Vedas-C Mine -- GTS
						ship.ammoCMLEnh = false;
						break;

					//AMMO TYPES FOR DIRECT FIRE WEAPONS					
					case 'SHELL_HBSC': //Standard Ammo for Heavy Railgun						
						ship.shellHBEnh = false;
						break;

					case 'SHELL_MBSC': //Standard Ammo for Medium Railgun						
						ship.shellMBEnh = false;
						break;

					case 'SHELL_LBSC': //Standard Ammo for Light Railgun						
						ship.shellLBEnh = false;
						break;

					case 'SHELL_HFLH': //Flash Ammo for Heavy Railgun						
						ship.ammoHFEnh = false;
						break;

					case 'SHELL_MFLH': //Flash Ammo for Medium Railgun						
						ship.ammoMFEnh = false;
						break;

					case 'SHELL_LFLH': //Flash Ammo for Light Railgun						
						ship.ammoLFEnh = false;
						break;

					case 'SHELL_HSCT': //Scatter Ammo for Heavy Railgun						
						ship.ammoHSEnh = false;
						break;

					case 'SHELL_MSCT': //Scatter Ammo for Medium Railgun						
						ship.ammoMSEnh = false;
						break;

					case 'SHELL_LSCT': //Scatter Ammo for Light Railgun						
						ship.ammoLSEnh = false;
						break;

					case 'SHELL_HHVY': //Heavy Ammo for Heavy Railgun						
						ship.ammoHHEnh = false;
						break;

					case 'SHELL_MHVY': //Heavy Ammo for Medium Railgun						
						ship.ammoMHEnh = false;
						break;

					case 'SHELL_LHVY': //Heavy Ammo for Light Railgun						
						ship.ammoLHEnh = false;
						break;

					case 'SHELL_HLR': //Long Range Ammo for Heavy Railgun						
						ship.ammoHLREnh = false;
						break;

					case 'SHELL_MLR': //Long Range Ammo for Medium Railgun						
						ship.ammoMLREnh = false;
						break;

					case 'SHELL_HULR': //Ultra Long Range Ammo for Heavy Railgun						
						ship.ammoHULREnh = false;
						break;
				}//endof ammo listings.

			}//endof if(ammoMagazine) check.	

		}
	},

	resetEnhancementMarkersFighter: function resetEnhancementMarkersFighter(flight: ShipBlueprint) {

		//let apply() run again (systems/stats are being reset to blueprint values)
		flight.enhancementsApplied = false;
		flight.enhancementTooltip = "";

		for (let entry of flight.enhancementOptions) {
			// ID, readableName, numberTaken, limit, price, priceStep
			let enhID = entry[0];

			switch (enhID) {
				/*
				case 'DEPLOY': // Expert Motivator
					if(!flight.deployEnh && enhCount > 1){
						flight.notes += "<br>Deploys on Turn " + enhCount + "";
					}
					flight.deployEnh = true;
				break;
				*/
				case 'ELT_MAR': // Elite marines, mark every Marines system as Elite.
					flight.elMarEnhFlight = false;
					break;

				case 'ELITE_SW': // Elite Pilot (SW)
					flight.swEnh = false;
					break;

				case 'EXT_AMMO': // Extra ammo
					flight.exAmmoEnh = false;
					break;

				case 'EXT_HAMMO': // Extra heavy ammo
					flight.exHAmmoEnh = false;
					break;

				case 'EXT_MAR': // Extra marines	
					flight.exMarEnhFlight = false;
					break;

				case 'FTR_FERV': // Markab Religious Fervor
					flight.fervEnhFlight = false;
					break;

				case 'IMPR_OB': // Improved Targeting Computer
					flight.obEnh = false;
					break;

				case 'IMPR_THR': // Improved Thrust
					flight.thrEnh = false;
					break;

				case 'NAVIGATOR': // Navigator
					flight.navEnh = false;
					break;

				case 'POOR_TRAIN': // Poor Training
					flight.poorTrEnh = false;
					break;

				case 'SHAD_CTRL': // Shadow fighter deployed without carrier control
					flight.shadCtrlEnh = false;
					break;

				case 'VOR_AZURF': // Vorlon Azure Skin Coloring
					flight.azurfEnh = false;
					break;

				//consumable ammunition - add to ALL missile magazines on flight!
				case 'AMMO_FB': //Basic Fighter Missile
					flight.fbEnh = false;
					break;

				case 'AMMO_FH': //Heavy Fighter Missile
					flight.fhEnh = false;
					break;

				case 'AMMO_FL': //Long Range Fighter Missile
					flight.flEnh = false;
					break;

				case 'AMMO_FY': //Dogfight Fighter Missile
					flight.fyEnh = false;
					break;

				case 'AMMO_FD': //Dropout Fighter Missile
					flight.fdEnh = false;
					break;

				case 'AMMO_DUM': //Dummy Fighter Missile (ts-client-fixes: was never reset)
					flight.fdumEnh = false;
					break;

			}//end of swtich function
		}

	}
};
}
