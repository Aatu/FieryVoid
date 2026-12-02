// Port of client/systemEnhancements.js (published as window.systemEnhancements).
//
// One object literal, as in the legacy file, same keys and order; createSystemEnhancements() builds a fresh one
// per load. Collaborators are read from window at call time.

/*==========================================================================
  System Enhancements — client state, pricing and lobby preview.
  Design: WEAPON_ENHANCEMENTS_PLAN.md. PHP twin: Enhancements.php, the
  "PER-SYSTEM ENHANCEMENTS" section at the bottom of the file.

  Two arrays travel on a lobby ship, and they are NOT the same shape:

    ship.systemEnhancementOffers   what MAY be bought. Blueprint data, generated
                                   server-side (D3) and never sent back.
                                     [enhID, limit, price, priceStep, systemid]
                                        0      1      2        3          4
                                   `price` is the cost of ONE level; level i costs
                                   price + i*priceStep.

    ship.systemEnhancements        what WAS bought. Authored here, sent on the buy
                                   POST and in a saved fleet, re-derived server-side.
                                     [enhID, label, count, limit, total, priceStep, systemid, sysname]
                                        0      1      2      3      4        5          6         7
                                   ⚠️ `total` is the points for the WHOLE row (all
                                   `count` levels), not one level - it is what
                                   tac_sys_enhancements.enhvalue stores and what a
                                   refund pays back. `sysname` is D13's integrity
                                   check: a stored systemid is POSITIONAL, so the
                                   name is what turns a mis-applied refit into a
                                   dropped one.

  ⚠️ This deliberately does NOT live inside lobbyEnhancements. That module's apply()
  is guarded by a once-per-build `ship.enhancementsApplied` flag, and system
  enhancements are bought AFTER that has already fired - the player buys, un-buys and
  re-buys from an open menu, so this module's apply() has to be re-runnable.

  ⚠️ There is no client-side ELIGIBILITY logic here at all, and that is by design: the
  offer list arrives pre-filtered from the server (D3), so the "what may this system
  have" question lives in exactly one place. The only real mirror in this file is
  APPLIERS - see the comment on apply().
  ==========================================================================*/

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship, ShipBlueprint } from './model/ship';
import type { ShipSystem, Weapon } from './model/shipSystem';
import { entriesNewestFirst, getSystemArray, getSystemAt, itemAt, valuesOf } from './model/accessors';
import type { RemovedEnhancement, SysEnhBase, SysEnhSwapStash, SystemEnhancementOffer, SystemEnhancementRow } from './types/enhancements';
import type { PhpMap } from './types/ship';
type Any = any;

