// Port of client/officers.js (published as window.officers on game.php and gamelobby.php).
//
// One object literal, as in the legacy file, same keys and order; createOfficers() builds a fresh one per load.
// Collaborators are read from window at call time.

/* OFFICERS (OFFICERS_PLAN.md, repo root) - the client half: the labels and one-line effects, the post
   a lobby officer would take, and the ONE list every insignia, tooltip line and ship-level listing
   reads (§7, "two tracks drift").

   WHERE THE LIST COMES FROM:
     - in GAME, and for anything the server built: ship.officers, sent by Officers::addForJson to the
       owner's team only (and to everybody once the game is over). An enemy's ship simply has none, so
       nothing on this side ever compares userids - the isRevealedToCurrentViewer pattern.
     - in the LOBBY, before the server has seen the fleet: derived from the bought officer rows, the way
       Officers::pickPosts derives it. Only the buyer's own browser holds those counts; server payloads
       never carry enhancementOptions, and a static blueprint's rows are all 0.
   Out of action is decided SERVER-SIDE from the full damage history and the kill notes (§4.4); the
   client only reads out/how. The one exception is the lobby's pre-battle damage preview: a post the
   player destroys there leaves its officer disabled from the start (§4.9), as the server will rule. */

import { legacyBareGlobal } from './legacyCompat';
import type { Ship, ShipBlueprint } from './model/ship';
import type { Fighter, ShipSystem, Weapon } from './model/shipSystem';
import { countOf, entriesNewestFirst, firstOf, itemAt, items, valueAt } from './model/accessors';
import type { DamageEntry, FireOrder } from './types/entries';
import type { AnalystScanText, OfficerAbilityItem, OfficerDef, OfficerEntry, OfficerStats, ShipLevelRow } from './types/officers';
import type { EnhancementMenuRow, EnhancementOption, RemovedEnhancement, SystemEnhancementRow } from './types/enhancements';

/** The War Leader icon's state (UI/shipMovement.ts keys its labels by it). */
export type WarLeaderState = 'off' | 'picking' | 'wrath' | 'glory' | 'wrathDone' | 'gloryDone';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** placedEntries: a placed officer's bought row and the system it names (null filtered out before the sort). */
interface HostedRow { row: SystemEnhancementRow; system: ShipSystem }
/** fleetConflicts: one ruled officer of one faction across the slot's units. */
/** sideChoices: one side an Expert Targeter may serve. */
interface SideChoice { id: string; name: string; current: boolean }
interface RedlineClip { turn: number; src: string; url: string | null } // the redline clip picked for a turn, and its blob URL once fetched
/** officers.picking: the armed "Move Officer" pick (startPick); `dests` only in Fleet Selection. */
interface OfficerPick { ship: Ship; id: string; from: number; dests?: number[] }
/** armourCandidates: a bought Hardened Armour row (index into ship.systemEnhancements), its price and system id. */
interface ArmourCandidate { index: number; price: number; id: number }
/** ballisticFreeRounds / quartermasterFreeRounds: rounds made free and points saved, by row id, and the total. */
interface FreeRounds { free: Record<string, number>; saved: Record<string, number>; discount: number }
/** one level of an ammunition row, at that level's price */
interface PricedRound { id: string; price: number }
/** quartermasterRefit's per-system candidates: a refit row (index into ship.systemEnhancements) and its system. */
interface QmCandidate { index: number; points: number; id: number; location: number }
/** quartermasterRefit: his free refit - `free` row index -> points spared (empty for a ship-level refit), `location` Hardened Armour's side. */
interface QmRefit { option: string; free: Record<number, number>; placed: number; location: number | null; points: number }
/** a system data window's value as the *Line / *Special helpers read it (adjustDataDisplay hands them the Damage, Range... lines) */
type DataValue = string | number;
interface FleetRuleCount { faction: string; id: string; rule: { max?: number; notWith?: string[] }; ship: Ship; names: string[] }