export function createSystemEnhancements() {
return {

	/* enhID -> human name. ⚠️ MIRROR PAIR with $systemEnhancementRegistry's `label` in
	   Enhancements.php. Held here rather than sent per offer because the offer tuple is
	   emitted for every eligible system of every ship in the static blueprints - the
	   labels alone measured 1.2MB across the corpus. */
	LABELS: {
		SYS_ADT: 'Advanced Defensive Targeting',
		SYS_GSGT: 'Gunsights',
		SYS_RGSGT: 'Repeater Gunsights',
		SYS_HSHLD: 'Hardened Shields',
		SYS_HARM: 'Hardened Armour',
		SYS_THR: 'Improved Thrust Rating',
		SYS_WBLA: 'Wide-Beam Lightning Array',
		SYS_WBMLA: 'Wide-Beam Medium Lightning Array',
		SYS_AGS: 'Adv. Gravitic Shield',
		SYS_AGS2: '2nd Adv. Gravitic Shield',
		SYS_ELINT: 'ELINT Sensor Module',
		//placed officers (OFFICERS_PLAN.md Stage 8) - officers.js holds the rest of what they are
		OFF_GUN: 'Expert Gunner',
		OFF_MWEW: 'Matter Weapons Expert',
		OFF_RELIP: 'Expert Religious Leader',
		OFF_TARG: 'Expert Targeter',  //Stage 19: in a Structure block - and, on a Medium ship's one block, its second side:
		OFF_TARG2: 'Expert Targeter',
		OFF_TURR: 'Expert Turret Officer',  //Stage 22: in a turret-mounted weapon
		OFF_EVANP: 'Expert Evangelist'      //Stage 33: in any system or Structure block but his C&C
	} as Record<string, string>,

	/* A placed officer's row (OFFICERS_PLAN.md Stage 8), not a refit: the OFF_ prefix every officer id carries
	   (D7) - the registry's `officer` slot (PHP). No ✦, not in "System Enhancements (n)" (the gold box's
	   "Officers (n)" counts him through officers.listFor), its own sub-heading in the menu, its own fleet-list line. */
	isOfficer: function isOfficer(enhID: string) {
		return String(enhID).indexOf('OFF_') === 0;
	},

	/* MUTUAL EXCLUSION (KIRISHIAC_ORBITAL_REFITS_PLAN.md §9.2): enhID -> [group, rank]. On one system,
	   rows of EQUAL rank in a group combine (the two shield generators) and buying a row of another
	   rank removes them (set). The rank orders the swaps in applySwaps exactly as the server's mount
	   step orders them, and decides which rows the server keeps when a stale list mixes ranks.
	   ⚠️ MIRROR PAIR with the registry's `group` / `groupRank` slots in Enhancements.php. */
	GROUPS: {
		SYS_AGS: ['orbitalMount', 1],
		SYS_AGS2: ['orbitalMount', 1],
		SYS_ELINT: ['orbitalMount', 2]
	} as Record<string, [group: string, rank: number]>,

	/* Shown on the menu row's hover, so the exclusion is never a surprise. `clash` only where this
	   system is also offered a refit of the same group it cannot be combined with. */
	GROUP_NOTES: {
		orbitalMount: {
			always: "Replaces the orbital's weapon.",
			clash: "Shield generators and an ELINT module cannot share an orbital - buying one removes the other."
		}
	} as Record<string, { always: string; clash: string }>,

	/* Where a system stashes the blueprint values a refit overwrote. See apply(). */
	BASE_KEY: 'sysEnhBase' as const,

	/* Where a SHIP stashes the systems a swap refit replaced and the ids it appended. See applySwaps. */
	SWAP_KEY: 'sysEnhSwap' as const,

	groupOf: function groupOf(enhID: string) {
		return this.GROUPS[enhID] ? this.GROUPS[enhID][0] : '';
	},

	rankOf: function rankOf(enhID: string) {
		return this.GROUPS[enhID] ? this.GROUPS[enhID][1] : 0;
	},

	label: function label(enhID: string) {
		return this.LABELS[enhID] || enhID;
	},

	/* ---------------------------------------------------------------- access */

	/* The purchase array, created on demand. The static blueprint deliberately omits it
	   (ShipCompactor drops the always-empty key), so every ship gets a FRESH array here
	   rather than inheriting one through a jQuery.extend clone. */
	rows: function rows(ship: ShipBlueprint) {
		if (!ship) return [];
		if (!Array.isArray(ship.systemEnhancements)) ship.systemEnhancements = [];
		return ship.systemEnhancements;
	},

	/* ⚠️ Own lookup rather than shipManager.systems.getSystem: doLoadFleet leaves null
	   HOLES in a flight's systems array and getSystem dereferences without a null check.
	   Same reasoning as battleDamage.findSystem. */
	systemById: function systemById(ship: ShipBlueprint, systemid: number) {
		if (!ship || !ship.systems) return null;
		let id = parseInt(systemid, 10);
		for (const system of valuesOf(ship.systems)) {
			if (system && parseInt(system.id, 10) === id) return system;
		}
		return null;
	},

	/* Every offer for ONE system, as raw offer tuples. */
	offersFor: function offersFor(ship: Ship, system: ShipSystem) {
		if (!ship || !system || !Array.isArray(ship.systemEnhancementOffers)) return [];
		let id = parseInt(system.id, 10);
		return ship.systemEnhancementOffers.filter(function (offer) {
			return parseInt(offer[4], 10) === id;
		});
	},

	/* What the menu renders: one plain object per offer, with the current count folded in.
	   The section component is a RENDERER - it never asks "what may this system have". */
	menuRowsFor: function menuRowsFor(ship: Ship, system: ShipSystem) {
		let self = this;
		/* OFFICERS_PLAN.md Stage 38 (user request 2026-10-31): an offer nobody may take now under the fleet rules or an officer's grants -
		   the Gambler's Hardened Armour before him or past his five, a second fleet's-only Religious Leader - is not shown at all while
		   untaken (officers.menuRowUnavailable). */
		let offers = this.offersFor(ship, system).filter(function (offer) {
			return !window.officers || self.taken(ship, offer[4], offer[0]) > 0 || !window.officers.menuRowUnavailable(ship, offer[4], offer[0]);
		});
		let rows = offers.map(function (offer) {
			let count = self.taken(ship, offer[4], offer[0]);
			let officer = self.isOfficer(offer[0]);
			return {
				enhID: offer[0],
				label: self.label(offer[0]),
				count: count,
				max: parseInt(offer[1], 10) || 0,
				systemid: parseInt(offer[4], 10),
				//points this row costs RIGHT NOW, and what one more level would add
				price: self.priceFor(offer, count),
				nextPrice: self.priceForLevel(offer, count),
				note: self.groupNote(offers, offer[0]),
				officer: officer,
				//why a placed officer may not be bought here now (his ship cap, another officer on this weapon...) - or (OFFICERS_PLAN.md
				//Stage 38) a refit an officer grants this ship (the Expert Gambler's Hardened Armour) while it would not be free
				blocked: (count < 1 && window.officers)
					? (officer ? window.officers.placedBlock(ship, offer[4], offer[0]) : window.officers.refitBlock(ship, offer[4], offer[0])) : null
			};
		});
		//OFFICERS_PLAN.md Stage 15: who may be moved from here (the Officers footer's Move), and the C&C officer's own row
		return window.officers ? window.officers.decorateMenuRows(ship, system, rows) : rows;
	},

	groupNote: function groupNote(offers: SystemEnhancementOffer[], enhID: string) {
		let self = this;
		let group = this.groupOf(enhID);
		let note = group && this.GROUP_NOTES[group];
		if (!note) return '';
		let clashes = offers.some(function (other) {
			return self.groupOf(other[0]) === group && self.rankOf(other[0]) !== self.rankOf(enhID);
		});
		return clashes ? note.always + ' ' + note.clash : note.always;
	},

	offerFor: function offerFor(ship: ShipBlueprint, systemid: number | string, enhID: string) {
		if (!ship || !Array.isArray(ship.systemEnhancementOffers)) return null;
		let id = parseInt(systemid, 10);
		for (let i = 0; i < ship.systemEnhancementOffers.length; i++) {
			let offer = itemAt(ship.systemEnhancementOffers, i);
			if (offer[0] === enhID && parseInt(offer[4], 10) === id) return offer;
		}
		return null;
	},

	rowFor: function rowFor(ship: Ship, systemid: number, enhID: string) {
		let rows = this.rows(ship);
		let id = parseInt(systemid, 10);
		for (const row of rows) {
			if (row[0] === enhID && parseInt(row[6], 10) === id) return row;
		}
		return null;
	},

	taken: function taken(ship: Ship, systemid: number, enhID: string) {
		let row = this.rowFor(ship, systemid, enhID);
		return row ? (parseInt(row[2], 10) || 0) : 0;
	},

	/* ---------------------------------------------------------------- pricing */

	/* Cost of the (level+1)th point, 0-based - the same linear rule the server uses.
	   ⚠️ MIRROR PAIR with Enhancements::systemEnhancementPrice. */
	priceForLevel: function priceForLevel(offer: SystemEnhancementOffer | undefined, level: number) {
		if (!offer) return 0;
		return (parseInt(offer[2], 10) || 0) + level * (parseInt(offer[3], 10) || 0);
	},

	/* Cost of buying `count` levels: the SUM of the per-level prices, not count x price.
	   ⚠️ MIRROR PAIR with Enhancements::systemEnhancementTotalPrice. */
	priceFor: function priceFor(offer?: SystemEnhancementOffer | null, count?: number) {
		let n = parseInt(count, 10) || 0;
		if (!offer || n < 1) return 0;
		let price = parseInt(offer[2], 10) || 0;
		let step = parseInt(offer[3], 10) || 0;
		return n * price + step * (n * (n - 1) / 2);
	},

	/* Sum of every purchased row -> ship.pointCostSysEnh (D5, the THIRD cost bucket).
	   It cannot share pointCostEnh or pointCostEnh2: readBulkPurchase and doEditShip
	   rewrite both of those from zero off the buy dialog's spinners, and system
	   enhancements are not in that dialog - so folding them in means an Edit silently
	   REFUNDS every refit while leaving it applied. */
	totalCost: function totalCost(ship: ShipBlueprint) {
		let total = 0;
		//OFFICERS_PLAN.md Stage 25: up to five Hardened Armour are free with an Expert Political Officer, and (Stage 30) one refit
		//of his kinds with an Expert Quartermaster - priced again before the sum
		if (window.officers) window.officers.priceFreeRefits(ship);
		this.rows(ship).forEach(function (row) {
			if ((parseInt(row[2], 10) || 0) > 0) total += parseFloat(row[4]) || 0;
		});
		if (ship) ship.pointCostSysEnh = total;
		return total;
	},

	/* The bucket split for the fleet list: what the REFITS cost (the "System Enhancements (n)" line), and the
	   placed officers' rows, each with a line of its own. pointCostSysEnh holds both. */
	refitCost: function refitCost(ship: ShipBlueprint) {
		let self = this;
		let total = 0;
		this.rows(ship).forEach(function (row) {
			if ((parseInt(row[2], 10) || 0) > 0 && !self.isOfficer(row[0])) total += parseFloat(row[4]) || 0;
		});
		return total;
	},

	officerRows: function officerRows(ship: ShipBlueprint) {
		let self = this;
		return this.rows(ship).filter(function (row) {
			return (parseInt(row[2], 10) || 0) > 0 && self.isOfficer(row[0]);
		});
	},

	/* How many purchased ROWS this ship carries. Used only as a "has it got any?" test - the
	   summary line counts SYSTEMS, see systemsEnhanced(). */
	count: function count(ship: Ship) {
		let n = 0;
		this.rows(ship).forEach(function (row) {
			if ((parseInt(row[2], 10) || 0) > 0) n++;
		});
		return n;
	},

	/* How many DISTINCT SYSTEMS carry a refit - what "System Enhancements (n)" reports.
	   Systems, not rows: the number the player is being told is the number of ✦ badges they
	   will find on the ship window, and a gun wearing both Gunsights and Advanced Defensive
	   Targeting is still one enhanced gun (user request, 2026-08-15). Counting rows made the
	   summary drift away from the badges for exactly the ships that had the most going on.
	   ⚠️ MIRROR PAIR with the same count in Enhancements::setSystemEnhancements (PHP). */
	systemsEnhanced: function systemsEnhanced(ship: ShipBlueprint) {
		let self = this;
		let seen: Record<number, boolean> = {};
		let n = 0;
		this.rows(ship).forEach(function (row) {
			if ((parseInt(row[2], 10) || 0) < 1) return;
			if (self.isOfficer(row[0])) return; //a placed officer is no refit (Stage 8)
			let id = parseInt(row[6], 10);
			if (seen[id]) return;
			seen[id] = true;
			n++;
		});
		return n;
	},

	/* Does THIS system carry any refit? Drives the gold star on the icon.

	   ⭐ D13, exactly as apply() does it: a stored systemid is POSITIONAL, so a row naming a
	   different system is describing somebody else's ship. Matching on the id alone lit a badge on
	   three of an Omega's heavy lasers from rows bought on a Primus's thruster and twin arrays -
	   apply() had already refused them, so the badge promised a bonus that was not there
	   (game 4302, 2026-08-17). A badge must never appear where no effect was applied.

	   The systemById lookup runs at most once, and only when a row actually claims this id - the
	   common case is a ship with no refits at all, which leaves on the first line. */
	hasAny: function hasAny(ship: Ship, systemid: number | string) {
		let rows = this.rows(ship);
		if (!rows.length) return false;

		let id = parseInt(systemid, 10);
		let self = this;
		let system: ShipSystem | false | undefined;   //resolved lazily; false once looked up and not found
		return rows.some(function (row) {
			if (parseInt(row[6], 10) !== id) return false;
			if ((parseInt(row[2], 10) || 0) < 1) return false;
			if (self.isOfficer(row[0])) return false; //a placed officer wears the insignia, not the star (D11)
			if (!row[7]) return true;   //older rows carry no name - fall through on the id alone
			if (system === undefined) system = self.systemById(ship, id) || false;
			return system && String(system.name) === String(row[7]);
		});
	},

	/* ---------------------------------------------------------------- writing */

	/* Buy / un-buy / change one refit. Writes the row and re-prices; does NOT apply -
	   callers run apply() once after a batch of writes. Clamped to the offer's limit.
	   Returns the count actually stored. */
	set: function set(ship: Ship, systemid: number | string, enhID: string, count?: number | string) {
		let offer = this.offerFor(ship, systemid, enhID);
		if (!offer) return 0;

		let limit = parseInt(offer[1], 10) || 0;
		let n = parseInt(count, 10) || 0;
		if (n < 0) n = 0;
		if (n > limit) n = limit;

		let rows = this.rows(ship);
		let id = parseInt(systemid, 10);
		//OFFICERS_PLAN.md Stage 30: what an Expert Quartermaster's free refit spared the ship-level rows, before this write (settleQuartermaster)
		let shipSaving = window.officers ? window.officers.quartermasterShipSaving(ship) : 0;

		//a placed officer past his ship cap, onto a weapon that already hosts one, or already posted at the C&C:
		//refused, the count left as it was (the menu row says why - officers.placedBlock)
		let had = this.taken(ship, id, enhID);
		if (n > had && this.isOfficer(enhID) && window.officers && window.officers.placedBlock(ship, id, enhID)) return had;
		//Stage 38: ...and a refit an officer grants, while it would not be free (officers.refitBlock)
		if (n > had && !this.isOfficer(enhID) && window.officers && window.officers.refitBlock(ship, id, enhID)) return had;

		/* One RANK per (system, group) - §9.2. Buying a row removes the same group's rows of another
		   rank on the same system (an ELINT module removes both generators, and the other way round),
		   in place (the array is the ship's own), BEFORE the index below is looked up. The menu
		   re-renders the removed row at 0, and its hover note says why. */
		let group = this.groupOf(enhID);
		if (n > 0 && group) {
			for (const [g, other] of entriesNewestFirst(rows)) {
				if (other[0] !== enhID && parseInt(other[6], 10) === id && this.groupOf(other[0]) === group
					&& this.rankOf(other[0]) !== this.rankOf(enhID)) {
					rows.splice(g, 1);
				}
			}
		}

		let index = -1;
		for (const [i, existing] of rows.entries()) {
			if (existing[0] === enhID && parseInt(existing[6], 10) === id) { index = i; break; }
		}

		if (n === 0) {
			if (index !== -1) rows.splice(index, 1);
			this.totalCost(ship);
			if (window.officers) window.officers.settleQuartermaster(ship, shipSaving);
			this.syncTooltip(ship);
			return 0;
		}

		let system = this.systemById(ship, id);
		let row: SystemEnhancementRow = [
			enhID,
			this.label(enhID),
			n,
			limit,
			this.priceFor(offer, n),          //index 4 = TOTAL for the row
			parseInt(offer[3], 10) || 0,
			id,
			system ? String(system.name) : '' //D13 integrity check
		];
		if (index === -1) rows.push(row); else rows[index] = row;

		this.totalCost(ship);
		//Stage 30: two Gunsights that outbid his free Improved Reactor make the reactor paid again - the ship-level rows' points move too
		if (window.officers) window.officers.settleQuartermaster(ship, shipSaving);
		this.syncTooltip(ship);
		return n;
	},

	/* Drop every refit - a phpclass change, where the stored systemids mean nothing any
	   more. Returns the points refunded. */
	clear: function clear(ship: Ship) {
		let refunded = this.totalCost(ship);
		if (ship) {
			this.revert(ship);
			ship.systemEnhancements = [];
			ship.pointCostSysEnh = 0;
			this.syncTooltip(ship);
		}
		return refunded;
	},

	/* DEEP copy. ⚠️ Sharing the array - or its ROWS, which every write replaces in place -
	   would make editing one copied row edit the other, exactly the bug
	   cloneEnhancementOptions was written to fix. */
	clone: function clone(payload: unknown) {
		if (!Array.isArray(payload)) return [];
		return payload.map(function (row) {
			return Array.isArray(row) ? row.slice() : row;
		});
	},

	/* ---------------------------------------------------------------- apply / revert */

	/* Remember a system's BLUEPRINT value for one field, once, before anything writes it.
	   Arrays are copied, not referenced: client system objects share field references
	   across same-phpclass instances, so stashing the live array would stash a thing that
	   is about to change underneath us. */
	rememberBase: function rememberBase(system: ShipSystem, field: string) {
		let key = this.BASE_KEY;
		if (!system[key]) system[key] = {};
		if (Object.prototype.hasOwnProperty.call(system[key], field)) return;
		system[key][field] = this.copyValue((system as Any)[field]); // copy by name
	},

	copyValue: function copyValue(value?: unknown): Any { // Any: a deep copy of whatever field it is given (numbers, arrays, maps, system JSON)
		if (Array.isArray(value)) return value.map(window.systemEnhancements.copyValue);
		if (value && typeof value === 'object') {
			let out: Record<string, unknown> = {};
			for (let k in value) {
				if (Object.prototype.hasOwnProperty.call(value, k)) out[k] = window.systemEnhancements.copyValue((value as Record<string, unknown>)[k]);
			}
			return out;
		}
		return value;
	},

	/* Put every touched field back to the value it had before any refit was applied, and
	   forget the stash. The edit/rebuild path and apply() both use it. */
	revert: function revert(ship: ShipBlueprint) {
		if (!ship || !ship.systems) return;
		let key = this.BASE_KEY;
		for (const system of valuesOf(ship.systems)) {
			if (!system || !system[key]) continue;
			for (let field in system[key]) {
				if (!Object.prototype.hasOwnProperty.call(system[key], field)) continue;
				(system as Any)[field] = this.copyValue(system[key][field]); // copy by name
			}
			delete system[key];
		}
		this.revertSwaps(ship);
	},

	/* Undo applySwaps: drop the appended systems (always the LAST ids - they were pushed after
	   every hull system) and put the replaced ones back under their ids. */
	revertSwaps: function revertSwaps(ship: ShipBlueprint) {
		let stash = ship[this.SWAP_KEY];
		if (!stash) return;
		for (let a = stash.appended.length - 1; a >= 0; a--) {
			let appendedId = stash.appended[a] as number; // a counts down from length - 1
			if (Array.isArray(ship.systems) && appendedId === ship.systems.length - 1) ship.systems.pop();
			else delete (ship.systems as PhpMap<ShipSystem>)[appendedId]; // an array or an id-keyed map
		}
		for (let id in stash.replaced) {
			if (Object.prototype.hasOwnProperty.call(stash.replaced, id)) (ship.systems as PhpMap<ShipSystem>)[id] = stash.replaced[id] as ShipSystem; // an array or an id-keyed map; id: an own key
		}
		delete ship[this.SWAP_KEY];
	},

	/* ---------------------------------------------------------------- swap refits (R15) */

	/* KIRISHIAC_ORBITAL_REFITS_PLAN.md §9.3 - THE LOBBY HALF OF THE MOUNT STEP. A Kirishiac orbital
	   refit puts a system of ANOTHER CLASS where the orbital's weapon was (and a second shield generator
	   is appended), so the preview swaps the system object itself rather than moving a field.
	   ⚠️ MIRROR PAIR with Enhancements::mountSystemEnhancementSystems / sysEnhMountAGS (PHP): ascending
	   orbital id, the highest rank first on one orbital, equal ranks in enhID order. The first row
	   swaps the mount; after that only a second shield generator beside a first one is added.
	   ⚠️ Per SHIP: a bought ship's systems array is its own deep copy (gamedata.getShipByType), so
	   writing ship.systems[id] here can never show on a second hull of the same class. */
	applySwaps: function applySwaps(ship: ShipBlueprint) {
		let previews = ship.systemEnhancementSwapPreviews;
		if (!previews || !previews.mounts || !previews.templates) return;

		let self = this;
		let swaps: { enhID: string; count: number; orbital: ShipSystem; orbitalId: number }[] = [];
		this.rows(ship).forEach(function (row) {
			let count = parseInt(row[2], 10) || 0;
			if (count < 1 || !self.groupOf(row[0])) return;
			let orbital = self.systemById(ship, row[6]);
			if (!orbital) return;                                            //stale id - drop, never guess
			if (row[7] && String(orbital.name) !== String(row[7])) return;  //D13
			swaps.push({ enhID: row[0], count: count, orbital: orbital, orbitalId: parseInt(row[6], 10) });
		});
		if (!swaps.length) return;
		swaps.sort(function (a, b) {
			return (a.orbitalId - b.orbitalId) || (self.rankOf(b.enhID) - self.rankOf(a.enhID))
				|| (a.enhID < b.enhID ? -1 : (a.enhID > b.enhID ? 1 : 0));
		});

		let stash: SysEnhSwapStash = { replaced: {}, appended: [] };
		let seconds: Record<number, boolean> = {}; //orbital id -> its second generator is in
		ship[this.SWAP_KEY] = stash;
		swaps.forEach(function (swap) {
			let mountId = parseInt((previews.mounts as Record<string, number>)[swap.orbitalId], 10); // checked on entry (the closure loses the narrowing)
			if (isNaN(mountId)) return;
			let className = (swap.enhID === 'SYS_ELINT') ? 'KirishiacElintModule' : 'KirishiacAdvGravShield';
			if (!stash.replaced[mountId]) {
				let old = getSystemAt(ship, mountId);
				if (!old) return;
				let first = self.buildSwapSystem(ship, swap.orbital, old, className, mountId, swap.count, 1);
				if (!first) return;
				stash.replaced[mountId] = old;
				(ship.systems as PhpMap<ShipSystem>)[mountId] = first; // an array or an id-keyed map
				return;
			}
			//the mount is already swapped: only a second generator may join a first one, never a third
			let current = getSystemAt(ship, mountId);
			if (className !== 'KirishiacAdvGravShield' || !current || current.name !== className || seconds[swap.orbitalId]) return;
			let newId = getSystemArray(ship).length;
			let second = self.buildSwapSystem(ship, swap.orbital, current, className, newId, swap.count, 2);
			if (!second) return;
			(ship.systems as PhpMap<ShipSystem>)[newId] = second; // an array or an id-keyed map
			stash.appended.push(newId);
			seconds[swap.orbitalId] = true;
		});
	},

	/* One replacement system, from the hull's template for its class (BaseShip::
	   $systemEnhancementSwapPreviews), at `id`, in `arcSource`'s section and arc (R3), named after the
	   orbital ("Adv. Gravitic Shield A" / "A2"). Built through SystemFactory, so it is a real
	   KirishiacAdvGravShield / KirishiacElintModule - the same class the game will build. */
	buildSwapSystem: function buildSwapSystem(ship: ShipBlueprint, orbital: ShipSystem, arcSource: ShipSystem, className: string, id: number | undefined, rating: number, ordinal: number) {
		let previews = ship.systemEnhancementSwapPreviews;
		let template = previews && previews.templates && previews.templates[className];
		if (!template || !window.SystemFactory) return null;

		let json = this.copyValue(template);
		let pairing = String(orbital.displayName || '').split(' ').pop();
		let baseName = String(template.displayName || className).replace(/\s+\S+$/, '');
		json.id = id;
		json.location = arcSource.location;
		json.startArc = arcSource.startArc;
		json.endArc = arcSource.endArc;
		if (arcSource.structureHomeLocation !== undefined && arcSource.structureHomeLocation !== null) {
			json.structureHomeLocation = arcSource.structureHomeLocation;
		} else {
			delete json.structureHomeLocation;
		}
		json.displayName = baseName + ' ' + pairing + (ordinal > 1 ? String(ordinal) : '');
		json.isTargetable = false;
		json.orbitalMounted = true; //as ShipSystem::setOrbitalMounted - keeps the swapped-in module pre-damageable
		json.data = json.data || {};
		json.data.ID = id;
		json.data.Arc = json.startArc + '..' + json.endArc;
		if (className === 'KirishiacAdvGravShield') {
			json.output = rating;
			json.data['Shield rating'] = this.agsRatingLine(rating);
		}
		return window.SystemFactory.createSystemFromJson(json, json, ship);
	},

	/* ⚠️ MIRROR PAIR with KirishiacAdvGravShield::ratingLine (PHP) - same words, so the lobby
	   tooltip reads what the game's will. */
	agsRatingLine: function agsRatingLine(rating: number | string) {
		let r = parseInt(rating, 10) || 0;
		return r + ' (incoming shots -' + (r * 5) + ' to hit, -' + r + ' damage)';
	},

	//the class name now mounted on an orbital, after applySwaps (null if it cannot tell)
	mountedName: function mountedName(ship: ShipBlueprint, orbitalId: number) {
		let previews = ship.systemEnhancementSwapPreviews;
		if (!previews || !previews.mounts) return null;
		let mountId = parseInt(previews.mounts[parseInt(orbitalId, 10)], 10);
		let system = isNaN(mountId) ? null : getSystemAt(ship, mountId);
		return system ? String(system.name) : null;
	},

	/* Ships carrying any Advanced Gravitic Shield refit - the Fleet Check's 25% row (R6). */
	carriesAdvGravShields: function carriesAdvGravShields(ship: ShipBlueprint) {
		return this.rows(ship).some(function (row) {
			return (row[0] === 'SYS_AGS' || row[0] === 'SYS_AGS2') && (parseInt(row[2], 10) || 0) > 0;
		});
	},

	/* Apply every purchased refit to the ship's systems.

	   ⚠️ RE-APPLICATION IS THE HAZARD HERE, NOT APPLICATION. Every effect is a cumulative
	   +=, and the player buys, un-buys and re-buys from an open menu repeatedly. So this
	   is IDEMPOTENT FROM THE BLUEPRINT rather than incremental: revert() first, then write
	   `original + totalLevels` from the remembered baseline. lobbyEnhancements gets away
	   with a plain += only because it runs exactly once per build.

	   ⚠️ Every array write builds a NEW array. Client system objects share field references
	   across same-phpclass instances, so mutating fireControl in place on one Omega would
	   change it on every Omega in the fleet.

	   ⚠️ MIRROR PAIR with Enhancements::setSystemEnhancements (PHP). This is the one real
	   mirror in this file - the appliers. Change both. */
	apply: function apply(ship: ShipBlueprint) {
		if (!ship || !ship.systems) return;

		this.revert(ship);   //back to blueprint, so what follows cannot compound
		this.applySwaps(ship); //the structural half first, as the server mounts before it applies (D4)

		let self = this;
		this.rows(ship).forEach(function (row) {
			let count = parseInt(row[2], 10) || 0;
			if (count < 1) return;

			let system = self.systemById(ship, row[6]);
			if (!system) return;                                      //stale id - drop, never guess
			if (row[7] && String(system.name) !== String(row[7])) return;  //D13

			switch (row[0]) {
				case 'SYS_ADT':
					self.rememberBase(system, 'intercept');
					system.intercept = (parseInt((system[self.BASE_KEY] as SysEnhBase).intercept, 10) || 0) + count;
					/* Mirror across firing modes. changeFiringMode re-reads interceptArray[mode]
					   straight over ->intercept, so a bump to the scalar alone evaporates on the
					   first mode switch. Only NON-ZERO entries: a mode carrying non-interceptor
					   ammo has rating 0 and must keep it. */
					if (Array.isArray(system.interceptArray) || (system.interceptArray && typeof system.interceptArray === 'object')) {
						self.rememberBase(system, 'interceptArray');
						system.interceptArray = self.bumpMap((system[self.BASE_KEY] as SysEnhBase).interceptArray, count, function (v) {
							return (parseInt(v, 10) || 0) > 0;
						});
					}
					self.syncInterceptData(system);
					break;

				case 'SYS_GSGT':
					self.rememberBase(system, 'fireControl');
					//never a mode whose fire control is fixed (the Antimatter Shredder's Shredder mode keeps its 0/0/0)
					system.fireControl = self.hasFixedFireControl(system, system.firingMode) ? (system[self.BASE_KEY] as SysEnhBase).fireControl
						: self.bumpFireControl((system[self.BASE_KEY] as SysEnhBase).fireControl, count);
					/* ⚠️ THE single most important trap in this feature. changeFiringMode re-reads
					   fireControlArray[mode] STRAIGHT OVER fireControl, so a refit that bumps only
					   fireControl evaporates on the player's first mode switch - silently. */
					if (system.fireControlArray && typeof system.fireControlArray === 'object') {
						self.rememberBase(system, 'fireControlArray');
						let base = (system[self.BASE_KEY] as SysEnhBase).fireControlArray;
						let out = (Array.isArray(base) ? [] : {}) as Record<string, unknown>; // an array or a map, as the blueprint's
						for (let mode in base) {
							if (!Object.prototype.hasOwnProperty.call(base, mode)) continue;
							out[mode] = (Array.isArray(base[mode]) && !self.hasFixedFireControl(system, mode))
								? self.bumpFireControl(base[mode], count)
								: base[mode];
						}
						system.fireControlArray = out;
					}
					self.syncFireControlData(system);
					break;

				case 'SYS_HARM':
					self.rememberBase(system, 'armour');
					system.armour = (parseInt((system[self.BASE_KEY] as SysEnhBase).armour, 10) || 0) + count;
					break;

				/* WALKERS_OF_SIGMA_PLAN.md 3.3 - the purchase is the CAPABILITY, one boolean, and
				   there is nothing else to preview: the -2 per damage die, the doubled flash
				   collateral and the one turn cooldown all hang off the array being ARMED, which is
				   a Fire-phase toggle that does not exist in the lobby at all.
				   A plain scalar, so none of the shared-reference care the array cases below need
				   applies - but it still goes through rememberBase so that un-buying reverts it,
				   which is the whole contract of this method. */
				case 'SYS_WBLA':
				case 'SYS_WBMLA':
					self.rememberBase(system, 'wideBeamFitted');
					system.wideBeamFitted = true;
					break;

				/* Repeater Gunsights - the split-fire capability, two booleans. The in-game rule
				   that a damaged repeater loses them lives server-side only (sysEnhApplyRGSGT);
				   the lobby has nothing that fires, so there is nothing for it to decide here. */
				case 'SYS_RGSGT':
					self.rememberBase(system, 'canSplitShots');
					self.rememberBase(system, 'specialHitChanceCalculation');
					system.canSplitShots = true;
					system.specialHitChanceCalculation = true;
					break;

				/* ELINT Sensor Module: "normal EW -2 per module, cumulative" (E8), off the strongest
				   scanner - and only when applySwaps really put the module in, exactly as
				   Enhancements::sysEnhApplyELINT asks. The shield refits have no stat half. */
				case 'SYS_ELINT':
					if (self.mountedName(ship, row[6]) !== 'KirishiacElintModule') break;
					if (!window.lobbyEnhancements || !window.shipManager) break;
					let scanner = window.lobbyEnhancements.strongestOf(window.shipManager.systems.getScannerList(ship), 'output');
					if (!scanner) break;
					self.rememberBase(scanner, 'output');
					scanner.output = Math.max(0, (parseInt(scanner.output, 10) || 0) - 2);
					break;

				case 'SYS_HSHLD':
				case 'SYS_THR':
					self.rememberBase(system, 'output');
					system.output = (parseInt((system[self.BASE_KEY] as SysEnhBase).output, 10) || 0) + count;
					/* A shield's to-hit and damage penalties are derived from its output by
					   Shield::onConstructed server-side; the lobby preview has no such hook, so
					   keep them in step here or the ship window shows a shield whose rating moved
					   and whose penalties did not. */
					if (row[0] === 'SYS_HSHLD') {
						if (system.tohitPenalty !== undefined) {
							self.rememberBase(system, 'tohitPenalty');
							system.tohitPenalty = (parseInt((system[self.BASE_KEY] as SysEnhBase).tohitPenalty, 10) || 0) + count;
						}
						if (system.damagePenalty !== undefined) {
							self.rememberBase(system, 'damagePenalty');
							system.damagePenalty = (parseInt((system[self.BASE_KEY] as SysEnhBase).damagePenalty, 10) || 0) + count;
						}
					}
					break;
			}
		});
	},

	/* +count to every NON-NULL entry, as a NEW array.
	   ⚠️ null means "cannot target this size class" and MUST stay null: `null + 1` is 1 in
	   JS as in PHP, which would silently give a Piercing missile a fighter-targeting
	   capability it does not have. Guard on null, never on truthiness - 0 is a legal fire
	   control, and so is a negative one. */
	/* May nothing raise this firing mode's fire control? The static blueprint's `fixedFireControlModes` (ShipCompactor writes it -
	   the Antimatter Shredder's Shredder mode, which has a hit calculation of its own). ⚠️ MIRROR PAIR with Weapon::hasFixedFireControl
	   (PHP); officers.hasFixedFireControl reads the same key. */
	hasFixedFireControl: function hasFixedFireControl(system: ShipSystem, mode: number | string | undefined) {
		let fixed = system ? system.fixedFireControlModes : null;
		return Array.isArray(fixed) && fixed.map(Number).indexOf(parseInt(mode, 10)) !== -1;
	},

	bumpFireControl: function bumpFireControl(fireControl: (number | string | null)[] | undefined, count: number) {
		if (!Array.isArray(fireControl)) return fireControl;
		return fireControl.map(function (fc) {
			return (fc === null || fc === undefined) ? fc : (parseInt(fc, 10) || 0) + count;
		});
	},

	/* ---------------------------------------------------------------- info-window text */

	/* ⭐ THE reason two of the five refits looked like they did nothing (user report 2026-08-15).
	   A system's SystemInfo tooltip renders `system.data` VERBATIM, and for a weapon the two
	   numbers these refits move are quoted ONLY through it:

	     data["Intercept"]                        <- system.intercept
	     data["Fire control (fighter/med/cap)"]   <- system.fireControl

	   The other three refits move `output` and `armour`, which the ship window reads off the live
	   field - so they appeared correctly from day one and these two silently did not. `data` is
	   baked into the STATIC BLUEPRINT at generation time, long before any refit is bought, so
	   bumping the live field alone leaves the tooltip quoting the hull as designed.

	   In GAME the server does this job instead, by re-sending the whole recomputed `data` for the
	   enhanced system (the registry's `serialise` list in Enhancements.php). Here in the lobby
	   there is no round trip, so the two entries are rewritten in place.
	   ⚠️ MIRROR PAIR with Weapon::setSystemDataWindow / Weapon::formatFCValue (weapon.php) - if the
	   wording of either KEY changes there, it changes here, and the only symptom is a tooltip that
	   goes back to quoting the blueprint. */
	DATA_KEY_INTERCEPT: 'Intercept',
	DATA_KEY_FIRECONTROL: 'Fire control (fighter/med/cap)',

	syncInterceptData: function syncInterceptData(system: ShipSystem) {
		//"-15" - the rating reads as a to-hit PENALTY of 5% per point.
		this.setDataEntry(system, this.DATA_KEY_INTERCEPT,
			'-' + ((parseInt(system.intercept, 10) || 0) * 5));
	},

	syncFireControlData: function syncFireControlData(system: ShipSystem) {
		if (!Array.isArray(system.fireControl)) return;
		this.setDataEntry(system, this.DATA_KEY_FIRECONTROL,
			this.formatFC(system.fireControl[0]) + '/'
			+ this.formatFC(system.fireControl[1]) + '/'
			+ this.formatFC(system.fireControl[2]));
	},

	/* ⚠️ MIRROR of Weapon::formatFCValue. null means "cannot target this size class" and shows a
	   dash; everything else is the fire control as a percentage. Guard on null, never on
	   truthiness - 0 is a legal fire control and prints as "0". */
	formatFC: function formatFC(fc?: number | string | null) {
		if (fc === null || fc === undefined) return '-';
		return String((parseInt(fc, 10) || 0) * 5);
	},

	/* Rewrite ONE key of a system's info-window map.

	   ⚠️ Always a NEW object, never an in-place write: `data` is shared BY REFERENCE across
	   same-phpclass systems, so retitling one Twin Array's tooltip in place would retitle every
	   Twin Array in the fleet - the same trap the applier's array writes guard against.

	   ⚠️ Never INVENTS a row. weapon.php emits "Intercept" only when the rating is above zero, and
	   several classes override setSystemDataWindow without calling the parent at all - so a key
	   that is not already there is a system whose tooltip is built some other way, and adding one
	   would put a line in it the game never shows anywhere else. */
	setDataEntry: function setDataEntry(system: ShipSystem, key: string, value: string) {
		if (!system || !system.data || typeof system.data !== 'object') return;
		if (!Object.prototype.hasOwnProperty.call(system.data, key)) return;

		this.rememberBase(system, 'data');   //blueprint copy, stashed once - revert() puts it back

		let next: Record<string, unknown> = {};
		for (let k in system.data) {
			if (Object.prototype.hasOwnProperty.call(system.data, k)) next[k] = system.data[k];
		}
		next[key] = value;
		system.data = next;
	},

	/* +count to every entry of a mode-keyed map that passes `test`, as a NEW map. */
	bumpMap: function bumpMap(map: Record<string, Any> | undefined, count: number, test: (v: number | string) => boolean) {
		if (!map || typeof map !== 'object') return map;
		let out = (Array.isArray(map) ? [] : {}) as Record<string, unknown>; // an array or a map, as the input
		for (let k in map) {
			if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
			out[k] = test(map[k]) ? (parseInt(map[k], 10) || 0) + count : map[k];
		}
		return out;
	},

	/* ---------------------------------------------------------------- D11 */

	/* Remove - and refund - every refit sitting on a DESTROYED system, one way.

	   ⚠️ MUST run AFTER battleDamage.applyToShip has written the preview, because that is
	   what performs the STRUCTURE CASCADE: destroying a Structure block destroys every
	   system in its location, and sweeping the payload's `k` flags instead would leave
	   refits alive on systems that are in fact wrecked.

	   One-way by decision (D11): un-ticking Destroy does not bring the refit back. The
	   player re-buys it, which is honest and matches how a flight-size change discards
	   pre-battle damage rather than trying to re-map it.

	   Returns the rows removed, so the caller can name them in ONE warning - a refund the
	   player does not see reads as a pricing bug. */
	dropDestroyed: function dropDestroyed(ship: ShipBlueprint) {
		if (!ship || !ship.systems) return [];
		let rows = this.rows(ship);
		if (!rows.length) return [];

		let self = this;
		let removed: RemovedEnhancement[] = [];
		let kept = rows.filter(function (row) {
			let system = self.systemById(ship, row[6]);
			if (system && system.destroyed) {
				removed.push({
					enhID: row[0],
					label: self.label(row[0]),
					points: parseFloat(row[4]) || 0,
					systemid: parseInt(row[6], 10),
					systemName: system.displayName || system.name || row[7]
				});
				return false;
			}
			return true;
		});

		if (!removed.length) return [];

		let shipSaving = window.officers ? window.officers.quartermasterShipSaving(ship) : 0; //OFFICERS_PLAN.md Stage 30, as in set()
		ship.systemEnhancements = kept;
		this.totalCost(ship);
		if (window.officers) window.officers.settleQuartermaster(ship, shipSaving);
		this.syncTooltip(ship);
		this.apply(ship);   //re-apply from blueprint so the removed rows stop being applied
		return removed;
	},

	/* One sentence naming what went, for confirm.warning. */
	describeRemoved: function describeRemoved(removed?: RemovedEnhancement[]) {
		if (!removed || !removed.length) return '';
		let self = this;
		return removed.map(function (r) {
			//OFFICERS_PLAN.md Stage 38: what an officer granted the ship goes with him (officers.dropUngranted)
			if (r.grantorLabel) {
				return 'The ' + r.label + (r.systemName ? ' on ' + r.systemName + ' #' + r.systemid : '') + ' (' + r.points
					+ ' pts) has been removed: this ship has it only free, with the ' + r.grantorLabel + '.';
			}
			return r.systemName + ' #' + r.systemid + ' was destroyed; its ' + r.label
				+ (self.isOfficer(r.enhID) ? '' : ' refit') + ' (' + r.points + ' pts) has been removed.';
		}).join(' ');
	},

	/* ---------------------------------------------------------------- summary */

	/* The single line lobbyEnhancements.apply appends to the ship-window gold box, and the
	   server writes into the in-game enhancementTooltip. Twelve separate lines would push
	   the enh grid panel past the section cluster it sits beside, so this is deliberately
	   a count with the detail left to each system's own SystemInfo tooltip.
	   The number is SYSTEMS ENHANCED, not refits bought - it is the count of ✦ badges on the
	   ship window, which is what the player can actually go and look at.
	   ⚠️ MIRROR PAIR with the same line in Enhancements::setSystemEnhancements (PHP). */
	summaryLine: function summaryLine(ship: ShipBlueprint) {
		let n = this.systemsEnhanced(ship);
		return n > 0 ? 'System Enhancements (' + n + ')' : null;
	},

	/* Keep the ship-window gold box's summary line in step as refits are bought and sold.

	   ⚠️ Needed because lobbyEnhancements.apply is guarded by a once-per-build
	   `ship.enhancementsApplied` flag: it writes the tooltip when the ship is BUILT, and
	   system enhancements are bought long afterwards from an open menu. Rewriting just this
	   one line - rather than re-running apply(), which would compound every ship-level
	   effect - is the only version that is safe to call on every keystroke. */
	syncTooltip: function syncTooltip(ship: ShipBlueprint) {
		if (!ship) return;
		let lines = String(ship.enhancementTooltip || '')
			.split('<br>')
			.filter(function (line) {
				return line !== '' && line.indexOf('System Enhancements (') !== 0;
			});
		let line = this.summaryLine(ship);
		if (line) lines.push(line);
		ship.enhancementTooltip = lines.join('<br>');
	}
};
}