export function createOfficers() {
return {

	ID_PREFIX: 'OFF_',

	/* ⚠️ MIRROR of Officers::$registry (PHP): ids, labels, posts, `needs`, `flight`, `perMissile`, `multi`, `mixesWith` and the placed
	   officers' `placed`, `sameAs` and `anyDamage`, in the SAME order - the order every list here is shown in. `summary` is the effect line the System
	   Info tooltip prints (D12). `stats` is what the officer adds to ship fields while he serves
	   (Officers::apply), which the lobby adds at READ time (displayStat); `adjust` names a method that
	   rewrites a field the same way when the change is not an addition (the Navigator's costs); his other
	   effects have their own previews below (reactorBonus, displayFireControl) or none the lobby can show
	   (the Scanner's saved EW).
	   Fighter officers (Stage 4) carry `flight: true`: priced for a standard flight and scaled by the
	   size bought (flightCost; user ruling 2026-10-15).
	   ⭐ FACTION RULES have no mirror here, on purpose: Officers::$factionRules (PHP) decides which offers
	   a hull's static blueprint carries and at what price, and a lobby row exists only for an offer - so
	   a faction's availability and prices are edited in that one table (README.md has the how-to). */
	REGISTRY: [
		{ id: 'OFF_HELM', label: 'Expert Helmsman', post: 'cnc', stats: { iniativebonus: 5 },
			summary: '+5 initiative, wins ties, -1 on meteor chart' },
		{ id: 'OFF_SCAN', label: 'Expert Scanner', post: 'scanner',
			summary: 'May save 1 more EW point to spend in Firing Phase' },
		{ id: 'OFF_TECH', label: 'Expert Technician', post: 'reactor',
			summary: '+2 power, +1 from one deactivated system, +1/3 of each destroyed system\'s power; -2 on reactor criticals' },
		{ id: 'OFF_GENE', label: 'Expert Geneticist', post: 'cnc', stats: { forwardDefense: 2, sideDefense: 2, toHitBonus: -1 },
			summary: '-1 to hit with own weapons, +2 to be hit, enemies may ram this ship' },
		{ id: 'OFF_MWE', label: 'Matter Weapons Expert', post: 'cnc', needs: 'matterWeapon', movable: true,
			summary: '+1 fire control and +1 damage for Matter weapons' },
		{ id: 'OFF_ENG', label: 'Expert Engineer', post: 'engine',
			summary: 'Repairs 1 critical per turn (a C&C critical on a d20 of 16+)' },
		{ id: 'OFF_SCAV', label: 'Expert Scavenger', post: 'engine',
			summary: 'Repairs 1 critical or 4 boxes per turn; once per game blocks up to 6 damage that would destroy a crticial system' },
		{ id: 'OFF_NAV', label: 'Expert Navigator', post: 'cnc', adjust: 'navigatorStat',
			summary: 'Turn cost one level lower, pivot and roll cost -1, accel/decel cost -25%' },
		{ id: 'OFF_JUMP', label: 'Expert Jump Officer', post: 'jump',
			summary: 'Open Jump points +1 range and maintain +1 turn; jump failure chance -20%; incoming jump points scatter less' },
		/* Stage 11: no stat moves - his flat bonus and the boost are the server's at damage time; the owner's tooltip
		   shows both (adjustDataDisplay, laserBoostText), and the boost buttons come with the payload (boostable). */
		{ id: 'OFF_LASR', label: 'Expert Laser Technician', post: 'reactor', needs: 'laserWeapon',
			summary: 'Lasers +1 damage (Blast Lasers +2, Spinal Lasers +3). Power may be put into any laser in Initial Orders: +1 damage per point' },
		/* Stage 12: his damage and range-damage rules are the server's at damage time (the owner's Damage line shows the
		   +1/+2 - plasmaDamageLine); a battery's extra point is charged at the commit (batteryCapacityBonus); a web's
		   range arrives in the payload. */
		{ id: 'OFF_PLAS', label: 'Expert Plasma Scientist', post: 'engine', needs: 'plasmaWeapon',
			summary: 'Plasma weapons +1 damage and ignore 2 hexes of range damage penalty; Plasma Batteries have +1 power and -3 on crits; Plasma Webs +1 range' },
		/* Stage 13: the initiative is previewed (stats); his -2 on the C&C's criticals and the boarding shift are the server's
		   alone (no client shows a critical modifier or a delivery or mission roll). */
		{ id: 'OFF_SECU', label: 'Expert Security Officer', post: 'cnc', stats: { iniativebonus: 5 },
			summary: '+5 initiative, -2 on C&C criticals; enemy boarding rolls against this ship 2 worse' },
		/* Stage 14: the initiative is previewed (stats); his +1 per hit raises the owner's Damage lines (religiousDamageLine);
		   his crew's frenzy once he is lost moves fields the server publishes, and a scanner's output, which it always sends.
		   `movable`: to any primary non-weapon system - the server's `targets` say which. */
		{ id: 'OFF_RELI', label: 'Expert Religious Leader', post: 'cnc', movable: true, stats: { iniativebonus: 10 },
			summary: '+10 initiative, +1 damage on every hit; once he is lost: +20 initiative, +1 sensors, +5% to be hit' },
		/* Stage 16: the reactor's extra power is previewed in the lobby (reactorBonus - in game the server raised `output`); his +1 per
		   EM hit raises the owner's Damage lines (surgeDamageLine); his hardening and the Spark Field relief are the server's alone. */
		{ id: 'OFF_SURG', label: 'Expert Surge Officer', post: 'maggrav',
			summary: 'EM weapons +1 damage; Extra power from Reactor; EM criticals -3, Shutdowns resisted on 1-2; Spark Fields deal 1 less damage to this ship' },
		/* Stage 17: no stat moves - his bonuses are the server's at damage time. The owner's Damage line shows a fixed-damage ion
		   weapon's +1, the Rad Cannon's 12 and this turn's thrust boost (ionDamageLine); his +1 per die, like Elite Crew's and a
		   Gunner's, is in the summary only. The boost buttons come with the payload (boostable, priced in thrust). */
		{ id: 'OFF_ION', label: 'Expert Ion Technician', post: 'engine', needs: 'ionWeapon',
			summary: 'Ion weapons have increased damage; Rad Cannons stronger; Boost ion weapons with thrust' },
		/* Stage 20: in the ELINT array. Its +1 output is previewed in the lobby (sensorBonus - in game the server raised `output`); the
		   -2 on sensor criticals is the server's alone. His longer ranges and his blanket against ballistics are read in game off the
		   numbers the server publishes to every viewer (elintRange, ballisticBlanket); the array's tooltip shows both (elintSpecial). */
		{ id: 'OFF_ELINT', label: 'Expert ELINT Officer', post: 'elint',
			summary: '+1 sensors, -2 on sensor criticals; ELINT ranges +25%; Blanket Protection gives +1 DEW per 3 points against ballistic weapons' },
		/* Stage 23: no stat moves. His initiative roll and his extra damage die are the server's; his Firing-phase turn is
		   movement.js's (canAnticipate - the turn arrows in the Firing phase). */
		{ id: 'OFF_ANTI', label: 'Expert Anticipator', post: 'cnc',
			summary: 'Initiative rolled twice, best kept; one turn in the Firing Phase; damage rolls of 2+ dice roll one extra die and drop the lowest' },
		/* Stage 25: Centauri capital ships and larger (`needs`; the faction is the offers'). No stat moves in the lobby: his free expert and
		   free Hardened Armour are PRICES (freeExpertId - the buy dialog and the fleet list; freeArmourRows - systemEnhancements.totalCost),
		   his armed shuttle is the server's hangars', and his speech is a toggle on his own ship's Firing-phase tooltip (canSpeak, declarationCnc). */
		{ id: 'OFF_POL', label: 'Expert Political Officer', post: 'cnc', needs: 'capital',
			summary: 'An armed shuttle, one free Officer, and 5 free Armour upgrades; once per battle make a speech in Firing Phase for +30 initiative next turn' },
		/* Stage 26: Hyach only (the offers' - his post, the Hyach Computer, is Hyach-only too). His +1 BFCP is previewed in the lobby (computerBonus -
			in game the server raised `output`); the point he lets the player hold to the Firing phase is the Computer's own menu (HyachComputer
			.firingMode); his armour point and signature masking are the server's; his Specialist reuse comes in his payload (`reuse` -
			specialistReusable). */
		{ id: 'OFF_SOFT', label: 'Expert Software Engineer', post: 'computer',
			summary: '+1 BFCP, which may be held back to the Firing Phase; the Computer ignores 1 damage on hit; Increased stealth detection range; use a software Specialist a second time' },
		/* Stage 27: Gaim only (the offers'), in the largest Hangar. His boarding shift is the server's. The pods he aids - as many of his player's
		   pods, in fleet order, as his ship's Pod Allowance - are named in their Marines' "Elite" line to his team (marinesEliteLine, through
		   troopAidedCraft). The Bulkheads' extra box is previewed in the lobby (troopBulkheads, from lobbyEnhancements - in game the server
		   sends the boxes). */
		{ id: 'OFF_TROOP', label: 'Expert Troop Leader', post: 'hangar',
			summary: '-2 to enemy boarding rolls, +2 to defenders; +1 to fleet Marine rolls; every Bulkhead +1 box' },
		/* Stage 28: Drazi only (the offers'), in the C&C. The lobby previews his +10 initiative (stats - in game the server applied and published it,
		   and gives it to the flights his ship launches) and his +1 fire control on every weapon (displayFireControl - in game the server raised it).
		   The +2 at a unit his charge holds against and his precision strike are the hit-chance preview's (chargeHitBonus, precisionStrike); his +1
		   per die and both critical modifiers are the server's. The Charge is movement.js's (its icon - canCharge - and the reticle on the unit
		   charged, getChargeMarked), his Supreme Anticipation a toggle on his own ship's Firing-phase tooltip (canAnticipateSupreme, declarationCnc). */
		{ id: 'OFF_WARR', label: 'Expert Warrior', post: 'cnc', stats: { iniativebonus: 10, critRollMod: -1 },
			summary: '+1 fire control and damage on all weapons; +10 initiative; -1 on crit rolls, +1 on crits caused. Once per battle / turn: Charge, Precision strike, Supreme Anticipation' },
		/* Stage 29: in the C&C, on hulls with counted ballistic ammunition (`needs`; the offers' too). No stat moves. His +5 distance range is the
		   hit-chance preview's and the Range line's (distanceRangeBonus - in game the number the server publishes to every viewer); his magazine
		   slots and free missiles are the buy dialog's and the fleet list's (getMaxAmmoFit, ballisticFreeRounds - off the static blueprint's
		   ballisticPicks / ballisticSlots), and the server's at the commit, which also gives each counted weapon its extra round. */
		{ id: 'OFF_BALL', label: 'Expert Ballistic Officer', post: 'cnc', needs: 'countedBallistic',
			summary: '+5 distance range for missiles; +1 round per launcher; free missile per launcher' },
		/* Stage 30: in the C&C, on every hull with one (10% Hurr, 20% elsewhere - the offers'). The lobby previews his -30 initiative (stats - in
		   game the server applied and published it, and keeps it once he is lost). His free refit and free missiles are PRICES (quartermasterRefit
		   - systemEnhancements.totalCost, the buy dialog and the fleet list; quartermasterFreeRounds - off the static blueprint's
		   quartermasterPicks); the server rolls what is left at the commit. His turn delay is movement.js's (getQuartermasterTurnDelay, off the
		   published turnDelayPenalty); the patch, the C&C's +2 and the Improved Reactor's tripled breach are the server's. `stock`: everything he
		   brings stays when he is lost (user ruling 2026-10-24), so a patch used after it still shows. */
		{ id: 'OFF_QM', label: 'Expert Quartermaster', post: 'cnc', stats: { iniativebonus: -30 }, stock: true,
			summary: 'One free refit; Free missiles; first crit ignored. -30 initiative, +10% turn delay, +2 C&C criticals' },
		/* Stage 31: in the Engine, on hulls with a gravitic drive or a gravitic weapon (`needs`; the offers decide the setting and the price). The
		   lobby previews the Engine's and the largest aft thruster's +1 (gravitonThrustBonus - in game the server raised both outputs, and keeps
		   them once he is lost); his +1 on Raking gravitic hits raises the owner's Damage lines (gravitonDamageLine); the pulse count is the server's.
		   The rotation is movement.js's (its Gravitic Rotate icon - canGravRotate; the server rolls the die, client/moveLock.js locks the moves), and its -3 the
		   hit-chance preview's ("Gravitic Rotation"). */
		{ id: 'OFF_GRAV', label: 'Expert Graviton Controller', post: 'engine', needs: 'gravitics',
			summary: 'Gravitic beams +1 damage; Graviton Pulsars count pulses 5% better; Engine and largest aft thruster +1. Once per battle rotate to a random facing' },
		/* Stage 33: in the C&C, movable to any system or Structure block (OFF_EVANP); Corillani CPN and OSF only (the offers'). `fleet`: priced
		   off the FLEET, by the lobby alone (repriceFleet - the static offer is 0). His morale reaches every unit of his player's fleet, so it has
		   no `stats`: the lobby previews +10 initiative and +1 fire control on every unit (moraleBonus, in displayStat and fireControlRaise); in
		   game the server applied and published both, the -10 / -1 once he is lost too - his initiative in the BASE, as every initiative officer's
		   (the tie-breaks compare it). */
		{ id: 'OFF_EVAN', label: 'Expert Evangelist', post: 'cnc', fleet: true, movable: true,
			summary: 'Every unit of the fleet +10 initiative and +5% to hit; if killed, -10 initiative and -5% to hit instead' },
		/* Stage 34: in the C&C, on every hull with one. `fleet`: priced off the FLEET and his ship, by the lobby alone (warLeaderPrice, through
		   repriceFleet - the static offer is 0). His +5 reaches every ship of his player's fleet, so it has no `stats`: the lobby previews it in
		   the Initiative value (leadershipBonus, in displayStat); in game the server applied and published it. His four abilities: Taunt and
		   Anticipate from his own ship's Initial Orders tooltip (the War Leader button - canWarLeaderOrder, client/UI/warLeaderPicker.js), Wrath and Center of Glory from the War
		   Leader icon in the Firing phase (warLeaderState); their hit chances are warLeaderShotBonus, the anticipation's EW hold savedEwBonus. */
		{ id: 'OFF_WLEAD', label: 'Expert War Leader', post: 'cnc', fleet: true,
			summary: 'Every ship of the fleet +5 initiative. Special abilities that can be used once per battle' },
		/* Stage 35: in the Sensors (the strongest Scanner - the Expert Scanner's post); a Llort capital ship or any ELINT hull, never a base (the
		   offers'; `needs` for the lobby's own post pick). No `stats`: he orders one scan a turn from an enemy unit's Initial Orders tooltip (the
		   Analyse button - canAnalyse, client/UI/analystPicker.js), and what it shows his team is the server's (the payload's masks). */
		{ id: 'OFF_ANLY', label: 'Expert Analyst', post: 'scanner', needs: 'analyst',
			summary: 'One scan per turn of an enemy unit he holds OEW on, within 30 hexes: its weapons, officers, hangars, ammo or cargo' },
		/* Stage 37: in the C&C, on every hull with one (the Dilgar at half price - the offers'). No `stats`: his four once-per-battle feats are picked
		   from his own ship's tooltip (the Lucky Captain button - canLucky, client/UI/luckyPicker.js) - EW Last, Disengage and Best Initiative in
		   Initial Orders; Re-roll Volley, Sure Shot, Dodge and Lucky Escape armed in the Firing phase - and played by the server (the payload's
		   `armed` and `disengage`); the EW hold is savedEwBonus. */
		{ id: 'OFF_LUCK', label: 'Lucky Captain', post: 'cnc',
			summary: 'Once per battle each, one per turn: re-roll a volley; alter one die (Sure Shot, Dodge, Lucky Escape or Best Initiative); set EW last; disengage' },
		/* PLACED officers (Stage 8): posted in the weapon the player buys him on, from that system's own menu
		   (a per-system row - systemEnhancements.js), so they have no `post`. `sameAs`: the ship-level officer he
		   IS at another post (one or the other); `anyDamage`: disabled by any damage to his weapon.
		   Stage 10: `movable` - may be moved to another post in Initial Orders (the Matter Weapons Expert between
		   the C&C and his Matter weapons, as one man); `abilities` - the Gunner's once-per-battle three;
		   `reload` - his weapon reloads a turn faster. */
		{ id: 'OFF_GUN', label: 'Expert Gunner', placed: true, movable: true, abilities: true,
			summary: '+1 fire control and +1 damage per die. Once per battle each:  +1 turn towards reload, Piercing shot (or ignore Piercing penalty), +15% called shot' },
		{ id: 'OFF_MWEW', label: 'Matter Weapons Expert', placed: true, sameAs: 'OFF_MWE', anyDamage: true, movable: true, reload: true,
			summary: '+1 fire control and +1 damage for this Matter weapon, which reloads a turn faster;' },
		/* Stage 15: the Expert Religious Leader away from his C&C - in any other primary non-weapon system (the server's
		   offers say which). The same officer as OFF_RELI (sameAs), with the same effects. */
		{ id: 'OFF_RELIP', label: 'Expert Religious Leader', placed: true, sameAs: 'OFF_RELI', movable: true, stats: { iniativebonus: 10 },
			summary: '+10 initiative, +1 damage on every hit; once he is lost: +20 initiative, +1 sensors, +5% to be hit' },
		/* Stage 19: the Expert Targeter, in a STRUCTURE block (ShipSection's bar carries his insignia, his tooltip and, in Initial
		   Orders, his menu). His +4 is the hit-chance preview's (targeterShotBonus), over the weapons the server says he covers
		   (`covers`). On a hull with one block (a Medium ship) he covers one side of its hit chart: OFF_TARG the first (Front, or
		   Left), OFF_TARG2 the second (sameAs) - `side` - and `switchTo` is the side selector's other id (a move to his own post). */
		{ id: 'OFF_TARG', label: 'Expert Targeter', placed: true, movable: true, side: 1, switchTo: 'OFF_TARG2',
			summary: '+20% on called shots (the called shot penalty still applies)' },
		{ id: 'OFF_TARG2', label: 'Expert Targeter', placed: true, sameAs: 'OFF_TARG', movable: true, side: 2, switchTo: 'OFF_TARG',
			summary: '+20% on called shots (the called shot penalty still applies)' },
		/* Stage 22: the Expert Turret Officer, in a turret-mounted weapon, aiding every weapon on that turret (turretKey: its linked firing
		   group, or the gun alone). One to a turret (`perTurret`). His +1 fire control is previewed in the lobby (displayFireControl - in game
		   the server raised it); his -1 on criticals, the -2 on the jam roll (the Turret Mount line says it - turretMountLine) and the shelter
		   are the server's. */
		{ id: 'OFF_TURR', label: 'Expert Turret Officer', placed: true, movable: true, perTurret: true,
			summary: 'Turret weapons: +1 fire control, -1 on criticals, -2 on the jam roll; if turret does not fire, can only be hit by called shots' },
		/* Stage 33: the Expert Evangelist away from his C&C - any system or Structure block (the server's offers say which). The same officer as
		   OFF_EVAN (sameAs), with the same morale and the same fleet price. */
		{ id: 'OFF_EVANP', label: 'Expert Evangelist', placed: true, sameAs: 'OFF_EVAN', fleet: true, movable: true,
			summary: 'Every unit of the fleet +10 initiative and +5% to hit; once he is lost, -10 initiative and -5% to hit instead' },
		{ id: 'OFF_DOG', label: 'Expert Dogfighter', post: 'craft', flight: true, stats: { iniativebonus: 5 },
			summary: '+5 initiative, wins ties' },
		{ id: 'OFF_MSL', label: 'Expert Missileer', post: 'craft', flight: true, perMissile: 1, needs: 'missiles',
			summary: '+5 offensive bonus for missiles' },
		/* No `stats`: his -1 OB is only on a turn the flight Evades (user request 2026-10-20) - the server's once the row is
		   sent, pendingEvadeOb's until then. */
		{ id: 'OFF_EVAD', label: 'Expert Evader', post: 'craft', flight: true,
			summary: 'Evade in the Firing phase: that turn -5 offensive bonus, -1 damage to hits on this flight' },
		{ id: 'EXP_MOTIV', label: 'Expert Motivator', post: 'craft', flight: true, stats: { critRollMod: -2 },
			summary: '-2 on dropout rolls' },
		{ id: 'OFF_COOR', label: 'Expert Coordinator', post: 'craft', flight: true,
			summary: 'Halves combat pivot costs and gives no to-hit penalty, unless flight turns a full 180 degrees' },
		/* Stage 18: bought as a COUNT (`multi`) - one in each of the flight's first crafts, every one adding his OB (stats, per
		   entry) and a free jinking level beyond the limit (freeJinks, read by movement.js). His Spark Field relief is the
		   server's alone. The count's limit arrives in the offer (Officers::maxCount: 4, Raiders 2), and rowMax holds it to the
		   flight size in the buy dialog. */
		{ id: 'OFF_PILOT', label: 'Expert Pilot', post: 'craft', flight: true, multi: true, stats: { offensivebonus: 1 },
			summary: 'Each: +5 offensive bonus and one free jinking level beyond the limit' },
		/* Stage 21: only for a flight with a tail gun (`needs`). No stat moves - his effect is the hit-chance preview's
		   (weaponManager.getTailGunMod) and the tail gun's tooltip line (tailGunLine). */
		{ id: 'OFF_TAIL', label: 'Expert Tailgunner', post: 'craft', flight: true, needs: 'tailGun',
			summary: 'No penalty for firing the tail gun with the other guns; +5% with a tail gun that has no penalty' },
		/* Stage 24: only for a breaching pod (`needs`), in its first pod. `unscaled`: his price is his ONE pod's, whatever the flight's
		   size (flightCost). The flight's +1 thrust is previewed (stats - in game the server raised and published it); his pod's Elite
		   Marines are the server's at delivery, and its Marines' "Elite" line says so to his own team (marinesEliteLine); his capture
		   assault is the server's alone. The fleet's 20% is the Fleet Correctness Report's (breachingFleetCheck).
		   Stage 27: one to a pod, as many as the flight has (`multi`), beside Expert Troop Leaders (`mixesWith`: one officer to a pod, the
		   Breaching Experts first); the flight's thrust +1 however many (`statsOnce`). */
		{ id: 'OFF_BRCH', label: 'Breaching Expert', post: 'craft', flight: true, unscaled: true, multi: true, mixesWith: ['OFF_TRPOD'], statsOnce: true,
			needs: 'breachingPod', stats: { freethrust: 1 },
			summary: '+1 thrust; his pod\'s Marines are Elite; his pod\'s first capture mission makes three attack rolls on first attempt' },
		/* Stage 27: the Expert Troop Leader in a Gaim breaching pod (the offers' - `needs` the pod), one to a pod (`multi`, `mixesWith`), priced
		   at his own pod (`unscaled`). His -3 and his escape roll are the server's; his pod's Marines' "Elite" line names him to his team
		   (marinesEliteLine). */
		{ id: 'OFF_TRPOD', label: 'Expert Troop Leader', post: 'craft', flight: true, unscaled: true, multi: true, mixesWith: ['OFF_BRCH'],
			needs: 'breachingPod',
			summary: '+3 on every roll of his pod\'s marine; when eliminated escapes on a d6 of 1-4' },
		/* Stage 32: the Redline Pilot, in the flight's first craft (the offers decide the price - the Cascor's 100%, everyone else's 150%). No stat
		   moves. His afterburners are movement.js's (the Redline icon - canRedline - and the next turn's cooling, isRedlineCooling); his combat pivot
		   without the thrust is canPivot's and doPivot's, its tripled penalty the hit-chance preview's (combatPivotPenalty); his landing beyond the
		   tolerance is the Dock dialog's offer (mayRedlineLand) and the server's roll; his skin dancing the server's alone. */
		{ id: 'OFF_REDL', label: 'Redline Pilot', post: 'craft', flight: true,
			summary: 'Skin dances ships up to speed 8; combat pivots without thrust; afterburners +50% thrust; lands beyond thrust tolerance' },
		/* Stage 36: the Expert Electrician, in the flight's first craft (`needs` - a gun to shunt and no heavy weapon; the offers decide the price). No
		   stat moves at load: his points are this turn's (shuntPoints, off the weapons switched off with their own Power Off - offered while he serves,
		   mayShunt), split in his Initial Orders button's menu (ElectricianPicker) and read where the flight's thrust and its direct fire's OB are
		   (shuntThrust, shuntOb). A fried weapon is the server's critical (isFried). */
		{ id: 'OFF_ELEC', label: 'Expert Electrician', post: 'craft', flight: true, needs: 'shuntGuns',
			summary: 'Use power from deactivated weapons to boost OB or thrust' }
	] satisfies OfficerDef[] as OfficerDef[],

	/* An OFF_ id, or an officer kept under the id he had before officers existed (EXP_MOTIV, the Expert
	   Motivator). ⚠️ MIRROR PAIR with Officers::isOfficerId (PHP). */
	isOfficerId: function isOfficerId(enhID?: string) {
		return typeof enhID === 'string' && (enhID.indexOf(this.ID_PREFIX) === 0 || this.get(enhID) !== null);
	},

	isFighterOfficer: function isFighterOfficer(enhID: string) {
		let officer = this.get(enhID);
		return Boolean(officer && officer.flight);
	},

	get: function get(id: string | undefined) { // TYPE-ODDITY: null for an unknown id; stateText, moveText, lobbyMove, flightCost read it unguarded (cast `as OfficerDef`)
		for (const officer of this.REGISTRY) {
			if (officer.id === id) return officer;
		}
		return null;
	},

	/* His name - on a unit, its faction's own when it has one (Stage 38: the blueprint's `officerLabels`, Officers::labelFor - the Torvalus'
	   Political Officer is their Expert Gambler). Static blueprints carry it, so the lobby and the game read the same. */
	label: function label(id: string, ship?: ShipBlueprint) {
		if (ship && ship.officerLabels && ship.officerLabels[id]) return ship.officerLabels[id];
		let officer = this.get(id);
		return officer ? officer.label : String(id);
	},

	/* The system an officer of this post would live in, or null.
	   ⚠️ MIRROR PAIR with Officers::findPost (PHP). Duck-typed, never instanceof: a bought lobby ship is a
	   jQuery.extend clone with no prototype chain ([[arch_lobby_ship_objects]]). A Flag Bridge is a
	   "cnC" carrying the FlagBridge special ability - the class property every FlagBridge declares.
	     cnc      the first C&C that is not a Flag Bridge; failing that, the first one of any kind
	     scanner  the strongest scanner by output - the list and the pick Elite Crew's lobby mirror uses
	     elint    the strongest ELINT array by output (Stage 20): a scanner named elintScanner, or the Chameleon suite
	     reactor  the biggest reactor by maxhealth - likewise
	     engine   the strongest engine by output - the pick Poor Crew's and ADV_ENG's lobby mirrors use
	     maggrav  the first Mag-Gravitic Reactor that can be hit: a reactor with fixedPower (the Thirdspace drive has it
	              too, but it is Ancient - no officers) that is targetable (never a MagGravReactorTechnical)
	     jump     the first jump drive that opens jump points: a legacy drive's range is 0 (markLegacy), the
	              lobby JUMP_ACC case's own test. The one gate drive (JumpgateCapital) is on terrain, which
	              carries no officers.
	     computer the Hyach Computer (Stage 26)
	     hangar   the largest plain hangar bay by boxes (Stage 27), the first on a tie: a "hangar" that is not a docking bay - catapults,
	              fighter rails and docking collars have names of their own
	     craft    a flight's first craft - the lobby's one fighter card, id 1
	   ⚠️ D2: the server picks from BLUEPRINT values, before any enhancement moves an output, but a lobby
	   fleet ship has already had lobbyEnhancements.apply - Poor Crew has taken a point off its strongest
	   scanner. So outputs are read off the store's pristine copy of the hull when the page has one. */
	findPost: function findPost(ship: ShipBlueprint, post: string | undefined) {
		if (!ship || !ship.systems) return null;
		let systems = this.systemsOf(ship);
		if (post === 'craft') {
			return ship.flight ? this.firstCraft(ship) : null;
		}
		if (post === 'cnc') {
			let any: ShipSystem | null = null;
			for (let i = 0; i < systems.length; i++) {
				let system = systems[i];
				if (!system || system.name !== 'cnC') continue;
				let isBridge = Array.isArray(system.specialAbilities) && system.specialAbilities.indexOf('FlagBridge') !== -1;
				if (!isBridge) return system;
				if (any === null) any = system;
			}
			return any;
		}
		if (post === 'scanner') {
			let scanners = (window.shipManager && window.shipManager.systems && typeof window.shipManager.systems.getScannerList === 'function')
				? window.shipManager.systems.getScannerList(ship) : [];
			return this.strongest(ship, scanners, 'output', -1);
		}
		if (post === 'elint') {
			let arrays = (window.shipManager && window.shipManager.systems && typeof window.shipManager.systems.getScannerList === 'function')
				? window.shipManager.systems.getScannerList(ship).filter(function (s: ShipSystem) { return s && (s.name === 'elintScanner' || s.name === 'chameleonSensors'); }) : [];
			return this.strongest(ship, arrays, 'output', -1);
		}
		if (post === 'reactor') {
			return this.strongest(ship, systems.filter(function (s) { return s && s.name === 'reactor'; }), 'maxhealth', -1000);
		}
		if (post === 'engine') {
			return this.strongest(ship, systems.filter(function (s) { return s && s.name === 'engine'; }), 'output', -1);
		}
		if (post === 'maggrav') {
			for (let m = 0; m < systems.length; m++) {
				let r = systems[m];
				if (r && r.name === 'reactor' && r.fixedPower && r.isTargetable !== false) return r;
			}
			return null;
		}
		if (post === 'jump') {
			for (const s of items(systems)) {
				if (s && s.name === 'jumpEngine' && Number(s.range) > 0) return s;
			}
			return null;
		}
		if (post === 'computer') {
			for (const s of items(systems)) {
				if (s && s.name === 'hyachComputer') return s;
			}
			return null;
		}
		if (post === 'hangar') {
			return this.strongest(ship, systems.filter(function (s) { return s && s.name === 'hangar' && !s.isDockingBay; }), 'maxhealth', -1);
		}
		return null;
	},

	//lobbyEnhancements.strongestOf's semantics (the first wins a tie), on the BLUEPRINT value of `field`
	strongest: function strongest(ship: ShipBlueprint, systems: ShipSystem[], field: string, floor: number) {
		let pristine = this.pristineSystems(ship);
		let best: ShipSystem | null = null;
		let bestValue = floor;
		for (const system of systems) {
			let original = (pristine ? pristine[String(system.id)] : null) as unknown as Record<string, unknown> | null | undefined; // read by field name
			let value = Number(original && original[field] !== undefined ? original[field] : (system as unknown as Record<string, unknown>)[field]); // read by field name
			if (value > bestValue) {
				bestValue = value;
				best = system;
			}
		}
		return best;
	},

	/* The hull's systems as the store holds them, by id - gamedata.allShips is never given enhancements
	   (gamelobby.js says so where it builds the fleet window). null outside the lobby, and in a harness. */
	pristineSystems: function pristineSystems(ship: ShipBlueprint) {
		if (!window.gamedata || !window.gamedata.allShips || !ship.phpclass) return null;
		let list = window.gamedata.allShips[ship.faction];
		if (!list) return null;
		let store = Array.isArray(list) ? list : Object.values(list);
		for (let i = 0; i < store.length; i++) {
			if (!store[i] || store[i].phpclass !== ship.phpclass || store[i] === ship) continue;
			let byId: Record<string, ShipSystem> = {};
			this.systemsOf(store[i]).forEach(function (s) { if (s) byId[String(s.id)] = s; });
			return byId;
		}
		return null;
	},

	//ship.systems as an array: an array in game, keyed by id on a lobby blueprint
	systemsOf: function systemsOf(ship: ShipBlueprint | ShipSystem) { // a ship, or a fighter craft (its weapons)
		if (!ship || !ship.systems) return [];
		return Array.isArray(ship.systems) ? ship.systems : Object.values(ship.systems);
	},

	//a flight's first craft: its systems are keyed by id (holes allowed - doLoadFleet leaves them), id 1 first
	firstCraft: function firstCraft(ship: ShipBlueprint) {
		let systems = this.systemsOf(ship);
		for (let i = 0; i < systems.length; i++) {
			if (systems[i]) return systems[i];
		}
		return null;
	},

	/* Missiles one craft can carry: its magazine's capacity (rounds, not salvoes) plus each legacy
	   launcher's own load - duck-typed as the FighterMissileRack family, the only systems with both a
	   missileArray and a maxAmount. Read off the first craft's blueprint fields, which no enhancement
	   moves. ⚠️ MIRROR PAIR with Officers::missilesPerCraft (PHP). */
	missilesPerCraft: function missilesPerCraft(ship: ShipBlueprint) {
		if (!ship || !ship.flight) return 0;
		let craft = this.firstCraft(ship);
		if (!craft || !craft.systems) return 0;
		let total = 0;
		this.systemsOf(craft).forEach(function (s) {
			if (!s) return;
			if (s.name === 'ammoMagazine') total += parseInt(s.capacity, 10) || 0;
			else if (s.missileArray && s.maxAmount !== undefined) total += parseInt(s.maxAmount, 10) || 0;
		});
		return total;
	},

	/* An officer's own test beyond having the post. ⚠️ MIRROR PAIR with Officers::isEligible's `needs`.
	     matterWeapon  the hull carries a weapon with a Matter mode (the Matter Weapons Expert)
	     laserWeapon   the hull carries a weapon with a Laser mode (the Expert Laser Technician)
	     plasmaWeapon  the hull carries a weapon with a Plasma mode (the Expert Plasma Scientist)
	     ionWeapon     the hull carries a weapon with an Ion mode, or an Ion Torpedo (the Expert Ion Technician)
	     missiles      the flight carries missiles (the Expert Missileer)
	     tailGun       the flight's craft has a tail gun - a weapon the blueprint flags `tailGun` (the Expert Tailgunner)
	     breachingPod  the flight is a breaching pod (isBreachingPod - the Breaching Expert)
	     capital       a capital ship or larger, size class 3 (the Expert Political Officer)
	     countedBallistic  a magazine-fed ballistic launcher, or a ballistic weapon keeping a count of rounds (the Expert Ballistic Officer)
	     gravitics     a gravitic drive or a gravitic weapon (the Expert Graviton Controller) - his B5-settings-only rule is a faction's, so the
	                   offers' alone */
	passesNeeds: function passesNeeds(ship: ShipBlueprint, officer: OfficerDef) {
		if (!officer.needs) return true;
		let self = this;
		if (officer.needs === 'capital') return (parseInt(ship.shipSizeClass, 10) || 0) >= 3;
		if (officer.needs === 'matterWeapon') {
			return this.systemsOf(ship).some(function (s) { return self.isMatterWeapon(s); });
		}
		if (officer.needs === 'laserWeapon') {
			return this.systemsOf(ship).some(function (s) { return self.isLaserWeapon(s); });
		}
		if (officer.needs === 'plasmaWeapon') {
			return this.systemsOf(ship).some(function (s) { return self.isPlasmaWeapon(s); });
		}
		if (officer.needs === 'ionWeapon') {
			return this.systemsOf(ship).some(function (s) { return self.isIonWeapon(s); });
		}
		if (officer.needs === 'missiles') return this.missilesPerCraft(ship) > 0;
		if (officer.needs === 'tailGun') {
			let craft = ship.flight ? this.firstCraft(ship) : null;
			return !!craft && this.systemsOf(craft).some(function (s) { return s && s.tailGun === true; });
		}
		if (officer.needs === 'breachingPod') return this.isBreachingPod(ship);
		if (officer.needs === 'shuntGuns') return this.hasShuntGuns(ship); //Stage 36
		//Stage 35: "Llort capital ships or ELINT ships only ... cannot be used on bases". ⚠️ MIRROR PAIR with Officers::isAnalystHull (PHP)
		if (officer.needs === 'analyst') {
			if (ship.base) return false;
			if (String(ship.faction) === 'Llort' && (parseInt(ship.shipSizeClass, 10) || 0) >= 3) return true;
			return this.systemsOf(ship).some(function (s) { return s && Array.isArray(s.specialAbilities) && s.specialAbilities.indexOf('ELINT') !== -1; });
		}
		if (officer.needs === 'gravitics') {
			return Boolean(ship.gravitic) || this.systemsOf(ship).some(function (s) { return self.isGraviticWeapon(s as Weapon); });
		}
		if (officer.needs === 'countedBallistic') {
			let systems = this.systemsOf(ship);
			if (systems.some(function (s) { return self.isCountedBallistic(s) && s.checkAmmoMagazine !== true; })) return true;
			return systems.some(function (s) { return self.isCountedBallistic(s); }) && this.hasMagazineOrdnance(ship);
		}
		return false;
	},

	/* A BREACHING POD: a flight whose craft carries Marines and that FV names a breaching pod - the 'Breaching Pods' hangar class, or
	   "Breaching Pod" in its class name (the Minbari Protectorate's and the Nausicaan pods ride shuttle hangars). Never a superheavy
	   carrying Marines. ⚠️ MIRROR PAIR with Officers::isBreachingPod (PHP). */
	isBreachingPod: function isBreachingPod(ship: ShipBlueprint) {
		if (!ship || !ship.flight) return false;
		if (ship.hangarRequired !== 'Breaching Pods' && String(ship.shipClass || '').toLowerCase().indexOf('breaching pod') === -1) return false;
		let craft = this.firstCraft(ship);
		return !!craft && this.systemsOf(craft).some(function (s) { return s && (s.name === 'Marines' || s.name === 'ExtraMarines'); });
	},

	//⚠️ MIRROR PAIR with Officers::isLaserWeapon (PHP)
	isLaserWeapon: function isLaserWeapon(system: ShipSystem) {
		if (!system || !system.weapon) return false;
		if (system.weaponClass === 'Laser') return true;
		let classes = system.weaponClassArray;
		if (!classes || typeof classes !== 'object') return false;
		return Object.keys(classes).some(function (mode) { return classes[mode] === 'Laser'; });
	},

	//a mode missing from weaponClassArray keeps the weapon's own class (as the server's changeFiringMode leaves it)
	isLaserMode: function isLaserMode(system: ShipSystem, mode: number) {
		let classes = system.weaponClassArray;
		let cls = (classes && typeof classes === 'object' && classes[mode] !== undefined) ? classes[mode] : system.weaponClass;
		return cls === 'Laser';
	},

	//⚠️ MIRROR PAIR with Officers::isMatterWeapon / ::isMatterMode
	isMatterWeapon: function isMatterWeapon(system: ShipSystem) {
		if (!system || !system.weapon) return false;
		if (system.weaponClass === 'Matter') return true;
		let classes = system.weaponClassArray;
		if (!classes || typeof classes !== 'object') return false;
		return Object.keys(classes).some(function (mode) { return classes[mode] === 'Matter'; });
	},

	isMatterMode: function isMatterMode(system: Weapon, mode: number) {
		let classes = system.weaponClassArray;
		let cls = (classes && typeof classes === 'object' && classes[mode] !== undefined) ? classes[mode] : system.weaponClass;
		return cls === 'Matter';
	},

	/* Every officer aboard, as array({id, post, out?, how?}) in registry order. See the header for
	   which of the two sources answers. A flight's derived list holds ONE officer at most (D9), the
	   first bought in registry order, as Officers::pickPosts serves - or, for an officer bought as a
	   count (`multi`, Stage 18), that many entries: one in each of its first crafts, held to the row's
	   limit and the flight's size; then (Stage 27) an officer he `mixesWith` in the crafts after his, and
	   nobody else. A lobby flight holds a single craft card, so there they share it. */
	listFor: function listFor(ship: ShipBlueprint): OfficerEntry[] {
		if (!ship) return [];
		if (Array.isArray(ship.officers)) return ship.officers;
		if (!Array.isArray(ship.enhancementOptions)) return [];

		let list: OfficerEntry[] = [];
		let first: OfficerDef | null = null; //a flight's first officer bought as a count, whose `mixesWith` may follow him
		let crafts = 0;   //...and the crafts taken so far
		for (const officer of this.REGISTRY) {
			if (officer.placed) continue; //track 2: placedEntries below
			if (Boolean(officer.flight) !== Boolean(ship.flight)) continue;
			if (!this.isBought(ship, officer.id)) continue;
			let post = this.findPost(ship, officer.post);
			if (!post || !this.passesNeeds(ship, officer)) continue;
			if (first !== null && (first.mixesWith as string[]).indexOf(officer.id) === -1) continue; // set below only when he has `mixesWith`
			if (officer.multi && ship.flight) {
				let n = Math.min(this.boughtCount(ship, officer.id), this.rowLimit(ship, officer.id), (parseInt(ship.flightSize, 10) || 1) - crafts);
				for (let k = 1; k <= n; k++) list.push(this.derivedEntry(ship, officer.id, this.nthCraft(ship, ++crafts) || post));
				if (first !== null || !officer.mixesWith) break;
				first = officer;
				continue;
			}
			list.push(this.derivedEntry(ship, officer.id, post));
			if (ship.flight) break;
		}
		if (!ship.flight) list = list.concat(this.placedEntries(ship, list));
		return list;
	},

	derivedEntry: function derivedEntry(ship: ShipBlueprint, id: string, post: ShipSystem) {
		let entry: OfficerEntry = { id: id, post: post.id };
		if (this.isPostDestroyed(ship, post)) {
			entry.out = 0; //pre-battle damage: he never serves (Officers::serves)
			entry.how = 'disabled';
		}
		return entry;
	},

	//a flight's k-th craft (1 = the first), or null when it holds fewer - a lobby flight holds one
	nthCraft: function nthCraft(ship: ShipBlueprint, k: number) {
		let crafts = this.systemsOf(ship).filter(function (s) { return Boolean(s); });
		return crafts[k - 1] || null;
	},

	//the limit his bought row carries (the offer's: Officers::maxCount), 1 when it says none
	rowLimit: function rowLimit(ship: ShipBlueprint, id: string) {
		for (let i = 0; i < ship.enhancementOptions.length; i++) {
			let row = ship.enhancementOptions[i];
			if (row && row[0] === id) return Math.max(1, parseInt(row[3]!, 10) || 1);
		}
		return 1;
	},

	/* The most of this row the buy dialog lets a flight of `size` take: its limit, and for an officer bought as a count
	   (Stage 18) never more than the flight's craft ("not more than the flightSize" - user notes 2026-10-19) - less the
	   craft `taken` by the officers he shares a flight with (Stage 27, `mixesWith`: one officer to a pod). */
	rowMax: function rowMax(enhID: string, limit: number | string, size: number, taken: number | string) {
		let officer = this.get(enhID);
		let max = parseInt(limit, 10) || 0;
		if (officer && officer.multi) max = Math.min(max, Math.max(1, parseInt(size, 10) || 1) - (parseInt(taken, 10) || 0));
		return Math.max(0, max);
	},

	//Stage 27: may these two officers share one flight, one to a craft (`mixesWith`)?
	mixes: function mixes(enhID: string, otherID: string) {
		let officer = this.get(enhID);
		return Boolean(officer && officer.mixesWith && officer.mixesWith.indexOf(otherID) !== -1);
	},

	/* ------------------------------------------------------------------ placed officers (Stage 8) */

	isPlacedOfficer: function isPlacedOfficer(enhID: string) {
		let officer = this.get(enhID);
		return Boolean(officer && officer.placed);
	},

	//the bought per-system rows holding a placed officer: [enhID, label, count, limit, total, step, systemid, sysname]
	placedRows: function placedRows(ship: ShipBlueprint) {
		let self = this;
		let rows = (ship && Array.isArray(ship.systemEnhancements)) ? ship.systemEnhancements : [];
		return rows.filter(function (row) {
			return Array.isArray(row) && (parseInt(row[2]!, 10) || 0) > 0 && self.isPlacedOfficer(row[0]);
		});
	},

	//⚠️ own lookup, not shipManager.systems.getSystem: a lobby flight's systems have holes (systemEnhancements.systemById)
	systemById: function systemById(ship: ShipBlueprint, systemid: number | string) {
		let systems = this.systemsOf(ship);
		let id = parseInt(systemid, 10);
		for (const s of items(systems)) {
			if (s && parseInt(s.id, 10) === id) return s;
		}
		return null;
	},

	/* How many of this placed officer one ship may carry: the 6th slot of his per-system offer, which the
	   server fills from Officers::placedLimit - so the size caps have no client copy. 1 without an offer. */
	placedLimit: function placedLimit(ship: ShipBlueprint, enhID?: string) {
		let offers = (ship && Array.isArray(ship.systemEnhancementOffers)) ? ship.systemEnhancementOffers : [];
		for (let i = 0; i < offers.length; i++) {
			if (itemAt(offers, i)[0] === enhID && itemAt(offers, i)[5] !== undefined) return parseInt(itemAt(offers, i)[5], 10) || 1;
		}
		return 1;
	},

	/* The lobby's derived track 2: one officer per bought row, posted in its system - after D13's name check,
	   with his ship-level self winning (sameAs), a system hosting ONE, and no officer past his ship cap
	   (registry order, then system id), a `perTurret` officer one to a turret (Stage 22). Pre-battle damage that
	   destroys his weapon refunds him (D11, the row is gone); damage that does not still disables the Matter
	   expert from the start (anyDamage).
	   ⚠️ MIRROR PAIR with Officers::pickPlacedPosts / ::keepPlacedRows (PHP). */
	placedEntries: function placedEntries(ship: ShipBlueprint, shipLevel?: OfficerEntry[]): OfficerEntry[] {
		let rows = this.placedRows(ship);
		if (!rows.length) return [];
		let self = this;
		let aboard: Record<string, boolean> = {};
		(shipLevel || []).forEach(function (entry) { aboard[entry.id] = true; });
		let hosted: Record<number, boolean> = {}, count: Record<string, number> = {}, turrets: Record<string, boolean> = {}, out: OfficerEntry[] = [];
		this.REGISTRY.forEach(function (officer) {
			if (!officer.placed || (officer.sameAs && aboard[officer.sameAs])) return;
			(rows.filter(function (row) { return row[0] === officer.id; })
				.map(function (row) { return { row: row, system: self.systemById(ship, row[6]) }; })
				.filter(function (c) { return c.system && (!c.row[7] || String(c.system.name) === String(c.row[7])); }) as HostedRow[])
				.sort(function (a, b) { return parseInt(a.system.id, 10) - parseInt(b.system.id, 10); })
				.forEach(function (c) {
					let id = parseInt(c.system.id, 10);
					if (hosted[id] || (count[officer.id] || 0) >= self.placedLimit(ship, officer.id)) return;
					let turret = officer.perTurret ? officer.id + '|' + self.turretKey(c.system) : null;
					if (turret !== null && turrets[turret]) return;
					hosted[id] = true;
					count[officer.id] = (count[officer.id] || 0) + 1;
					if (turret !== null) turrets[turret] = true;
					let entry: OfficerEntry = { id: officer.id, post: c.system.id };
					if (officer.anyDamage ? self.isPostDamaged(ship, c.system) : self.isPostDestroyed(ship, c.system)) {
						entry.out = 0;
						entry.how = 'disabled';
					}
					out.push(entry);
				});
		});
		return out;
	},

	//any pre-battle damage on this system - the lobby's only damage (battleDamage's payload, else the system's rows)
	isPostDamaged: function isPostDamaged(ship: ShipBlueprint, system: ShipSystem) {
		if (this.isPostDestroyed(ship, system)) return true;
		if (window.battleDamage && typeof window.battleDamage.getEntry === 'function') {
			let entry = window.battleDamage.getEntry(ship, window.battleDamage.KIND_SYSTEM, system.id);
			if (entry && ((parseInt(entry.d, 10) || 0) > 0 || entry.k)) return true;
		}
		return Array.isArray(system.damage) && system.damage.some(function (d: DamageEntry) {
			return d && (Number(d.damage) || 0) > (Number(d.armour) || 0);
		});
	},

	/* Why this placed officer may not be bought on this system right now - a sentence for the menu row's
	   hover - or null. systemEnhancements.set() refuses while there is one; the server does not trust that
	   (Officers::pickPlacedPosts, Enhancements::sanitisePlacedOfficers). */
	placedBlock: function placedBlock(ship: Ship, systemid: number, enhID: string) {
		let officer = this.get(enhID);
		if (!ship || !officer || !officer.placed) return null;
		if (officer.sameAs && Array.isArray(ship.enhancementOptions) && this.isBought(ship, officer.sameAs)) {
			return 'The ' + this.label(officer.sameAs, ship) + ' is posted at the C&C (bought in the Officers section). A ship carries him in one place: use Move in the C&C\'s menu to post him here.';
		}
		let self = this;
		let id = parseInt(systemid, 10);
		let elsewhere: SystemEnhancementRow[] = [];
		let reason = null as string | null; // assigned inside the callback below (a cast, so narrowing does not fix it at null)
		this.placedRows(ship).forEach(function (row) {
			let rowSystem = parseInt(row[6]!, 10);
			if (rowSystem === id && row[0] !== enhID) reason = 'This weapon already hosts the ' + self.label(row[0], ship) + ': a weapon hosts one officer.';
			if (rowSystem !== id && row[0] === enhID) elsewhere.push(row);
		});
		if (reason) return reason;
		//Stage 22: one Expert Turret Officer to a turret - a turret mate of this weapon may already hold him
		let system = officer.perTurret ? this.systemById(ship, id) : null;
		let mate = system ? elsewhere.filter(function (row) { return self.turretKey(self.systemById(ship, row[6])) === self.turretKey(system); })[0] : null;
		if (mate) {
			let held = this.systemById(ship, mate[6]);
			return 'This turret already has the ' + this.label(enhID, ship) + ' (on ' + (held ? (held.displayName || held.name) : mate[7]) + ' #' + mate[6]
				+ '): he aids every weapon on his turret, one to a turret.';
		}
		let cap = this.placedLimit(ship, enhID);
		if (elsewhere.length >= cap) {
			let where = elsewhere.map(function (row) {
				let s = self.systemById(ship, row[6]);
				return (s ? (s.displayName || s.name) : row[7]) + ' #' + row[6];
			}).join(', ');
			return 'This ship may carry ' + cap + ' ' + this.label(enhID, ship) + (cap === 1 ? '' : 's') + ' (already on ' + where + ')'
				+ (enhID === 'OFF_GUN' ? ' - 1 on a medium ship or smaller, 2 on a heavy, 3 on a capital, 4 on an enormous unit.' : '.');
		}
		return this.fleetBlock(ship, enhID); //Stage 38: his faction's limit to a fleet
	},

	/* The buy dialog's half: why a ship-level officer may not be bought because he is already placed in a
	   weapon (sameAs) - or null. confirm.js refuses the row and shows this in the Officers section. */
	shipLevelBlock: function shipLevelBlock(ship: ShipBlueprint, enhID: string) {
		let self = this;
		let placed = this.REGISTRY.filter(function (o) { return o.placed && o.sameAs === enhID; });
		for (const officer of placed) {
			let rows = this.placedRows(ship).filter(function (row) { return row[0] === officer.id; });
			if (!rows.length) continue;
			let s = this.systemById(ship, firstOf(rows)[6]);
			return 'The ' + self.label(enhID, ship) + ' is placed in ' + (s ? (s.displayName || s.name) : firstOf(rows)[7]) + ' #' + firstOf(rows)[6]
				+ '. A ship carries him in one place: use Move in that system\'s menu (in the ship window) to post him back at the C&C.';
		}
		return null;
	},

	/* Stage 38: a COPY's placed officers the fleet has no room for (fleetBlock - the copy is not in the fleet yet, the original is): their rows
	   taken off before the copy is priced, as the copy dialog leaves a ship-level one at 0. Returns one sentence per officer left behind. */
	dropFleetBlockedPlaced: function dropFleetBlockedPlaced(ship: Ship) {
		if (!ship || !Array.isArray(ship.systemEnhancements)) return [];
		let self = this;
		let dropped: string[] = [];
		ship.systemEnhancements = ship.systemEnhancements.filter(function (row) {
			let officer = row ? self.get(row[0]) : null;
			if (!officer || !officer.placed || (parseInt(row[2]!, 10) || 0) < 1) return true;
			let reason = self.fleetBlock(ship, row[0]);
			if (!reason) return true;
			dropped.push('The ' + self.label(row[0], ship) + ' was not copied: ' + reason);
			return false;
		});
		return dropped;
	},

	/* Stage 38: is this ship-level officer not to be offered in a buy dialog now - the rest of the fleet has no room for him (fleetBlock) or
	   the rows ticked beside him rule him out (dialogBlock)? confirm.refreshOfficerRows hides such a row while it is untaken (user request
	   2026-10-31: unavailable options do not appear). */
	offerUnavailable: function offerUnavailable(ship: Ship, id: string, rows?: ShipLevelRow[]) {
		return Boolean(this.fleetBlock(ship, id) || this.dialogBlock(ship, id, rows || []));
	},

	/* ...and the system menu's half: an untaken row of a placed officer the fleet has no room for, or of a refit an officer grants while it
	   would not be free (refitBlock), is left out of the menu (systemEnhancements.menuRowsFor). Every older reason a row is refused for
	   (a ship's cap, a weapon already hosting one) still shows, greyed, with its sentence. */
	menuRowUnavailable: function menuRowUnavailable(ship: Ship, systemid: number, enhID: string) {
		let officer = this.get(enhID);
		return Boolean(officer && officer.placed ? this.fleetBlock(ship, enhID) : this.refitBlock(ship, systemid, enhID));
	},

	/* ------------------------------------------------------------------ Stage 38: fleet rules and grants */

	//the officer whose rules a row's officer follows: his own, or the one he IS at another post (sameAs) - Officers::rulesId (PHP)
	rulesId: function rulesId(id: string) {
		let officer = this.get(id);
		return (officer && officer.sameAs) ? officer.sameAs : id;
	},

	/* His fleet rules on this unit's faction - {max, notWith} off the blueprint's `officerFleet` (Officers::fleetRule, by rulesId) - or null.
	   The rules are $factionRules' `perFleet` and `notWith` (PHP): no mirror, the blueprint carries them. */
	fleetRule: function fleetRule(ship: ShipBlueprint, id: string) {
		let rules = ship && ship.officerFleet;
		return (rules && rules[this.rulesId(id)]) || null;
	},

	//the officers bought on a lobby unit, by rulesId: {rulesId: how many} - its ship-level officer rows and its placed officers' rows
	boughtOfficers: function boughtOfficers(unit: Ship | ShipBlueprint) {
		let self = this;
		let out: Record<string, number> = {};
		if (!unit || !Array.isArray(unit.enhancementOptions)) return out;
		unit.enhancementOptions.forEach(function (row) {
			let n = row ? (parseInt(row[2]!, 10) || 0) : 0;
			let officer = row ? self.get(row[0]) : null;
			if (n > 0 && officer && !officer.placed) out[self.rulesId(row[0])] = (out[self.rulesId(row[0])] || 0) + n;
		});
		this.placedRows(unit).forEach(function (row) { out[self.rulesId(row[0])] = (out[self.rulesId(row[0])] || 0) + 1; });
		return out;
	},

	/* Why this unit may not take him because of the rest of its FLEET - a sentence, or null: his faction's `perFleet` already reached, or an
	   officer his `notWith` names already aboard another of the fleet's units of that faction. `fleet`: the units to count (the lobby's slot by
	   default); the unit itself never counts - it is the one being bought, copied or edited. The buy dialog (shipLevelBlock) and the system
	   menu (placedBlock) refuse with it; ⚠️ MIRROR PAIR with Officers::sanitiseFleet (PHP), which drops what gets past as the fleet is committed. */
	fleetBlock: function fleetBlock(ship: ShipBlueprint, id: string, fleet?: Ship[]) {
		let rule = this.fleetRule(ship, id);
		if (!rule) return null;
		let self = this;
		let key = this.rulesId(id);
		let others = (fleet || this.lobbyFleet()).filter(function (u: ShipBlueprint) {
			return u && u !== ship && !(ship.id !== undefined && String(u.id) === String(ship.id)) && u.faction === ship.faction;
		});
		let name = function (u: ShipBlueprint) { return u.name || u.shipClass || u.phpclass; };
		let held: string[] = [];
		let clash = null as { unit: ShipBlueprint; id: string } | null; // assigned inside the callback below (a cast, so narrowing does not fix it at null)
		others.forEach(function (u) {
			let bought = self.boughtOfficers(u);
			(rule.notWith || []).forEach(function (other) { if (!clash && bought[other]) clash = { unit: u, id: other }; });
			for (let k = 0; k < (bought[key] || 0); k++) held.push(name(u));
		});
		if (clash) {
			return 'A ' + ship.faction + ' fleet may not carry both the ' + this.label(key, ship) + ' and the ' + this.label(clash.id, ship)
				+ ' (already on ' + name(clash.unit) + ').';
		}
		if (rule.max !== undefined && rule.max !== null && held.length >= rule.max) {
			return 'A ' + ship.faction + ' fleet may carry ' + (rule.max === 1 ? 'one ' + this.label(key, ship) : rule.max + ' ' + this.label(key, ship) + 's')
				+ ' (already on ' + held.join(', ') + ').';
		}
		return null;
	},

	/* Why raising this ship-level officer's row in a buy dialog is refused by the rows ticked BESIDE it, or null: an officer his `notWith`
	   names ticked on the same unit, or - an officer another one grants (`grants`) - his grantor not ticked, or as many of his group ticked
	   as the grantor frees. `rows`: the dialog's [{id, count}] (confirm.dialogRows). The rest of the fleet is fleetBlock's. */
	dialogBlock: function dialogBlock(ship: Ship, id: string, rows: ShipLevelRow[]) {
		let self = this;
		let ticked = function (other: string) {
			return rows.some(function (row) { return row.id !== id && self.rulesId(row.id) === other && row.count > 0; });
		};
		let rule = this.fleetRule(ship, id);
		let clash = rule ? (rule.notWith || []).filter(ticked)[0] : null;
		if (clash) return 'The ' + this.label(id, ship) + ' and the ' + this.label(clash, ship) + ' may not serve in one ' + ship.faction + ' fleet.';
		let grant = this.grantOf(ship, id);
		if (!grant) return null;
		let grantor = this.label(grant.grantor, ship);
		if (!rows.some(function (row) { return row.id === grant.grantor && row.count > 0; })) {
			return 'The ' + this.label(id, ship) + ' comes only with the ' + grantor + ', free: buy the ' + grantor + ' first.';
		}
		let taken = rows.filter(function (row) { return row.id !== id && grant.group.ids.indexOf(row.id) !== -1 && row.count > 0; });
		if (taken.length >= grant.group.count) {
			return 'The ' + grantor + ' brings ' + (grant.group.count === 1 ? 'one' : grant.group.count) + ' of these free ('
				+ grant.group.ids.map(function (other) { return self.label(other, ship); }).join(', ') + ') - already chosen.';
		}
		return null;
	},

	/* The grant that brings this officer or refit to this unit - {grantor, group: {ids, count, notStructure}} off the blueprint's
	   `officerGrants` (Officers::grantGroups, for what $factionRules' `grants` names) - or null. A granted one is only ever free. */
	grantOf: function grantOf(ship: ShipBlueprint, id: string) {
		let grants = ship && ship.officerGrants;
		if (!grants) return null;
		for (let grantor in grants) {
			let groups = Array.isArray(grants[grantor]) ? grants[grantor] : [];
			for (const group of groups) {
				if (group && Array.isArray(group.ids) && group.ids.indexOf(id) !== -1) return { grantor: grantor, group: group };
			}
		}
		return null;
	},

	/* Why a refit an officer grants this unit (the Expert Gambler's Hardened Armour) may not be bought on this system now, or null: his grantor
	   not aboard (his C&C destroyed counts), Structure where the free ones may not go, or as many placed as he frees - a granted refit is never
	   paid for (Officers::dropUngrantedRefits drops a row that would cost points). The system menu refuses with it (systemEnhancements.set). */
	refitBlock: function refitBlock(ship: Ship, systemid: number, enhID: string) {
		let grant = this.grantOf(ship, enhID);
		if (!grant) return null;
		let grantor = this.label(grant.grantor, ship);
		let label = window.systemEnhancements ? window.systemEnhancements.label(enhID) : enhID;
		let open = (grant.grantor === 'OFF_POL') ? this.armourFreeOpen(ship) : (Array.isArray(ship.enhancementOptions) && this.isBought(ship, grant.grantor));
		if (!open) return 'This ship has ' + label + ' only as the ' + grantor + '\'s, free: buy the ' + grantor + ' in the Officers section first.';
		let system = window.systemEnhancements ? window.systemEnhancements.systemById(ship, systemid) : null;
		if (grant.group.notStructure && system && system.name === 'structure') return 'The ' + grantor + '\'s free ' + label + ' cannot go on Structure.';
		let id = parseInt(systemid, 10);
		let placed = (window.systemEnhancements ? window.systemEnhancements.rows(ship) : []).filter(function (row) {
			return row && grant.group.ids.indexOf(row[0]) !== -1 && (parseInt(row[2]!, 10) || 0) > 0 && parseInt(row[6]!, 10) !== id;
		}).length;
		if (placed >= grant.group.count) return 'The ' + grantor + ' brings ' + grant.group.count + ' ' + label + ' free, all placed - this ship has it no other way.';
		return null;
	},

	/* What an officer grants this unit that is no longer free - his grantor unticked in an edit, or refunded for a destroyed post - taken off
	   and refunded, as the server would (Officers::grantStands, Officers::dropUngrantedRefits). Moves pointCost itself, as setShipLevelRow
	   does. Returns dropDestroyed's shape, each with the `grantorLabel` that systemEnhancements.describeRemoved names. Run at the end of
	   dropDestroyedPosts, which every edit, fleet load and pre-battle damage refresh calls. */
	dropUngranted: function dropUngranted(ship: ShipBlueprint) {
		if (!ship || ship.flight || !ship.officerGrants || !Array.isArray(ship.enhancementOptions)) return [];
		let self = this;
		let removed: RemovedEnhancement[] = [];
		let rows = this.shipRows(ship);
		rows.forEach(function (row) {
			let grant = self.grantOf(ship, row.id);
			if (!grant || row.count < 1 || self.grantFrees(ship, grant.grantor, row.id, rows)) return;
			let before = parseFloat(ship.pointCost) || 0;
			self.setShipLevelRow(ship, row.id, 0);
			removed.push({ enhID: row.id, label: self.label(row.id, ship), points: before - (parseFloat(ship.pointCost) || 0),
				grantorLabel: self.label(grant.grantor, ship) });
		});
		if (!window.systemEnhancements || !Array.isArray(ship.systemEnhancements)) return removed;
		let sysBefore = parseFloat(ship.pointCostSysEnh) || 0; //what pointCost holds of the refits - before they are priced again
		window.systemEnhancements.totalCost(ship); //the free ones priced again (priceFreeRefits)
		let kept = ship.systemEnhancements.filter(function (row) {
			let grant = row ? self.grantOf(ship, row[0]) : null;
			if (!grant || (parseFloat(row[4]!) || 0) <= 0) return true;
			let system = window.systemEnhancements.systemById(ship, row[6]);
			removed.push({ enhID: row[0], label: window.systemEnhancements.label(row[0]), points: parseFloat(row[4]!) || 0, systemid: parseInt(row[6]!, 10),
				systemName: system ? (system.displayName || system.name) : row[7], grantorLabel: self.label(grant.grantor, ship) });
			return false;
		});
		if (kept.length !== ship.systemEnhancements.length) {
			ship.systemEnhancements = kept;
			window.systemEnhancements.totalCost(ship);
			window.systemEnhancements.syncTooltip(ship);
			window.systemEnhancements.apply(ship); //re-apply from blueprint so the removed rows stop being applied
		}
		ship.pointCost = (parseFloat(ship.pointCost) || 0) - (sysBefore - (parseFloat(ship.pointCostSysEnh) || 0));
		return removed;
	},

	//does his grantor make this granted officer free on these rows - the Political Officer's free expert (freeExpertId), today the only one
	grantFrees: function grantFrees(ship: ShipBlueprint, grantor: string, id: string, rows: ShipLevelRow[]) {
		if (grantor === 'OFF_POL') return this.freeExpertId(rows) === id;
		return false;
	},

	/* The Fleet Correctness Report's lines for the officer rules that span a fleet: one per ruled officer the slot's units carry, {text, ok} -
	   failing past his faction's `perFleet`, or beside an officer his `notWith` names. The server keeps the first in fleet order and drops the
	   rest as the fleet is committed (Officers::sanitiseFleet). `units`: the slot's units. */
	fleetConflicts: function fleetConflicts(units?: Ship[]) {
		let self = this;
		let found: Record<string, FleetRuleCount> = {}; //faction|rulesId -> {faction, id, rule, ship, names}
		let order: string[] = [];
		(units || []).forEach(function (u: Ship) {
			if (!u || !u.officerFleet) return;
			let bought = self.boughtOfficers(u);
			Object.keys(bought).forEach(function (id) {
				let rule = valueAt(u.officerFleet, id);
				if (!rule) return;
				let key = u.faction + '|' + id;
				if (!found[key]) {
					found[key] = { faction: u.faction, id: id, rule: rule, ship: u, names: [] };
					order.push(key);
				}
				for (let k = 0; k < (bought[id] as number); k++) (found[key] as FleetRuleCount).names.push(
u.name || u.shipClass || u.phpclass);
			});
		});
		return order.map(function (key) {
			let f = found[key] as FleetRuleCount; // set for every key in `order`
			let max = (f.rule.max !== undefined && f.rule.max !== null) ? f.rule.max : null;
			let clashes = (f.rule.notWith || []).filter(function (other) { return found[f.faction + '|' + other]; });
			let limits: string[] = [];
			if (max !== null) limits.push('allowed up to ' + max + ' in a ' + f.faction + ' fleet');
			if ((f.rule.notWith || []).length) limits.push('never with the ' + (f.rule.notWith as string[]).map(function (other) { return self.label(other, f.ship); }).join(' or the '));
			return { ok: (max === null || f.names.length <= max) && !clashes.length,
				text: self.label(f.id, f.ship) + ': ' + f.names.length + ' (' + limits.join(', ') + ')' };
		});
	},

	//true when the list is the lobby's own derivation rather than something the server sent
	isDerived: function isDerived(ship: Ship) {
		return Boolean(ship) && !Array.isArray(ship.officers);
	},

	isBought: function isBought(ship: ShipBlueprint, id: string) {
		return this.boughtCount(ship, id) > 0;
	},

	//the count on his bought row (0 when none)
	boughtCount: function boughtCount(ship: ShipBlueprint, id?: string) {
		for (let i = 0; i < ship.enhancementOptions.length; i++) {
			let row = ship.enhancementOptions[i];
			let n = row ? (parseInt(row[2]!, 10) || 0) : 0;
			if (row && row[0] === id && n > 0) return n;
		}
		return 0;
	},

	isPostDestroyed: function isPostDestroyed(ship: ShipBlueprint, post: ShipSystem) {
		if (window.shipManager && window.shipManager.systems && typeof window.shipManager.systems.isDestroyed === 'function') {
			return Boolean(window.shipManager.systems.isDestroyed(ship, post));
		}
		return Boolean(post.destroyed);
	},

	//the officers posted on one system
	onPost: function onPost(ship: Ship, systemId: number | string) {
		return this.listFor(ship).filter(function (entry) { return String(entry.post) === String(systemId); });
	},

	/* Out on turn N = serves N, gone from N + 1; out at turn 0 (pre-battle damage) never serves. Nor on the turn
	   he moves to another post (`moving`, sent for the current turn only - Stage 10).
	   ⚠️ MIRROR PAIR with Officers::serves (PHP). */
	serves: function serves(entry: OfficerEntry, turn: number) {
		if (entry.moving !== undefined && entry.moving !== null) return false;
		if (entry.out === undefined || entry.out === null) return true;
		let out = parseInt(entry.out, 10);
		return out >= 1 && out >= (parseInt(turn, 10) || 0);
	},

	/* Out of action IN BATTLE before `turn` - disabled or killed (not pre-battle damage, not a fighter officer gone with his
	   fighter): an Expert Religious Leader's frenzy (Stage 14). ⚠️ MIRROR PAIR with Officers::isLost (PHP). */
	isLost: function isLost(entry: OfficerEntry, turn: number) {
		if (entry.out === undefined || entry.out === null) return false;
		let out = parseInt(entry.out, 10);
		return out >= 1 && out < (parseInt(turn, 10) || 0) && (entry.how === 'disabled' || entry.how === 'killed');
	},

	currentTurn: function currentTurn() {
		return (window.gamedata && window.gamedata.turn !== undefined) ? window.gamedata.turn : 0;
	},

	/* 'serving' | 'moving' | 'disabled' | 'killed' - what the insignia shows for one post: the BEST state of
	   the officers posted there, so any serving officer keeps it gold (D11). 'moving' (Stage 10): an officer
	   leaving this post this turn - ordered now, or committed - and the post one is moving TO. null with
	   nobody posted or arriving. */
	postState: function postState(ship: Ship, systemId: number | string) {
		let entries = this.onPost(ship, systemId);
		let turn = this.currentTurn();
		let state: 'moving' | 'killed' | 'disabled' | null = null;
		for (const entry of entries) {
			if (this.movingTo(ship, entry) !== null) { state = 'moving'; continue; }
			if (this.serves(entry, turn)) return 'serving';
			if (state === null || state === 'killed') state = (entry.how === 'killed') ? 'killed' : 'disabled';
		}
		if (state !== 'moving' && this.arrivingAt(ship, systemId).length > 0) return 'moving';
		return state;
	},

	/* "(disabled, turn 3)", "(killed, turn 3)", the pre-battle wording, or '' while he serves - unless a
	   serving Expert Scavenger has spent his once-per-game save: "(save used, turn 3)" (`used`, own team only),
	   or an Expert Gunner has spent any of his three (`abilities`, Stage 10). */
	stateText: function stateText(entry: OfficerEntry) {
		if (entry.out === undefined || entry.out === null) {
			if (entry.used) return '(save used, turn ' + entry.used + ')';
			return this.abilitiesText(entry);
		}
		if (parseInt(entry.out, 10) < 1) {
			let officer = this.get(entry.id);
			//the weapon-mounted Matter Weapons Expert is out on ANY damage (anyDamage), not only a destroyed post
			return officer && officer.anyDamage ? '(his weapon is damaged before battle - he will not serve)'
				: '(post destroyed before battle - he will not serve)';
		}
		//Stage 33: an officer whose ship jumped out through hyperspace is not lost - he left the battle with it
		if (entry.how === 'withdrawn') return '(left the battle, turn ' + entry.out + ')';
		let lost = '(' + (entry.how === 'killed' ? 'killed' : 'disabled') + ', turn ' + entry.out + ')';
		//Stage 30: an officer whose abilities are the ship's stock (`stock`) may have one spent after he is lost
		let stock = this.get(entry.id) && (this.get(entry.id) as OfficerDef).stock ? this.abilitiesText(entry) : '';
		return stock ? lost + ' ' + stock : lost;
	},

	//"(used: called shot, turn 3; Piercing shot, turn 4)" - the Gunner's spent once-per-battle abilities, or ''
	//capture: the Breaching Expert's (Stage 24); speech: the Expert Political Officer's (Stage 25); reuse: the Expert Software Engineer's (Stage 26)
	//charge, precision, anticipation: the Expert Warrior's (Stage 28); patch: the Expert Quartermaster's (Stage 30)
	ABILITY_NAMES: { reload: 'faster reload', pierce: 'Piercing shot', called: 'called shot', capture: 'capture assault', speech: 'speech',
		reuse: 'Specialist reuse', charge: 'charge', precision: 'precision strike', anticipation: 'Supreme Anticipation', patch: 'critical patch',
		rotate: 'gravitic rotation', taunt: 'taunt', anticipate: 'anticipation', wrath: 'wrath', glory: 'center of glory', //Stage 34: the War Leader's
		reroll: 'volley re-roll', sure: 'Sure Shot', dodge: 'Dodge', escape: 'Lucky Escape', initiative: 'Best Initiative', ewlast: 'EW last',
		disengage: 'disengage' } as Record<string, string>, //Stage 37: the Lucky Captain's
	abilitiesText: function abilitiesText(entry?: OfficerEntry): string {
		let spent = entry && entry.abilities ? entry.abilities : null;
		if (!spent) return '';
		let self = this;
		let parts = Object.keys(this.ABILITY_NAMES).filter(function (key) { return spent[key] !== undefined && spent[key] !== null; })
			.map(function (key) { return self.ABILITY_NAMES[key] + ', turn ' + spent[key]; });
		return parts.length ? '(used: ' + parts.join('; ') + ')' : '';
	},

	/* "Expert Helmsman (disabled, turn 3)" - the insignia's title, one officer per line; Stage 10 adds an
	   officer moving off this post and one moving onto it */
	describePost: function describePost(ship: Ship, systemId: number | string) {
		let self = this;
		let lines = this.onPost(ship, systemId).map(function (entry) {
			let move = self.moveText(ship, entry);
			let state = move || self.stateText(entry);
			return self.label(entry.id, ship) + (state ? ' ' + state : '');
		});
		this.arrivingAt(ship, systemId).forEach(function (arrival) {
			lines.push(self.label(arrival.entry.id, ship) + ' ' + self.arrivalText(ship, arrival.entry));
		});
		return this.countLines(lines).join('\n');
	},

	/* Identical lines once each, "Expert Pilot (3)" for three (Stage 18: a lobby flight's pilots share its one card), in the
	   order they first appear - the fleet list's own "(n)" for placed officers. */
	countLines: function countLines(lines: string[]) {
		let order: string[] = [];
		let counts: Record<string, number> = {};

		lines.forEach(function (line) {
			if (!counts[line]) { counts[line] = 0; order.push(line); }
			(counts[line] as number)++;
		});
		return order.map(function (line) { return (counts[line] as number) > 1 ? line + ' (' + counts[line] + ')' : line; });
	},

	/* ------------------------------------------------------------------ the Expert Gunner's shot (Stage 10) */

	/* What his once-per-battle shot adds to THIS shot's hit chance, in d20 units: a Piercing shot while he still
	   has his Piercing - +4 on a weapon that may already pierce ("no penalty where it is"), nothing in the mode
	   added for him (`mode`, which carries the penalty); otherwise +3 on a called shot that is not Piercing, while
	   he still has it. Spent ON this turn still counts (the turn's own shot spent it). Never while he has been ordered
	   to move this turn (pendingMoveFireControl's reason). Asked for the SHOOTER, so always an own-team ship with its
	   list. ⚠️ MIRROR PAIR with Officers::gunnerShotBonus (PHP). */
	GUNNER_CALLED_BONUS: 3,
	PIERCE_PENALTY: 4,
	gunnerShotBonus: function gunnerShotBonus(ship: Ship, weapon: Weapon, called: boolean) {
		if (!ship || !weapon || ship.flight) return 0;
		let turn = this.currentTurn();
		let self = this;
		let entry = this.listFor(ship).filter(function (e) {
			return e.id === 'OFF_GUN' && String(e.post) === String(weapon.id) && self.serves(e, turn) && self.transferOf(ship, e) === null;
		})[0];
		if (!entry) return 0;
		let open = function (ability: string) {
			let spent = entry.abilities ? entry.abilities[ability] : undefined;
			return spent === undefined || spent === null || (parseInt(spent, 10) || 0) >= turn;
		};
		if (weapon.damageType === 'Piercing') {
			if (!open('pierce')) return 0;
			return (entry.mode !== undefined && parseInt(weapon.firingMode, 10) === parseInt(entry.mode, 10)) ? 0 : this.PIERCE_PENALTY;
		}
		//Stage 19: on a gun a serving Expert Targeter covers, his +4 is the called shot's - the Gunner's +3 neither used nor spent
		//Stage 28: likewise on the gun making an Expert Warrior's precision strike
		return (this.bonusCall(weapon, called) && open('called') && !this.targeterCovering(ship, weapon) && !this.precisionWeapon(ship, weapon, called))
			? this.GUNNER_CALLED_BONUS : 0;
	},

	/* Is this a called shot an officer's called-shot bonus reaches (the Gunner's +3, the Targeter's +4)? Never in a mode whose hit calculation
	   is its own (hasFixedFireControl - the Antimatter Shredder's Shredder mode, whose attacks at fighters are called shots).
	   ⚠️ MIRROR PAIR with Officers::bonusCall (PHP). */
	bonusCall: function bonusCall(weapon: Weapon, called: boolean) {
		return Boolean(called) && !this.hasFixedFireControl(weapon, weapon ? weapon.firingMode : null);
	},

	/* ------------------------------------------------------------------ moving officers (Stage 10) */

	/* In Initial Orders the player may move an officer marked `movable` to another post. The server sends, with each
	   such officer of the owner's, `targets` - every post he may move to this turn (Officers::mayMoveTo; occupied
	   posts, wrecks and posts he could not be bought for are already out) - and `moving` once a move is committed.
	   An order made here is kept on the ship (ship.officerTransfers, {id, from, to}) until the commit carries it
	   (ajaxInterface.construcGamedata -> transferClaims); the server checks it again before writing it. */

	//the movable officers posted here who may be ordered to move now (serving, not already moving, somewhere to go)
	movableOn: function movableOn(ship: Ship, systemId: number) {
		if (!ship || this.isDerived(ship)) return [];
		let self = this;
		let turn = this.currentTurn();
		return this.onPost(ship, systemId).filter(function (entry) {
			let officer = self.get(entry.id);
			return officer && officer.movable && self.serves(entry, turn) && Array.isArray(entry.targets) && entry.targets.length > 0;
		});
	},

	/* The Officers menu (SystemInfoButtons): Initial Orders, the player's own ship, and an officer here who may move
	   - or one already ordered to (so the order can be cancelled). */
	canManage: function canManage(ship: Ship, system: ShipSystem) {
		if (!ship || !system || !window.gamedata || window.gamedata.gamephase !== 1 || window.gamedata.waiting || window.gamedata.replay) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		return this.movableOn(ship, system.id).length > 0;
	},

	//his pending (uncommitted) order, or null
	transferOf: function transferOf(ship: Ship, entry: OfficerEntry) {
		let orders = (ship && Array.isArray(ship.officerTransfers)) ? ship.officerTransfers : [];
		for (const order of orders) {
			if (order.id === entry.id && String(order.from) === String(entry.post)) return order;
		}
		return null;
	},

	//the post he is moving to this turn - committed (the server's `moving`) or ordered now - or null
	movingTo: function movingTo(ship: Ship, entry: OfficerEntry) {
		if (entry.moving !== undefined && entry.moving !== null) return parseInt(entry.moving, 10);
		let order = this.transferOf(ship, entry);
		return order ? parseInt(order.to, 10) : null;
	},

	//the officers moving onto this post this turn, as [{entry}]
	arrivingAt: function arrivingAt(ship: Ship, systemId: number | string) {
		let self = this;
		return this.listFor(ship).filter(function (entry) {
			return String(self.movingTo(ship, entry)) === String(systemId) && String(entry.post) !== String(systemId);
		}).map(function (entry) { return { entry: entry }; });
	},

	/* where he may be moved: the server's `targets`, less posts another officer has been ordered to this turn. In Fleet
	   Selection (Stage 15) the lobby's own rule (lobbyDestinations), worked out once when the pick starts. */
	destinations: function destinations(ship: Ship, entry: OfficerEntry) {
		if (this.isDerived(ship)) {
			let pick = this.picking;
			if (pick && pick.ship === ship && pick.id === entry.id && String(pick.from) === String(entry.post) && pick.dests) return pick.dests;
			return this.lobbyDestinations(ship, entry);
		}
		if (!Array.isArray(entry.targets)) return [];
		let self = this;
		let taken = this.listFor(ship).filter(function (other) { return other !== entry; })
			.map(function (other) { return self.movingTo(ship, other); })
			.filter(function (to) { return to !== null; }).map(String);
		return entry.targets.filter(function (id) { return taken.indexOf(String(id)) === -1; });
	},

	systemName: function systemName(ship: Ship, systemId: number) {
		let s = this.systemById(ship, systemId);
		return (s ? this.postName(s) : 'system') + ' #' + systemId;
	},

	/* A system's name for an officer line: its display name - or, for a Structure block (Stage 19, the Expert Targeter's post),
	   its section's, "Aft Structure", the ship window's own section names (ShipSection SECTION_NAMES). */
	SECTION_NAMES: { 0: 'Primary', 1: 'Forward', 2: 'Aft', 3: 'Port', 4: 'Starboard', 31: 'Port Fwd', 32: 'Port Aft', 41: 'Stbd Fwd', 42: 'Stbd Aft' } as Record<string, string>,
	postName: function postName(system: ShipSystem) {
		if (system && system.name === 'structure' && this.SECTION_NAMES[system.location] !== undefined) {
			return this.SECTION_NAMES[system.location] + ' Structure';
		}
		return system ? (system.displayName || system.name) : 'system';
	},

	//"(moving to Heavy Laser #12 - serves there from turn 5)", or '' while he is not moving
	moveText: function moveText(ship: Ship, entry: OfficerEntry) {
		let to = this.movingTo(ship, entry);
		if (to === null) return '';
		let pending = (entry.moving === undefined || entry.moving === null);
		let from = ' from turn ' + (this.currentTurn() + 1) + ')';
		if (String(to) === String(entry.post)) { //Stage 19: a side switch is a move to his own post
			return '(' + (pending ? 'ordered to switch to ' : 'switching to ') + this.sideName(ship, (this.get(entry.id) as OfficerDef).switchTo) + ' - covers it' + from;
		}
		return '(' + (pending ? 'ordered to ' : 'moving to ') + this.systemName(ship, to) + ' - serves there' + from;
	},

	/* ------------------------------------------------------------------ the Expert Targeter (Stage 19) */

	/* His effect line, with the weapons he covers: "... - Aft weapons" (his block's section), or a Medium ship's side - "Front
	   weapons". What those weapons are is the server's (`covers`). Stage 25: an Expert Political Officer's in the lobby says what he has
	   brought so far (politicalStatus). Every other officer: his registry summary. */
	summaryOf: function summaryOf(ship: Ship, entry: OfficerEntry) {
		let officer = this.get(entry.id);
		if (!officer) return '';
		if (officer.id === 'OFF_POL' && this.isDerived(ship)) return officer.summary + '. ' + this.politicalStatus(ship);
		if (officer.id === 'OFF_QM' && this.isDerived(ship)) return officer.summary + '. ' + this.quartermasterStatus(ship); //Stage 30
		if ((officer.sameAs || officer.id) !== 'OFF_TARG') return officer.summary;
		return officer.summary + ' - ' + this.coverName(ship, entry) + ' weapons';
	},

	coverName: function coverName(ship: Ship, entry: OfficerEntry) {
		if (!this.hasOuterBlock(ship)) return this.sideName(ship, entry.id);
		let post = this.systemById(ship, entry.post);
		return (post && this.SECTION_NAMES[post.location] !== undefined) ? this.SECTION_NAMES[post.location] : 'his block\'s';
	},

	//a Structure block outside the Primary section - a hull with none (a Medium ship) posts him in its Primary Structure, by side
	hasOuterBlock: function hasOuterBlock(ship: Ship) {
		return this.systemsOf(ship).some(function (s) { return s && s.name === 'structure' && (parseInt(s.location, 10) || 0) !== 0; });
	},

	/* "Front" / "Aft", or "Left" / "Right" on a LeftRight hull: the side `id` covers - the hull's hit chart's non-Primary locations in
	   order, his `side` picking the first or the second (Officers::hullSides, PHP). */
	SIDE_NAMES: { 1: 'Front', 2: 'Aft', 3: 'Left', 4: 'Right' } as Record<string, string>,
	sideName: function sideName(ship: Ship, id: string | undefined) {
		let officer = this.get(id);
		let sides = Object.keys((ship && ship.hitChart) || {}).map(function (k) { return parseInt(k, 10); })
			.filter(function (k) { return k !== 0 && !isNaN(k); }).sort(function (a, b) { return a - b; });
		let side = sides[((officer && officer.side) || 1) - 1];
		return this.SIDE_NAMES[side!] || 'his side\'s';
	},

	/* The serving Targeter covering this weapon - not one ordered to move or switch this turn (he serves nowhere then, as the server
	   will rule once the order is sent) - or null. In game only: `covers` comes with the server's list. */
	targeterCovering: function targeterCovering(ship: Ship, weapon: Weapon) {
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (e) {
			let officer = self.get(e.id);
			return officer && (officer.sameAs || officer.id) === 'OFF_TARG' && self.serves(e, turn) && self.transferOf(ship, e) === null
				&& Array.isArray(e.covers) && e.covers.map(String).indexOf(String(weapon.id)) !== -1;
		})[0] || null;
	},

	/* What he adds to THIS shot's hit chance, in d20 units: +4 on a standard called shot (one that pays the -8) by a weapon he covers;
	   nothing on any other shot. Asked for the SHOOTER, so always an own-team ship with its list.
	   ⚠️ MIRROR PAIR with Officers::targeterShotBonus (PHP). */
	TARGETER_CALLED_BONUS: 4,
	targeterShotBonus: function targeterShotBonus(ship: Ship, weapon: Weapon, called: boolean) {
		if (!this.bonusCall(weapon, called) || !ship || !weapon || ship.flight) return 0;
		return this.targeterCovering(ship, weapon) ? this.TARGETER_CALLED_BONUS : 0;
	},

	/* The side selector, in place of Move, for a Targeter who may switch sides - in game, one whose `targets` hold his own post
	   (Officers::mayMoveTo); in Fleet Selection, one whose other side this block offers. [{id, name, current}], or null. */
	sideChoices: function sideChoices(ship: Ship, entry?: Any) { // Any: an OfficerEntry, guarded through `officer` (narrowing cannot follow)
		let officer = entry ? this.get(entry.id) : null;
		if (!ship || !officer || !officer.switchTo) return null;
		let may = this.isDerived(ship)
			? Boolean(window.systemEnhancements) && Boolean(window.systemEnhancements.offerFor(ship, entry.post, officer.switchTo))
			: Array.isArray(entry.targets) && entry.targets.map(String).indexOf(String(entry.post)) !== -1;
		if (!may) return null;
		let mine: SideChoice = { id: entry.id, name: this.sideName(ship, entry.id), current: true };
		let other: SideChoice = { id: officer.switchTo, name: this.sideName(ship, officer.switchTo), current: false };
		return (officer.side || 1) === 1 ? [mine, other] : [other, mine];
	},

	/* Fleet Selection: switch him to his other side now, free - his row traded for the other side's on the same block, both at his
	   price (Officers::rowPrice), and put back if that is refused. true when he switched. */
	lobbySwitchSide: function lobbySwitchSide(ship: Ship, entry?: Any) { // Any: an OfficerEntry, guarded through `officer` (narrowing cannot follow)
		let officer = entry ? this.get(entry.id) : null;
		if (!officer || !officer.switchTo || !window.systemEnhancements || !this.sideChoices(ship, entry)) return false;
		let sysBefore = parseFloat(ship.pointCostSysEnh) || 0;
		window.systemEnhancements.set(ship, entry.post, entry.id, 0);
		let landed = window.systemEnhancements.set(ship, entry.post, officer.switchTo, 1) === 1;
		if (!landed) window.systemEnhancements.set(ship, entry.post, entry.id, 1);
		ship.pointCost = (parseFloat(ship.pointCost) || 0) + ((parseFloat(ship.pointCostSysEnh) || 0) - sysBefore);
		window.systemEnhancements.apply(ship);
		this.afterLobbyChange(ship);
		return landed;
	},

	/* Has the viewer an officer to read about on this system (posted, or arriving this turn)? The Structure bar's officers-only
	   tooltip (ShipSection) shows only then - a block has nothing else to say. */
	hasPostTooltip: function hasPostTooltip(ship: Ship, system: ShipSystem) {
		return Boolean(ship && system) && (this.onPost(ship, system.id).length > 0 || this.arrivingAt(ship, system.id).length > 0);
	},

	//"(arriving from Medium Laser #8 - serves here from turn 5)"
	arrivalText: function arrivalText(ship: Ship, entry: OfficerEntry) {
		return '(arriving from ' + this.systemName(ship, entry.post) + ' - serves here from turn ' + (this.currentTurn() + 1) + ')';
	},

	/* The pick: "Move Officer" arms it, and the next click on one of that ship's systems ends it - on one of his
	   destinations it orders the move, anywhere else it cancels (SystemIcon.clickSystem asks pickTarget first).
	   While armed, his destinations are outlined (isPickTarget). */
	picking: null as OfficerPick | null,

	startPick: function startPick(ship: Ship, entry: OfficerEntry) {
		this.picking = { ship: ship, id: entry.id, from: entry.post };
		if (this.isDerived(ship)) this.picking.dests = this.lobbyDestinations(ship, entry); //Fleet Selection: nothing changes while he is picked
		this.notice('Click a highlighted system to move the ' + this.label(entry.id, ship) + ' there - anything else cancels.');
		this.repaint(ship);
	},

	pickingEntry: function pickingEntry(ship: Ship) {
		let pick = this.picking;
		if (!pick || pick.ship !== ship) return null;
		return this.onPost(ship, pick.from).filter(function (entry) { return entry.id === pick.id; })[0] || null;
	},

	isPickTarget: function isPickTarget(ship: Ship, system: ShipSystem) {
		let entry = system ? this.pickingEntry(ship) : null;
		return Boolean(entry) && this.destinations(ship, entry as OfficerEntry).map(String).indexOf(String(system.id)) !== -1;
	},

	//true when the click was the pick's (and so nothing else should happen)
	pickTarget: function pickTarget(ship: Ship, system: ShipSystem) {
		if (!this.picking) return false;
		let entry = this.pickingEntry(ship);
		if (!entry) { this.cancelPick(); return false; } //another ship's system: the pick ends, the click goes on
		if (this.isPickTarget(ship, system)) {
			this.picking = null;
			if (this.isDerived(ship)) {
				this.lobbyMove(ship, entry, system.id); //Fleet Selection (Stage 15): moved at once, free
			} else {
				this.setTransfer(ship, entry, system.id);
				this.notice(this.label(entry.id, ship) + ' ordered to ' + this.systemName(ship, system.id) + ': he serves nowhere for the rest of this turn.');
			}
		} else {
			this.notice('Move cancelled - ' + this.systemName(ship, system.id) + ' is not a post the ' + this.label(entry.id, ship) + ' can move to.');
		}
		this.picking = null;
		this.repaint(ship, system);
		return true;
	},

	cancelPick: function cancelPick() {
		let ship = this.picking ? this.picking.ship : null;
		this.picking = null;
		if (ship) this.repaint(ship);
	},

	setTransfer: function setTransfer(ship: Ship, entry: OfficerEntry, to: number) {
		let others = (Array.isArray(ship.officerTransfers) ? ship.officerTransfers : []).filter(function (order) {
			return !(order.id === entry.id && String(order.from) === String(entry.post));
		});
		others.push({ id: entry.id, from: parseInt(entry.post, 10), to: parseInt(to, 10) });
		ship.officerTransfers = others;
		this.repaint(ship);
	},

	cancelTransfer: function cancelTransfer(ship: Ship, entry: OfficerEntry) {
		if (!Array.isArray(ship.officerTransfers)) return;
		ship.officerTransfers = ship.officerTransfers.filter(function (order) {
			return !(order.id === entry.id && String(order.from) === String(entry.post));
		});
		this.repaint(ship);
	},

	//what the Initial Orders commit sends (construcGamedata): the orders still standing - each to one of his destinations
	transferClaims: function transferClaims(ship: Ship) {
		if (!ship || !Array.isArray(ship.officerTransfers) || !window.gamedata || window.gamedata.gamephase !== 1) return [];
		let self = this;
		return ship.officerTransfers.filter(function (order) {
			let entry = self.onPost(ship, order.from).filter(function (e) { return e.id === order.id; })[0];
			return entry && Array.isArray(entry.targets) && entry.targets.map(String).indexOf(String(order.to)) !== -1;
		}).map(function (order) { return { id: order.id, from: order.from, to: order.to }; });

	},

	repaint: function repaint(ship: Ship, system?: ShipSystem) {
		if (window.webglScene && typeof window.webglScene.customEvent === 'function') legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: system });
		if (window.shipWindowManagerReact && typeof window.shipWindowManagerReact.update === 'function') window.shipWindowManagerReact.update();
	},

	//a passive notice (feedback_passive_notices): game.php's own, when it is there
	notice: function notice(text: string) {
		if (window.savedOrders && typeof window.savedOrders.showNotice === 'function') window.savedOrders.showNotice(text);
	},

	/* ------------------------------------------------------------------ moving officers in Fleet Selection (Stage 15) */

	/* User request 2026-10-17: in Fleet Selection a movable officer may be moved to any post he could be bought for, free
	   (user ruling) - nothing is lost there, unlike a move in game. The same pick as in game (startPick; SystemIcon outlines
	   and hands over the click), started by the Move button of the system's menu (ApplyDamageMenu), but the move is made at
	   once, by rewriting the purchase rows: a placed officer's per-system row moves to the new system; the C&C officer
	   (OFF_RELI, OFF_MWE) and his placed twin (sameAs) trade his ship-level row for a per-system row, and back. The server
	   needs nothing new: it re-checks every row at buy, save and reload (Enhancements::sanitiseSystemEnhancements,
	   Officers::pickPosts / pickPlacedPosts). ⚠️ Mirrors Officers::postAs from the lobby's own data: a post he could be
	   BOUGHT on. */

	//the officers he is, at one post or another (himself and any sameAs twin) - movable ones only
	moveFamily: function moveFamily(id: string) {
		let officer = this.get(id);
		let kind = officer ? (officer.sameAs || officer.id) : null;
		return this.REGISTRY.filter(function (o) { return o.movable && (o.sameAs || o.id) === kind; });
	},

	//a ship-level purchase row [id, label, count, limit, price, step, option], or null when the hull does not offer him
	shipLevelRow: function shipLevelRow(ship: ShipBlueprint, id: string) {
		let rows = (ship && Array.isArray(ship.enhancementOptions)) ? ship.enhancementOptions : [];
		for (let i = 0; i < rows.length; i++) {
			if (rows[i] && itemAt(rows, i)[0] === id) return rows[i];
		}
		return null;
	},

	/* The officer he would be at `system` in Fleet Selection, or null. Never his own post or a destroyed system, nor one
	   another officer who holds a post (a placed or movable one) is on - one who never moves, such as a Helmsman, simply
	   shares it. A placed officer where that system offers him and his ship cap allows (himself not counted); a ship-level
	   one at his own post, on a hull offering him. ⚠️ MIRROR of Officers::postAs + mayMoveTo's occupancy rule (PHP). */
	lobbyPostAs: function lobbyPostAs(ship: Ship, entry?: OfficerEntry, system?: ShipSystem | null) {
		if (!ship || !entry || !system || String(system.id) === String(entry.post) || this.isPostDestroyed(ship, system)) return null;
		let self = this;
		let held = this.listFor(ship).some(function (other) {
			if (String(other.post) !== String(system.id)) return false;
			let o = self.get(other.id);
			return Boolean(o && (o.placed || o.movable));
		});
		if (held) return null;
		let family = this.moveFamily(entry.id);
		for (const candidate of family) {
			if (candidate.placed) {
				if (!window.systemEnhancements || !window.systemEnhancements.offerFor(ship, system.id, candidate.id)) continue;
				let others = this.placedRows(ship).filter(function (row) {
					return row[0] === candidate.id && !(row[0] === entry.id && String(row[6]) === String(entry.post));
				});
				if (others.length >= this.placedLimit(ship, candidate.id)) continue;
				//Stage 22: nor onto a turret another Expert Turret Officer holds (between the guns of his own turret he may move)
				if (candidate.perTurret && others.some(function (row) { return self.turretKey(self.systemById(ship, row[6])) === self.turretKey(system); })) continue;
				return candidate.id;
			}
			let post = this.findPost(ship, candidate.post);
			if (post && String(post.id) === String(system.id) && this.passesNeeds(ship, candidate) && this.shipLevelRow(ship, candidate.id)) return candidate.id;
		}
		return null;
	},

	//every system he could be moved to in Fleet Selection (lobbyPostAs), as ids - [] for an officer who does not move
	lobbyDestinations: function lobbyDestinations(ship: Ship, entry: OfficerEntry) {
		let officer = entry ? this.get(entry.id) : null;
		if (!ship || !officer || !officer.movable || !this.isDerived(ship)) return [];
		let self = this;
		return this.systemsOf(ship).filter(function (s) { return s && self.lobbyPostAs(ship, entry, s) !== null; })
			.map(function (s) { return parseInt(s.id, 10); });
	},

	//the officer posted on this system under this id in the lobby's own list, or null
	lobbyEntryAt: function lobbyEntryAt(ship: Ship, systemId: number | string, id: string) {
		return this.onPost(ship, systemId).filter(function (entry) { return entry.id === id; })[0] || null;
	},

	/* Buy (n 1) or un-buy (n 0) a ship-level officer's row from outside the buy dialog, moving pointCostEnh and pointCost by
	   the same amount - the lobby's invariant pointCost = hull + pointCostEnh + pointCostEnh2 + pointCostSysEnh. An Edit
	   later rebuilds pointCostEnh from the rows' counts (gamelobby doEditShip), so it agrees with what is written here.
	   Stage 25: the expert an Expert Political Officer brings costs nothing (politicalDiscount, before and after), and buying or
	   un-buying the Political Officer himself re-prices his free Hardened Armour - the refit bucket, pointCost with it.
	   Stage 29: buying or un-buying an Expert Ballistic Officer re-prices the ammunition rounds he makes free (ballisticDiscount).
	   Stage 30: an Expert Quartermaster's - his free reactor or accelerator and rounds (quartermasterDiscount), and his free refit.
	   false when the hull does not offer him. */
	setShipLevelRow: function setShipLevelRow(ship: ShipBlueprint, id: string, n: number) {
		let row = this.shipLevelRow(ship, id);
		if (!row) return false;
		let discount = this.politicalDiscount(ship) + this.ballisticDiscount(ship) + this.quartermasterDiscount(ship);
		let delta = (n - (parseInt(row[2]!, 10) || 0)) * (parseFloat(row[4]!) || 0);
		row[2] = n;
		delta -= this.politicalDiscount(ship) + this.ballisticDiscount(ship) + this.quartermasterDiscount(ship) - discount;
		ship.pointCostEnh = (parseFloat(ship.pointCostEnh) || 0) + delta;
		ship.pointCost = (parseFloat(ship.pointCost) || 0) + delta;
		//Stage 30: an Expert Quartermaster coming or going re-prices his free refit, as the Political Officer does his armour
		if ((id === 'OFF_POL' || id === 'OFF_QM') && window.systemEnhancements) {
			let refitsBefore = parseFloat(ship.pointCostSysEnh) || 0;
			window.systemEnhancements.totalCost(ship);
			ship.pointCost += (parseFloat(ship.pointCostSysEnh) || 0) - refitsBefore;
		}
		return true;
	},

	/* Move him to `toId` now (Fleet Selection): off his post first - a placed twin is refused while his ship-level self is
	   still bought (placedBlock) - then onto the new one; if that is refused he is put back exactly as he was. Free: both
	   rows cost his own price (Officers::rowPrice), and pointCost follows the refit bucket's change as
	   ApplyDamageMenu.settleRefitCost does. true when he moved. */
	lobbyMove: function lobbyMove(ship: Ship, entry: OfficerEntry, toId: number) {
		let as = this.lobbyPostAs(ship, entry, this.systemById(ship, toId));
		if (!as || !window.systemEnhancements) return false;
		let self = this;
		let sysBefore = parseFloat(ship.pointCostSysEnh) || 0;
		let restore;
		if ((this.get(entry.id) as OfficerDef).placed) {
			window.systemEnhancements.set(ship, entry.post, entry.id, 0);
			restore = function () { window.systemEnhancements.set(ship, entry.post, entry.id, 1); };
		} else {
			this.setShipLevelRow(ship, entry.id, 0);
			restore = function () { self.setShipLevelRow(ship, entry.id, 1); };
		}
		let landed = (this.get(as) as OfficerDef).placed ? window.systemEnhancements.set(ship, toId, as, 1) === 1 : this.setShipLevelRow(ship, as, 1);
		if (!landed) restore();
		ship.pointCost = (parseFloat(ship.pointCost) || 0) + ((parseFloat(ship.pointCostSysEnh) || 0) - sysBefore);
		window.systemEnhancements.apply(ship);
		this.afterLobbyChange(ship);
		return landed;
	},

	//the fleet list, the points panel and every open ship window, after a lobby write
	afterLobbyChange: function afterLobbyChange(ship: Ship) {
		if (window.gamedata && typeof window.gamedata.refreshFleetRow === 'function') window.gamedata.refreshFleetRow(ship);
		if (window.gamedata && typeof window.gamedata.calculateFleet === 'function') window.gamedata.calculateFleet();
		this.repaint(ship);
	},

	/* ⭐ USER RULING 2026-10-17 (Stage 15): any officer whose post pre-battle damage destroys is REMOVED AND REFUNDED - one
	   rule for both tracks, "for simplicity" (it was disabled-with-a-warning for a ship-level officer, QX5). A placed
	   officer's row goes with every refit on a destroyed system (systemEnhancements.dropDestroyed, D11); this is the
	   ship-level half: each bought ship officer whose post (findPost) is destroyed loses his row, and pointCostEnh and
	   pointCost give back what he cost. One-way, as D11: repairing the post does not bring him back. Flights are not swept:
	   pre-battle damage never destroys a fighter (a lost fighter is a smaller flight). Returns dropDestroyed's shape, for
	   systemEnhancements.describeRemoved. Stage 25: what each one gave back is what the unit's points moved by - an Expert Political
	   Officer's free expert and free armour priced again (setShipLevelRow). */
	dropDestroyedPosts: function dropDestroyedPosts(ship: ShipBlueprint) {
		if (!ship || ship.flight || !ship.systems || !Array.isArray(ship.enhancementOptions)) return [];
		let self = this;
		let removed: RemovedEnhancement[] = [];
		this.REGISTRY.forEach(function (officer) {
			if (officer.placed || officer.flight) return;
			let row = self.shipLevelRow(ship, officer.id);
			let count = row ? (parseInt(row[2]!, 10) || 0) : 0;
			if (count < 1) return;
			let post = self.findPost(ship, officer.post);
			if (!post || !self.isPostDestroyed(ship, post)) return;
			let pointsBefore = parseFloat(ship.pointCost) || 0;
			self.setShipLevelRow(ship, officer.id, 0);
			//Stage 27: an Expert Troop Leader refunded takes the Bulkheads' box lobbyEnhancements gave them
			if (officer.id === 'OFF_TROOP' && ship.troopEnh) { self.troopBulkheads(ship, -1); ship.troopEnh = false; }
			let points = pointsBefore - (parseFloat(ship.pointCost) || 0);
			removed.push({ enhID: officer.id, label: self.label(officer.id, ship), points: points, systemid: parseInt(post.id, 10),
				systemName: post.displayName || post.name });
		});
		return removed.concat(this.dropUngranted(ship)); //Stage 38: what an officer refunded here granted the ship goes with him
	},

	/* The lobby menu's Officers rows (systemEnhancements.menuRowsFor builds them, SystemEnhancementsSection renders them): a
	   bought movable officer's row carries `moveTo`, the posts he could take (the footer's Move button); and a ship-level
	   movable officer posted HERE - the C&C's Religious Leader or Matter Weapons Expert, bought in the Officers section - gets
	   a row of his own, `fixed`: the same shape, its ticker inert (he is bought and removed in the buy dialog), so the Move
	   button has someone to move. Fleet Selection only. */
	decorateMenuRows: function decorateMenuRows(ship: Ship, system: ShipSystem, rows: EnhancementMenuRow[]) {
		if (!ship || !system || ship.flight || !this.isDerived(ship)) return rows;
		let self = this;
		let entries = this.onPost(ship, system.id);
		rows.forEach(function (row) { self.decorateArmourRow(ship, system, row); }); //Stage 25: an Expert Political Officer's free armour
		rows.forEach(function (row) { self.decorateQuartermasterRow(ship, system, row); }); //Stage 30: an Expert Quartermaster's free refit (after: his prices are the whole sum)
		/* Stage 19: a Medium ship's block is offered the Expert Targeter twice, once per side (OFF_TARG, OFF_TARG2) - one officer,
		   so one row: the side bought, or his first side while neither is. The footer's side selector trades one for the other. */
		rows = rows.filter(function (row) {
			let officer = row.officer ? self.get(row.enhID) : null;
			if (!officer || !officer.side || row.count > 0) return true;
			let twinBought = rows.some(function (other) { return other.enhID === officer.switchTo && other.count > 0; });
			return !twinBought && officer.side === 1;
		});
		rows.forEach(function (row) {
			let officer = row.officer && row.count > 0 ? self.get(row.enhID) : null;
			let entry = officer && officer.movable ? entries.filter(function (e) { return e.id === row.enhID; })[0] : null;
			if (!entry) return;
			//a Targeter on a single-block hull has no other post: his side, if this block offers him the other one, is the choice
			if ((officer as OfficerDef).side && !self.hasOuterBlock(ship)) row.sides = self.sideChoices(ship, entry);
			else row.moveTo = self.lobbyDestinations(ship, entry);
		});
		entries.forEach(function (entry) {
			let officer = self.get(entry.id);
			if (!officer || officer.placed || !officer.movable) return;
			let shipRow = self.shipLevelRow(ship, entry.id);
			let price = shipRow ? (parseFloat(shipRow[4]!) || 0) : 0;
			rows.push({ enhID: entry.id, label: officer.label, count: 1, max: 1, systemid: parseInt(system.id, 10), price: price,
				nextPrice: price, note: '', officer: true, fixed: true, blocked: null, moveTo: self.lobbyDestinations(ship, entry) });
		});
		return rows;
	},

	//Is this officer aboard and serving now? ⚠️ MIRROR PAIR with Officers::isActive (PHP).
	isActive: function isActive(ship: Ship, id: string) {
		let list = this.listFor(ship);
		for (const entry of list) {
			if (entry.id === id) return this.serves(entry, this.currentTurn());
		}
		return false;
	},

	/* How many of this officer serve now - an officer bought as a count (Stage 18) is one entry per craft, and isActive answers
	   for the first only. ⚠️ MIRROR PAIR with Officers::servingCount (PHP). */
	servingCount: function servingCount(ship: Ship, id?: string) {
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (entry) { return entry.id === id && self.serves(entry, turn); }).length;
	},

	/* Expert Pilot: the jinking levels this flight may take at no thrust and beyond its jinking limit - one per serving pilot
	   ("The bonus level does not count against jinking limits for that fighter class"). CLIENT ONLY: movement.php validates no
	   jink, so shipManager.movement.canJink / doJink are the rule; never through ship.jinkinglimit, which the lobby and the
	   hangars read as the fighter's weight class. Asked for the moving flight, always an own-team one with its list. */
	PILOT_FREE_JINK: 1,
	freeJinks: function freeJinks(ship: Ship) {
		return (ship && ship.flight) ? this.servingCount(ship, 'OFF_PILOT') * this.PILOT_FREE_JINK : 0;
	},

	/* Expert Scanner: the EW points he adds to the late-EW allowance, on top of the EW Detector ladder
	   (ew.getDetectorAllowance). In game the list is the server's, so an enemy ship answers 0.
	   ⚠️ MIRROR PAIR with Officers::savedEwBonus (PHP). */
	savedEwBonus: function savedEwBonus(ship: Ship) {
		//Stage 34: an Expert War Leader who anticipated this turn holds back ALL his ship's EW - the pool clamps it to what is unspent
		//Stage 37: and so does a Lucky Captain who set his EW last this turn
		return (this.isActive(ship, 'OFF_SCAN') ? 1 : 0) + (this.warLeaderUsed(ship, 'anticipate') ? this.WARLEADER_EW_HOLD : 0)
			+ (this.luckyUsed(ship, 'ewlast') ? this.LUCKY_EW_HOLD : 0);
	},

	/* Expert Missileer: the OB a fighter's ballistic launch gets, when it gets the flight's OB at all, is 1
	   higher. Asked for the SHOOTER, so it is always an own-team flight with its list.
	   ⚠️ MIRROR PAIR with Officers::missileObBonus (PHP), read in weapon.php's fighter-ballistic branch. */
	missileObBonus: function missileObBonus(ship: Ship) {
		return (ship && ship.flight && this.isActive(ship, 'OFF_MSL')) ? 1 : 0;
	},

	/* Expert Coordinator, thrust: a combat pivot costs half its normal thrust, rounded up - 1 instead of 2 for a
	   fighter, 2 instead of 3 for a shuttle. CLIENT ONLY: movement.php recomputes no thrust cost, so the cost the
	   row carries (shipManager.movement.getCombatPivotCost) is the cost. Asked for the moving flight, always an
	   own-team one with its list. */
	combatPivotCost: function combatPivotCost(ship: Ship, cost: number) {
		return (ship && ship.flight && this.isActive(ship, 'OFF_COOR')) ? Math.ceil(cost / 2) : cost;
	},

	/* Expert Coordinator, to hit: no combat pivot penalty unless this turn's pivots turned the flight a full 180
	   degrees (shipManager.movement.getCombatPivotRotation, in hex sides). Asked for the SHOOTER.
	   ⚠️ MIRROR PAIR with Officers::waivesCombatPivotPenalty (PHP), read in weapon.php's fighter branch. */
	COMBAT_PIVOT_FULL: 3,
	waivesCombatPivotPenalty: function waivesCombatPivotPenalty(ship: Ship) {
		if (!(ship && ship.flight && this.isActive(ship, 'OFF_COOR'))) return false;
		return window.shipManager.movement.getCombatPivotRotation(ship) < this.COMBAT_PIVOT_FULL;
	},

	/* Expert Tailgunner: does he serve this flight - read by weaponManager.getTailGunMod (the hit chance) and tailGunLine. Asked for
	   the SHOOTER, always an own-team flight with its list. ⚠️ MIRROR PAIR with Officers::hasTailgunner (PHP). */
	TAILGUNNER_BONUS: 1,
	hasTailgunner: function hasTailgunner(ship: Ship) {
		return !!(ship && ship.flight && this.isActive(ship, 'OFF_TAIL'));
	},

	/* A tail gun's "Tail Gun" tooltip line, as getTailGunMod would price it: the server writes the blueprint's (penalty, or a
	   navigator's "No penalty"), and this keeps it right for a Navigator bought on the flight and for an Expert Tailgunner -
	   whose part only his own team sees, as his list is theirs alone. */
	tailGunLine: function tailGunLine(ship: Ship, value?: DataValue) {
		if (!ship || !ship.flight) return value;
		let penalised = !ship.hasNavigator;
		if (this.hasTailgunner(ship)) return penalised ? 'No penalty (Expert Tailgunner)' : '+' + (this.TAILGUNNER_BONUS * 5) + '% (Expert Tailgunner)';
		return penalised ? value : 'No penalty (navigator)';
	},

	/* ------------------------------------------------------------------ Breaching Expert (Stage 24) */

	/* A pod's Marines' "Elite" tooltip line: the server writes the hull's ("Yes" for the Narn's and Gaim's own Elite Marines, or bought ones -
	   lobbyEnhancements writes those in the lobby), and this adds a serving Breaching Expert in the craft that carries them - for his own team
	   only, as his list is theirs alone. Marines Elite already keep their "Yes": he adds nothing there (user ruling 2026-10-21).
	   ⚠️ MIRROR PAIR with Officers::eliteMarines (PHP). */
	marinesEliteLine: function marinesEliteLine(ship: Ship, system: ShipSystem, value: DataValue) {
		if (!ship || !ship.flight) return value;
		let craft = this.craftHolding(ship, system);
		if (!craft) return value;
		let turn = this.currentTurn();
		let self = this;
		let line = value;
		if (value !== 'Yes' && this.onPost(ship, craft.id).some(function (entry) { return entry.id === 'OFF_BRCH' && self.serves(entry, turn); })) {
			line = 'Yes (Breaching Expert)';
		}
		//Stage 27: an Expert Troop Leader's -3 in this pod, or his ship's -1 (troopBonus) - to his team only, as his list is theirs alone
		let troop = this.troopBonus(ship, craft, turn);
		if (troop === -this.TROOP_POD_BONUS) return line + '; Expert Troop Leader: ' + troop + ' on its rolls';
		if (troop) return line + '; a Troop Leader\'s ship: ' + troop + ' on its rolls';
		return line;
	},

	//the craft of a flight whose systems include `system` (by id), or null
	craftHolding: function craftHolding(ship: Ship, system: ShipSystem) {
		let self = this;
		return (this.systemsOf(ship).filter(function (craft) {
			return craft && self.systemsOf(craft).some(function (s) { return s && String(s.id) === String(system.id); });
		})[0] || null) as Fighter | null; // a flight's craft
	},

	/* "No more than 20% of a fleets breaching pods (round fractions of 0.5 or more up) can use these experts" - the Fleet Correctness
	   Report's line (gamelobby.js checkChoices; user ruling 2026-10-21: reported, as every fleet-composition rule is, not enforced). Pods
	   are counted CRAFT by craft (a flight's size) over every breaching pod in `ships`; experts are the Breaching Experts that would serve
	   (listFor - since Stage 27 one to a pod). With pods in flights of two at most, a fleet needs three pods for its first expert. */
	BREACH_FLEET_PCT: 20,
	breachingFleetCheck: function breachingFleetCheck(ships?: Ship[]) {
		let pods = 0;
		let experts = 0;
		let self = this;
		(ships || []).forEach(function (ship: Ship) {
			if (!self.isBreachingPod(ship)) return;
			pods += parseInt(ship.flightSize, 10) || 1;
			experts += self.listFor(ship).filter(function (entry) { return entry.id === 'OFF_BRCH'; }).length;
		});
		//pods x 20% rounded half up, in whole numbers: floor((pods x 20 + 50) / 100)
		return { pods: pods, experts: experts, allowed: Math.floor((pods * this.BREACH_FLEET_PCT + 50) / 100) };
	},

	/* ------------------------------------------------------------------ Expert Troop Leader (Stage 27) */

	TROOP_POD_BONUS: 3,      //in his pod: -3 on every roll of its parties - Officers::TROOP_POD_BONUS (PHP)
	TROOP_SHIP_POD_BONUS: 1, //aboard a ship: -1 on every roll of "his own ship's" pods - Officers::TROOP_SHIP_POD_BONUS (PHP)
	TROOP_BULKHEAD_BOXES: 1, //every Bulkhead of his ship - Officers::TROOP_BULKHEAD_BOXES (PHP)

	/* A ship's POD ALLOWANCE - the breaching pods it may carry as the Fleet Correctness Report counts them (gamelobby.js checkChoices, its
	   per-ship profile): its "Breaching Pods" racks and HANG_BP's conversions, plus 1 - 2 on a capital, 4 on a base or an enormous unit,
	   doubled on an Assault hull - held to its assault shuttle, heavy (or "normal") and medium slots. Off the hull's own slots: the fleet
	   check rewrites `fighters` with the racks (and keeps the original as _originalFighters). In game the server sends his entry's
	   (`pods`). ⚠️ MIRROR PAIR with Officers::podAllowance (PHP). */
	podAllowance: function podAllowance(ship: Ship) {
		if (!ship || ship.flight) return 0;
		let fighters = ship._originalFighters || ship.fighters || {};
		let racks = (parseInt(fighters['Breaching Pods'], 10) || 0) + (Array.isArray(ship.enhancementOptions) ? this.boughtCount(ship, 'HANG_BP') : 0);
		let slots = (parseInt(fighters.heavy || fighters.normal, 10) || 0) + (parseInt(fighters.medium, 10) || 0) + (parseInt(fighters['assault shuttles'], 10) || 0);
		let cap = 1;
		if (ship.Enormous || ship.base || ship.smallBase) cap = 4;
		else if ((parseInt(ship.shipSizeClass, 10) || 0) >= 3) cap = 2;
		if (String(ship.shipClass || '').toLowerCase().indexOf('assault') !== -1) cap *= 2;
		return racks + Math.min(cap, slots);
	},

	/* A unit's player's units in FLEET order - the order the fleet was bought in: in game by unit id (the server inserts them in order), in
	   the lobby as Fleet Selection lists them (gamedata.ships' own order; its ids are strings). */
	fleetOf: function fleetOf(unit: Ship) {
		let all = (window.gamedata && window.gamedata.ships) ? Object.values(window.gamedata.ships) : [];
		let mine = all.filter(function (u) {
			return u && String(u.userid) === String(unit.userid) && (u.slot === undefined || unit.slot === undefined || String(u.slot) === String(unit.slot));
		});
		if (mine.every(function (u) { return /^\d+$/.test(String(u.id)); })) mine.sort(function (a, b) { return Number(a.id) - Number(b.id); });
		return mine;
	},

	//a flight's crafts: every craft in game, the one card of a lobby flight standing for flightSize
	podCraftCount: function podCraftCount(flight: Ship) {
		return Math.max(this.systemsOf(flight).filter(Boolean).length, parseInt(flight.flightSize, 10) || 1);
	},

	/* "If any of his own ship's breaching pods attack an opponent, they gain a +1 bonus on any attack table": as many of his player's
	   breaching pods as his ship's Pod Allowance, in fleet order, craft by craft - fixed, a lost pod's share passing to nobody (user rulings
	   2026-10-23); several Troop Leader ships of one player add up. Own team only (his list is theirs alone). ⚠️ MIRROR PAIR with
	   Officers::troopAidedCraft (PHP). */
	troopAidedCraft: function troopAidedCraft(flight: Ship, craft: Fighter, turn: number) {
		let self = this;
		let fleet = this.fleetOf(flight);
		let allowance = 0;
		fleet.forEach(function (unit) {
			if (unit.flight) return;
			self.listFor(unit).forEach(function (entry) {
				if (entry.id !== 'OFF_TROOP' || !self.serves(entry, turn)) return;
				allowance += (entry.pods !== undefined) ? (parseInt(entry.pods, 10) || 0) : self.podAllowance(unit);
			});
		});
		if (allowance < 1) return false;
		let index = this.systemsOf(flight).filter(Boolean).indexOf(craft) + 1;
		let n = 0;
		let pods = fleet.filter(function (unit) { return self.isBreachingPod(unit); });
		for (const pod of items(pods)) {
			for (let k = 1; k <= this.podCraftCount(pod); k++) {
				if (++n > allowance) return false;
				if (String(pod.id) === String(flight.id) && k === index) return true; //by id: a lobby window may hold a copy
			}
		}
		return false;
	},

	/* What his officers give a party from this pod's craft on its d10s: -3 while an Expert Troop Leader serves in it (his ship's 1 among
	   it - user ruling), else -1 while a Troop Leader ship counts it among its pods, else 0. ⚠️ MIRROR PAIR with Officers::troopBonus (PHP). */
	troopBonus: function troopBonus(flight: Ship, craft: Fighter, turn: number) {
		let self = this;
		if (this.onPost(flight, craft.id).some(function (entry) { return entry.id === 'OFF_TRPOD' && self.serves(entry, turn); })) return -this.TROOP_POD_BONUS;
		return this.troopAidedCraft(flight, craft, turn) ? -this.TROOP_SHIP_POD_BONUS : 0;
	},

	/* The lobby's preview of "all bulkheads on the ship are considered to have 1 extra box": lobbyEnhancements.apply adds it once per build
	   (its maxhealth is read in too many places for a read-time preview), and dropDestroyedPosts takes it back with a refunded officer. In
	   game the server sends each Bulkhead's boxes. `sign` +1 or -1. */
	troopBulkheads: function troopBulkheads(ship: ShipBlueprint, sign: number) {
		let boxes = sign * this.TROOP_BULKHEAD_BOXES;
		this.systemsOf(ship).forEach(function (s) {
			if (s && s.name === 'Bulkhead') s.maxhealth = (parseInt(s.maxhealth, 10) || 0) + boxes;
		});
	},

	/* Expert Evader (user request 2026-10-20): may this flight order an Evade - the Firing-phase movement order
	   (movement.js canEvade / doEvade) without which he does nothing. Own team only, through his list.
	   ⚠️ MIRROR PAIR with Officers::mayEvade (PHP). */
	canEvade: function canEvade(ship: Ship) {
		return !!(ship && ship.flight && this.isActive(ship, 'OFF_EVAD'));
	},

	/* ...and his -1 OB while the Evade row is still the client's own (id -1): once it has been sent, the server's
	   load applies it (Officers::applyEvader) and the row comes back with its real id. Read by displayStat and the
	   hit chance (weaponManager.computeOEW). A row that Cancel takes away takes the -1 with it. */
	pendingEvadeOb: function pendingEvadeOb(ship: Ship) {
		if (!this.canEvade(ship) || !window.gamedata) return 0;
		for (const move of Object.values(ship.movement || [])) {
			if (move && move.type === 'evade' && move.turn == window.gamedata.turn && move.id == -1) return 1;
		}
		return 0;
	},

	/* Expert Anticipator (Stage 23): may this SHIP make its one Firing-phase turn (movement.js canAnticipate / canTurn) - never with
	   a unit attached to it, which only the Movement phase moves with its host. Own team only, through his list.
	   ⚠️ MIRROR PAIR with Officers::mayAnticipate (PHP). */
	canAnticipate: function canAnticipate(ship: Ship) {
		if (!ship || ship.flight) return false;
		if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) return false;
		return this.isActive(ship, 'OFF_ANTI');
	},

	/* ------------------------------------------------------------------ Expert Political Officer (Stage 25) */

	/* The four experts one of whom he brings at no cost, in registry order - which a tie for the dearest goes by.
	   ⚠️ MIRROR PAIR with Officers::$politicalExperts (PHP). */
	POLITICAL_EXPERTS: ['OFF_HELM', 'OFF_SCAN', 'OFF_ENG', 'OFF_NAV'] as string[],
	POLITICAL_ARMOUR_SYSTEMS: 5, //⚠️ MIRROR of Officers::POLITICAL_ARMOUR_SYSTEMS (PHP)

	/* Which of the four costs nothing: with a Political Officer bought, the DEAREST of them bought - the first on a tie; null with no
	   Political Officer or none of them. `rows`: [{id, count, price}] - a ship's own rows (shipRows), or a buy dialog's spinners
	   (confirm.isFreeExpert). ⚠️ MIRROR PAIR with Officers::freeExpertId (PHP). */
	freeExpertId: function freeExpertId(rows: ShipLevelRow[]) {
		let bought = function (id: string) {
			return rows.filter(function (row) { return row.id === id && row.count > 0; })[0] || null;
		};
		if (!bought('OFF_POL')) return null;
		let best = null as string | null; // assigned inside the callback below
		let bestPrice = -1;
		this.POLITICAL_EXPERTS.forEach(function (id) {
			let row = bought(id);
			if (row && row.price > bestPrice) {
				best = id;
				bestPrice = row.price;
			}
		});
		return best;
	},

	//a ship's rows as freeExpertId and (Stage 29, with each level's price step) ballisticFreeRounds read them
	shipRows: function shipRows(ship: ShipBlueprint): ShipLevelRow[] {
		let rows = (ship && Array.isArray(ship.enhancementOptions)) ? ship.enhancementOptions : [];
		return rows.filter(function (row) { return row && typeof row[0] === 'string'; }).map(function (row) {
			return { id: row[0], count: parseInt(row[2]!, 10) || 0, price: parseFloat(row[4]!) || 0, step: parseFloat(row[5]!) || 0 };
		});
	},

	//what the free expert would have cost this ship - the points it is spared (0 without one)
	politicalDiscount: function politicalDiscount(ship: ShipBlueprint) {
		let rows = this.shipRows(ship);
		let free = this.freeExpertId(rows);
		return free ? (rows.filter(function (row) { return row.id === free; })[0] as ShipLevelRow).price : 0; // TYPE-ODDITY: the free officer's row is assumed present
	},

	/* One bought ship-level row's points for the fleet list (gamelobby enhancementLines): 0 for the free expert, else `cost` - less, on an
	   ammunition row, the rounds an Expert Ballistic Officer makes free (Stage 29, ballisticFreeRounds). Stage 30: 0 for an Expert
	   Quartermaster's free Improved Reactor or Jump Accelerator, and less his free rounds on an ammunition row (quartermasterFreeRounds). */
	shipRowCost: function shipRowCost(ship: ShipBlueprint, entry: EnhancementOption, cost: number) {
		let rows = this.shipRows(ship);
		if (entry && entry[0] === this.freeExpertId(rows)) return 0;
		if (entry && this.QM_SHIP_REFITS.indexOf(entry[0]) !== -1) {
			let refit = this.quartermasterRefit(ship, rows);
			if (refit && refit.option === entry[0]) return 0;
		}
		let free = entry ? (this.ballisticFreeRounds(rows, ship && ship.ballisticPicks).saved[entry[0]] || 0)
			+ (this.quartermasterFreeRounds(rows, ship && ship.quartermasterPicks, ship && ship.ballisticPicks).saved[entry[0]] || 0) : 0;
		return free ? cost - free : cost;
	},

	/* ⭐ Which Hardened Armour is free, as the indexes of ship.systemEnhancements: with a Political Officer bought and his C&C standing,
	   the POLITICAL_ARMOUR_SYSTEMS dearest SYS_HARM rows that are not on Structure, a tie to the lower system id. Priced by the offer
	   (the blueprint, D10). ⚠️ MIRROR PAIR with Officers::freeArmourRows (PHP). */
	freeArmourRows: function freeArmourRows(ship: ShipBlueprint) {
		let free: Record<number, boolean> = {};
		if (!this.armourFreeOpen(ship)) return free;
		this.armourCandidates(ship).slice(0, this.POLITICAL_ARMOUR_SYSTEMS).forEach(function (c) { free[c.index] = true; });
		return free;
	},

	/* his armour's candidates - every bought Hardened Armour not on Structure, dearest first ({index, price, id}) - but one an Expert
	   Quartermaster's free refit already spares (Stage 30: his comes first, as on the server - Officers::priceFreeRefits) */
	armourCandidates: function armourCandidates(ship: ShipBlueprint) {
		let list: ArmourCandidate[] = [];
		let spared = this.quartermasterSpared(ship);
		window.systemEnhancements.rows(ship).forEach(function (row, i) {
			if (!row || row[0] !== 'SYS_HARM' || (parseInt(row[2]!, 10) || 0) < 1 || spared[i] !== undefined) return;
			let system = window.systemEnhancements.systemById(ship, row[6]);
			if (!system || system.name === 'structure') return;
			let offer = window.systemEnhancements.offerFor(ship, row[6], 'SYS_HARM');
			list.push({ index: i, price: window.systemEnhancements.priceFor(offer, row[2]), id: parseInt(row[6]!, 10) });
		});
		return list.sort(function (a, b) { return (b.price - a.price) || (a.id - b.id); });
	},

	/* The free refits priced again - an Expert Quartermaster's free refit (its levels spared taken off), then a Political Officer's free
	   Hardened Armour among the rest (0), every other row of those kinds its offer's price - so a row that WAS free and is no longer (a dearer
	   reactor bought since) is paid again. systemEnhancements.totalCost runs it before it sums the bucket, so every write prices them as the
	   server's sanitiser will (Officers::priceFreeRefits). A row no longer offered keeps what it was priced at. */
	priceFreeRefits: function priceFreeRefits(ship: ShipBlueprint) {
		if (!ship || !window.systemEnhancements || !Array.isArray(ship.systemEnhancements)) return;
		let self = this;
		let spared = this.quartermasterSpared(ship);
		let free = this.freeArmourRows(ship);
		ship.systemEnhancements.forEach(function (row, i) {
			if (!row || self.QM_REFITS.indexOf(row[0]) === -1) return; //his four per-system kinds - Hardened Armour among them
			let offer = window.systemEnhancements.offerFor(ship, row[6], row[0]);
			if (offer) row[4] = free[i] ? 0 : window.systemEnhancements.priceFor(offer, row[2]) - (spared[i] || 0);
		});
	},

	/* What buying a Hardened Armour on `system` would add to the ship (the system menu's price): its offer's price, less what his five
	   free ones absorb - free while fewer than five are placed, and past that the cheapest of them goes back to full price. */
	armourNextCost: function armourNextCost(ship: Ship, system: ShipSystem, price: number) {
		if (!this.armourFreeOpen(ship) || !system || system.name === 'structure') return price;
		let max = this.POLITICAL_ARMOUR_SYSTEMS;
		let top = function (prices: number[]) {
			return prices.slice().sort(function (a, b) { return b - a; }).slice(0, max)
				.reduce(function (sum, p) { return sum + p; }, 0);
		};
		let prices = this.armourCandidates(ship).map(function (c) { return c.price; });
		return price - (top(prices.concat([price])) - top(prices));
	},

	//does this ship have a Political Officer whose free armour applies (bought, his C&C standing)?
	armourFreeOpen: function armourFreeOpen(ship: ShipBlueprint) {
		if (!ship || ship.flight || !window.systemEnhancements || !Array.isArray(ship.enhancementOptions) || !this.isBought(ship, 'OFF_POL')) return false;
		let cnc = this.findPost(ship, 'cnc');
		return Boolean(cnc) && !this.isPostDestroyed(ship, cnc as ShipSystem); // Boolean() does not narrow
	},

	/* The lobby's line on what he has brought so far - his SystemInfo summary (summaryOf): "Free expert: Expert Navigator. Free
	   Hardened Armour: 3 of 5 placed - the rest go on random systems when the fleet is committed." */
	politicalStatus: function politicalStatus(ship: Ship) {
		let free = this.freeExpertId(this.shipRows(ship));
		let placed = this.armourFreeOpen(ship) ? Object.keys(this.freeArmourRows(ship)).length : 0;
		let text = 'Free expert: ' + (free ? this.label(free, ship) : 'none bought - one is picked at random when the fleet is committed') + '. ';
		text += 'Free Hardened Armour: ' + placed + ' of ' + this.POLITICAL_ARMOUR_SYSTEMS + ' placed';
		return text + (placed < this.POLITICAL_ARMOUR_SYSTEMS ? ' - the rest go on random systems when the fleet is committed.' : '.');
	},

	/* The system menu's Hardened Armour row on his ship (decorateMenuRows): what it costs now (the price it is charged - 0 when free),
	   what buying it would add (armourNextCost), and a note saying so. */
	decorateArmourRow: function decorateArmourRow(ship: Ship, system: ShipSystem, row: EnhancementMenuRow) {
		if (row.enhID !== 'SYS_HARM' || !this.armourFreeOpen(ship)) return;
		if (system.name === 'structure') {
			row.note = 'The ' + this.label('OFF_POL', ship) + '\'s free Hardened Armour cannot go on Structure.';
			return;
		}
		let bought = window.systemEnhancements.rowFor(ship, system.id, 'SYS_HARM');
		if (bought) row.price = parseFloat(bought[4]!) || 0;
		else row.nextPrice = this.armourNextCost(ship, system, row.nextPrice);
		let placed = Object.keys(this.freeArmourRows(ship)).length;
		row.note = this.label('OFF_POL', ship) + ': ' + this.POLITICAL_ARMOUR_SYSTEMS + ' Hardened Armour free (the dearest, not on Structure) - '
			+ placed + ' placed; any left are placed at random when the fleet is committed.';
	},

	/* May this ship's Expert Political Officer give his speech now, from `system` - the C&C he is posted in (declarationCnc; a hull with two
	   C&Cs orders it on his alone): the Firing phase, his own team's ship, he serves and has not spoken
	   yet (`abilities`, the server's). Through his list, so never an enemy's. ⚠️ MIRROR PAIR with Officers::speakerIndex (PHP). */
	canSpeak: function canSpeak(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !system || !window.gamedata || window.gamedata.gamephase != 3) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).some(function (entry) {
			return entry.id === 'OFF_POL' && String(entry.post) === String(system.id) && self.serves(entry, turn)
				&& !(entry.abilities && entry.abilities.speech);
		});
	},

	/* ------------------------------------------------------------------ Expert Warrior (Stage 28) */

	CHARGE_HIT: 2,  //⚠️ MIRROR of Officers::CHARGE_HIT (PHP)
	CHARGE_MIN_HEXES: 4,  //⚠️ MIRROR of Officers::CHARGE_MIN_HEXES (PHP) - "at least 4 hexes towards the enemy"

	//this ship's Expert Warrior entry if he serves now, or null - through his list, so never an enemy's
	warriorEntry: function warriorEntry(ship: Ship) {
		if (!ship || ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (entry) { return entry.id === 'OFF_WARR' && self.serves(entry, turn); })[0] || null;
	},

	//Is this C&C an Expert Warrior's post? Its `active` is then his Supreme Anticipation, not a speech (CnC.doIndividualNotesTransfer, model/system/baseSystems.js)
	isWarriorPost: function isWarriorPost(ship: Ship, system: ShipSystem) {
		if (!ship || !system) return false;
		return this.listFor(ship).some(function (entry) { return entry.id === 'OFF_WARR' && String(entry.post) === String(system.id); });
	},

	/* What his charge adds to the hit chance of one of his ship's shots, in d20 units: +2 at the unit it holds against this turn (`charged`,
	   judged by the server), with every weapon but the ram. His standing +1 is fire control (fireControlRaise; in game the server's).
	   ⚠️ MIRROR PAIR with Officers::chargeHitBonus (PHP). */
	chargeHitBonus: function chargeHitBonus(ship: Ship, weapon: Weapon, target: Ship) {
		let entry = this.warriorEntry(ship);
		if (!entry || !target || !weapon || weapon.isRammingAttack) return 0;
		return (entry.charged !== undefined && entry.charged !== null && String(entry.charged) === String(target.id)) ? this.CHARGE_HIT : 0;
	},

	/* May his precision strike still be made this turn: not spent on an earlier turn, and no other of his abilities this turn - not a charge
	   (its movement row), not his Supreme Anticipation (spent, or ordered now - his C&C's `active`). */
	precisionOpen: function precisionOpen(ship: Ship) {
		let entry = this.warriorEntry(ship);
		if (!entry) return false;
		let turn = this.currentTurn();
		let spent = entry.abilities || {};
		let on = function (key: string) { return spent[key] !== undefined && spent[key] !== null ? (parseInt(spent[key], 10) || 0) : null; };
		if (on('precision') !== null && on('precision')! < turn) return false;
		if (on('anticipation') === turn) return false;
		let cnc = this.systemById(ship, entry.post);
		if (cnc && cnc.active && window.gamedata && window.gamedata.gamephase == 3) return false;
		return !(window.shipManager && window.shipManager.movement && typeof window.shipManager.movement.getChargeRow === 'function'
			&& window.shipManager.movement.getChargeRow(ship));
	},

	/* Is this weapon's called shot his precision strike - "a single 'called shot', with only one weapon": his ship's first called shot, so of this
	   turn's the one by his lowest-numbered weapon (the server prices them in that order). `called`: the shot asked about is a standard called
	   shot. ⚠️ MIRROR PAIR with Officers::precisionShot (PHP). */
	precisionWeapon: function precisionWeapon(ship: Ship, weapon: Weapon, called: boolean) {
		if (!ship || !weapon || ship.flight || weapon.isRammingAttack || !this.bonusCall(weapon, called) || !this.precisionOpen(ship)) return false;
		let mine = parseInt(weapon.id, 10);
		let turn = this.currentTurn();
		let self = this;
		return !this.systemsOf(ship).some(function (other) {
			if (!other || !other.weapon || other.isRammingAttack || parseInt(other.id, 10) >= mine) return false;
			return (other.fireOrders || []).some(function (order: FireOrder) {
				if (!order || order.turn != turn || !(parseInt(order.calledid, 10) > 0) || String(order.type).indexOf('ntercept') !== -1) return false;
				if (self.hasFixedFireControl(other, order.firingMode)) return false;
				let target = window.gamedata && typeof window.gamedata.getShip === 'function' ? window.gamedata.getShip(order.targetid) : null;
				let calledSystem = (target && window.shipManager) ? window.shipManager.systems.getSystem(target, order.calledid) : null;
				return Boolean(calledSystem) && (calledSystem as ShipSystem).targetProfile == null; // checked by Boolean() first
			});
		});
	},

	//...and what it adds to that shot: the called shot penalty taken off again, doubled against a base as the penalty is (Officers::precisionStrike)
	precisionStrike: function precisionStrike(ship: Ship, weapon: Weapon, target: Ship, called: boolean) {
		if (!this.precisionWeapon(ship, weapon, called)) return 0;
		let waived = -(Number(weapon.calledShotMod) || 0);
		return (target && target.base) ? 2 * waived : waived;
	},

	/* May this ship declare a charge now (movement.js canCharge, its Charge icon): his own team's, he serves, and he has not charged on an earlier
	   turn. Through his list, so never an enemy's. ⚠️ MIRROR PAIR with Officers::validateCharge's test (PHP). */
	canCharge: function canCharge(ship: Ship) {
		let entry = this.warriorEntry(ship);
		if (!entry || (window.gamedata && typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship))) return false;
		let spent = entry.abilities ? entry.abilities.charge : undefined;
		return spent === undefined || spent === null || (parseInt(spent, 10) || 0) >= this.currentTurn();
	},

	/* May he order his Supreme Anticipation now, from `system` - the C&C he is posted in (declarationCnc): the Firing Phase, his own team's ship,
	   he serves, it is unspent, and his ship did not charge this turn ("cannot do more than one of them in a given turn").
	   ⚠️ MIRROR PAIR with Officers::anticipatorIndex (PHP). */
	canAnticipateSupreme: function canAnticipateSupreme(ship: Ship, system: ShipSystem) {
		if (!system || !window.gamedata || window.gamedata.gamephase != 3) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		let entry = this.warriorEntry(ship);
		if (!entry || String(entry.post) !== String(system.id)) return false;
		if (entry.abilities && entry.abilities.anticipation !== undefined && entry.abilities.anticipation !== null) return false;
		return !(window.shipManager && window.shipManager.movement && typeof window.shipManager.movement.getChargeRow === 'function'
			&& window.shipManager.movement.getChargeRow(ship));
	},

	/* --- The Firing-phase toggles on his own ship's tooltip (shipTooltipFireMenu.js; they replaced the C&C's Activate box, user request 2026-11-01):
	   an Expert Political Officer's speech and an Expert Warrior's Supreme Anticipation, each offered while canSpeak / canAnticipateSupreme says he
	   may - grey until ordered, then in his colour with a glow (styles/shipTooltip.css). The order is his C&C's `active`, posted at the commit
	   (CnC.doIndividualNotesTransfer) and judged by the server (Officers::saveSpeech / anticipatorIndex). */
	DECLARATION_OFFICERS: { speech: 'OFF_POL', anticipation: 'OFF_WARR' } as Record<string, string>,

	//the C&C `declaration`'s officer serves in on this ship while he may order it now, or null - through his list, so never an enemy's
	declarationCnc: function declarationCnc(ship: Ship, declaration: string) {
		let id = this.DECLARATION_OFFICERS[declaration];
		if (!id || !ship || ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		let entry = this.listFor(ship).filter(function (e) { return e.id === id && self.serves(e, turn); })[0];
		let cnc = entry ? this.systemById(ship, entry.post) : null;
		if (!cnc) return null;
		return (declaration === 'speech' ? this.canSpeak(ship, cnc) : this.canAnticipateSupreme(ship, cnc)) ? cnc : null;
	},

	//is `declaration` ordered for this Firing phase's commit?
	declared: function declared(ship: Ship, declaration: string) {
		let cnc = this.declarationCnc(ship, declaration);
		return Boolean(cnc && cnc.active);
	},

	//the toggle: order it, or take it back - true when it changed
	toggleDeclaration: function toggleDeclaration(ship: Ship, declaration: string) {
		let cnc = this.declarationCnc(ship, declaration);
		if (!cnc) return false;
		cnc.active = !cnc.active;
		return true;
	},

	//the toggle's line in the tooltip: what it gives, or that it is ordered
	declarationInfo: function declarationInfo(ship: Ship, declaration: string) {
		let on = this.declared(ship, declaration);
		if (declaration === 'speech') {
			return this.label('OFF_POL', ship) + (on ? ': Speech! ordered - click to cancel' : ': give a speech - +30 initiative next turn (once per battle)');
		}
		return this.label('OFF_WARR', ship) + (on ? ': Supreme Anticipation ordered - click to cancel' : ': Supreme Anticipation - +50 initiative next turn (once per battle)');
	},

	/* ------------------------------------------------------------------ Expert Software Engineer (Stage 26) */

	//"The specialist must be of the software category" - the Hyach Specialists the user named. ⚠️ MIRROR PAIR with Officers::$softwareSpecialists (PHP).
	SOFTWARE_SPECIALISTS: ['Defence', 'Sensor', 'Targeting', 'Weapon'] as string[],
	SOFTWARE_BFCP: 1, //Officers::SOFTWARE_BFCP

	/* May the player hold one of `computer`'s points back to the Firing phase - its Expert Software Engineer serving in it? The Computer's
	   Firing-phase menu (HyachComputer.firingMode) and the Initial Orders commit's unassigned-BFCP warning (bfcpHeldBack) ask it. Through his
	   list, so never an enemy's. ⚠️ MIRROR PAIR with Officers::holdsFiringBFCP (PHP). */
	holdsFiringBFCP: function holdsFiringBFCP(ship: Ship, computer?: Pick<ShipSystem, 'id'> | null) {
		if (!ship || !computer) return false;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).some(function (entry) {
			return entry.id === 'OFF_SOFT' && String(entry.post) === String(computer.id) && self.serves(entry, turn);
		});
	},

	//Is what Initial Orders leaves unassigned no more than the point he may hold to the Firing phase? Then the commit does not warn about it.
	bfcpHeldBack: function bfcpHeldBack(ship: Ship, computer: Pick<ShipSystem, 'id' | 'output' | 'BFCPtotal_used'>) {
		if (!this.holdsFiringBFCP(ship, computer)) return false;
		return (Number(computer.output) || 0) - (Number(computer.BFCPtotal_used) || 0) <= this.SOFTWARE_BFCP;
	},

	/* In the lobby: his +1 BFCP on his Computer, 0 anywhere else - in game the server raised `output`. The tooltip's BFCP line shows it
	   (bfcpLine). ⚠️ MIRROR PAIR with Officers::applySoftwareEngineer (PHP). */
	computerBonus: function computerBonus(ship: Ship, system: ShipSystem) {
		if (!system) return 0;
		let serving = this.servingDerived(ship);
		for (const entry of serving) {
			if (entry.id === 'OFF_SOFT' && String(entry.post) === String(system.id)) return this.SOFTWARE_BFCP;
		}
		return 0;
	},

	//the Computer's "Bonus Fire Control Points (BFCP)" line, "used/total", with the lobby's preview of his point
	bfcpLine: function bfcpLine(ship: Ship, system: ShipSystem, value: DataValue) {
		let bonus = this.computerBonus(ship, system);
		let parts = String(value).split('/');
		if (!bonus || parts.length !== 2) return value;
		return parts[0] + '/' + ((parseFloat(parts[1]!) || 0) + bonus);
	},

	/* The software Specialists his ship may use a second time now: the server's list (Officers::specialistReuse - each used once, on an
	   earlier turn; none once one has been used twice), sent to his own team while he serves. [] without him. */
	specialistReuseList: function specialistReuseList(ship: Ship) {
		let turn = this.currentTurn();
		let self = this;
		let entry = this.listFor(ship).filter(function (e) { return e.id === 'OFF_SOFT' && self.serves(e, turn); })[0];
		return (entry && Array.isArray(entry.reuse)) ? entry.reuse : [];
	},

	/* May `type` be used again this turn, through him: on the server's list, and no OTHER Specialist of that list already being used again
	   this turn ("This only works for one specialist per scenario")? HyachSpecialists canUse / canDecrease and the Specialists menu ask it. */
	specialistReusable: function specialistReusable(ship: Ship, specialists: ShipSystem | undefined, type: string) {
		let list = this.specialistReuseList(ship);
		if (list.indexOf(type) === -1) return false;
		let used: Record<string, number> = (specialists && specialists.specAllocatedCount) ? specialists.specAllocatedCount : {};
		return !list.some(function (other) { return other !== type && countOf(used, other) > 0; });
	},

	/* "Officers (2)" - the one line the ship window's gold Enhancements block shows for them (user request
	   2026-10-11: a count, like "System Enhancements (n)", the detail living on each post's tooltip). Own
	   team only, through listFor; null with none aboard.
	   A FLIGHT in the LOBBY names him instead ("Expert Dogfighter"; user request 2026-10-11): a flight
	   carries one officer at most (D9), so a count says less than his name - or "Expert Pilot (3)" for
	   pilots bought as a count (Stage 18). In game it stays a count. */
	summaryLine: function summaryLine(ship: Ship) {
		let list = this.listFor(ship);
		if (list.length === 0) return null;
		if (ship.flight && window.gamedata && window.gamedata.gamephase === -2) {
			let same = list.filter(function (entry) { return entry.id === firstOf(list).id; }).length;
			return this.label(firstOf(list).id, ship) + (same > 1 ? ' (' + same + ')' : '');
		}
		return 'Officers (' + list.length + ')';
	},

	/* ------------------------------------------------------------------ Expert Ballistic Officer (Stage 29) */

	BALLISTIC_RANGE: 5, //⚠️ MIRROR of Officers::BALLISTIC_RANGE (PHP) - the lobby's own figure; in game the server publishes it (distanceRangeBonus)
	BALLISTIC_EXTRA_ROUND: 1, //...BALLISTIC_EXTRA_ROUND - the lobby's preview of what the commit writes
	/* The magazine rounds that take two slots, never a free pick ("single-space (1 slot, e.g. not ammo like Starburst missiles which take 2
	   slots)"). ⚠️ MIRROR PAIR with the server's round sizes (Officers::paidPickTypes reads AmmoMissileK / AmmoMissileM's `size`). */
	BALLISTIC_TWO_SLOT: ['AMMO_K', 'AMMO_M'] as string[],

	/* A system his `needs` counts: a magazine-fed ballistic launcher (a missile rack, a Bomb Rack, a mine launcher - checkAmmoMagazine), or a
	   ballistic weapon keeping its own count of rounds (a Proximity Laser, a Limpet Bore). Never the jump drive. A launcher counts only where its
	   magazine has ordnance to buy (hasMagazineOrdnance - user ruling after play test 4512). ⚠️ MIRROR PAIR with Officers::hasCountedBallisticAmmo (PHP). */
	isCountedBallistic: function isCountedBallistic(system: ShipSystem) {
		if (!system || !system.weapon || !system.ballistic || system.name === 'jumpEngine') return false;
		return system.checkAmmoMagazine === true || (parseInt(system.ammunition, 10) || 0) > 0;
	},

	//has this hull ordnance for its magazine - an ammunition offer in its blueprint? ⚠️ MIRROR PAIR with Officers::hasMagazineOrdnance (PHP)
	hasMagazineOrdnance: function hasMagazineOrdnance(ship: ShipBlueprint) {
		return (ship && Array.isArray(ship.enhancementOptions) ? ship.enhancementOptions : []).some(function (row) {
			return row && typeof row[0] === 'string' && /^(AMMO_|MINE_|SHELL_)/.test(row[0]);
		});
	},

	/* An ordnance row's limit with him bought, in the buy dialog: the offer's own rule on the magazine his slots enlarge - "the per-type limit is
	   simply derived from the magazine total" (user ruling after play test 4512): as many rounds of its size as fit (Starburst and Multiwarhead
	   two slots), a tenth of them for Stealth and Homing missiles. A Solyrn's Heavy 280 -> 290, its Stealth 28 -> 29. `max` (the offer's) for
	   anything else. ⚠️ MIRROR PAIR with Enhancements::setEnhancementOptionsShip's ammunition limits - officersHarness writes
	   ballisticLimitsFixture.json from the server's own offers on an enlarged magazine, and the client harness compares every row. */
	BALLISTIC_TENTH: ['AMMO_S', 'AMMO_HM'] as string[],
	ballisticRowLimit: function ballisticRowLimit(ship: Ship, id?: string, max?: number) {
		let slots = ship ? (parseInt(ship.ballisticSlots, 10) || 0) : 0;
		if (!slots || typeof id !== 'string' || !/^(AMMO_|MINE_)/.test(id)) return max;
		let magazine = this.systemsOf(ship).filter(function (s) { return s && s.name === 'ammoMagazine'; })[0];
		if (!magazine) return max;
		let fit = Math.floor(((parseInt(magazine.capacity, 10) || 0) + slots) / (this.BALLISTIC_TWO_SLOT.indexOf(id) !== -1 ? 2 : 1));
		return this.BALLISTIC_TENTH.indexOf(id) !== -1 ? fit / 10 : fit;
	},

	/* A row whose rounds may be his free picks: an AMMO_ row with a price on this hull, never Basic, never a two-slot round (user ruling
	   2026-10-24). ⚠️ MIRROR PAIR with Officers::paidPickTypes (PHP), which the commit's fill uses. */
	isBallisticPick: function isBallisticPick(id?: string, price?: number) {
		return typeof id === 'string' && id.indexOf('AMMO_') === 0 && id !== 'AMMO_B' && this.BALLISTIC_TWO_SLOT.indexOf(id) === -1 && (Number(price) || 0) > 0;
	},

	/* ⭐ HIS FREE MISSILES - "any missiles the player buys are free up to the number of missile racks on the ship ... the most expensive
	   missile ammos are free" (the user's note): with him bought, the `picks` DEAREST rounds of the pickable rows (isBallisticPick) cost
	   nothing - each round at its own level's price (price + level x step, as the buy dialog charges it), a tie to the lower id (the dialog
	   and the fleet list hold their rows in different orders; only the split of a tie between rows depends on it, never the total).
	   `rows`: [{id, count, price, step}] - a ship's own (shipRows) or a buy dialog's spinners (confirm.dialogRows);
	   `picks`: the static blueprint's ballisticPicks. Returns {free: {id: rounds}, saved: {id: points}, discount: points}. The commit rolls
	   whatever is left unpicked (Officers::placeBallisticPicks), so a player who buys none still gets them. */
	ballisticFreeRounds: function ballisticFreeRounds(rows: ShipLevelRow[], picks: number | string | undefined): FreeRounds {
		let out: FreeRounds = { free: {}, saved: {}, discount: 0 };
		picks = parseInt(picks, 10) || 0;
		if (picks <= 0 || !rows.some(function (row) { return row.id === 'OFF_BALL' && row.count > 0; })) return out;
		let self = this;
		let rounds: PricedRound[] = [];
		rows.forEach(function (row) {
			if (!self.isBallisticPick(row.id, row.price)) return;
			for (let level = 0; level < row.count; level++) rounds.push({ id: row.id, price: row.price + level * (row.step || 0) });
		});
		rounds.sort(function (a, b) { return (b.price - a.price) || (a.id < b.id ? -1 : (a.id > b.id ? 1 : 0)); });
		rounds.slice(0, picks).forEach(function (round) {
			out.free[round.id] = (out.free[round.id] || 0) + 1;
			out.saved[round.id] = (out.saved[round.id] || 0) + round.price;
			out.discount += round.price;
		});
		return out;
	},

	//what his free rounds spare this ship, in points (0 without him) - setShipLevelRow moves pointCost by it when he comes or goes
	ballisticDiscount: function ballisticDiscount(ship: ShipBlueprint) {
		return ship ? this.ballisticFreeRounds(this.shipRows(ship), ship.ballisticPicks).discount : 0;
	},

	//is he bought on this LOBBY ship (its rows, as the server's raiseMagazines reads them)? false in game, where the server applied him
	ballisticAboard: function ballisticAboard(ship: Ship) {
		return this.isDerived(ship) && this.listFor(ship).some(function (entry) { return entry.id === 'OFF_BALL'; });
	},

	//the magazine slots he adds (the static blueprint's ballisticSlots) - in the lobby, while he is bought; in game the payload's capacity has them
	ballisticSlots: function ballisticSlots(ship: Ship) {
		return this.ballisticAboard(ship) ? (parseInt(ship.ballisticSlots, 10) || 0) : 0;
	},

	/* ⭐ HIS +5 - what a ballistic weapon of this ship adds to its distance range (never its launch range), never a Proximity Laser: in game
	   the number the server published to every viewer while he serves (Officers::addForJson), in the lobby his own while he would serve.
	   ⚠️ MIRROR PAIR with Officers::distanceRangeBonus (PHP). */
	distanceRangeBonus: function distanceRangeBonus(ship: Ship, weapon: ShipSystem) {
		if (!ship || !weapon || !weapon.ballistic || weapon.name === 'ProximityLaserNew' || weapon.name === 'jumpEngine') return 0;
		if (ship.distanceRangeBonus !== undefined) return parseInt(ship.distanceRangeBonus, 10) || 0;
		return this.servingDerived(ship).some(function (entry) { return entry.id === 'OFF_BALL'; }) ? this.BALLISTIC_RANGE : 0;
	},

	/* A ballistic weapon's Range line ("30/70", or "30" where the distance range is the launch range) with his +5 on the distance part:
	   "30/75", "30/35". Anything not in that shape, or a range of 0 (unlimited), is left as it is. */
	ballisticRangeLine: function ballisticRangeLine(ship: Ship, system: ShipSystem, value: DataValue) {
		let bonus = this.distanceRangeBonus(ship, system);
		let parts = bonus ? /^\s*(\d+)\s*(?:\/\s*(\d+))?\s*$/.exec(String(value)) : null;
		if (!parts) return value;
		let launch = parseInt(parts[1]!, 10);
		let distance = Math.max(launch, parts[2] !== undefined ? parseInt(parts[2]!, 10) : 0);
		if (distance <= 0) return value;
		return launch + '/' + (distance + bonus);
	},

	//in the lobby: a counted weapon's Ammunition line with the round the commit will give it (in game the server's count has it)
	ballisticAmmunitionLine: function ballisticAmmunitionLine(ship: Ship, system: ShipSystem, value?: DataValue) {
		if (!this.ballisticAboard(ship) || system.checkAmmoMagazine === true || !this.isCountedBallistic(system)) return value;
		let n = parseInt(value, 10);
		return isNaN(n) ? value : n + this.BALLISTIC_EXTRA_ROUND;
	},

	//in the lobby: the magazine's "Total rounds: 280/280" with his slots - 280/290 (in game the server's capacity has them)
	ballisticMagazineSpecial: function ballisticMagazineSpecial(ship: Ship, value: DataValue) {
		let slots = this.ballisticSlots(ship);
		if (!slots) return value;
		return String(value).replace(/Total rounds: (\d+)\/(\d+)/, function (all, rounds, capacity) {
			return 'Total rounds: ' + rounds + '/' + ((parseInt(capacity, 10) || 0) + slots);
		});
	},

	/* ------------------------------------------------------------------ Expert Quartermaster (Stage 30) */

	/* The six refits one of which he brings at no cost, in the rules' order - which a tie for the dearest goes by - and the two of them that are
	   ship-level rows (the rest are bought per system). ⚠️ MIRROR PAIR with Officers::$quartermasterRefits (PHP). */
	QM_REFITS: ['SYS_GSGT', 'SYS_ADT', 'IMPR_REA', 'SYS_THR', 'SYS_HARM', 'JUMP_ACC'] as string[],
	QM_SHIP_REFITS: ['IMPR_REA', 'JUMP_ACC'] as string[],
	QM_REFIT_LABELS: { SYS_GSGT: 'Gunsights', SYS_ADT: 'Advanced Defensive Targeting', IMPR_REA: 'Improved Reactor', SYS_THR: 'Improved Thrust Rating',
		SYS_HARM: 'Hardened Armour', JUMP_ACC: 'Jump Accelerator' } as Record<string, string>,
	QM_REFIT_SYSTEMS: 2, //⚠️ MIRROR of Officers::QM_REFIT_SYSTEMS (PHP) - "any two weapons", "any two thrusters", two armoured systems

	/* ⭐ HIS FREE REFIT - of the six, the DEAREST bought, as the server rules it: Gunsights, Advanced Defensive Targeting, Improved Thrust - the
	   two dearest systems bought it, each at its dearest level; Hardened Armour - the dearest two on one side (a tie to the lower location),
	   never Structure or a Primary system; the Improved Reactor or the Jump Accelerator - its row. A tie to the first in QM_REFITS, a tie between
	   systems to the lower id. `rows`: the ship-level rows [{id, count, price}] - the ship's own (shipRows) or a buy dialog's (confirm.dialogRows);
	   the refits are ship.systemEnhancements, priced by their offers (the blueprint, D10). null without him bought, with his C&C destroyed before
	   battle or with none of the six; else {option, free: {row index: points spared}, placed, location, points}. `anyPost`: never mind his
	   C&C (the ship-level saving - quartermasterShipSaving: the refund of an officer on a destroyed post is dropDestroyedPosts' business,
	   which reads the saving AFTER the editor has marked the post destroyed).
	   ⚠️ MIRROR PAIR with Officers::quartermasterRefit (PHP). */
	quartermasterRefit: function quartermasterRefit(ship: ShipBlueprint, rows: ShipLevelRow[], anyPost?: boolean): QmRefit | null {
		if (!ship || ship.flight || !rows.some(function (row) { return row.id === 'OFF_QM' && row.count > 0; })) return null;
		let cnc = this.findPost(ship, 'cnc');
		if (!cnc || (!anyPost && this.isPostDestroyed(ship, cnc))) return null;
		let self = this;
		let candidates: Record<string, QmCandidate[]> = {};
		//read, never created: a static blueprint in a buy dialog has no refits, and must not be given an array
		(window.systemEnhancements && Array.isArray(ship.systemEnhancements) ? ship.systemEnhancements : []).forEach(function (row, i) {
			let count = row ? (parseInt(row[2]!, 10) || 0) : 0;
			if (count < 1 || self.QM_REFITS.indexOf(row[0]) === -1) return;
			let system = window.systemEnhancements.systemById(ship, row[6]);
			let offer = window.systemEnhancements.offerFor(ship, row[6], row[0]);
			if (!system || !offer || self.isPostDestroyed(ship, system)) return;
			if (row[0] === 'SYS_HARM' && !self.isQuartermasterArmour(system)) return;
			(candidates[row[0]] = candidates[row[0]] || []).push({ index: i, points: window.systemEnhancements.priceForLevel(offer, count - 1),
				id: parseInt(system.id, 10), location: parseInt(system.location, 10) || 0 });
		});
		let best: QmRefit | null = null;
		this.QM_REFITS.forEach(function (id) {
			let choice: QmRefit | null = null;
			if (self.QM_SHIP_REFITS.indexOf(id) !== -1) {
				let row = rows.filter(function (r) { return r.id === id && r.count > 0; })[0];
				if (row && row.price > 0) choice = { option: id, free: {}, placed: 0, location: null, points: row.price };
			} else {
				choice = self.quartermasterPair(id, candidates[id] || []);
			}
			if (choice && (!best || choice.points > best.points)) best = choice;
		});
		return best;
	},

	//the systems that make one per-system refit's share of his worth most - Hardened Armour's on one side. ⚠️ MIRROR PAIR with Officers::quartermasterPair (PHP)
	quartermasterPair: function quartermasterPair(id: string, list: QmCandidate[]): QmRefit | null {
		let self = this;
		let sides: Record<number, QmCandidate[]> = {};
		list.forEach(function (candidate) {
			let key = (id === 'SYS_HARM') ? candidate.location : 0;
			(sides[key] = sides[key] || []).push(candidate);
		});
		let best: QmRefit | null = null;
		Object.keys(sides).map(Number).sort(function (a, b) { return a - b; }).forEach(function (location) {
			let pair = (sides[location] as QmCandidate[]).slice().sort(function (a, b) { return (b.points - a.points) || (a.id - b.id); }).slice(0, self.QM_REFIT_SYSTEMS); // a key of `sides`
			let free: Record<number, number> = {};
			let points = 0;
			pair.forEach(function (candidate) { free[candidate.index] = candidate.points; points += candidate.points; });
			if (!best || points > best.points) {
				best = { option: id, free: free, placed: pair.length, location: (id === 'SYS_HARM') ? location : null, points: points };
			}
		});
		return best;
	},

	//may his free Hardened Armour go on this system? "Non-structure and non-primary" - ⚠️ MIRROR PAIR with Officers::isQuartermasterArmour (PHP)
	isQuartermasterArmour: function isQuartermasterArmour(system: ShipSystem) {
		return Boolean(system) && system.name !== 'structure' && (parseInt(system.location, 10) || 0) !== 0;
	},

	//the rows his free refit spares on this ship's refits ({row index: points}) - what priceFreeRefits takes off, and the Political Officer's armour never counts
	quartermasterSpared: function quartermasterSpared(ship: ShipBlueprint) {
		let refit = this.quartermasterRefit(ship, this.shipRows(ship));
		return refit ? refit.free : {};
	},

	/* what his free Improved Reactor or Jump Accelerator spares the SHIP-LEVEL bucket (pointCostEnh): 0 when his refit is a system's, or none.
	   Whatever his C&C's state, as the Political Officer's free expert (politicalDiscount) - see quartermasterRefit's `anyPost`. */
	quartermasterShipSaving: function quartermasterShipSaving(ship: ShipBlueprint, rows?: ShipLevelRow[]) {
		let refit = ship ? this.quartermasterRefit(ship, rows || this.shipRows(ship), true) : null;
		return (refit && this.QM_SHIP_REFITS.indexOf(refit.option) !== -1) ? refit.points : 0;
	},

	/* After a refit write (systemEnhancements.set, dropDestroyed): his free refit may have moved between a system and a ship-level row - two
	   Gunsights that outbid his free Improved Reactor make the reactor paid again - so pointCostEnh and pointCost move by what the ship-level
	   saving changed by. `before`: quartermasterShipSaving read before the write. The refit bucket the caller settles itself. */
	settleQuartermaster: function settleQuartermaster(ship: ShipBlueprint, before: number) {
		let delta = before - this.quartermasterShipSaving(ship);
		if (!delta) return;
		ship.pointCostEnh = (parseFloat(ship.pointCostEnh) || 0) + delta;
		ship.pointCost = (parseFloat(ship.pointCost) || 0) + delta;
	},

	/* A row whose rounds may be his free missiles: an AMMO_ row with a price on this hull, never Basic - any size (user ruling 2026-10-24: a
	   two-slot round counts as one missile). ⚠️ MIRROR PAIR with Officers::quartermasterPickTypes (PHP). */
	isQuartermasterPick: function isQuartermasterPick(id?: string, price?: number) {
		return typeof id === 'string' && id.indexOf('AMMO_') === 0 && id !== 'AMMO_B' && (Number(price) || 0) > 0;
	},

	/* ⭐ HIS FREE MISSILES - "two special missiles of any type" for each rack, one for a Class-SO: with him bought, the `picks` DEAREST rounds of the
	   pickable rows (isQuartermasterPick) cost nothing, each at its own level's price, a tie to the lower id - after an Expert Ballistic Officer
	   bought in the same rows has taken his (ballisticFreeRounds): those rounds are not his. `picks` / `ballisticPicks`: the static blueprint's
	   quartermasterPicks / ballisticPicks. Returns ballisticFreeRounds' shape. The commit rolls whatever is left unpicked
	   (Officers::placeQuartermasterMissiles), which counts the rounds past the Ballistic Officer's as these do. */
	quartermasterFreeRounds: function quartermasterFreeRounds(rows: ShipLevelRow[], picks: number | string | undefined, ballisticPicks: number | string | undefined): FreeRounds {
		let out: FreeRounds = { free: {}, saved: {}, discount: 0 };
		picks = parseInt(picks, 10) || 0;
		if (picks <= 0 || !rows.some(function (row) { return row.id === 'OFF_QM' && row.count > 0; })) return out;
		let self = this;
		let taken = this.ballisticFreeRounds(rows, ballisticPicks).free;
		let rounds: PricedRound[] = [];
		rows.forEach(function (row) {
			if (!self.isQuartermasterPick(row.id, row.price)) return;
			for (let level = 0; level < row.count; level++) rounds.push({ id: row.id, price: row.price + level * (row.step || 0) });
		});
		rounds.sort(function (a, b) { return (b.price - a.price) || (a.id < b.id ? -1 : (a.id > b.id ? 1 : 0)); });
		let passed: Record<string, number> = {}; //the Ballistic Officer's are each row's dearest rounds - the first of that id in this order
		rounds.filter(function (round) {
			if ((passed[round.id] || 0) >= (taken[round.id] || 0)) return true;
			passed[round.id] = (passed[round.id] || 0) + 1;
			return false;
		}).slice(0, picks).forEach(function (round) {
			out.free[round.id] = (out.free[round.id] || 0) + 1;
			out.saved[round.id] = (out.saved[round.id] || 0) + round.price;
			out.discount += round.price;
		});
		return out;
	},

	//what he spares this ship's ship-level bucket in points - his free reactor or accelerator, and his free rounds - setShipLevelRow moves pointCost by it
	quartermasterDiscount: function quartermasterDiscount(ship: ShipBlueprint) {
		if (!ship) return 0;
		let rows = this.shipRows(ship);
		return this.quartermasterShipSaving(ship, rows) + this.quartermasterFreeRounds(rows, ship.quartermasterPicks, ship.ballisticPicks).discount;
	},

	//does this LOBBY ship have a Quartermaster whose free refit applies (bought, his C&C standing)?
	quartermasterOpen: function quartermasterOpen(ship: Ship) {
		if (!ship || ship.flight || !window.systemEnhancements || !this.isDerived(ship) || !this.isBought(ship, 'OFF_QM')) return false;
		let cnc = this.findPost(ship, 'cnc');
		return Boolean(cnc) && !this.isPostDestroyed(ship, cnc as ShipSystem); // Boolean() does not narrow
	},

	/* What setting a refit on `system` to `n` levels would move this ship's points by, his free refit (and a Political Officer's armour) included
	   - tried on the ship through the real write (systemEnhancements.set, which re-prices both buckets) and put back exactly as it was. */
	refitTryCost: function refitTryCost(ship: Ship, system: ShipSystem, enhID: string, n: number) {
		let saved = { rows: window.systemEnhancements.clone(window.systemEnhancements.rows(ship)), sysEnh: ship.pointCostSysEnh, enh: ship.pointCostEnh, cost: ship.pointCost };
		let before = (parseFloat(ship.pointCostSysEnh) || 0) + (parseFloat(ship.pointCostEnh) || 0);
		window.systemEnhancements.set(ship, system.id, enhID, n);
		let after = (parseFloat(ship.pointCostSysEnh) || 0) + (parseFloat(ship.pointCostEnh) || 0);
		ship.systemEnhancements = saved.rows;
		ship.pointCostSysEnh = saved.sysEnh;
		ship.pointCostEnh = saved.enh;
		ship.pointCost = saved.cost;
		window.systemEnhancements.syncTooltip(ship);
		return after - before;
	},

	/* The system menu's row of one of his refits (decorateMenuRows): what it costs now (the price it is charged, his part taken off), what one
	   more level would add (refitTryCost - it may outbid his free reactor, or take a free Gunsight's place), and a note saying which is free. */
	decorateQuartermasterRow: function decorateQuartermasterRow(ship: Ship, system: ShipSystem, row: EnhancementMenuRow) {

		if (this.QM_REFITS.indexOf(row.enhID) === -1 || !this.quartermasterOpen(ship)) return;
		let bought = window.systemEnhancements.rowFor(ship, system.id, row.enhID);
		if (bought) row.price = parseFloat(bought[4]!) || 0;
		if (row.count < row.max) row.nextPrice = this.refitTryCost(ship, system, row.enhID, row.count + 1);
		row.note = (row.note ? row.note + ' ' : '') + 'Expert Quartermaster: the dearest of his six refits is free. ' + this.quartermasterRefitText(ship) + '.';
	},

	//"Free refit: Gunsights (2 of 2)" - or what the commit will do with what is missing
	quartermasterRefitText: function quartermasterRefitText(ship: Ship) {
		let refit = this.quartermasterRefit(ship, this.shipRows(ship));
		if (!refit) return 'Free refit: none bought - one is picked at random when the fleet is committed';
		let text = 'Free refit: ' + this.QM_REFIT_LABELS[refit.option];
		if (this.QM_SHIP_REFITS.indexOf(refit.option) !== -1) return text;
		text += ' (' + refit.placed + ' of ' + this.QM_REFIT_SYSTEMS + ')';
		return refit.placed < this.QM_REFIT_SYSTEMS ? text + ' - the other is placed at random when the fleet is committed' : text;
	},

	/* The lobby's line on what he has brought so far - his SystemInfo summary (summaryOf): the free refit, and his free missiles "3 of 4 bought -
	   the rest are picked at random when the fleet is committed". */
	quartermasterStatus: function quartermasterStatus(ship: Ship) {
		let text = this.quartermasterRefitText(ship) + '.';
		let picks = parseInt(ship.quartermasterPicks, 10) || 0;
		if (!picks) return text;
		let free = this.quartermasterFreeRounds(this.shipRows(ship), picks, ship.ballisticPicks).free;
		let used = Object.keys(free).reduce(function (sum, id) { return sum + (free[id] as number); }, 0); // a key of `free`
		text += ' Free missiles: ' + used + ' of ' + picks + ' bought';
		return text + (used < picks ? ' - the rest are picked at random when the fleet is committed.' : '.');
	},

	/* ------------------------------------------------------------------ Expert Graviton Controller (Stage 31) */

	GRAV_BEAM_DAMAGE: 1,      //⚠️ MIRROR of Officers::GRAV_BEAM_DAMAGE (PHP)
	GRAV_ENGINE_THRUST: 1,    //...GRAV_ENGINE_THRUST
	GRAV_THRUSTER: 1,         //...GRAV_THRUSTER
	GRAV_ROTATION_PENALTY: 3, //...GRAV_ROTATION_PENALTY - d20 units, the hit-chance preview's "Gravitic Rotation"

	//a weapon with a Gravitic mode - its class, or any mode's. ⚠️ MIRROR PAIR with Officers::isGraviticWeapon (PHP)
	isGraviticWeapon: function isGraviticWeapon(system: Weapon) {
		if (!system || !system.weapon) return false;
		if (system.weaponClass === 'Gravitic') return true;
		let classes = system.weaponClassArray;
		if (!classes || typeof classes !== 'object') return false;
		return Object.keys(classes).some(function (mode) { return classes[mode] === 'Gravitic'; });
	},

	/* "The largest aft thruster": the main thruster (direction 2) with the highest rating, the FIRST of equal ones (user ruling 2026-10-25), or
	   null. ⚠️ MIRROR PAIR with Officers::gravitonThruster (PHP). */
	gravitonThruster: function gravitonThruster(ship: Ship) {
		let best = null as ShipSystem | null; // assigned inside the callback below (a cast, so narrowing does not fix it at null)
		this.systemsOf(ship).forEach(function (system: ShipSystem) {
			if (!system || system.name !== 'thruster' || parseInt(system.direction, 10) !== 2) return;
			if (best === null || (parseInt(system.output, 10) || 0) > (parseInt(best.output, 10) || 0)) best = system;
		});
		return best;
	},

	/* In the lobby: what he adds to THIS system's output - +1 on his Engine (his post) and +1 on the largest aft thruster, 0 anywhere else.
	   shipManager.systems.getOutput adds it, so the icons and the thrust readouts show it. In game the server raised both outputs (servingDerived
	   is empty there). ⚠️ MIRROR PAIR with Officers::applyGravitonTweaks (PHP). */
	gravitonThrustBonus: function gravitonThrustBonus(ship: Ship, system: ShipSystem) {
		if (!system || !ship || ship.flight) return 0;
		let serving = this.servingDerived(ship);
		for (const entry of serving) {
			if (entry.id !== 'OFF_GRAV') continue;
			if (String(entry.post) === String(system.id)) return this.GRAV_ENGINE_THRUST;
			let thruster = this.gravitonThruster(ship);
			return (thruster && String(thruster.id) === String(system.id)) ? this.GRAV_THRUSTER : 0;
		}
		return 0;
	},

	/* What he adds to a hit from this weapon in mode 1 (the mode its Damage line describes): +1 for a Raking Gravitic mode while he serves - the
	   Graviton Beam, the Gravitic Lance, the Gravitic Cutter. The lobby's derived list and the owner's server list both answer; an enemy's is empty.
	   ⚠️ MIRROR PAIR with Officers::gravitonBeamBonus (PHP). */
	gravitonBeamBonus: function gravitonBeamBonus(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !system || !system.weapon) return 0;
		let classes = system.weaponClassArray, types = system.damageTypeArray;
		let cls = (classes && typeof classes === 'object' && classes[1] !== undefined) ? classes[1] : system.weaponClass;
		let type = (types && typeof types === 'object' && types[1] !== undefined) ? types[1] : system.damageType;
		if (cls !== 'Gravitic' || type !== 'Raking') return 0;
		if (!(parseInt(this.modeOneDamage(system.maxDamageArray, system.maxDamage), 10) > 0)) return 0;
		return this.isActive(ship, 'OFF_GRAV') ? this.GRAV_BEAM_DAMAGE : 0;
	},

	gravitonDamageLine: function gravitonDamageLine(ship: Ship, system: ShipSystem, value: DataValue) {
		return this.hitBonusLine(system, value, this.gravitonBeamBonus(ship, system));
	},

	/* May his ship rotate its gravitic drive (movement.js canGravRotate asks the rest): his own team's ship, he serves, and he has not rotated in this
	   battle (`abilities.rotate`, the server's - spent the moment the die is rolled). ⚠️ MIRROR of Officers::rotateGravitic's checks (PHP). */
	canGravRotate: function canGravRotate(ship: Ship) {
		if (!ship || ship.flight || (window.gamedata && typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship))) return false;
		let turn = this.currentTurn();
		let self = this;
		let entry = this.listFor(ship).filter(function (e) { return e.id === 'OFF_GRAV' && self.serves(e, turn); })[0];
		if (!entry) return false;
		return !(entry.abilities && entry.abilities.rotate !== undefined && entry.abilities.rotate !== null);
	},

	/* ------------------------------------------------------------------ Redline Pilot (Stage 32) */

	REDLINE_DANCE_SPEED: 8,  //⚠️ MIRROR of Officers::REDLINE_DANCE_SPEED (PHP) - the summary's figure; the skin dance itself is the server's
	REDLINE_PIVOT_FACTOR: 3, //...REDLINE_PIVOT_FACTOR - the combat pivot penalty tripled (shipManager.movement.combatPivotPenalty)
	REDLINE_BURN_PCT: 50,    //...REDLINE_BURN_PCT - the afterburners' thrust (redlineThrustBonus)
	REDLINE_LANDING_DIE: 20, //...REDLINE_LANDING_DIE - the Dock dialog's risk line

	//his entry on this flight while he serves now, through his list - so never an enemy's
	redlineEntry: function redlineEntry(ship: Ship) {
		if (!ship || !ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (e) { return e.id === 'OFF_REDL' && self.serves(e, turn); })[0] || null;
	},

	/* May this flight burn its afterburners now (movement.js canRedline asks the rest - its first order, not cooling): the player's own flight, and
	   he serves. And, in the Firing phase, pivot without the thrust (movement.js canPivot). ⚠️ MIRROR of Officers::validateRedline's test (PHP). */
	canRedline: function canRedline(ship: Ship) {
		if (window.gamedata && typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		return this.redlineEntry(ship) !== null;
	},

	mayRedlinePivot: function mayRedlinePivot(ship: Ship) {
		return this.canRedline(ship);
	},

	/* What this turn's 'redline' row adds to a flight's thrust: half its thrust, rounded down (movement.js getRemainingEngineThrust and
	   getFullEngineThrust). The row is the record, whatever became of him - an enemy's too, as its movement is public.
	   ⚠️ MIRROR PAIR with Officers::redlineBurnThrust (PHP). */
	redlineThrustBonus: function redlineThrustBonus(ship: Ship) {
		if (!ship || !ship.flight || !window.shipManager || !window.shipManager.movement || typeof window.shipManager.movement.getRedlineRow !== 'function') return 0;
		if (!window.shipManager.movement.getRedlineRow(ship)) return 0;
		return Math.floor(Math.max(0, Number(ship.freethrust) || 0) * this.REDLINE_BURN_PCT / 100);
	},

	/* May this flight land beyond its thrust tolerance this turn - the Dock dialog offers such a carrier (findEligibleCarriersForDock): he serves,
	   his craft still flies, and it did not burn ("The fight cannot use the afterburners during this attempt"). The server rolls the d20 as
	   firing resolves. ⚠️ MIRROR of Officers::rollRedlineLandings' test (PHP). */
	mayRedlineLand: function mayRedlineLand(ship: Ship) {
		let entry = this.redlineEntry(ship);
		if (!entry || window.shipManager.movement.getRedlineRow(ship)) return false;
		let craft = this.systemById(ship, entry.post);
		return !!craft && !window.shipManager.systems.isDestroyed(ship, craft);
	},

	/* A burn's feedback (movement.js toggleRedline): a passive notice of what it gives and what it costs, and - on the first burn of a Movement
	   phase, whichever flight - the clip under it (the user's "fun thing"). */
	redlineBurnFeedback: function redlineBurnFeedback(ship: Ship) {
		this.notice('Afterburners! ' + ship.name + ' has +' + this.redlineThrustBonus(ship) + ' thrust this turn - next turn it must fly straight ahead while its engines cool.');
		if (this.redlineClipShown === window.gamedata.turn) return;
		this.redlineClipShown = window.gamedata.turn;
		this.playRedlineClip();
	},

	/* THE CLIP: one of five short MP4s (img/redline1-5.mp4 - the user's GIFs re-encoded, 30-290 KB, muted and looping). Nothing is fetched at
	   page load. When a Movement phase opens for a player with a flight that may burn (PhaseDirector -> prefetchRedlineClip), ONE is picked at
	   random and fetched in idle time, so the first burn plays it at once; a burn before it arrives streams it. Shown centred under the passive
	   notice, click-through, for its REDLINE_CLIP_MS, then faded out. */
	REDLINE_CLIPS: 5,
	REDLINE_CLIP_MS: { 1: 2200, 2: 2200, 3: 2200, 4: 2200, 5: 2200 } as Record<string, number>, //by clip number, ms before the fade - each a second less than at first (user, play test 4515)
	redlineClip: null as RedlineClip | null, //{ turn, src, url } - this turn's pick, and its blob URL once fetched
	redlineClipShown: null as number | null, //the turn whose Movement phase has played it
	redlineClipTimer: null as Any,

	redlineClipSource: function redlineClipSource() {
		return 'img/redline' + (1 + Math.floor(Math.random() * this.REDLINE_CLIPS)) + '.mp4';
	},

	prefetchRedlineClip: function prefetchRedlineClip() {
		if (!window.gamedata || window.gamedata.gamephase != 2 || !window.shipManager) return;
		if (this.redlineClip && this.redlineClip.turn === window.gamedata.turn) return;
		let self = this;
		let any = (window.gamedata.ships || []).some(function (ship: Ship) {
			return ship && ship.flight && self.canRedline(ship) && !window.shipManager.movement.isRedlineCooling(ship);
		});
		if (!any) return;
		if (this.redlineClip && this.redlineClip.url) URL.revokeObjectURL(this.redlineClip.url);
		let clip: RedlineClip = this.redlineClip = { turn: window.gamedata.turn, src: this.redlineClipSource(), url: null };
		let load = function () {
			if (typeof fetch !== 'function' || self.redlineClip !== clip) return;
			fetch(clip.src).then(function (response) { return response.ok ? response.blob() : null; }).then(function (blob) {
				if (blob && self.redlineClip === clip) clip.url = URL.createObjectURL(blob);
			}).catch(function () {});
		};
		if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(load, { timeout: 4000 });
		else setTimeout(load, 1500);
	},

	playRedlineClip: function playRedlineClip() {
		let clip = (this.redlineClip && this.redlineClip.turn === window.gamedata.turn) ? this.redlineClip : { src: this.redlineClipSource(), url: null };
		let video = document.getElementById('redlineClip') as HTMLVideoElement | null;
		if (!video) {
			video = document.createElement('video');
			video.id = 'redlineClip';
			video.className = 'redlineClip';
			video.muted = true;
			video.loop = true;
			video.playsInline = true;
			video.setAttribute('muted', '');
			video.setAttribute('playsinline', '');
			document.body.appendChild(video);
		}
		//under the passive notice the burn has just raised (savedOrders.showNotice places it below the phase banner)
		let notice = window.$('#savedOrdersNotice');
		let top = (notice.length && notice.css('display') !== 'none') ? (parseFloat(notice.css('top')) || 130) + (notice.outerHeight() as number) + 8 : 170; // TYPE-ODDITY: outerHeight/outerWidth are undefined on an empty set (NaN here); the element exists
		clearTimeout(this.redlineClipTimer);
		window.$(video).stop(true, true).css({ top: top + 'px', display: 'block', opacity: 0 });
		video.src = clip.url || clip.src;
		let playing = video.play();
		if (playing && typeof playing.catch === 'function') playing.catch(function () {});
		window.$(video).fadeTo(400, 1);
		this.redlineClipTimer = setTimeout(function () {
			window.$(video).fadeTo(600, 0, function () {
				video.pause();
				window.$(video).hide();
			});
		}, this.redlineClipTime(clip.src));
	},

	//how long a clip stays up before it fades: its REDLINE_CLIP_MS, by the number in its name
	redlineClipTime: function redlineClipTime(src: string) {
		let n = (String(src).match(/redline(\d+)\.mp4$/) || [])[1];
		return this.REDLINE_CLIP_MS[n!] || 3200;
	},

	/* ------------------------------------------------------------------ the Expert Evangelist (Stage 33) */

	EVANGELIST_PCT: 5,  //"Cost: 5% of the cost of the fleet"
	EVANGELIST_INI: 10, //"all units in the scenario receive a +10 initiative bonus" - FV units. ⚠️ MIRROR PAIR with Officers::EVANGELIST_INI (PHP)
	EVANGELIST_HIT: 1,  //"and +5% to hit with all weapons" - one fire control point. ⚠️ MIRROR PAIR with Officers::EVANGELIST_HIT (PHP)

	//an officer priced off the FLEET (`fleet`: the Expert Evangelist and his twin). ⚠️ MIRROR PAIR with Officers::isFleetPriced (PHP)
	isFleetPriced: function isFleetPriced(id: string) {
		let officer = this.get(id);
		return Boolean(officer && officer.fleet);
	},

	//ceil(pct% of points) in whole numbers, Officers::price's arithmetic (hundredths, the percent in tenths). ⚠️ MIRROR PAIR with Officers::price (PHP)
	percentOf: function percentOf(points: number, pct: number) {
		let hundredths = Math.max(0, Math.round((Number(points) || 0) * 100));
		return Math.floor((hundredths * Math.round(Number(pct) * 10) + 99999) / 100000);
	},

	//the points limit the lobby holds the selected slot to (gamedata.getMaxPoints - a Fleet Builder's typed cap included), -1 for Unlimited
	fleetMaxPoints: function fleetMaxPoints() {
		if (!window.gamedata || typeof window.gamedata.getMaxPoints !== 'function') return -1;
		let max = Number(window.gamedata.getMaxPoints());
		return (isNaN(max) || max < 0) ? -1 : max;
	},

	//the selected slot's units in the lobby's fleet list (gamedata.ships has holes - the fleet list deletes rows)
	lobbyFleet: function lobbyFleet(): ShipBlueprint[] { // lobby units (blueprints and copies)
		if (!window.gamedata || !window.gamedata.ships || !window.gamedata.selectedSlot) return [];
		let slot = String(window.gamedata.selectedSlot);
		return Object.values(window.gamedata.ships)
			.filter(function (u) { return Boolean(u) && String(u.slot) === slot; });
	},

	//is an Expert Evangelist bought on this unit - at its C&C, or in a system (his twin)?
	hasEvangelist: function hasEvangelist(ship: ShipBlueprint) {
		if (!ship || ship.flight || !Array.isArray(ship.enhancementOptions)) return false;
		let self = this;
		return this.boughtCount(ship, 'OFF_EVAN') > 0 || this.placedRows(ship).some(function (row) { return self.isFleetPriced(row[0]); });
	},

	//Stage 34: which fleet-priced officer a row is - the Evangelist (his twin's rows too: sameAs) or the War Leader - each priced by his own rule
	fleetFamily: function fleetFamily(id: string) {
		let officer = this.get(id);
		if (!officer || !officer.fleet) return null;
		return officer.sameAs || officer.id;
	},

	//what his rows cost this unit now: the bought ship-level row (count x price) and the bought twin rows' totals
	evangelistPaid: function evangelistPaid(ship: ShipBlueprint) {
		let self = this;
		let paid = 0;
		(Array.isArray(ship.enhancementOptions) ? ship.enhancementOptions : []).forEach(function (row) {
			if (row && self.fleetFamily(row[0]) === 'OFF_EVAN') paid += (parseInt(row[2]!, 10) || 0) * (parseFloat(row[4]!) || 0);
		});
		this.placedRows(ship).forEach(function (row) { if (self.fleetFamily(row[0]) === 'OFF_EVAN') paid += parseFloat(row[4]!) || 0; });
		return paid;
	},

	/* ⭐ What an Expert Evangelist costs in the selected slot's fleet - THE price rule (the user's note 2026-10-29): 5% of the slot's points,
	   rounded up, "on the assumption the player will use all"; in an Unlimited slot 5% of the fleet itself - every unit's cost as the fleet
	   list totals it (gamedata.fleetCost: hull, refits, ammunition, officers, the minefield premium) less every Evangelist's own price, so his
	   price never feeds itself (two of them each cost 5% of the rest). `extra`: a unit about to be bought, counted in (priceBlueprint). */
	evangelistPrice: function evangelistPrice(extra?: number) {
		let max = this.fleetMaxPoints();
		if (max !== -1) return this.percentOf(max, this.EVANGELIST_PCT);
		let self = this;
		let base = (window.gamedata && typeof window.gamedata.fleetCost === 'function') ? (Number(window.gamedata.fleetCost()) || 0) : 0;
		this.lobbyFleet().forEach(function (u) { base -= self.evangelistPaid(u); });
		return this.percentOf(Math.max(0, base + (Number(extra) || 0)), this.EVANGELIST_PCT);
	},

	/* `price` as his price on this unit: the ship-level offer row's ([4]), every twin offer's ([2] - systemEnhancements.set prices a twin off
	   it, so a lobby Move stays free) and his bought rows', moving pointCostEnh / pointCostSysEnh and pointCost by the difference - the lobby's
	   invariant pointCost = hull + pointCostEnh + pointCostEnh2 + pointCostSysEnh (setShipLevelRow's). true when a BOUGHT row's points moved.
	   `family` (Stage 34): whose rows - OFF_EVAN (default, his twin's with them) or OFF_WLEAD, each priced by his own rule. */
	setEvangelistPrice: function setEvangelistPrice(ship: ShipBlueprint, price: number, family?: string) {
		if (!ship) return false;
		family = family || 'OFF_EVAN';
		let self = this;
		let enh = 0;
		let refits = 0;
		(Array.isArray(ship.enhancementOptions) ? ship.enhancementOptions : []).forEach(function (row) {
			if (!row || self.fleetFamily(row[0]) !== family) return;
			enh += (parseInt(row[2]!, 10) || 0) * (price - (parseFloat(row[4]!) || 0));
			row[4] = price;
		});
		(Array.isArray(ship.systemEnhancementOffers) ? ship.systemEnhancementOffers : []).forEach(function (offer) {
			if (offer && self.fleetFamily(offer[0]) === family) offer[2] = price;
		});
		this.placedRows(ship).forEach(function (row) {
			if (self.fleetFamily(row[0]) !== family) return;
			refits += price - (parseFloat(row[4]!) || 0);
			row[4] = price;
		});
		if (enh) ship.pointCostEnh = (parseFloat(ship.pointCostEnh) || 0) + enh;
		if (refits) ship.pointCostSysEnh = (parseFloat(ship.pointCostSysEnh) || 0) + refits;
		if (enh || refits) ship.pointCost = (parseFloat(ship.pointCost) || 0) + enh + refits;
		return Boolean(enh || refits);
	},

	/* ⭐ Every Expert Evangelist of the selected slot's fleet re-priced to what the fleet now makes him cost (evangelistPrice), and every unit
	   offered him given that price for its next purchase or Move. gamedata.calculateFleet runs it FIRST - after every buy, edit, copy,
	   removal, load and Fleet Builder cap change - so the total it shows reads the new price; a fleet list row whose points moved is redrawn.
	   Idempotent: nothing moves once the prices agree. Returns how many units' points moved. */
	repriceFleet: function repriceFleet() {
		let self = this;
		let fleet = this.lobbyFleet();
		let offered = fleet.filter(function (u) {
			return !u.flight && (self.shipLevelRow(u, 'OFF_EVAN') !== null || self.hasEvangelist(u));
		});
		//Stage 34: and every unit offered an Expert War Leader, at his price on THAT ship (warLeaderPrice - a share of his own hull)
		let leaders = fleet.filter(function (u) { return !u.flight && self.shipLevelRow(u, 'OFF_WLEAD') !== null; });
		if (!offered.length && !leaders.length) return 0;
		let price = offered.length ? this.evangelistPrice() : 0;
		let moved = 0;
		let refresh = function (u: ShipBlueprint) {
			moved++;
			if (typeof window.gamedata.refreshFleetRow === 'function') window.gamedata.refreshFleetRow(u);
		};
		offered.forEach(function (u) {
			if (self.setEvangelistPrice(u, price)) refresh(u);
		});
		leaders.forEach(function (u) {
			if (self.setEvangelistPrice(u, self.warLeaderPrice(u), 'OFF_WLEAD')) refresh(u);
		});
		return moved;
	},

	/* A store blueprint about to open in the buy dialog (confirm.addBuyEnhancementRows): his row and his twin's offers priced as he will cost
	   with this unit in the fleet - in an Unlimited slot its bare hull counted in; repriceFleet adds whatever else the purchase brings once it
	   lands. A unit already in the fleet (an edit) holds the fleet's price already. ⚠️ The unit priced here is not the one bought:
	   gamedata.doBuyShip / doCopyShip build a FRESH clone and carry the price the dialog charged onto its row (game 4517). */
	priceBlueprint: function priceBlueprint(ship: ShipBlueprint) {
		if (!ship || ship.flight || this.lobbyFleet().indexOf(ship) !== -1) return;
		//a copy's points already hold his price (evangelistPaid - 0 on a store blueprint): taken off, as evangelistPrice takes it off every fleet unit
		if (this.shipLevelRow(ship, 'OFF_EVAN') !== null) this.setEvangelistPrice(ship, this.evangelistPrice((parseFloat(ship.pointCost) || 0) - this.evangelistPaid(ship)));
		//Stage 34: an Expert War Leader's, with this hull counted into an Unlimited fleet
		if (this.shipLevelRow(ship, 'OFF_WLEAD') !== null) this.setEvangelistPrice(ship, this.warLeaderPrice(ship, this.unitHullCost(ship)), 'OFF_WLEAD');
	},

	/* ⭐ The lobby's preview of an Expert Evangelist's morale on this unit: 1 while one is bought, and serving (his post not destroyed before
	   battle), on any unit of its fleet - the selected slot's, itself among them - else 0. Never on a mine or a remotely controlled craft (no
	   crew to inspire - user ruling 2026-10-29), and never outside the lobby: in game the server applied and published it, and a store
	   blueprint is in no fleet. The lobby has no loss. displayStat adds it to the Initiative value, fireControlRaise to every weapon.
	   ⚠️ MIRROR PAIR with Officers::applyMorale (PHP). */
	moraleBonus: function moraleBonus(ship: Ship) {
		if (!ship || !this.isDerived(ship) || ship.mine || ship.remoteControl) return 0;
		let fleet = this.lobbyFleet();
		if (fleet.indexOf(ship) === -1) return 0;
		let self = this;
		let turn = this.currentTurn();
		return fleet.some(function (u) {
			if (!self.hasEvangelist(u)) return false;
			return self.listFor(u).some(function (entry) { return self.fleetFamily(entry.id) === 'OFF_EVAN' && self.serves(entry, turn); });
		}) ? 1 : 0;
	},

	/* ------------------------------------------------------------------ the Expert War Leader (Stage 34) */

	WARLEADER_INI: 5,              //"adds +1 to the initiative of every Narn ship present" - +5 in FV. ⚠️ MIRROR PAIR with Officers::WARLEADER_INI (PHP)
	WRATH_HIT: 1,                  //his wrath: "All ships gain +1 to hit that unit". ⚠️ MIRROR PAIR with Officers::WRATH_HIT (PHP)
	GLORY_HIT: 2,                  //the center of glory: "It receives a + 2 bonus to hit". ⚠️ MIRROR PAIR with Officers::GLORY_HIT (PHP)
	TAUNT_HIT: 1,                  //his taunt: +1 at his ship, -1 at any other. ⚠️ MIRROR PAIR with Officers::TAUNT_HIT (PHP)
	WARLEADER_ANTICIPATION: 60,    //anticipating: +60 initiative that turn (the server's, as Initial Orders close). ⚠️ MIRROR of Officers::WARLEADER_ANTICIPATION
	WARLEADER_EW_HOLD: 1000,       //...and all his ship's EW held to the late window. ⚠️ MIRROR PAIR with Officers::WARLEADER_EW_HOLD (PHP)
	WARLEADER_FLEET_PCT: 5,        //"5% of the base cost of all units involved in the scenario". ⚠️ MIRROR PAIR with Officers::WARLEADER_FLEET_PCT (PHP)
	WARLEADER_SHIP_PCT: 25,        //"plus 25% of the cost of his own ship". ⚠️ MIRROR PAIR with Officers::WARLEADER_SHIP_PCT (PHP)
	WARLEADER_OUTSIDER_PCT: 150,   //"cost 50% more" outside Narn space. ⚠️ MIRROR PAIR with Officers::WARLEADER_OUTSIDER_PCT (PHP)
	WARLEADER_HOME: ['Narn Regime'] as string[], //the factions paying the listed price. ⚠️ MIRROR PAIR with Officers::$warLeaderHome (PHP)
	WARLEADER_ABILITIES: ['taunt', 'anticipate', 'wrath', 'glory'] as string[], //"only one on any turn". ⚠️ MIRROR of Officers::$warLeaderAbilities (PHP)

	//a unit's hull points in the lobby: its row's points less every bought enhancement bucket (the lobby's pointCost invariant), for every unit it stands for
	unitHullCost: function unitHullCost(unit: ShipBlueprint) {
		if (!unit) return 0;
		let hull = (parseFloat(unit.pointCost) || 0) - (parseFloat(unit.pointCostEnh) || 0) - (parseFloat(unit.pointCostEnh2) || 0)
			- (parseFloat(unit.pointCostSysEnh) || 0);
		let count = (window.gamedata && typeof window.gamedata.bulkCount === 'function') ? (Number(window.gamedata.bulkCount(unit)) || 1) : 1;
		return Math.max(0, hull) * count;
	},

	/* ⭐ What an Expert War Leader costs on this ship - THE price rule (user ruling 2026-10-29): 5% of the slot's points (a Fleet Builder's typed cap
	   too), or in an Unlimited slot of the fleet's HULL costs ("base cost" - refits, ammunition and officers left out, so his own price never feeds
	   itself), plus 25% of this ship's hull, 50% more outside the Narn Regime, rounded up ONCE. `extra`: a store blueprint's hull, counted into an
	   Unlimited fleet before it is bought (priceBlueprint). ⚠️ MIRROR PAIR with Officers::warLeaderPrice (PHP). */
	warLeaderPrice: function warLeaderPrice(ship: ShipBlueprint, extra?: number) {
		let max = this.fleetMaxPoints();
		let self = this;
		let fleet = max;
		if (max === -1) {
			fleet = Number(extra) || 0;
			this.lobbyFleet().forEach(function (u) { fleet += self.unitHullCost(u); });
		}
		let points = fleet * this.WARLEADER_FLEET_PCT + this.unitHullCost(ship) * this.WARLEADER_SHIP_PCT;
		let home = ship && this.WARLEADER_HOME.indexOf(String(ship.faction)) !== -1;
		return this.percentOf(points, home ? 1 : this.WARLEADER_OUTSIDER_PCT / 100);
	},

	/* ⭐ The lobby's preview of an Expert War Leader's +5: 1 on every "ship" of the selected slot's fleet - never a flight or a mine (user ruling
	   2026-10-29) - while one is bought, and serving (his C&C not destroyed before battle), on any unit of it; else 0. Never outside the lobby: in
	   game the server applied and published it, and a store blueprint is in no fleet. displayStat adds it to the Initiative value.
	   ⚠️ MIRROR PAIR with Officers::applyLeadership (PHP). */
	leadershipBonus: function leadershipBonus(ship: Ship) {
		if (!ship || !this.isDerived(ship) || ship.flight || ship.mine) return 0;
		let fleet = this.lobbyFleet();
		if (fleet.indexOf(ship) === -1) return 0;
		let self = this;
		let turn = this.currentTurn();
		return fleet.some(function (u) {
			if (u.flight || self.boughtCount(u, 'OFF_WLEAD') < 1) return false;
			return self.listFor(u).some(function (entry) { return entry.id === 'OFF_WLEAD' && self.serves(entry, turn); });
		}) ? 1 : 0;
	},

	//this ship's Expert War Leader entry if he serves now, or null - through his list, so never an enemy's
	warLeaderEntry: function warLeaderEntry(ship: Ship) {
		if (!ship || ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (entry) { return entry.id === 'OFF_WLEAD' && self.serves(entry, turn); })[0] || null;
	},

	//the turn an entry spent `ability`, or null
	spentTurn: function spentTurn(entry: OfficerEntry | null | undefined, ability: string) {
		let spent = entry && entry.abilities ? entry.abilities[ability] : undefined;
		return (spent === undefined || spent === null) ? null : (parseInt(spent, 10) || 0);
	},

	//Did this ship's serving War Leader use `ability` THIS turn (the server's record)?
	warLeaderUsed: function warLeaderUsed(ship: Ship, ability: string) {
		return this.spentTurn(this.warLeaderEntry(ship), ability) === this.currentTurn();
	},

	/* May he use `ability` now: "Once only once during the scenario ... each of the following, but can only do one on any turn" - not spent, and none
	   of his four spent this turn. ⚠️ MIRROR PAIR with Officers::warLeaderMay (PHP). */
	warLeaderMay: function warLeaderMay(entry: OfficerEntry | null | undefined, ability: string) {
		if (!entry || this.spentTurn(entry, ability) !== null) return false;
		let turn = this.currentTurn();
		let self = this;
		return !this.WARLEADER_ABILITIES.some(function (other) { return self.spentTurn(entry, other) === turn; });
	},

	//the C&C he is posted in - where his orders wait for the commit (CnC.doIndividualNotesTransfer)
	warLeaderCnc: function warLeaderCnc(ship: Ship) {
		let entry = this.warLeaderEntry(ship);
		return entry ? this.systemById(ship, entry.post) : null;
	},

	//a unit on the board now: deployed (a reinforcement still in hyperspace is not), not destroyed, not terrain
	onBoardUnit: function onBoardUnit(unit: Ship) {
		if (!unit || !window.shipManager) return false;
		if (typeof window.shipManager.isDestroyed === 'function' && window.shipManager.isDestroyed(unit)) return false;
		if (window.gamedata && typeof window.gamedata.isTerrain === 'function' && window.gamedata.isTerrain(unit.shipSizeClass, unit.userid)) return false;
		return typeof window.shipManager.getTurnDeployed !== 'function' || window.shipManager.getTurnDeployed(unit) <= this.currentTurn();
	},

	/* --- Initial Orders: Taunt and Anticipate, from the War Leader button on his own ship's tooltip (UI/warLeaderPicker.js - it replaced the C&C's
	   React menu, user request 2026-11-01), one at most; posted at the commit from his C&C (CnC.doIndividualNotesTransfer) and judged by the server
	   (Officers::saveWarLeaderOrder). */

	//his four in his menu's order - its rows, each a name and what it does. `order`: given in Initial Orders (the other two from the War Leader icon)
	WARLEADER_MENU: [
		{ id: 'taunt', name: 'Taunt', order: true,
			note: 'This turn every enemy gains +5% to hit his ship and -5% to hit the other ships of his fleet.' },
		{ id: 'anticipate', name: 'Anticipate', order: true,
			note: 'This turn his ship gains +60 initiative and may hold back all its EW to the Firing phase.' },
		{ id: 'wrath', name: 'Wrath',
			note: 'Firing phase (War Leader icon): one enemy unit - his fleet\'s ships +5% to hit it this turn.' },
		{ id: 'glory', name: 'Center of Glory',
			note: 'Firing phase (War Leader icon): one unit of his fleet - +10% to hit with all its weapons this turn.' }
	] satisfies OfficerAbilityItem[] as OfficerAbilityItem[],

	warLeaderAbilityName: function warLeaderAbilityName(ability: string) {
		let row = this.WARLEADER_MENU.filter(function (a) { return a.id === ability; })[0];
		return row ? row.name : String(ability);
	},

	/* Does his own ship's Initial Orders tooltip offer the War Leader button: Initial Orders, the player's own ship on the board, he serves, and
	   Taunt or Anticipate is still his to give - or one is given, to show. Grey until one is given (styles/shipTooltip.css). */
	canWarLeaderOrder: function canWarLeaderOrder(ship: Ship) {
		if (!ship || !window.gamedata || window.gamedata.gamephase != 1) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		let entry = this.warLeaderEntry(ship);
		if (!entry || !this.onBoardUnit(ship) || !this.warLeaderCnc(ship)) return false;
		return Boolean(this.warLeaderOrder(ship)) || this.warLeaderMay(entry, 'taunt') || this.warLeaderMay(entry, 'anticipate');
	},

	//the button's line in the tooltip: the order given, if any
	warLeaderButtonInfo: function warLeaderButtonInfo(ship: Ship) {
		let order = this.warLeaderOrder(ship);
		let name = this.label('OFF_WLEAD', ship);
		return order ? name + ': ' + this.warLeaderAbilityName(order) + ' ordered' : name;
	},

	//the order waiting on his C&C this Initial Orders: 'taunt', 'anticipate' or null
	warLeaderOrder: function warLeaderOrder(ship: Ship) {
		let cnc = this.warLeaderCnc(ship);
		return (cnc && (cnc.warLeaderOrder === 'taunt' || cnc.warLeaderOrder === 'anticipate')) ? cnc.warLeaderOrder : null;
	},

	//give `ability` (one of the two), or take the order back (null) - true when it changed
	setWarLeaderOrder: function setWarLeaderOrder(ship: Ship, ability: string | null) {
		let cnc = this.warLeaderCnc(ship);
		if (!cnc || !window.gamedata || window.gamedata.gamephase != 1) return false;
		if (ability !== null && (['taunt', 'anticipate'].indexOf(ability) === -1 || !this.warLeaderMay(this.warLeaderEntry(ship), ability))) return false;
		if ((cnc.warLeaderOrder || null) === ability) return false;
		cnc.warLeaderOrder = ability;
		return true;
	},

	/* --- Firing phase: Wrath and Center of Glory, from the War Leader icon (UI/shipMovement.js): click it, then an enemy unit (his wrath) or a unit of
	   his own fleet (the center of glory). The pick waits on his C&C (warLeaderPick) for the commit; the server judges it (Officers::saveWarLeaderPick). */

	warLeaderPicking: null as number | null, //the id of the ship whose icon waits for a unit to be clicked

	//the pick waiting on his C&C this Firing phase: {ability, unit} or null
	warLeaderPick: function warLeaderPick(ship: Ship) {
		let cnc = this.warLeaderCnc(ship);
		let pick = cnc ? cnc.warLeaderPick : null;
		return (pick && (pick.ability === 'wrath' || pick.ability === 'glory') && pick.unit !== undefined && pick.unit !== null) ? pick : null;
	},

	/* The War Leader icon's state for this ship in the Firing phase, or null for no icon: 'off' (yellow - a click starts the pick), 'picking' (waits
	   for the unit), 'wrath' / 'glory' (red / green, crosshaired - picked; a click takes it back), 'wrathDone' / 'gloryDone' (given and committed this
	   turn). None on a turn he taunted or anticipated ("only one on any turn"), nor once both are spent. */
	warLeaderState: function warLeaderState(ship: Ship): WarLeaderState | null {
		if (!ship || !window.gamedata || window.gamedata.gamephase != 3) return null;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return null;
		let entry = this.warLeaderEntry(ship);
		if (!entry || !this.onBoardUnit(ship)) return null;
		if (this.warLeaderUsed(ship, 'wrath')) return 'wrathDone';
		if (this.warLeaderUsed(ship, 'glory')) return 'gloryDone';
		let pick = this.warLeaderPick(ship);
		if (pick) return pick.ability as 'wrath' | 'glory'; // warLeaderPick returns only a wrath or glory pick
		if (!this.warLeaderMay(entry, 'wrath') && !this.warLeaderMay(entry, 'glory')) return null;
		return String(this.warLeaderPicking) === String(ship.id) ? 'picking' : 'off';
	},

	/* May his `ability` name `unit`: on the board, and for his wrath an enemy unit, for the center of glory a unit of his own fleet (his own ship and its
	   flights too). ⚠️ MIRROR PAIR with Officers::warLeaderNames (PHP). */
	warLeaderNames: function warLeaderNames(ship: Ship, ability: string, unit: Ship) {
		if (!ship || !this.onBoardUnit(unit)) return false;
		if (ability === 'wrath') return String(unit.team) !== String(ship.team);
		return this.fleetKey(unit) === this.fleetKey(ship);
	},

	fleetKey: function fleetKey(unit: Ship) {
		return String(unit.userid) + '|' + String(unit.slot);
	},

	//the icon was clicked: take a pick back, stop waiting, or start waiting for the unit. true when anything changed.
	toggleWarLeaderPick: function toggleWarLeaderPick(ship: Ship) {
		let state = this.warLeaderState(ship);
		if (state === 'wrath' || state === 'glory') {
			(this.warLeaderCnc(ship) as ShipSystem).warLeaderPick = null; // a wrath/glory state implies the C&C
			return true;
		}
		if (state === 'picking') { this.warLeaderPicking = null; return true; }
		if (state === 'off') { this.warLeaderPicking = ship.id; return true; }
		return false;
	},

	//is `ship`'s icon waiting for the unit to be clicked?
	warLeaderPickingFor: function warLeaderPickingFor(ship: Ship) {
		return this.warLeaderState(ship) === 'picking';
	},

	/* A unit clicked while his icon waits: an enemy he may still name with his wrath, or a unit of his fleet he may still make the center of glory.
	   true when it was taken (the pick waits on his C&C); anything else is refused and the icon keeps waiting. */
	pickWarLeaderUnit: function pickWarLeaderUnit(ship: Ship, unit: Ship) {
		if (!this.warLeaderPickingFor(ship) || !unit) return false;
		let entry = this.warLeaderEntry(ship);
		let ability = String(unit.team) !== String(ship.team) ? 'wrath' : 'glory';
		if (!this.warLeaderMay(entry, ability) || !this.warLeaderNames(ship, ability, unit)) return false;
		(this.warLeaderCnc(ship) as ShipSystem).warLeaderPick = { ability: ability, unit: unit.id }; // warLeaderPickingFor implies the C&C
		this.warLeaderPicking = null;
		return true;
	},

	/* The units his own team's War Leaders named this turn - committed (the server's `units`) or waiting on an own ship's C&C - for their crosshairs
	   (PhaseStrategy.syncWarLeaderMarkers): [{ unit, ability }]. Firing phase only; an enemy's never (his list is never sent). */
	warLeaderMarks: function warLeaderMarks() {
		if (!window.gamedata || window.gamedata.gamephase != 3 || !window.gamedata.ships) return [];
		let self = this;
		let marks: { unit: number; ability: string }[] = [];
		Object.values(window.gamedata.ships).forEach(function (ship) {
			let named = self.warLeaderNamed(ship);
			Object.keys(named).forEach(function (ability) { marks.push({ unit: valueAt(named, ability), ability: ability }); });
		});
		return marks;
	},

	//the units this ship's War Leader named this turn, ability => unit id: the server's record, or the pick waiting on his C&C
	warLeaderNamed: function warLeaderNamed(ship: Ship) {
		let entry = this.warLeaderEntry(ship);
		let named: Record<string, number> = {};
		if (!entry) return named;
		let turn = this.currentTurn();
		let self = this;
		['wrath', 'glory'].forEach(function (ability) {
			if (self.spentTurn(entry, ability) === turn && entry.units && entry.units[ability] !== undefined) named[ability] = valueAt(entry.units, ability);
		});
		let pick = this.warLeaderPick(ship);
		if (pick && named[pick.ability] === undefined) named[pick.ability] = pick.unit;
		return named;
	},

	/* What this turn's War Leader abilities add to one shot, in d20 units - never the ram or a jump drive: +1 at the unit of a wrath for a "ship" of
	   that leader's fleet, +2 on every shot of a center of glory, and a taunt's +1 at the taunting ship / -1 at any other "ship" of its fleet for a
	   unit of another team. Wrath and glory off his team's list (or a pick waiting on an own C&C - the owner's preview), the taunt off the ship
	   field every viewer is sent once Initial Orders close (warLeaderTaunt). ⚠️ MIRROR PAIR with Officers::warLeaderShotBonus (PHP). */
	warLeaderShotBonus: function warLeaderShotBonus(shooter: Ship, weapon: Weapon, target: Ship) {
		if (!shooter || !target || !weapon || weapon.isRammingAttack || weapon.name === 'jumpEngine' || !window.gamedata || !window.gamedata.ships) return 0;
		let self = this;
		let turn = this.currentTurn();
		let mod = 0;
		Object.values(window.gamedata.ships).forEach(function (leader) {
			if (!leader || leader.flight) return;
			let fleet = self.fleetKey(leader);
			let named = self.warLeaderNamed(leader);
			if (named.wrath !== undefined && String(named.wrath) === String(target.id) && self.isLed(shooter) && self.fleetKey(shooter) === fleet) mod += self.WRATH_HIT;
			if (named.glory !== undefined && String(named.glory) === String(shooter.id)) mod += self.GLORY_HIT;
			if (leader.warLeaderTaunt !== undefined && Number(leader.warLeaderTaunt) === turn && String(shooter.team) !== String(leader.team)) {
				if (String(target.id) === String(leader.id)) mod += self.TAUNT_HIT;
				else if (self.isLed(target) && self.fleetKey(target) === fleet) mod -= self.TAUNT_HIT;
			}
		});
		return mod;
	},

	//a "ship" in his rules - never a flight, a mine or terrain. ⚠️ MIRROR PAIR with Officers::isLed (PHP)
	isLed: function isLed(unit: Ship) {
		if (!unit || unit.flight || unit.mine) return false;
		return !(window.gamedata && typeof window.gamedata.isTerrain === 'function' && window.gamedata.isTerrain(unit.shipSizeClass, unit.userid));
	},

	/* ------------------------------------------------------------------ the Expert Analyst (Stage 35) */

	ANALYST_RANGE: 30, //"The target must be within 30 hexes of the Expert Analyst". ⚠️ MIRROR PAIR with Officers::ANALYST_RANGE (PHP)
	//his scans in the dropdown's order (the user's note: cargo last), and those offered at a flight - its officer and its ammunition (user, play
	//tests 4524/4525: a flight's hangar scan showed what its ammunition scan does). ⚠️ MIRROR PAIR with Officers::$analystScanNames /
	//$analystFlightScans (PHP)
	ANALYST_SCANS: ['arming', 'officers', 'hangar', 'ammo', 'cargo'] as string[],
	ANALYST_FLIGHT_SCANS: ['officers', 'ammo'] as string[],
	//what each scan says in the dropdown (AnalystPicker) and on the button - at a flight, flightLabel / flight where they differ
	ANALYST_SCAN_TEXT: {
		arming: { label: 'Arming', note: 'Weapons overloading this turn & system enhancements' },
		officers: { label: 'Officers & Specialists', note: 'Officers posts and Hyach Specialists - for the rest of the battle',
			flightLabel: 'Officers', flight: 'Its officer - for the rest of the battle' },
		hangar: { label: 'Hangars', note: 'The craft aboard (never their orders) - for the rest of the battle' },
		ammo: { label: 'Ammunition', note: 'Every magazine\'s ordnance, type - for the rest of the battle',
			flight: 'Its missiles, counted and identified - for the remainder of battle' },
		cargo: { label: 'Cargo', note: 'Its cargo holds - told in the combat log; no effect in FV' }
	} satisfies Record<string, AnalystScanText> as Record<string, AnalystScanText>,

	//this ship's Expert Analyst entry if he serves now, or null - through his list, so never an enemy's
	analystEntry: function analystEntry(ship: Ship) {
		if (!ship || ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (entry) { return entry.id === 'OFF_ANLY' && self.serves(entry, turn); })[0] || null;
	},

	//the scans that find something on `target` - at a flight: its officer and its ammunition
	analystScansFor: function analystScansFor(target: Ship) {
		return (target && target.flight ? this.ANALYST_FLIGHT_SCANS : this.ANALYST_SCANS).slice();
	},

	/* May the Expert Analyst of `ship` scan `target` - with `ability`, when given - all but the lock-on (holdsAnalystLock): Initial Orders, his own
	   ship on the board, a unit of another team on the board (never terrain or a mine), within 30 hexes, a scan that finds something on it.
	   ⚠️ MIRROR PAIR with Officers::mayAnalyse (PHP). */
	mayAnalyse: function mayAnalyse(ship: Ship, target: Ship, ability?: string) {
		if (!ship || !target || ship === target || !window.gamedata || window.gamedata.gamephase != 1) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		if (!this.analystEntry(ship) || !this.onBoardUnit(ship) || !this.onBoardUnit(target) || target.mine) return false;
		if (String(target.team) === String(ship.team)) return false;
		if (ability !== undefined && this.analystScansFor(target).indexOf(ability) === -1) return false;
		return !!window.mathlib && window.mathlib.getDistanceBetweenShipsInHex(ship, target) <= this.ANALYST_RANGE;
	},

	//"Requires a lock-on ... with OEW (not CCEW)": his ship's own OEW at the target this turn, 1 point or more. ⚠️ MIRROR of Officers::holdsLock (PHP)
	holdsAnalystLock: function holdsAnalystLock(ship: Ship, target: Ship) {
		return !!window.ew && (parseFloat(legacyBareGlobal('ew').getEWByType('OEW', ship, target)) || 0) >= 1;
	},

	//Does `target`'s Initial Orders tooltip offer `ship` the Analyse button
	canAnalyse: function canAnalyse(ship: Ship, target: Ship) {
		return this.mayAnalyse(ship, target) && this.holdsAnalystLock(ship, target);
	},

	//the scan waiting on his ship this Initial Orders: {a: ability, t: unit id}, or null - one a turn, at one unit
	analystScan: function analystScan(ship: Ship) {
		let scan = ship ? ship.analystScan : null;
		return (scan && this.ANALYST_SCANS.indexOf(scan.a) !== -1 && scan.t !== undefined && scan.t !== null) ? scan : null;
	},

	//order `ability` at `target`, or take the scan back (ability null) - true when it changed. A new order replaces the one waiting, at any unit.
	setAnalystScan: function setAnalystScan(ship: Ship, target: Ship, ability: string | null) {
		if (!ship || !window.gamedata || window.gamedata.gamephase != 1) return false;
		if (ability === null) {
			if (!this.analystScan(ship)) return false;
			ship.analystScan = null;
			return true;
		}
		if (!this.canAnalyse(ship, target) || !this.mayAnalyse(ship, target, ability)) return false;
		let had = this.analystScan(ship);
		if (had && had.a === ability && String(had.t) === String(target.id)) return false;
		ship.analystScan = { a: ability, t: target.id };
		return true;
	},

	/* The claim the commit posts (ajaxInterface.construcGamedata), or null: the scan waiting, if still allowed - an OEW taken off its unit since, or
	   the unit gone, drops it. The server judges it again (Officers::saveAnalystScan). */
	analystClaim: function analystClaim(ship: Ship) {
		let scan = this.analystScan(ship);
		if (!scan || !window.gamedata || typeof window.gamedata.getShip !== 'function') return null;
		let target = window.gamedata.getShip(scan.t);
		if (!target || !this.canAnalyse(ship, target) || !this.mayAnalyse(ship, target, scan.a)) return null;
		return { a: scan.a, t: parseInt(target.id, 10) };
	},

	//a scan's name and line in the dropdown, by the kind of unit scanned
	analystScanLabel: function analystScanLabel(ability: string, target?: Ship | null) {
		let text = this.ANALYST_SCAN_TEXT[ability];
		if (!text) return String(ability);
		return (target && target.flight && text.flightLabel) ? text.flightLabel : text.label;
	},

	analystScanNote: function analystScanNote(ability: string, target?: ShipBlueprint) {
		let text = this.ANALYST_SCAN_TEXT[ability];
		if (!text) return '';
		return (target && target.flight && text.flight) ? text.flight : text.note;
	},

	//the Analyse button's line in `target`'s tooltip: the scan waiting there, or the offer
	analystButtonInfo: function analystButtonInfo(ship: Ship, target: Ship) {
		let scan = this.analystScan(ship);
		if (scan && target && String(scan.t) === String(target.id)) return 'Expert Analyst: ' + this.analystScanLabel(scan.a, target) + ' scan ordered';
		return scan ? 'Expert Analyst: scan this unit instead' : 'Expert Analyst: scan this unit';
	},

	/* ------------------------------------------------------------------ the Expert Electrician (Stage 36) */

	FRY_DIE: 6,                 //⚠️ MIRROR of Officers::FRY_DIE (PHP) - his menu's warning; the roll is the server's (rollShuntBurnouts)
	FRIED_PARAM: 'electrician', //...FRIED_PARAM - a fried weapon's ForcedOfflineForTurns critical

	//his entry on this flight while he serves now, through his list - so never an enemy's
	electricianEntry: function electricianEntry(ship: Ship) {
		if (!ship || !ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (e) { return e.id === 'OFF_ELEC' && self.serves(e, turn); })[0] || null;
	},

	//"the maximum damage it can cause" on a hit: the highest of its modes. ⚠️ MIRROR PAIR with Officers::gunMaxDamage (PHP)
	gunMaxDamage: function gunMaxDamage(system: ShipSystem) {
		let max = Number(system && system.maxDamage) || 0;
		let modes = (system && system.maxDamageArray) || {};
		for (let k in modes) max = Math.max(max, Number(modes[k]) || 0);
		return max;
	},

	//a gun he shunts, and divides by: a direct-fire weapon that deals damage (user ruling 2026-10-30). ⚠️ MIRROR PAIR with Officers::isShuntGun (PHP)
	isShuntGun: function isShuntGun(system: ShipSystem) {
		return !!system && !!system.weapon && !system.isRammingAttack && !system.ballistic && this.gunMaxDamage(system) > 0;
	},

	//each of a weapon's shots one gun - a Particle Gun firing two is two. ⚠️ MIRROR PAIR with Officers::gunCount (PHP)
	gunCount: function gunCount(system: ShipSystem) {
		return Math.max(1, parseInt(system.shots, 10) || 0);
	},

	//"heavy weapons": not ballistic and loading in more than one turn, in any mode (the user's note). ⚠️ MIRROR PAIR with Officers::isHeavyWeapon (PHP)
	isHeavyFighterWeapon: function isHeavyFighterWeapon(system: Weapon) {
		if (!system || !system.weapon || system.isRammingAttack || system.ballistic) return false;
		let load = Number(system.loadingtime) || 0;
		let modes = system.loadingtimeArray || {};
		for (let k in modes) load = Math.max(load, Number(modes[k]) || 0);
		return load > 1;
	},

	//`needs` shuntGuns: a gun to shunt and no heavy weapon, on the flight's first craft. ⚠️ MIRROR PAIR with Officers::hasShuntGuns (PHP)
	hasShuntGuns: function hasShuntGuns(ship: ShipBlueprint) {
		let craft = (ship && ship.flight) ? this.firstCraft(ship) : null;
		if (!craft) return false;
		let self = this;
		let systems = this.systemsOf(craft);
		if (systems.some(function (s) { return self.isHeavyFighterWeapon(s as Weapon); })) return false;
		return systems.some(function (s) { return self.isShuntGun(s); });
	},

	//fried by a shunt before this turn: its ForcedOfflineForTurns critical marked FRIED_PARAM, for good. ⚠️ MIRROR PAIR with Officers::isFried (PHP)
	isFried: function isFried(system: ShipSystem) {
		let crits = (system && system.criticals) || [];
		let turn = this.currentTurn();
		for (let i in crits) {
			let crit = crits[i];
			if (crit && crit.phpclass === 'ForcedOfflineForTurns' && crit.param === this.FRIED_PARAM && Number(crit.turn) < turn) return true;
		}
		return false;
	},

	//switched off for his shunts this turn: by the player's Power Off (a type-1 power entry of this turn), or fried. ⚠️ MIRROR PAIR with Officers::isShunted (PHP)
	isShunted: function isShunted(system: ShipSystem) {
		if (this.isFried(system)) return true;
		let turn = this.currentTurn();
		let power = (system && system.power) || [];
		for (let i in power) {
			if (power[i] && Number(power[i].type) === 1 && Number(power[i].turn) === turn) return true;
		}
		return false;
	},

	//the flight's craft still flying, each with its systems as an array
	shuntCrafts: function shuntCrafts(ship: Ship) {
		let self = this;
		return this.systemsOf(ship).filter(function (craft: ShipSystem) { // a flight's craft
			return craft && craft.systems && !(window.shipManager && window.shipManager.systems.isDestroyed(ship, craft));
		}).map(function (craft) { return { craft: craft, systems: self.systemsOf(craft) }; });
	},

	/* May this weapon be switched off for his shunts - its own Power Off (SystemPowerSettings / SystemInfoButtons canOffline): the player's own flight,
	   he serves, a gun of a craft still flying, not fried. power.js copyLastTurnPower also asks it: a switch-off is carried into the next turn only
	   while it holds, so once he is lost every gun comes back on ("all shunting stops" - user ruling 2026-10-30). ⚠️ MIRROR of shuntPoints' gate (PHP). */
	shuntAllowed: function shuntAllowed(ship: Ship, system: ShipSystem) {
		if (!ship || !ship.flight || !this.isShuntGun(system) || this.isFried(system)) return false;
		if (window.gamedata && typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		if (!this.electricianEntry(ship)) return false;
		let craft = this.craftHolding(ship, system);
		return !!craft && !window.shipManager.systems.isDestroyed(ship, craft);
	},

	//...in Initial Orders, the only phase a weapon is switched off in
	mayShunt: function mayShunt(ship: Ship, system: ShipSystem) {
		return !!window.gamedata && window.gamedata.gamephase == 1 && this.shuntAllowed(ship, system);
	},

	/* THE POINTS this turn: the maximum damage of every gun switched off (each of a weapon's shots a gun), over the flight's guns, rounded half up -
	   its craft still flying, while he serves. Two of six Frazi's Particle Guns off = 44/12 -> 4. ⚠️ MIRROR PAIR with Officers::shuntPoints (PHP). */
	shuntPoints: function shuntPoints(ship: Ship) {
		if (!this.electricianEntry(ship)) return 0;
		let state = this.shuntState(ship);
		return state.guns > 0 ? Math.floor((2 * state.total + state.guns) / (2 * state.guns)) : 0;
	},

	//what his menu says of the flight: its guns, the damage switched off, the weapons switched off and how many of them are fried
	shuntState: function shuntState(ship: Ship) {
		let self = this;
		let state = { guns: 0, total: 0, off: 0, fried: 0 };
		this.shuntCrafts(ship).forEach(function (c) {
			c.systems.forEach(function (system: ShipSystem) {
				if (!self.isShuntGun(system)) return;
				let n = self.gunCount(system);
				state.guns += n;
				if (!self.isShunted(system)) return;
				state.total += n * self.gunMaxDamage(system);
				state.off++;
				if (self.isFried(system)) state.fried++;
			});
		});
		return state;
	},

	//the split the player made this Initial Orders, {ob, thrust}, or null - kept on the flight for its turn only
	shuntPending: function shuntPending(ship: Ship) {
		let split = ship ? ship.shuntSplit : null;
		return (split && Number(split.turn) === Number(this.currentTurn())) ? { ob: split.ob, thrust: split.thrust } : null;
	},

	//set the split as asked (cut to the points when it is read - switching a weapon back on can leave it short), or clear it (null)
	setShuntSplit: function setShuntSplit(ship: Ship, split?: { ob: number | string; thrust: number | string } | null) {
		if (!ship) return;
		if (!split) { delete ship.shuntSplit; return; }
		ship.shuntSplit = { turn: this.currentTurn(), ob: Math.max(0, parseInt(split.ob, 10) || 0), thrust: Math.max(0, parseInt(split.thrust, 10) || 0) };
	},

	//this turn's points and the split waiting, cut to them: {points, ob, thrust, free}
	shuntSplit: function shuntSplit(ship: Ship) {
		let points = this.shuntPoints(ship);
		let split = this.shuntPending(ship) || { ob: 0, thrust: 0 };
		let ob = Math.min(points, split.ob);
		let thrust = Math.min(points - ob, split.thrust);
		return { points: points, ob: ob, thrust: thrust, free: points - ob - thrust };
	},

	//one point more (+1) or fewer (-1) on 'ob' or 'thrust' - true when it changed
	stepShunt: function stepShunt(ship: Ship, field: string, step: number) {
		if (!this.canElectrify(ship) || (field !== 'ob' && field !== 'thrust')) return false;
		let split = this.shuntSplit(ship);
		let next = { ob: split.ob, thrust: split.thrust };
		next[field] += step;
		if (next[field] < 0 || next.ob + next.thrust > split.points) return false;
		this.setShuntSplit(ship, next);
		return true;
	},

	//every point on 'ob' or on 'thrust' - true when it changed
	allShunt: function allShunt(ship: Ship, field: string) {
		if (!this.canElectrify(ship)) return false;
		let split = this.shuntSplit(ship);
		let next = { ob: field === 'ob' ? split.points : 0, thrust: field === 'thrust' ? split.points : 0 };
		if (next.ob === split.ob && next.thrust === split.thrust) return false;
		this.setShuntSplit(ship, next);
		return true;
	},

	//nothing placed - his menu's Cancel all (play test 4526) - true when it changed
	clearShunt: function clearShunt(ship: Ship) {
		if (!this.canElectrify(ship)) return false;
		let split = this.shuntSplit(ship);
		if (split.ob + split.thrust === 0) return false;
		this.setShuntSplit(ship, null);
		return true;
	},

	/* The claim the commit posts (ajaxInterface.construcGamedata), or null with no points: the split as it stands. The server judges it again, and
	   puts down at random whatever is left unplaced (Officers::saveElectricianShunt). */
	shuntClaim: function shuntClaim(ship: Ship) {
		if (!this.electricianEntry(ship)) return null;
		let split = this.shuntSplit(ship);
		return split.points > 0 ? { ob: split.ob, thrust: split.thrust } : null;
	},

	/* This turn's split as the flight flies and fires with it: the server's once written (ship.electricianShunt - his team's from their commit,
	   everyone's once Initial Orders have closed), else, in his own team's Initial Orders, the one waiting (unplaced points count for nothing yet). */
	shuntNow: function shuntNow(ship: Ship) {
		if (!ship || !ship.flight || !window.gamedata) return null;
		let sent = ship.electricianShunt;
		if (sent && Number(sent.turn) === Number(this.currentTurn())) return { ob: Number(sent.ob) || 0, thrust: Number(sent.thrust) || 0 };
		if (window.gamedata.gamephase != 1 || !this.electricianEntry(ship)) return null;
		let split = this.shuntSplit(ship);
		return split.points > 0 ? { ob: split.ob, thrust: split.thrust } : null;
	},

	//the OB his points give this turn's DIRECT fire (weaponManager.computeOEW, the tooltips). ⚠️ MIRROR PAIR with Officers::shuntOb (PHP)
	shuntOb: function shuntOb(ship: Ship) {
		let shunt = this.shuntNow(ship);
		return shunt ? shunt.ob : 0;
	},

	//...and the thrust they give the flight (movement.js getRemainingEngineThrust / getFullEngineThrust). ⚠️ MIRROR PAIR with Officers::shuntThrust (PHP)
	shuntThrust: function shuntThrust(ship: Ship) {
		let shunt = this.shuntNow(ship);
		return shunt ? shunt.thrust : 0;
	},

	/* Does the flight's own Initial Orders tooltip offer the Electrician button: Initial Orders, the player's own flight on the board, he serves -
	   and it has points to spend, a weapon switched off or fried (play test 4526, the user: no button until then). */
	canElectrify: function canElectrify(ship: Ship) {
		if (!ship || !ship.flight || !window.gamedata || window.gamedata.gamephase != 1) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		return !!this.electricianEntry(ship) && this.onBoardUnit(ship) && this.shuntPoints(ship) > 0;
	},

	//the button's line in the tooltip: the split waiting, or how to get points
	electricianButtonInfo: function electricianButtonInfo(ship: Ship) {
		let split = this.shuntSplit(ship);
		if (split.points <= 0) return 'Expert Electrician: switch weapons off to shunt their power';
		return 'Expert Electrician: ' + split.points + ' point' + (split.points === 1 ? '' : 's') + ' - OB +' + split.ob + ', thrust +' + split.thrust
			+ (split.free > 0 ? ', ' + split.free + ' unplaced' : '');
	},

	/* ------------------------------------------------------------------ the Lucky Captain (Stage 37) */

	/* His four feats - "may perform each of the following feats once per scenario. He may not perform more than one in any given turn" - with the
	   abilities that spend each: feat 2, one die altered, is one feat used four named ways. ⚠️ MIRROR PAIR with Officers::$luckyFeats (PHP). */
	LUCKY_FEATS: { reroll: ['reroll'], luck: ['sure', 'dodge', 'escape', 'initiative'], ewlast: ['ewlast'], disengage: ['disengage'] } as Record<string, string[]>,
	LUCKY_ORDERS: ['ewlast', 'disengage', 'initiative'] as string[], //ordered in Initial Orders. ⚠️ MIRROR PAIR with Officers::$luckyOrders (PHP)
	LUCKY_ARMS: ['reroll', 'sure', 'dodge', 'escape'] as string[],   //armed in the Firing phase. ⚠️ MIRROR PAIR with Officers::$luckyArms (PHP)
	LUCKY_EW_HOLD: 1000, //EW Last: all his ship's EW held to the late window. ⚠️ MIRROR PAIR with Officers::LUCKY_EW_HOLD (PHP)
	/* His menu lists the feats in LUCKY_FEATS' order, the rules' (luckyPicker.js): a feat used one way is a row, a feat used several ways - feat 2 -
	   a frame around its uses, under this name and line, so a player sees that using one uses them all (user request, play test 4527). */
	LUCKY_FEAT_NAMES: { reroll: 'Re-roll Volley', luck: 'Alter One Die', ewlast: 'EW Last', disengage: 'Disengage' } as Record<string, string>,
	LUCKY_FEAT_NOTES: { luck: 'One feat, four ways to use it.' } as Record<string, string>,
	/* What each use does - its row's name and line. ⚠️ Lucky Escape's line names Officers::$luckyEscapeSystems (PHP) - keep the two in step. */
	LUCKY_ABILITIES: [
		{ id: 'ewlast', name: 'EW Last', note: 'Hold back all this ship\'s EW and set it in the Firing phase.' },
		{ id: 'disengage', name: 'Disengage', note: 'Leave the battle after Initial Orders by rolling a d20 at or under the range to the nearest enemy.' },
		{ id: 'initiative', name: 'Best Initiative', note: 'This turn\'s initiative die counts as 100 - applied as Initial Orders close.' },
		{ id: 'reroll', name: 'Re-roll Volley', note: 'If this ship\'s to-hit rolls come in below expected odds, all dice are rolled again - second rolls stand.' },
		{ id: 'sure', name: 'Sure Shot', note: 'This ship\'s missed shot with the most damage expected becomes a hit.' },
		{ id: 'dodge', name: 'Dodge', note: 'The enemy hit on this ship with the most damage expected misses instead.' },
		{ id: 'escape', name: 'Lucky Escape', note: 'A critical roll on C&C or Reactor, or that kills an officer, rolls a 1 on its d20 instead.' }
	] satisfies OfficerAbilityItem[] as OfficerAbilityItem[],

	//this ship's Lucky Captain entry if he serves now, or null - through his list, so never an enemy's
	luckyEntry: function luckyEntry(ship: Ship) {
		if (!ship || ship.flight) return null;
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (entry) { return entry.id === 'OFF_LUCK' && self.serves(entry, turn); })[0] || null;
	},

	//a feat's name in his menu
	luckyAbilityName: function luckyAbilityName(ability: string) {
		let row = this.LUCKY_ABILITIES.filter(function (a) { return a.id === ability; })[0];
		return row ? row.name : String(ability);
	},

	//the feat `ability` spends, or null
	luckyFeat: function luckyFeat(ability: string) {
		let self = this;
		return Object.keys(this.LUCKY_FEATS).filter(function (feat) { return valueAt(self.LUCKY_FEATS, feat).indexOf(ability) !== -1; })[0] || null;
	},

	/* May he use `ability` now: its feat not spent (by any of its abilities), and none of his feats used this turn (so no Firing-phase feat after an
	   Initial Orders one). ⚠️ MIRROR PAIR with Officers::luckyMay (PHP). */
	luckyMay: function luckyMay(entry: OfficerEntry | null | undefined, ability: string) {
		let feat = this.luckyFeat(ability);
		if (!entry || feat === null) return false;
		let self = this;
		if (valueAt(this.LUCKY_FEATS, feat).some(function (sibling) { return self.spentTurn(entry, sibling) !== null; })) return false;
		let turn = this.currentTurn();
		return !Object.keys(this.LUCKY_FEATS).some(function (f) {
			return valueAt(self.LUCKY_FEATS, f).some(function (other) { return self.spentTurn(entry, other) === turn; });
		});
	},

	//when the feat of `ability` was spent and by which of its abilities - {turn, ability} - or null
	luckySpent: function luckySpent(entry: OfficerEntry | null | undefined, ability: string) {
		let feat = this.luckyFeat(ability);
		if (!entry || feat === null) return null;
		let self = this;
		let found = null as { turn: number; ability: string } | null; // assigned inside the callback below
		valueAt(this.LUCKY_FEATS, feat).forEach(function (a) {
			let turn = self.spentTurn(entry, a);
			if (turn !== null && (found === null || turn < found.turn)) found = { turn: turn, ability: a };
		});
		return found;
	},

	//Did this ship's serving Lucky Captain use `ability` THIS turn (the server's record)?
	luckyUsed: function luckyUsed(ship: Ship, ability: string) {
		return this.spentTurn(this.luckyEntry(ship), ability) === this.currentTurn();
	},

	//the C&C he is posted in - where his pick waits for the commit (CnC.doIndividualNotesTransfer)
	luckyCnc: function luckyCnc(ship: Ship) {
		let entry = this.luckyEntry(ship);
		return entry ? this.systemById(ship, entry.post) : null;
	},

	//the feats this phase offers: Initial Orders' or the Firing phase's
	luckyPhaseAbilities: function luckyPhaseAbilities() {
		if (!window.gamedata) return [];
		if (window.gamedata.gamephase == 1) return this.LUCKY_ORDERS;
		if (window.gamedata.gamephase == 3) return this.LUCKY_ARMS;
		return [];
	},

	/* Does his own ship's tooltip offer the Lucky Captain button now: Initial Orders or the Firing phase, the player's own ship on the board, he serves,
	   and this phase has a feat he may still use - or one picked or armed to show. */
	canLucky: function canLucky(ship: Ship) {
		if (!ship || ship.flight || !window.gamedata || (window.gamedata.gamephase != 1 && window.gamedata.gamephase != 3)) return false;
		if (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship)) return false;
		let entry = this.luckyEntry(ship);
		if (!entry || !this.onBoardUnit(ship)) return false;
		if (this.luckyChoice(ship) || this.luckyArmed(ship)) return true;
		let self = this;
		return this.luckyPhaseAbilities().some(function (ability) { return self.luckyMay(entry, ability); });
	},

	//the feat waiting on his C&C for this phase's commit, or null
	luckyChoice: function luckyChoice(ship: Ship) {
		let cnc = this.luckyCnc(ship);
		let choice = cnc ? cnc.luckyOrder : null;
		return (choice && this.luckyPhaseAbilities().indexOf(choice) !== -1) ? choice : null;
	},

	//the Firing-phase feat the server holds armed for this turn (the payload's `armed`), or null
	luckyArmed: function luckyArmed(ship: Ship) {
		let entry = this.luckyEntry(ship);
		return (entry && entry.armed && window.gamedata && window.gamedata.gamephase == 3) ? entry.armed : null;
	},

	//the server's word on his disengage this Initial Orders - {ok, range, why} (Officers::luckyDisengageState) - or null
	luckyDisengage: function luckyDisengage(ship: Ship) {
		let entry = this.luckyEntry(ship);
		return (entry && entry.disengage) ? entry.disengage : null;
	},

	//may `ability` be picked now: this phase's, still his, nothing armed yet - and a disengage only where the server says he may
	luckyPickable: function luckyPickable(ship: Ship, ability: string) {
		let entry = this.luckyEntry(ship);
		if (!entry || this.luckyPhaseAbilities().indexOf(ability) === -1 || !this.luckyMay(entry, ability) || this.luckyArmed(ship)) return false;
		if (ability === 'disengage') {
			let state = this.luckyDisengage(ship);
			return !!(state && state.ok);
		}
		return true;
	},

	//pick `ability` for this phase's commit, or take the pick back (null) - true when it changed. The server judges it again.
	setLuckyChoice: function setLuckyChoice(ship: Ship, ability?: string | null) {
		let cnc = this.luckyCnc(ship);
		if (!cnc) return false;
		if (ability !== null && !this.luckyPickable(ship, ability as string)) return false; // TYPE-ODDITY: undefined reaches here from luckyPicker.choose (luckyPickable answers false)
		if ((this.luckyChoice(ship) || null) === ability) return false;
		cnc.luckyOrder = ability;
		return true;
	},

	//the feat picked or armed for this phase, or null - what lights his tooltip button (shipTooltip*Menu.js luckyCaptain / luckyCaptainOn)
	luckyPick: function luckyPick(ship: Ship) {
		return this.luckyArmed(ship) || this.luckyChoice(ship);
	},

	//the button's line in the tooltip: the feat picked or armed, if any
	luckyButtonInfo: function luckyButtonInfo(ship: Ship) {
		let armed = this.luckyArmed(ship);
		let choice = this.luckyPick(ship);
		if (!choice) return 'Lucky Captain';
		return 'Lucky Captain: ' + this.luckyAbilityName(choice) + (armed ? ' (armed)' : '');
	},

	/* ------------------------------------------------------------------ what a flight's officer costs */

	/* How many craft a flight's pointCost is for, so the flight a fighter officer's listed price is for:
	   1 on a single superheavy (maxFlightSize 1), otherwise 6 - the lobby's own convention
	   (confirm.getVariableSize). ⚠️ MIRROR PAIR with Officers::standardFlight (PHP). */
	standardFlight: function standardFlight(ship: ShipBlueprint) {
		return (ship && Number(ship.maxFlightSize) === 1) ? 1 : 6;
	},

	/* The per-craft points a fighter officer adds on top of his scaled price: the Missileer's 1 per
	   missile each craft can carry ("+1 per missile the flight can take", user ruling 2026-10-11). The
	   offer tuple carries only the scaled part, since this one grows with the flight. */
	perCraftExtra: function perCraftExtra(ship: ShipBlueprint, enhID: string) {
		let officer = this.get(enhID);
		if (!officer || !officer.perMissile || !officer.flight) return 0;
		return officer.perMissile * this.missilesPerCraft(ship);
	},

	/* ⭐ What one bought enhancement row costs a FLIGHT of `size` craft - THE rule every lobby site that
	   turns a fighter's rows into points goes through (confirm.getTotalCost and paintBuySummary, through
	   confirm.enhRowCost; gamelobby doBuyShip, doCopyShip, doEditShip and enhancementLines). A fighter
	   enhancement is priced per craft and multiplied by the flight size (D8). A fighter officer's listed
	   price is for a `standard` flight (standardFlight), so it is scaled by size / standard and rounded
	   up, plus his perCraftExtra per craft (user ruling 2026-10-15). enhCost is the row's own sum (price x
	   count) - so officers bought as a count (Stage 18, Expert Pilots) are scaled and rounded up ONCE for
	   the row, as Officers::flightPrice's $count; `extra` is perCraftExtra(ship, enhID), worked out once by the caller.
	   Stage 24: an `unscaled` officer costs his listed price at any size (a Breaching Expert serves in his one pod).
	   ⚠️ MIRROR PAIR with Officers::flightPrice (PHP). */
	flightCost: function flightCost(enhID: string, count: number | string, enhCost: number | string, size: number | string, extra: number | string, standard: number | string) {
		let cost = Number(enhCost) || 0;
		size = Number(size) || 1;
		if (!this.isFighterOfficer(enhID)) return cost * size;
		if ((parseInt(count, 10) || 0) < 1) return 0;
		if ((this.get(enhID) as OfficerDef).unscaled) return cost;
		standard = Number(standard) || 6;
		return Math.ceil(cost * size / standard) + (Number(extra) || 0) * size;
	},

	/* The buy dialog's price note for a fighter officer's row: "29pts per 6 craft", "40pts per 6 craft + 6pts
	   per craft"; a single superheavy's is just its price; "57pts each per 6 craft, one per craft" for an
	   officer bought as a count (Stage 18). null for anything else. */
	priceNote: function priceNote(ship: ShipBlueprint, enhancement: EnhancementOption) {
		//Stage 38: an officer another one grants (`grants` - the Expert Gambler's free expert) is never bought at a price
		let grant = this.grantOf(ship, enhancement[0]);
		if (grant) return 'free, only with the ' + this.label(grant.grantor, ship) + ' (' + (grant.group.count === 1 ? 'one' : grant.group.count) + ' of '
			+ grant.group.ids.length + ')';
		//Stage 33: an Expert Evangelist's price is a share of the fleet, re-priced as it changes (repriceFleet)
		let max = this.fleetMaxPoints();
		//Stage 34: an Expert War Leader's - a share of the fleet and of this ship, re-priced as the fleet changes (repriceFleet)
		if (this.fleetFamily(enhancement[0]) === 'OFF_WLEAD') {
			let outsider = ship && this.WARLEADER_HOME.indexOf(String(ship.faction)) === -1;
			return enhancement[4] + 'pts'			
			//return enhancement[4] + 'pts: ' + this.WARLEADER_FLEET_PCT + '% of ' + (max !== -1 ? 'the ' + max + '-point limit' : 'the fleet\'s hulls')
			//	+ ' + ' + this.WARLEADER_SHIP_PCT + '% of the ship' + (outsider ? ', x1.5 outside the Narn Regime' : '');
		}
		if (this.isFleetPriced(enhancement[0])) {
			return enhancement[4] + 'pts'			
			//return enhancement[4] + 'pts: ' + this.EVANGELIST_PCT + '% of ' + (max !== -1 ? 'the ' + max + '-point limit' : 'the fleet, re-priced as it changes');
		}
		if (!this.isFighterOfficer(enhancement[0])) return null;
		let standard = this.standardFlight(ship);
		let officer = this.get(enhancement[0]);
		if (officer && officer.multi && officer.unscaled) return enhancement[4] + 'pts each, one per pod'; //Stage 27: each his own pod's price
		if (officer && officer.multi) {
			return enhancement[4] + 'pts each' + (standard > 1 ? ' per ' + standard + ' craft' : '') + ', one per craft';
		}
		if (officer && officer.unscaled) return enhancement[4] + 'pts, in one craft'; //Stage 24: the same at any flight size
		let note = enhancement[4] + 'pts' + (standard > 1 ? ' per ' + standard + ' craft' : '');
		let extra = this.perCraftExtra(ship, enhancement[0]);
		if (extra > 0) note += ' + ' + extra + 'pts per craft';
		return note;
	},

	/* ------------------------------------------------------------------ what a window shows */

	/* The officers whose stat changes a window has to add itself: the lobby's own derivation. In game the
	   server has already applied them and sends the moved fields to every viewer (user ruling 2026-10-10),
	   and an enemy's derived list is empty - so this is empty everywhere but the lobby. Added at READ time,
	   never written into the ship, so a post destroyed in the pre-battle editor takes the bonus away on the
	   next render and an edit cannot compound it. */
	servingDerived: function servingDerived(ship: Ship) {
		if (!this.isDerived(ship)) return [];
		let turn = this.currentTurn();
		let self = this;
		return this.listFor(ship).filter(function (entry) { return self.serves(entry, turn); });
	},

	/* A ship field as a window should show it: iniativebonus, forwardDefense, sideDefense, toHitBonus, a
	   flight's offensivebonus and (Stage 24) freethrust, and the Navigator's turncost, pivotcost, rollcost and accelcost. ⚠️ MIRROR
	   PAIR with Officers::apply's stat changes (PHP) - enhancementsDifferential.js compares the two through
	   this function. */
	displayStat: function displayStat(ship: Ship, field: string) {
		let value = Number(ship && (ship as Any)[field]) || 0; // copy by name
		let serving = this.servingDerived(ship);
		let counted: Record<string, boolean> = {}; //Stage 27: an officer whose stats count once however many serve (`statsOnce` - the Breaching Experts' thrust)
		for (const entry of serving) {
			let officer = this.get(entry.id);
			if (!officer) continue;
			if (officer.statsOnce && counted[officer.id]) continue;
			counted[officer.id] = true;
			if (officer.stats && officer.stats[field as keyof OfficerStats]) value += officer.stats[field as keyof OfficerStats] as number;
			if (officer.adjust) value = (this as Any)[officer.adjust](field, value); // a method named by the registry
		}
		//in game: an Expert Evader's Evade not yet sent (the server applied a sent one)
		if (field === 'offensivebonus') value -= this.pendingEvadeOb(ship);
		//Stage 33: an Expert Evangelist bought anywhere in this unit's fleet (the lobby's - in game the server put it in iniativebonus and published it)
		if (field === 'iniativebonus') value += this.moraleBonus(ship) * this.EVANGELIST_INI;
		//Stage 34: an Expert War Leader bought anywhere in this ship's fleet (the lobby's - in game the server applied and published it)
		if (field === 'iniativebonus') value += this.leadershipBonus(ship) * this.WARLEADER_INI;
		return value;
	},

	/* ------------------------------------------------------------------ Expert Navigator (Stage 6) */

	//The rulebook's turn cost levels, descending. ⚠️ MIRROR PAIR with Officers::$turnCostLadder (PHP).
	TURN_COST_LADDER: [2, 1.75, 1.66, 1.5, 1.33, 1.25, 1, 0.83, 0.75, 0.66, 0.5, 0.33, 0.25, 0.16, 0.1] as number[],
	NAV_CANNOT: 99, //a cost of 99 or more is a hull's "cannot" - left alone

	/* One movement cost with the Navigator's change - turn cost one level down the ladder (compared in
	   hundredths; 0.1 and 0 stay), pivot and roll -1 (minimum 1, a 0 stays 0), accel/decel x0.75 with its
	   fraction kept (movement.js getSpeedChangeCost rounds a turn's total up). Every other field unchanged.
	   ⚠️ MIRROR PAIR with Officers::turnCostLevelDown / navigatorThrustCost / navigatorAccelCost (PHP). */
	navigatorStat: function navigatorStat(field: string, value: number) {
		if (!(value > 0) || value >= this.NAV_CANNOT) return value;
		if (field === 'turncost') return this.turnCostLevelDown(value);
		if (field === 'pivotcost' || field === 'rollcost') return Math.max(1, value - 1);
		if (field === 'accelcost') return value * 3 / 4;
		return value;
	},

	/* ⭐ THE turn cost step, one level down the ladder (compared in hundredths; 0.1, 0 and a "cannot" stay):
	   the Expert Navigator's, and the Hyach Maneuvering Specialist's too (user ruling 2026-10-15) - its
	   preview in HyachSpecialists.doUse (model/system/baseSystems.js), applied after the Navigator's, which
	   the server has already put into ship.turncost. ⚠️ MIRROR PAIR with Officers::turnCostLevelDown (PHP). */
	turnCostLevelDown: function turnCostLevelDown(value: number) {
		if (!(value > 0) || value >= this.NAV_CANNOT) return value;
		let hundredths = Math.round(value * 100);
		for (const level of this.TURN_COST_LADDER) {
			if (Math.round(level * 100) < hundredths) return level;
		}
		return value;
	},

	/* The other way: the lowest level above value - the Hyach Specialist's undo (doDecrease), as its old
	   table undid its halving. Exact for everything the Specialist meets: every Specialist hull's turn cost
	   (0.5, 0.66, 1, 1.5) and the level a Navigator puts each at are on the ladder above 0.1. */
	turnCostLevelUp: function turnCostLevelUp(value: number) {
		if (!(value > 0) || value >= this.NAV_CANNOT) return value;
		let hundredths = Math.round(value * 100);
		for (const [, level] of entriesNewestFirst(this.TURN_COST_LADDER)) {
			if (Math.round(level * 100) > hundredths) return level;
		}
		return value;
	},

	displayIniativeBonus: function displayIniativeBonus(ship: Ship) {
		return this.displayStat(ship, 'iniativebonus');
	},

	/* Expert Technician, in the lobby: what he adds to THIS reactor's output - 0 unless it is his post.
	   +2, plus a third (rounded down, per system) of the powerReq of every destroyed system, which in the
	   lobby can only be pre-battle damage. power.js getReactorPower adds it to the balance.
	   ⚠️ MIRROR PAIR with Officers::technicianBonus (PHP).
	   Stage 16: an Expert Surge Officer's power on his Mag-Gravitic Reactor too (surgePower) - one may share it with a
	   Technician, so the two add up. */
	reactorBonus: function reactorBonus(ship: Ship, system: ShipSystem) {
		if (!system) return 0;
		let serving = this.servingDerived(ship);
		let total = 0;
		for (const entry of serving) {
			if (String(entry.post) !== String(system.id)) continue;
			if (entry.id === 'OFF_SURG') total += this.surgePower(ship);
			if (entry.id !== 'OFF_TECH') continue;
			let bonus = 2;
			let self = this;
			this.systemsOf(ship).forEach(function (s) {
				if (!s || s === system || String(s.id) === String(system.id)) return;
				let req = parseInt(s.powerReq, 10) || 0;
				if (req > 0 && self.isPostDestroyed(ship, s)) bonus += Math.floor(req / 3);
			});
			total += bonus;
		}
		return total;
	},

	/* Expert Surge Officer: +2 power on a capital ship or larger, +1 on a medium ship or HCV, none on an LCV.
	   ⚠️ MIRROR PAIR with Officers::surgePower (PHP). */
	surgePower: function surgePower(ship: Ship) {
		if (!ship) return 0;
		if (ship.Enormous || Number(ship.shipSizeClass) >= 3) return 2;
		if (Number(ship.shipSizeClass) >= 1) return 1;
		return 0;
	},

	/* Expert Technician, Efficient Transfers: +1 power while the player has switched off at least one
	   undestroyed system with a power requirement this turn - "only one system in any turn", so never
	   more than 1. A system forced offline by a critical (a cooldown, Forced Offline) returns its usual
	   power but not this point (user ruling 2026-10-15). In GAME only, from the server's list - so own
	   team only, as an enemy's list is empty; the lobby switches nothing off. No PHP pair: the power
	   balance lives only in power.js (getReactorPower adds this), the server has no twin of it. */
	efficientTransferBonus: function efficientTransferBonus(ship: Ship) {
		if (!ship || ship.flight || this.isDerived(ship) || !this.isActive(ship, 'OFF_TECH')) return 0;
		if (!window.shipManager || !window.shipManager.power) return 0;
		let systems = this.systemsOf(ship);
		for (let i = 0; i < systems.length; i++) {
			let s = systems[i];
			if (!s || s.destroyed || !(Number(s.powerReq) > 0)) continue;
			if (!window.shipManager.power.isOfflineOnTurn(ship, s, this.currentTurn())) continue;
			if (window.shipManager.power.isForcedOffline(ship, s)) continue;
			return 1;
		}
		return 0;
	},

	/* This weapon's fire control in its current mode as the lobby shows it, +1 on every non-null entry (null =
	   cannot target that size, and stays so) when:
	     - an Expert Gunner serves IN it - every mode;
	     - otherwise, in a Matter mode, the C&C Matter Weapons Expert serves, or the weapon-mounted one serves in
	       it; and, every mode, an Expert Turret Officer serves on its turret (Stage 22); and, every mode of every
	       weapon but the ram and a jump drive, an Expert Warrior serves in the C&C (Stage 28). A Gunner's +1 replaces
	       the Matter expert's, the Turret Officer's and the Warrior's on his own weapon (user rulings 2026-10-16,
	       2026-10-21, 2026-10-23), never adds.
	   Gunsights is already in system.fireControl (systemEnhancements.apply), so the two show stacked.
	   ⚠️ MIRROR PAIR with Officers::applyGunner / applyMatterExpert / applyWeaponMatterExpert / applyTurretOfficer / applyWarrior (PHP). */
	displayFireControl: function displayFireControl(ship: Ship, system: ShipSystem) {
		let fc = system ? system.fireControl : null;
		if (!Array.isArray(fc)) return fc;
		let raise = this.fireControlRaise(ship, this.servingDerived(ship), system);
		if (!raise) return fc;
		return fc.map(function (v) { return (v === null || v === undefined) ? v : (parseInt(v, 10) || 0) + raise; });
	},

	/* how much the officers in `serving` raise this weapon's fire control in its current mode (displayFireControl's rule): 0, 1 or more -
	   0 in a mode whose fire control is fixed (the Antimatter Shredder's Shredder mode), as the server never raises one */
	fireControlRaise: function fireControlRaise(ship: Ship, serving: OfficerEntry[], system: ShipSystem) {
		if (this.hasFixedFireControl(system, system.firingMode)) return 0;
		let self = this;
		let on = function (id: string) {
			return serving.some(function (entry) { return entry.id === id && String(entry.post) === String(system.id); });
		};
		if (on('OFF_GUN')) return 1; //Stage 33: the Gunner's +1 replaces an Expert Evangelist's morale on his weapon too (user ruling 2026-10-29)
		let turret = serving.some(function (entry) {
			return entry.id === 'OFF_TURR' && self.turretKey(self.systemById(ship, entry.post)) === self.turretKey(system);
		}) ? 1 : 0;
		let everyWeapon = !system.isRammingAttack && system.name !== 'jumpEngine';
		let warrior = (everyWeapon && serving.some(function (entry) { return entry.id === 'OFF_WARR'; })) ? 1 : 0;
		let morale = everyWeapon ? this.moraleBonus(ship) * this.EVANGELIST_HIT : 0; //Stage 33: his fleet's Expert Evangelist
		return turret + warrior + morale + ((this.isMatterWeapon(system) && this.isMatterMode(system as Weapon, (system as Weapon).firingMode)
			&& (on('OFF_MWEW') || serving.some(function (entry) { return entry.id === 'OFF_MWE'; }))) ? 1 : 0);
	},

	/* May nothing raise this firing mode's fire control? The static blueprint's `fixedFireControlModes` (the Antimatter Shredder's
	   Shredder mode). ⚠️ MIRROR PAIR with Weapon::hasFixedFireControl (PHP); systemEnhancements.hasFixedFireControl reads the same key. */
	hasFixedFireControl: function hasFixedFireControl(system: ShipSystem, mode: number | string | null | undefined) {
		let fixed = system ? system.fixedFireControlModes : null;
		return Array.isArray(fixed) && fixed.map(Number).indexOf(parseInt(mode, 10)) !== -1;
	},

	/* Which turret a weapon is on (Stage 22): its linked firing group, or the weapon alone - "a turret of one". The static blueprint carries
	   linkedFiringGroup wherever it is set. null for no system. ⚠️ MIRROR PAIR with Officers::turretKey (PHP). */
	turretKey: function turretKey(system: ShipSystem | null | undefined) {
		if (!system) return null;
		let group = system.linkedFiringGroup;
		return (group !== undefined && group !== null) ? 'group:' + group : 'mount:' + parseInt(system.id, 10);
	},

	/* The Expert Turret Officer serving on this weapon's turret - not one ordered to move this turn (he serves nowhere then, as the server
	   reads a committed order) - or null. The lobby's derived list and the owner's server list both answer; an enemy's is empty. */
	turretOfficerOn: function turretOfficerOn(ship: Ship, system: ShipSystem) {
		if (!ship || !system || ship.flight) return null;
		let self = this;
		let turn = this.currentTurn();
		let turret = this.turretKey(system);
		return this.listFor(ship).filter(function (entry) {
			return entry.id === 'OFF_TURR' && self.serves(entry, turn) && self.transferOf(ship, entry) === null
				&& self.turretKey(self.systemById(ship, entry.post)) === turret;
		})[0] || null;
	},

	/* A turret-mounted weapon's "Turret Mount" tooltip line under an Expert Turret Officer: the jam roll's threshold 2 higher ("subtract 2
	   from the die roll" - 17+ reads 19+), and his name. The server writes the blueprint's line; only his own team sees this one. A turret
	   already jammed ("JAMMED - locked to ...") has no roll left to show. */
	TURRET_JAM_RELIEF: 2,
	turretMountLine: function turretMountLine(ship: Ship, system: ShipSystem, value: DataValue) {
		let text = String(value);
		let roll = /on a (\d+)\+ \(d20\)/.exec(text);
		if (!roll || !this.turretOfficerOn(ship, system)) return value;
		return text.replace(roll[0], 'on a ' + ((parseInt(roll[1]!, 10) || 0) + this.TURRET_JAM_RELIEF) + '+ (d20)') + ' (Expert Turret Officer)';
	},

	/* Stage 10 (user request 2026-10-16): the fire control an officer ordered to move THIS turn - not yet committed - still
	   gives this weapon in the numbers the server sent. The server raised them at load and drops them once the move is
	   committed (he serves nowhere that turn), so the owner's hit-chance preview drops them at once
	   (weaponManager.computeFireControl) - a ballistic launched in the same Initial Orders would otherwise show his +5%.
	   displayFireControl's rule asked twice: with every serving officer, and without those with an order pending - so a
	   Gunner leaving a Matter gun the C&C expert also covers costs it nothing, as on the server (the expert's +1 takes over). */
	pendingMoveFireControl: function pendingMoveFireControl(ship: Ship, weapon: Weapon) {
		if (!ship || !weapon || ship.flight || this.isDerived(ship) || !Array.isArray(ship.officerTransfers) || !ship.officerTransfers.length) return 0;
		let self = this;
		let turn = this.currentTurn();
		let serving = this.listFor(ship).filter(function (entry) { return self.serves(entry, turn); });
		let staying = serving.filter(function (entry) { return self.transferOf(ship, entry) === null; });
		return this.fireControlRaise(ship, serving, weapon) - this.fireControlRaise(ship, staying, weapon);
	},

	/* Expert Jump Officer, in the lobby: the hexes he adds to THIS drive's range - 0 unless it is his post.
	   In game the server raised the range and sent it with the rebuilt tooltip (JumpEngine::stripForJson),
	   and the derived list is empty there. ⚠️ MIRROR PAIR with Officers::JUMP_RANGE /
	   JumpEngine::applyJumpOfficer (PHP). */
	JUMP_RANGE: 1,
	jumpRangeBonus: function jumpRangeBonus(ship: Ship, system: ShipSystem) {
		if (!system) return 0;
		let serving = this.servingDerived(ship);
		for (const entry of serving) {
			if (entry.id === 'OFF_JUMP' && String(entry.post) === String(system.id)) return this.JUMP_RANGE;
		}
		return 0;
	},

	/* ------------------------------------------------------------------ Expert Laser Technician (Stage 11) */

	/* His flat bonus on each laser, by the class's `name`. ⚠️ MIRROR PAIR with Officers::$laserClassBonus (PHP), which
	   is keyed by class - officersHarness compares the two over every laser in the statics. Every other laser: +1. */
	LASER_BONUS: { SpinalLaser: 3, BlastLaser: 2, improvedBlastLaser: 2, LtBlastLaser: 2 } as Record<string, number>,

	/* What he adds to a hit from this laser: 0 unless he serves, and 0 on a laser a serving Expert Gunner holds - the
	   Gunner's +1 per die replaces it (user ruling 2026-10-17). A Gunner ordered off it this turn serves nowhere once
	   the order is committed, so the laser has it back at once, as on the server (pendingMoveFireControl's reading).
	   The lobby's derived list and the owner's server list both answer; an enemy's list is empty.
	   ⚠️ MIRROR PAIR with Officers::laserDamageBonus (PHP). */
	laserDamageBonus: function laserDamageBonus(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !this.isLaserWeapon(system) || !this.isActive(ship, 'OFF_LASR')) return 0;
		if (this.gunnerServesOn(ship, system)) return 0;
		return this.LASER_BONUS[system.name] || 1;
	},

	//a serving Expert Gunner holds this weapon, and is not ordered off it this turn - his +1 per die replaces another officer's flat bonus there
	gunnerServesOn: function gunnerServesOn(ship: Ship, system: ShipSystem) {
		let self = this;
		let turn = this.currentTurn();
		return this.listFor(ship).some(function (entry) {
			return entry.id === 'OFF_GUN' && String(entry.post) === String(system.id) && self.serves(entry, turn) && self.transferOf(ship, entry) === null;
		});
	},

	/* The points of power the player has put into this laser this turn while he serves - in game only (the lobby boosts
	   nothing), and only on the owner's side, the one the server tells the laser is boostable. 1 point = +1 damage,
	   never more than half a hit's roll, from one pool for the turn (Officers::laserBoostDamage). */
	laserBoost: function laserBoost(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || this.isDerived(ship) || !this.isLaserWeapon(system) || !this.isActive(ship, 'OFF_LASR')) return 0;
		if (!window.shipManager || !window.shipManager.power || typeof window.shipManager.power.getBoost !== 'function') return 0;
		return parseInt(window.shipManager.power.getBoost(system), 10) || 0;
	},

	//SystemInfo's "Laser boost" line, or null with no boost
	laserBoostText: function laserBoostText(ship: Ship, system: ShipSystem) {
		let boost = this.laserBoost(ship, system);
		if (!boost) return null;
		return '+' + boost + ' damage this turn, never more than half a hit\'s roll';
	},

	//a laser's Damage line with his flat bonus and this turn's boost (raiseDamageLine); a line describing a non-laser mode 1 is left alone
	laserDamageLine: function laserDamageLine(ship: Ship, system: ShipSystem, value: DataValue) {
		if (!this.isLaserMode(system, 1)) return value;
		return this.raiseDamageLine(system, value, this.laserDamageBonus(ship, system), this.laserBoost(ship, system));
	},

	/* A weapon's Damage line ("min-max", or one number - Weapon::setSystemDataWindow's, which describes mode 1) with an
	   officer's flat bonus and a boost on each end: a roll gains min(boost, half of it). The roll is read off the weapon's
	   own min/max, so a number already raised by the line (a Hyach Weapon Specialist's +3) is carried, not halved. A line
	   in any other shape is left alone. */
	raiseDamageLine: function raiseDamageLine(system: ShipSystem, value: DataValue, flat: number, boost: number) {
		if (!flat && !boost) return value;
		let m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(String(value));
		if (!m) return value;
		let lo = parseInt(m[1]!, 10), hi = (m[2] !== undefined) ? parseInt(m[2]!, 10) : lo;
		let first = function (arr: Record<string, Any> | undefined, fallback: number | null) { return (arr && typeof arr === 'object' && arr[1] !== undefined) ? arr[1] : fallback; };
		let rollLo = parseInt(first(system.minDamageArray, system.minDamage), 10);
		let rollHi = parseInt(first(system.maxDamageArray, system.maxDamage), 10);
		if (!(rollLo >= 0)) rollLo = lo;
		if (!(rollHi >= 0)) rollHi = hi;
		lo += flat + Math.min(boost, Math.floor(rollLo / 2));
		hi += flat + Math.min(boost, Math.floor(rollHi / 2));
		return (lo === hi) ? String(hi) : lo + '-' + hi;
	},

	/* ------------------------------------------------------------------ Expert Plasma Scientist (Stage 12) */

	/* His flat bonus by the class's `name`: +2 a Fuser, 0 the light plasma weapons (user ruling 2026-10-17) and the Plasma
	   Web, +1 any other plasma weapon. ⚠️ MIRROR PAIR with Officers::$plasmaClassBonus (PHP), keyed by class -
	   officersHarness compares the two over every plasma weapon in the statics. */
	PLASMA_BONUS: { Fuser: 2, RangedFuser: 2, FuserArray: 2, lightPlasma: 0, lightPlasmaBolter: 0, LtPlasmaProjector: 0,
		NexusLightEnhPlasma: 0, NexusLightMagGun: 0, EWPointPlasmaGun: 0, EWHeavyPointPlasmaGun: 0, PlasmaTorch: 0,
		TrekPlasmaBurst: 0, PakmaraPlasmaWeb: 0 } as Record<string, number>,

	//⚠️ MIRROR PAIR with Officers::isPlasmaWeapon (PHP)
	isPlasmaWeapon: function isPlasmaWeapon(system: Weapon) {
		if (!system || !system.weapon) return false;
		if (system.weaponClass === 'Plasma') return true;
		let classes = system.weaponClassArray;
		if (!classes || typeof classes !== 'object') return false;
		return Object.keys(classes).some(function (mode) { return classes[mode] === 'Plasma'; });
	} as Any,

	isPlasmaMode: function isPlasmaMode(system: ShipSystem, mode: number) {
		let classes = system.weaponClassArray;
		let cls = (classes && typeof classes === 'object' && classes[mode] !== undefined) ? classes[mode] : system.weaponClass;
		return cls === 'Plasma';
	},

	/* What he adds to a hit from this weapon while he serves: the lobby's derived list and the owner's server list both
	   answer; an enemy's list is empty. ⚠️ MIRROR PAIR with Officers::plasmaDamageBonus / ::plasmaFlatBonus (PHP). */
	plasmaDamageBonus: function plasmaDamageBonus(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !this.isPlasmaWeapon(system) || !this.isActive(ship, 'OFF_PLAS')) return 0;
		let bonus = this.PLASMA_BONUS[system.name];
		return (bonus === undefined) ? 1 : bonus;
	},

	//a plasma weapon's Damage line with his flat bonus (raiseDamageLine); a line describing a non-plasma mode 1 is left alone
	plasmaDamageLine: function plasmaDamageLine(ship: Ship, system: ShipSystem, value: DataValue) {
		if (!this.isPlasmaMode(system, 1)) return value;
		return this.raiseDamageLine(system, value, this.plasmaDamageBonus(ship, system), 0);
	},

	/* The extra point a Plasma Battery holds while he serves - and while it stands ("They cannot operate if completely
	   destroyed"). PlasmaBattery.doIndividualNotesTransfer charges it up to this at the Initial Orders commit; the server
	   takes the charge as sent. In game only, so own team. ⚠️ MIRROR PAIR with Officers::PLASMA_BATTERY_BONUS /
	   PlasmaBattery::getMaxCapacity (PHP). */
	PLASMA_BATTERY_BONUS: 1,
	batteryCapacityBonus: function batteryCapacityBonus(ship: Ship, battery?: ShipSystem) {
		if (!ship || ship.flight || this.isDerived(ship) || !this.isActive(ship, 'OFF_PLAS')) return 0;
		if (!battery || battery.destroyed) return 0;
		return this.PLASMA_BATTERY_BONUS;
	},

	/* ------------------------------------------------------------------ Expert Religious Leader (Stage 14) */

	/* What he adds to a hit from this weapon: +1, while he serves and after he is lost (his crew's frenzy keeps it) - the
	   lobby's derived list and the owner's server list both answer; an enemy's list is empty. A weapon whose mode-1 roll
	   cannot pass 0 (an Electro-Pulse Gun, a Stun Beam: their effect is not damage) and a ram gain nothing.
	   ⚠️ MIRROR PAIR with Officers::religiousDamageBonus (PHP). */
	RELIGIOUS_DAMAGE: 1,
	religiousDamageBonus: function religiousDamageBonus(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !system || !system.weapon || system.name === 'RammingAttack') return 0;
		if (!(parseInt(this.modeOneDamage(system.maxDamageArray, system.maxDamage), 10) > 0)) return 0;
		let list = this.listFor(ship), turn = this.currentTurn();
		for (const entry of list) {
			//at his C&C, or anywhere else as OFF_RELIP (Stage 15)
			if (entry.id === 'OFF_RELI' || entry.id === 'OFF_RELIP') return (this.serves(entry, turn) || this.isLost(entry, turn)) ? this.RELIGIOUS_DAMAGE : 0;
		}
		return 0;
	},

	//a weapon's mode-1 damage figure (the one its Damage line describes): the per-mode array's, else the plain value
	modeOneDamage: function modeOneDamage(arr?: Record<string, Any>, fallback?: number | null) {
		return (arr && typeof arr === 'object' && arr[1] !== undefined) ? arr[1] : fallback;
	},

	/* A Damage line ("min-max", or one number) with his +1 - on the low end only when the lowest roll is above 0, since a
	   hit rolling 0 gains nothing (the server's rule). Applied after a Laser Technician's or Plasma Scientist's raise, so
	   the bonuses add up. A line in any other shape is left alone. */
	religiousDamageLine: function religiousDamageLine(ship: Ship, system: ShipSystem, value: DataValue) {
		return this.hitBonusLine(system, value, this.religiousDamageBonus(ship, system));
	},

	//a Damage line with a flat bonus on every hit - religiousDamageLine's rule, shared with surgeDamageLine (Stage 16)
	hitBonusLine: function hitBonusLine(system: ShipSystem, value: DataValue, bonus?: number) {
		if (!bonus) return value;
		let m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(String(value));
		if (!m) return value;
		let lo = parseInt(m[1]!, 10), hi = (m[2] !== undefined) ? parseInt(m[2]!, 10) : lo;
		if (parseInt(this.modeOneDamage(system.minDamageArray, system.minDamage), 10) !== 0) lo += bonus;
		hi += bonus;
		return (lo === hi) ? String(hi) : lo + '-' + hi;
	},

	/* ------------------------------------------------------------------ Expert Surge Officer (Stage 16) */

	/* What he adds to a hit from this weapon in mode 1 (the mode its Damage line describes): +1 for an Electromagnetic mode 1
	   while he serves - a Surge Cannon's mode 1 is one cannon, so +1 too (a combined shot's +1 per cannon is the server's,
	   and the officer's summary says it). A weapon whose mode-1 roll cannot pass 0 (a Burst Beam) gains nothing. The lobby's
	   derived list and the owner's server list both answer; an enemy's list is empty.
	   ⚠️ MIRROR PAIR with Officers::surgeDamageBonus (PHP). */
	SURGE_DAMAGE: 1,
	surgeDamageBonus: function surgeDamageBonus(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !system || !system.weapon) return 0;
		let classes = system.weaponClassArray;
		let cls = (classes && typeof classes === 'object' && classes[1] !== undefined) ? classes[1] : system.weaponClass;
		if (cls !== 'Electromagnetic') return 0;
		if (!(parseInt(this.modeOneDamage(system.maxDamageArray, system.maxDamage), 10) > 0)) return 0;
		return this.isActive(ship, 'OFF_SURG') ? this.SURGE_DAMAGE : 0;
	},

	surgeDamageLine: function surgeDamageLine(ship: Ship, system: ShipSystem, value: DataValue) {
		return this.hitBonusLine(system, value, this.surgeDamageBonus(ship, system));
	},

	/* ------------------------------------------------------------------ Expert Ion Technician (Stage 17) */

	//⚠️ MIRROR PAIR with Officers::isIonWeapon (PHP): an Ion mode, or the Ion Torpedo (a Ballistic weapon in FV)
	isIonWeapon: function isIonWeapon(system: ShipSystem) {
		if (!system || !system.weapon) return false;
		if (system.name === 'ionTorpedo' || system.weaponClass === 'Ion') return true;
		let classes = system.weaponClassArray;
		if (!classes || typeof classes !== 'object') return false;
		return Object.keys(classes).some(function (mode) { return classes[mode] === 'Ion'; });
	},

	isIonMode: function isIonMode(system: ShipSystem, mode: number) {
		if (system.name === 'ionTorpedo') return true;
		let classes = system.weaponClassArray;
		let cls = (classes && typeof classes === 'object' && classes[mode] !== undefined) ? classes[mode] : system.weaponClass;
		return cls === 'Ion';
	},

	//its mode-1 damage is one number. ⚠️ MIRROR PAIR with Officers::scoresFlat (PHP)
	ionScoresFlat: function ionScoresFlat(system: ShipSystem) {
		return parseInt(this.modeOneDamage(system.minDamageArray, system.minDamage), 10) === parseInt(this.modeOneDamage(system.maxDamageArray, system.maxDamage), 10);
	},

	/* What he adds to a hit from a fixed-damage ion weapon (a Dual Ion Bolter, an Ion Torpedo): +1 while he serves, but not on a weapon a
	   serving Expert Gunner holds. A weapon whose mode-1 damage is 0 gains nothing, and the Rad Cannon has its own rules (its 10 is a
	   number of Structure boxes; its roll is 0). His +1 per die is not shown, as Elite Crew's and a Gunner's are not. The lobby's derived
	   list and the owner's server list both answer; an enemy's list is empty. ⚠️ MIRROR PAIR with Officers::ionFlatBonus (PHP). */
	ION_FLAT_BONUS: 1,
	ionDamageBonus: function ionDamageBonus(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || !this.isIonWeapon(system) || !this.isIonMode(system, 1) || system.name === 'RadCannon') return 0;
		if (!this.ionScoresFlat(system) || !(parseInt(this.modeOneDamage(system.maxDamageArray, system.maxDamage), 10) > 0)) return 0;
		if (!this.isActive(ship, 'OFF_ION') || this.gunnerServesOn(ship, system)) return 0;
		return this.ION_FLAT_BONUS;
	},

	/* The level of thrust boost the player has put into this ion gun this turn while he serves - in game only, on the owner's side,
	   the one the server tells the gun is boostable (ION_BOOST_THRUST thrust, +1d10+1 if it hits - Officers::ionBoostDamage). At most
	   ION_BOOST_MAX, as the server counts it (user ruling 2026-10-18, revised: one level per gun). */
	ION_BOOST_THRUST: 3,
	ION_BOOST_MAX: 1,
	ionBoost: function ionBoost(ship: Ship, system: ShipSystem) {
		if (!ship || ship.flight || this.isDerived(ship) || !this.isIonWeapon(system) || this.ionScoresFlat(system) || !this.isActive(ship, 'OFF_ION')) return 0;
		if (!window.shipManager || !window.shipManager.power || typeof window.shipManager.power.getBoost !== 'function') return 0;
		return Math.min(this.ION_BOOST_MAX, parseInt(window.shipManager.power.getBoost(system), 10) || 0);
	},

	//power.js clickPlus asks it: this ion gun already holds his one boost level this turn. ⚠️ MIRROR PAIR with Officers::ION_BOOST_MAX (PHP)
	ionBoostFull: function ionBoostFull(ship: Ship, system: ShipSystem) {
		return this.ionBoost(ship, system) >= this.ION_BOOST_MAX;
	},

	//SystemInfo's "Thrust boost" line, or null with no boost - with the rule a boosted gun lives by (Officers::ionDischarged)
	ionBoostText: function ionBoostText(ship: Ship, system: ShipSystem) {
		let n = this.ionBoost(ship, system);
		if (!n) return null;
		return '+' + n + 'd10+' + n + ' damage if it hits (' + (n * this.ION_BOOST_THRUST) + ' thrust). It must fire this turn, or it discharges as if it had';
	},

	/* An ion weapon's Damage line: a fixed-damage weapon's +1 (hitBonusLine), and this turn's boost on each end (n x 1d10+1: +2n low,
	   +11n high); the Rad Cannon's 10 Structure boxes read 12. A line describing a non-ion mode 1, or in any other shape, is left alone. */
	RAD_STRUCTURE_BOXES: 12,
	ionDamageLine: function ionDamageLine(ship: Ship, system: ShipSystem, value: DataValue) {
		if (system.name === 'RadCannon') {
			return (!ship.flight && this.isActive(ship, 'OFF_ION') && String(value).trim() === '10') ? String(this.RAD_STRUCTURE_BOXES) : value;
		}
		if (!this.isIonMode(system, 1)) return value;
		let line = this.hitBonusLine(system, value, this.ionDamageBonus(ship, system));
		let n = this.ionBoost(ship, system);
		let m = n ? /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(String(line)) : null;
		if (!m) return line;
		return (parseInt(m[1]!, 10) + 2 * n) + '-' + (parseInt(m[2]!, 10) + 11 * n);
	},

	/* The Rad Cannon's Special text as the owner's tooltip shows it while he serves (Officers::improvesRadCannon): 12 Structure boxes,
	   the C&C's roll at +4, and a critical roll forced on a Scanner, an Engine and a reactor (a Sub Reactor too). A sentence worded
	   otherwise is left as it is. */
	radCannonSpecial: function radCannonSpecial(ship: Ship, value: DataValue) {
		if (!ship || ship.flight || !this.isActive(ship, 'OFF_ION')) return value;
		return String(value)
			.replace('Structure: 10 boxes', 'Structure: ' + this.RAD_STRUCTURE_BOXES + ' boxes')
			.replace('critical roll forced (at +2)', 'critical roll forced (at +4)')
			.replace('Scanner: output reduced by 1.', 'Scanner: output reduced by 1, and critical roll forced.')
			.replace('Engine: output reduced by 2.', 'Engine: output reduced by 2, and critical roll forced.<br> - Reactor or Sub Reactor: critical roll forced.');
	},

	/* ------------------------------------------------------------------ Expert ELINT Officer (Stage 20) */

	ELINT_SENSORS: 1,           //⚠️ MIRROR of Officers::ELINT_SENSORS (PHP)
	ELINT_RANGE_PCT: 25,        //...ELINT_RANGE_PCT - the lobby's own figure; in game the server publishes it (elintRangeBonus)
	ELINT_BLANKET_BALLISTIC: 3, //...ELINT_BLANKET_BALLISTIC - likewise (blanketBallistic)

	/* In the lobby: what he adds to THIS array's output - +1 on his own post, 0 anywhere else. shipManager.systems.getOutput adds it,
	   so the icon and the EW pool show it. In game the server raised `output` (servingDerived is empty there).
	   ⚠️ MIRROR PAIR with Officers::applyElintOfficer (PHP). */
	sensorBonus: function sensorBonus(ship: Ship, system: ShipSystem) {
		if (!system) return 0;
		let serving = this.servingDerived(ship);
		for (const entry of serving) {
			if (entry.id === 'OFF_ELINT' && String(entry.post) === String(system.id)) return this.ELINT_SENSORS;
		}
		return 0;
	},

	/* How much longer his ship's ELINT ranges are, in percent: in game the number the server published to every viewer while he serves
	   (Officers::addForJson - an opponent's previews need it too), in the lobby his own while he would serve. 0 without him. */
	elintRangeBonus: function elintRangeBonus(ship: Ship) {
		if (!ship) return 0;
		if (ship.elintRangeBonus !== undefined) return parseInt(ship.elintRangeBonus, 10) || 0;
		return this.servingDerived(ship).some(function (entry) { return entry.id === 'OFF_ELINT'; }) ? this.ELINT_RANGE_PCT : 0;
	},

	/* THE range of an ELINT function from `elint`: `base` hexes, his percent longer, fractions of 0.5 or more up - 50 -> 63, 30 -> 38,
	   20 -> 25.
	   ⚠️ MIRROR PAIR with Officers::elintRange (PHP). */
	elintRange: function elintRange(elint: Ship, base: number) {
		let pct = this.elintRangeBonus(elint);
		if (!pct) return base;
		return Math.floor((base * (100 + pct) + 50) / 100);
	},

	/* His ELINT's blanket points against a ballistic weapon, scaled for the quarter ew.getSupportedBDEW takes: x4/3 while the server
	   says his blanket counts a third (blanketBallistic). ⚠️ MIRROR PAIR with Officers::ballisticBlanket (PHP). */
	ballisticBlanket: function ballisticBlanket(elint: Ship, blanket: number) {
		let divisor = elint ? parseInt(elint.blanketBallistic, 10) || 0 : 0;
		if (!divisor) return blanket;
		return blanket * 4 / divisor;
	},

	/* The ELINT array's Special text as the tooltip shows it while he serves - to every viewer in game, as the numbers are public: the
	   ranges 25% longer and the blanket's third against ballistics. A sentence worded otherwise is left as it is. */
	elintSpecial: function elintSpecial(ship: Ship, value: DataValue) {
		if (!ship || ship.flight || !this.elintRangeBonus(ship)) return value;
		let self = this;
		let hexes = function (text: string, base: number) { return text.replace(new RegExp('\\b' + base + ' hexes', 'g'), self.elintRange(ship, base) + ' hexes'); };
		let divisor = ship.blanketBallistic !== undefined ? parseInt(ship.blanketBallistic, 10) || 0 : this.ELINT_BLANKET_BALLISTIC;
		let text = hexes(hexes(hexes(String(value), 50), 30), 20); //SDEW 50, SOEW and Disruption 30, Blanket 20
		if (divisor) text = text.replace('per 4 points allocated.', 'per 4 points allocated (per ' + divisor + ' against ballistic weapons).');
		return text;
	},

	/* SystemInfo's one hook into a system's data rows (and its Special text). The weapon tooltip quotes fire
	   control only through data["Fire control (fighter/med/cap)"] - in game too, less an officer just ordered to
	   move (pendingMoveFireControl, user request 2026-10-16) - and a jump drive its range through
	   data["Range"] and the Special sentence "target a hex within N hexes" - all baked into the static
	   blueprint, so the lobby rewrites them as they are shown. N is the drive's range as the lobby has it
	   (after a Jump Accelerator's +2, which lobbyEnhancements writes into both). In game the server's
	   isModified fire control already rebuilt the one, and its payload the other.
	   Stage 11: a laser's Damage, with an Expert Laser Technician's bonus and boost (laserDamageLine) - in game too,
	   where the server applies both only at damage time. Stage 12: a plasma weapon's, with an Expert Plasma Scientist's
	   +1 or +2 (plasmaDamageLine), the same way. Stage 14: every weapon's, with an Expert Religious Leader's +1 on top
	   (religiousDamageLine). Stage 16: an EM weapon's, with an Expert Surge Officer's +1 (surgeDamageLine). Stage 17: an ion
	   weapon's, with an Expert Ion Technician's +1 and thrust boost (ionDamageLine), and the Rad Cannon's Special text. Stage 20: an
	   ELINT array's Special text, with an Expert ELINT Officer's ranges and blanket (elintSpecial) - to every viewer, in game too.
	   Stage 21: a fighter's tail gun's "Tail Gun" line (tailGunLine). Stage 22: a turret-mounted weapon's "Turret Mount" line, under an
	   Expert Turret Officer (turretMountLine), and his +1 in its fire control (displayFireControl). Stage 24: a pod's Marines' "Elite"
	   line, under a Breaching Expert (marinesEliteLine). Stage 26: the Hyach Computer's BFCP line in the lobby, with an Expert Software
	   Engineer's point (bfcpLine). */
	DATA_KEY_FIRECONTROL: 'Fire control (fighter/med/cap)',
	adjustDataDisplay: function adjustDataDisplay(ship: Ship, system: Weapon, key: string, value: Any) { // Any: a data-window value of any kind (system.data)
		if (!system) return value;
		if (key === 'Damage') {
			let line = value;
			if (this.isLaserWeapon(system)) line = this.laserDamageLine(ship, system, line);
			else if (this.isPlasmaWeapon(system)) line = this.plasmaDamageLine(ship, system, line);
			else if (this.isIonWeapon(system)) line = this.ionDamageLine(ship, system, line);
			return this.gravitonDamageLine(ship, system, this.surgeDamageLine(ship, system, this.religiousDamageLine(ship, system, line)));
		}
		if (system.name === 'RadCannon' && key === 'Special') return this.radCannonSpecial(ship, value);
		if ((system.name === 'elintScanner' || system.name === 'chameleonSensors') && key === 'Special') return this.elintSpecial(ship, value);
		if (system.tailGun && key === 'Tail Gun') return this.tailGunLine(ship, value);
		if (key === 'Elite' && (system.name === 'Marines' || system.name === 'ExtraMarines')) return this.marinesEliteLine(ship, system, value);
		if (key === 'Turret Mount') return this.turretMountLine(ship, system, value);
		if (system.name === 'hyachComputer' && key === 'Bonus Fire Control Points (BFCP)') return this.bfcpLine(ship, system, value);
		//Stage 29: an Expert Ballistic Officer's distance range (every viewer); in the lobby his magazine slots and a counted weapon's round
		if (key === 'Range' && system.ballistic && system.name !== 'jumpEngine') return this.ballisticRangeLine(ship, system, value);
		if (key === 'Ammunition') return this.ballisticAmmunitionLine(ship, system, value);
		if (system.name === 'ammoMagazine' && key === 'Special') return this.ballisticMagazineSpecial(ship, value);
		if (system.name === 'jumpEngine' && (key === 'Range' || key === 'Special')) {
			let bonus = this.jumpRangeBonus(ship, system);
			if (!bonus) return value;
			if (key === 'Range') return (parseInt(value, 10) || 0) + bonus;
			let range = parseInt(system.range, 10) || 0;
			return String(value).replace('within ' + range + ' hexes', 'within ' + (range + bonus) + ' hexes');
		}
		if (key !== this.DATA_KEY_FIRECONTROL) return value;
		let fc = this.displayFireControl(ship, system);
		//Stage 10: an officer ordered off this turn gives the weapon nothing this turn - the hit-chance preview's rule
		let loss = this.pendingMoveFireControl(ship, system);
		if (loss && Array.isArray(fc)) fc = fc.map(function (v) { return (v === null || v === undefined) ? v : (parseInt(v, 10) || 0) - loss; });
		if (fc === system.fireControl) return value;
		if (typeof system.translateFCtoD100txt === 'function') return system.translateFCtoD100txt(fc as (number | null)[]); // TYPE-ODDITY: an array here (a non-array fc is the system's own value, returned above)
		return (fc as Any[]).map(function (v: Any) { return (v === null || v === undefined) ? '-' : String(v * 5); }).join('/'); // TYPE-ODDITY: not an array only when displayFireControl returned the system's own value (caught above)
	}
};
}
