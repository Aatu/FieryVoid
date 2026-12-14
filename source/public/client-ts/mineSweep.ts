// Port of client/mineSweep.js (published as window.mineSweep).
//
// One object literal, as in the legacy file, same keys and order; createMineSweep() builds a fresh one
// per load. Collaborators are read from window at call time.

/*==========================================================================
  Mine detection: LIVE SWEEPING - MINE_DETECTION_PLAN.md §1.4 (client: Stage 2b).

  ⭐ OPT-IN, PER UNIT (Q7, ruled 2026-10-04 - plan §6.8). A unit that can detect mines shows a purple
  Minesweeping Mode icon in its movement UI. Off - the default - it plots exactly as before, with free
  undo and speed changes, and what it finds shows when it commits (Stage 1's walk). On, it sweeps as
  described below. Either way it is chosen before the unit's first step into a hex and holds for the
  rest of its move (getModeState).

  A unit in Minesweeping Mode sweeps as it moves. When the player plots a step INTO a hex
  (a move or a slip), this asks the server (mineSweep.php) about the hexes the unit has entered
  since its last answer. The server tests them against every enemy mine this team has not found,
  records any find, and makes every hex it tested FINAL for the unit - found or not (D10, D11, T20).
  So:
  - a find shows the moment the unit enters the hex it is made from, as on the tabletop;
  - a find INTERRUPTS the move there (D13): every row plotted after that hex is taken back - the
    rest of a right-click "move fully", and anything plotted while the reply was on its way, which
    is never sent (T21) - and the unit stands on that hex with its remaining movement to plot;
  - a step that has been asked about cannot be undone, a mis-click included. Nor, from the Cancel
    button, can a step still waiting out the short debounce (isLastRowSweptStep) - only the
    interrupt takes those back.

  ⚠️ THE CLIENT HOLDS NOTHING ABOUT AN UNFOUND MINE, AND MUST NOT (plan §0.3). Any client-side
  "would this hex find a mine?" is an oracle - run it over every hex in reach and the "yes" hexes
  form a disc centred on the mine. The gate below reads public data only; the answer comes from
  the server, one entered hex at a time.

  ⚠️ THE LOCK IS A PREFIX (T13): every row of this turn up to and including the one that entered
  the last locked hex. It is held as a COUNT of hexes and turned into a row index on demand, never
  as marks on rows, so the rows doJink and doContraction splice out of the middle cannot shift it.
  deleteMove and deleteSpeedChange refuse when the LAST row is inside it (isLastRowLocked), and
  every loop that deletes stops when deleteMove removes nothing.

  Wiring: MovementPhaseStrategy.onShipMovementChanged -> onMovementChanged (every plotted action
  and every undo); PhaseDirector -> onStrategyActivated (the reload restore, §1.4.6);
  gamedata.onCommitClicked -> readyToCommit (§1.4.2); movement.js -> isLastRowLocked; and back
  out, redrawUI -> strategy.redrawMovementUI whenever the lock moves on its own.
  ==========================================================================*/

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from './model/ship';
import type { MovementEntry } from './types/entries';
import type { GameData } from './types/gamedata';
import type { MovementPhaseStrategy } from './renderer/phaseStrategy/MovementPhaseStrategy';
import type { PhaseStrategy } from './renderer/phaseStrategy/PhaseStrategy';

/** The Minesweeping Mode icon's state (UI/shipMovement.ts keys its labels by it). */
export type MinesweepModeState = 'off' | 'on' | 'locked' | 'unavailable';

/** One unit's sweep state for this turn (mineSweep.state). */
export interface MineSweepUnit {
	mode: boolean;   //Minesweeping Mode is on
	final: number;   //hexes the server has made final
	sent: number;    //hexes in the request on its way (0 when none)
	off: boolean;    //this unit no longer asks
}

/** mineSweep.php's answer (or the client's own on a failed request). */
interface MineSweepReply {
	error?: string;
	disabled?: boolean;
	reload?: boolean;
	retry?: boolean;
	busy?: boolean;
	logid?: number | string;
	final?: number | string; //read through Number()
	noRating?: boolean;
	found?: unknown;         //an array of MineSweepFind when well formed (Array.isArray guard)
}

/** A mine the sweep found: its id and hex (q, r) and facing (f), read through Number(). */
interface MineSweepFind {
	id: number;
	q: number | string;
	r: number | string;
	f?: number | string;
}

/** Whichever phase strategy PhaseDirector last activated, or the Movement one that plotted: the
    Movement-only members are read behind guards. */
type MineSweepStrategy = PhaseStrategy & {
	shipThrustUIState?: MovementPhaseStrategy['shipThrustUIState'];
	selectActiveShip?: () => void;
};
type Any = any;

export function createMineSweep() {
return {

	DEBOUNCE_MS: 400,   //a run of clicks, or a right-click "move fully", is one request
	RETRY_MS: 2500,
	MAX_RETRIES: 3,

	turn: null as number | null,         //the turn `units` and `pending` belong to
	units: {} as Record<string, MineSweepUnit>,          //by unit id: { mode: Minesweeping Mode is on, final: hexes the server has made final, sent: hexes in the request on its way (0 when none), off: this unit no longer asks }
	pending: {} as Record<string, boolean>,        //unit ids with steps not yet asked about
	inFlight: null as { shipId: string; hexes: number } | null,     //{ shipId, hexes } - ONE request at a time for all units: the server serialises them on the player's commit lock anyway
	timer: null as ReturnType<typeof setTimeout> | null,
	retries: 0,
	waiters: [] as Array<() => void>,        //commits waiting for every answer (readyToCommit)
	interruptedWhileWaiting: false,
	interrupting: false,//the interrupt's own take-back must not ask anything
	strategy: null as MineSweepStrategy | null,     //the Movement phase strategy, which draws a find
	switchedOff: false, //the server answered "disabled": the switch was turned off after this page loaded
	modeWarnedKey: null as string | null, //"gameid:turn:phase" in which the player accepted the Start Minesweeping warning (needsModeWarning)

	/* THE SWITCH (server side: MineSweep::$liveSweeping, handed over by game.php). Off, nothing here
	   asks, locks or restores anything - units plot with free undo, and finds show when they commit
	   (Stage 1's walk, which stays on either way). */
	isLive: function isLive() {
		return window.fvLiveMineSweeping === true && !window.mineSweep.switchedOff;
	},

	/* This turn's state for one unit - all of it is dropped when the turn changes. */
	state: function state(ship: Ship) {
		let turn = Number(window.gamedata.turn);
		if (window.mineSweep.turn !== turn) {
			window.mineSweep.turn = turn;
			window.mineSweep.units = {};
			window.mineSweep.pending = {};
		}

		let id = String(ship.id);
		if (!window.mineSweep.units[id]) window.mineSweep.units[id] = { mode: false, final: 0, sent: 0, off: false };
		return window.mineSweep.units[id];
	},

	/* ============================== THE GATE (§1.4.2) ============================== */

	/* Does this unit sweep as it moves? It can (canSweep), and the player has put it in Minesweeping
	   Mode. A unit that does not never asks, and plots exactly as before. */
	isSweeper: function isSweeper(ship: Ship) {
		return window.mineSweep.canSweep(ship) && window.mineSweep.state(ship).mode === true;
	},

	/* Could this unit sweep - is it offered Minesweeping Mode? The player's own unit, active in
	   Movement, not riding a host (the host's path covers it, T18), with a Detect Mines rating above 0,
	   while at least one enemy mine is still unfound. Public data only, so the gate itself reveals
	   nothing. ⚠️ The rating, not the Detect Mines EW: a minesweeper's bonus counts with no EW at all
	   (D12), and ew.getDetectMEW adds it - it is the same figure the purple MDEW overlay draws. */
	canSweep: function canSweep(ship: Ship) {
		if (!window.mineSweep.isLive()) return false;
		if (!window.gamedata || !ship) return false;
		if (window.gamedata.replay || window.gamedata.waiting || Number(window.gamedata.gamephase) !== 2) return false;
		if (ship.userid !== window.gamedata.thisplayer) return false;
		if (Object.keys(ship.attached || {}).length !== 0 && !ship.detached) return false;
		if (window.gamedata.getMyActiveShips().indexOf(ship) === -1) return false;
		if (window.mineSweep.state(ship).off) return false;
		if (!((Number(window.ew.getDetectMEW(ship)) || 0) > 0)) return false;

		return window.mineSweep.hasUnfoundEnemyMine();
	},

	hasUnfoundEnemyMine: function hasUnfoundEnemyMine() {
		let team = window.gamedata.getPlayerTeam();
		for (const unit of window.gamedata.ships || []) {
			if (!unit || !unit.mine || unit.team == team) continue; //loose: team ids arrive as JSON and drift string/int
			if (window.shipManager.isDestroyed(unit)) continue;
			if (window.shipManager.getTurnDeployed(unit) > window.gamedata.turn) continue;
			if (!window.shipManager.isDetected(unit)) return true;
		}
		return false;
	},

	/* ============================== MINESWEEPING MODE (Q7) ============================== */

	/* What the purple icon in the movement UI shows for this unit: null (no icon), 'off', 'on',
	   'locked' (on for the rest of the turn) or 'unavailable' (off for the rest of the turn).
	   ⭐ A UNIT MOVES WHOLLY IN THE MODE OR WHOLLY OUT OF IT (user 2026-10-05): the icon can be clicked
	   only before the unit's first step INTO a hex this turn. Speed changes, turns, pivots and the like
	   first are fine - the same line Cancel draws (isLastRowSweptStep). A unit that moved out of the
	   mode can take its moves back to its starting hex and turn it on then. A unit with swept steps
	   keeps its icon even once there is nothing left to find, so the player can see why those steps
	   will not undo. */
	getModeState: function getModeState(ship: Ship): MinesweepModeState | null {
		if (!window.mineSweep.isLive() || !window.gamedata || !ship) return null;
		if (Number(window.gamedata.gamephase) !== 2 || window.gamedata.replay || window.gamedata.waiting) return null;
		if (ship.userid !== window.gamedata.thisplayer || window.gamedata.getMyActiveShips().indexOf(ship) === -1) return null;

		let st = window.mineSweep.state(ship);
		if (st.mode && window.mineSweep.lockedHexes(ship) > 0) return 'locked';
		if (!window.mineSweep.canSweep(ship)) return null;
		if (window.mineSweep.hexRows(ship).length > 0) return st.mode ? 'locked' : 'unavailable';
		return st.mode ? 'on' : 'off';
	},

	/* The icon's click: on or off, while the unit has not yet moved into a hex (getModeState), so
	   there is never anything already plotted to sweep, or waiting to be sent. Returns whether
	   anything changed. */
	toggleMode: function toggleMode(ship: Ship) {
		let state = window.mineSweep.getModeState(ship);
		if (state !== 'off' && state !== 'on') return false;

		window.mineSweep.state(ship).mode = (state === 'off');
		return true;
	},

	/* Turning the mode ON asks first (user request 2026-12-12, after the Expert Graviton Controller's
	   rotate confirm): its swept steps cannot be cancelled. Asked once per phase, for all the player's
	   units - until the player confirms, so a Cancel asks again next time. Turning it off never asks. */
	modeWarningKey: function modeWarningKey() {
		return String(window.gamedata.gameid) + ":" + String(window.gamedata.turn) + ":" + String(window.gamedata.gamephase);
	},

	needsModeWarning: function needsModeWarning(ship: Ship) {
		return window.mineSweep.getModeState(ship) === 'off' && window.mineSweep.modeWarnedKey !== window.mineSweep.modeWarningKey();
	},

	markModeWarned: function markModeWarned() {
		window.mineSweep.modeWarnedKey = window.mineSweep.modeWarningKey();
	},

	/* ============================== THE LOCK (§1.4.2, T13) ============================== */

	/* Indexes into ship.movement of this turn's rows that ENTERED a hex, in order: committed moves and
	   slips. An uncommitted slip is still on its thrust panel - it has not been entered yet, and the
	   panel's Cancel must be able to take it back. */
	hexRows: function hexRows(ship: Ship) {
		let out: number[] = [];
		let moves = ship.movement || [];
		for (let i = 0; i < moves.length; i++) {
			let move = moves[i];
			if (!move || move.turn != window.gamedata.turn || move.commit === false) continue;
			if (move.type === "move" || move.type === "slipleft" || move.type === "slipright") out.push(i);
		}
		return out;
	},

	/* Locked from the moment a request leaves, because the server may make those hexes final before
	   its answer arrives; the answer then shrinks the lock to what is final. */
	lockedHexes: function lockedHexes(ship: Ship) {
		let st = window.mineSweep.state(ship);
		return Math.max(st.final, st.sent);
	},

	/* Index in ship.movement of the last locked row, or -1 when nothing is locked. */
	lockIndex: function lockIndex(ship: Ship) {
		if (!window.mineSweep.isLive()) return -1; //switched off: nothing binds, a step swept before included
		if (!window.gamedata || Number(window.gamedata.gamephase) !== 2 || !ship) return -1;
		let locked = window.mineSweep.lockedHexes(ship);
		if (locked <= 0) return -1;
		let rows = window.mineSweep.hexRows(ship);
		if (!rows.length) return -1;
		return rows[Math.min(locked, rows.length) - 1] as number; // locked > 0 and rows non-empty
	},

	/* What deleteMove and deleteSpeedChange ask: is the row they would remove a final one? */
	isLastRowLocked: function isLastRowLocked(ship: Ship) {
		if (!ship || !ship.movement || !ship.movement.length) return false;
		let index = window.mineSweep.lockIndex(ship);
		return index >= 0 && ship.movement.length - 1 <= index;
	},

	hasLockedRows: function hasLockedRows(ship: Ship) {
		return window.mineSweep.lockIndex(ship) >= 0;
	},

	/* What the Cancel button asks on top of the lock (user 2026-10-05): a unit in Minesweeping Mode
	   cannot take back a step INTO a hex at all, not even in the moment before its request leaves - a
	   Cancel that showed for 0.4s and then did nothing read as broken. The button only: deleteMove
	   still allows an unsent step, because the interrupt (D13) takes back steps that were plotted
	   behind a find and never sent (T21). */
	isLastRowSweptStep: function isLastRowSweptStep(ship: Ship) {
		if (!ship || !ship.movement || !ship.movement.length || !window.mineSweep.isSweeper(ship)) return false;
		let rows = window.mineSweep.hexRows(ship);
		return rows.length > 0 && rows[rows.length - 1] === ship.movement.length - 1;
	},

	/* ============================== THE TRIGGER ============================== */

	/* Every plotted action and every undo, through MovementPhaseStrategy.onShipMovementChanged. Undo
	   never sends anything: a step taken back before its request left was never asked about. */
	onMovementChanged: function onMovementChanged(ship: Ship, strategy?: MovementPhaseStrategy) {
		if (strategy) window.mineSweep.strategy = strategy;
		if (window.mineSweep.interrupting || !ship) return;
		if (!window.mineSweep.isSweeper(ship)) return;

		let id = String(ship.id);
		if (window.mineSweep.hexRows(ship).length > window.mineSweep.lockedHexes(ship)) {
			window.mineSweep.pending[id] = true;
			window.mineSweep.retries = 0; //a new step earns a failed request fresh retries
		} else {
			delete window.mineSweep.pending[id];
		}
		window.mineSweep.schedule(window.mineSweep.DEBOUNCE_MS);
	},

	schedule: function schedule(delay: number) {
		clearTimeout(window.mineSweep.timer as ReturnType<typeof setTimeout>); // null is a no-op
		window.mineSweep.timer = setTimeout(window.mineSweep.flush, delay);
	},

	/* Send the next unit's unasked steps - unless a request is already on its way, whose answer
	   calls this again. Steps plotted meanwhile wait for that answer (§1.4.2). */
	flush: function flush() {
		clearTimeout(window.mineSweep.timer as ReturnType<typeof setTimeout>); // null is a no-op
		window.mineSweep.timer = null;
		if (window.mineSweep.inFlight) return;

		for (let id in window.mineSweep.pending) {
			delete window.mineSweep.pending[id];
			let ship = window.gamedata.getShip(id);
			if (!ship || !window.mineSweep.isSweeper(ship)) continue;
			//Against what is FINAL, not the lock: after a failed request the lock still covers the
			//steps it carried, and they are sent again until the server has answered for them.
			if (window.mineSweep.hexRows(ship).length <= window.mineSweep.state(ship).final) continue;
			window.mineSweep.send(ship);
			return;
		}

		window.mineSweep.settle();
	},

	send: function send(ship: Ship) {
		let st = window.mineSweep.state(ship);
		let rows = window.mineSweep.hexRows(ship);
		let last = rows[rows.length - 1] as number; // flush sends only a unit with more hex rows than final (>= 0)

		//This turn's rows up to the one entering the last hex - the same rows the commit sends.
		let moves: MovementEntry[] = [];
		for (let i = 0; i <= last; i++) {
			let move = ship.movement[i];
			if (move && move.turn == window.gamedata.turn) moves.push(move);
		}

		st.sent = rows.length;
		window.mineSweep.inFlight = { shipId: String(ship.id), hexes: rows.length };
		window.mineSweep.redrawUI(); //the lock has just grown: Cancel goes, the mode icon locks

		window.$.ajax({
			type: "POST",
			url: "mineSweep.php",
			contentType: "application/json; charset=utf-8",
			dataType: "json",
			data: JSON.stringify({
				gameid: window.gamedata.gameid,
				turn: window.gamedata.turn,
				shipid: ship.id,
				known: st.final,
				//A STRING inside the body (T12): mineSweep.php decodes the body as an array, which would
				//turn every {} in the rows into [] - and it stores them for a reload as they were sent.
				moves: JSON.stringify(moves)
			}),
			timeout: 15000
		}).done(function (reply: MineSweepReply | null) {
			window.mineSweep.onReply(ship.id, reply || {});
		}).fail(function () {
			window.mineSweep.onReply(ship.id, { error: "The server could not be reached.", retry: true });
		});
	},

	/* ============================== THE ANSWER ============================== */

	onReply: function onReply(shipId: number, reply: MineSweepReply) {
		window.mineSweep.inFlight = null;

		/* The unit committed, or the phase or turn moved on, while the request was out (T17). The
		   commit's own walk has recorded anything it would have found. */
		let ship = window.gamedata.getShip(shipId);
		if (!ship || window.gamedata.waiting || Number(window.gamedata.gamephase) !== 2 || window.mineSweep.turn !== Number(window.gamedata.turn)) {
			window.mineSweep.settle();
			return;
		}

		let id = String(ship.id);
		let st = window.mineSweep.state(ship);

		if (reply.error) {
			if (reply.disabled) {
				window.mineSweep.switchOff();
				return;
			}

			if (reply.reload) {
				//Out of step with the server - a second tab, say. A reload puts the final rows back (§1.4.6).
				clearTimeout(window.mineSweep.timer as ReturnType<typeof setTimeout>); // null is a no-op
				window.mineSweep.pending = {};
				window.mineSweep.waiters = [];
				window.mineSweep.hideOverlay();
				(window.confirm as typeof confirm).error(window.mineSweep.escape(reply.error), function () {
					window.location.reload();
				});
				return;
			}

			console.warn("Mine sweep: " + reply.error);

			if (reply.retry || reply.busy || reply.logid) {
				/* Not answered - the request failed, or the server was busy with this player's commit.
				   The lock stays where the request left it, because the server may have made those
				   hexes final, and they are asked about again: shortly, a few times, or with the next
				   step. Never while a commit waits - it goes ahead, and its own walk reports what it
				   finds at the end of the move (D5). */
				if (!window.mineSweep.waiters.length && window.mineSweep.retries < window.mineSweep.MAX_RETRIES) {
					window.mineSweep.retries++;
					window.mineSweep.pending[id] = true;
					window.mineSweep.schedule(window.mineSweep.RETRY_MS);
					return;
				}
				window.mineSweep.flush();
				return;
			}

			/* Refused - the unit is not moving now, or its rows do not read as a path. A refused
			   request made nothing final; this unit stops asking this turn, and the commit's walk
			   reports what it finds at the end of the move (D5). */
			st.sent = 0;
			st.off = true;
			window.mineSweep.redrawUI(); //unlocked again: Cancel comes back
			window.mineSweep.flush();
			return;
		}

		window.mineSweep.retries = 0;
		st.final = Number(reply.final) || 0;
		st.sent = 0;

		if (reply.noRating) {
			//The server sees no Detect Mines rating (its scanner is down, say): an answer that can never
			//be "found" teaches nothing, so nothing was made final and this unit stops asking.
			st.off = true;
			window.mineSweep.redrawUI();
			window.mineSweep.flush();
			return;
		}

		let found = Array.isArray(reply.found) ? reply.found : [];
		if (found.length) {
			found.forEach(window.mineSweep.reveal);
			window.mineSweep.interrupt(ship);
			//T21: steps plotted behind the find are taken back, never sent.
			delete window.mineSweep.pending[id];
			if (window.mineSweep.waiters.length) window.mineSweep.interruptedWhileWaiting = true;
			window.mineSweep.notify(ship, found.length);
		} else if (window.mineSweep.hexRows(ship).length > st.final) {
			//Plotted while the answer was on its way: sent at once.
			window.mineSweep.pending[id] = true;
		}

		window.mineSweep.redrawUI(); //the lock is now what the server made final
		window.mineSweep.flush();
	},

	/* The lock moves WITHOUT a row changing - when a request leaves, and when its answer comes back -
	   so no ShipMovementChanged redraws the movement UI, and the Cancel, speed and mode icons it draws
	   from the lock would sit stale until the next click: a Cancel still showing over a step that has
	   just become final does nothing when clicked. This redraws the selected unit's movement UI, and
	   nothing else (no rows changed, so the icon and path need no consumeMovement).
	   ⚠️ NEVER under an open thrust panel: the panel's own redraw hid the movement UI and dropped
	   strategy.movementUI, so redrawMovementUI would draw the icon ring over the panel. Closing the
	   panel fires ShipMovementChanged, which draws it from the lock as it then stands. Nor under a
	   confirm dialog, where drawShipMovementUI refuses and the strategy would lose track of the ring. */
	redrawUI: function redrawUI() {
		let strategy = window.mineSweep.strategy;
		if (!strategy || typeof strategy.redrawMovementUI !== "function") return;
		if (strategy.shipThrustUIState || window.$(".confirm").length > 0) return;
		let ship = strategy.selectedShip;
		if (!ship || !ship.movement || ship.movement.some(function (move: MovementEntry) { return !move.commit; })) return;
		strategy.redrawMovementUI();
	},

	/* D13 - the move stops at the hex the find was made from. Every row after it goes, last first,
	   through the same deleteMove the Cancel button uses. The thrust panel first if it is open on
	   this unit (T23): its row is always the unit's last, and cancelAssignThrustEvent removes it and
	   closes the panel as the panel's own Cancel does. A panel open on another unit is left alone. */
	interrupt: function interrupt(ship: Ship) {
		let keep = window.mineSweep.lockIndex(ship);
		if (keep < 0) return;

		window.mineSweep.interrupting = true;
		try {
			let strategy = window.mineSweep.strategy;
			if (strategy && strategy.shipThrustUIState && strategy.shipThrustUIState.ship === ship
				&& ship.movement.length - 1 > keep) {
				window.shipManager.movement.cancelAssignThrustEvent(ship);
			}

			let guard = 200;
			while (ship.movement.length - 1 > keep && guard-- > 0) {
				let before = ship.movement.length;
				window.shipManager.movement.deleteMove(ship);
				if (ship.movement.length === before) break;
			}
		} finally {
			window.mineSweep.interrupting = false;
		}

		//Redrawn whether or not it is the selected unit.
		window.webglScene.customEvent("ShipMovementChanged", { ship: ship });
	},

	/* §1.4.5 - draw a find without a reload (T10: an active client does not poll, and a reload would
	   throw away the rows being plotted). The page already has the mine - its masked row and its
	   blueprint - so it needs its real hex and this team in its `detected`. The next full load says
	   the same: the server's mask lifts for a team in `detected`. */
	reveal: function reveal(found: MineSweepFind) {
		let mine = window.gamedata.getShip(found.id);
		if (!mine) return;

		let stealth = window.shipManager.systems.getSystemByName(mine, "mineStealth");
		if (stealth) {
			/* A FRESH array, never a push. The server sends `detected` only when it is non-empty, so an
			   unfound mine's is the static blueprint's - ONE array shared by every mine of its class
			   (arch_client_system_shared_reference): a push would show them all. */
			let team = window.gamedata.getPlayerTeam();
			let detected = Array.isArray(stealth.detected) ? stealth.detected.slice() : [];
			if (detected.indexOf(team) === -1) detected.push(team);
			stealth.detected = detected;
		}

		let facing = Number(found.f) || 0;
		mine.movement = [{
			id: -1,
			type: "deploy",
			position: new window.hexagon.Offset(Number(found.q), Number(found.r)),
			xOffset: 0,
			yOffset: 0,
			facing: facing,
			heading: facing,
			speed: 0,
			animating: false,
			animated: true,
			animationtics: 0,
			requiredThrust: Array(null, null, null, null, null),
			assignedThrust: Array(),
			commit: true,
			preturn: false,
			at_initiative: 0,
			turn: window.gamedata.turn,
			forced: false,
			value: 0
		}];

		let strategy = window.mineSweep.strategy;
		if (strategy && strategy.shipIconContainer) {
			let icon = strategy.shipIconContainer.getByShip(mine);
			if (icon) icon.consumeMovement(mine.movement);
			//Places every icon and shows or hides each by shouldBeHidden, which now lets the mine through.
			if (strategy.animationStrategy) strategy.animationStrategy.update(window.gamedata);
		}

		if (window.fleetListManager && typeof window.fleetListManager.updateFleetList === "function") {
			window.fleetListManager.updateFleetList();
		}
		if (window.webglScene && typeof window.webglScene.requestRender === "function") window.webglScene.requestRender();
	},

	/* The passive notice (feedback: informational messages fade on their own and take no clicks). */
	notify: function notify(ship: Ship, count: number) {
		let text = (ship.name || "A unit") + " detected " + (count === 1 ? "a mine" : count + " mines") + " - its move stops there.";
		if (window.savedOrders && typeof window.savedOrders.showNotice === "function") window.savedOrders.showNotice(text);
	},

	/* The switch was turned off after this page loaded - the server answered "disabled". Everything
	   unlocks (the server no longer holds anyone to a swept hex), a waiting commit goes ahead, and the
	   player's units are redrawn so their Cancel icons come back. */
	switchOff: function switchOff() {
		window.mineSweep.switchedOff = true;
		clearTimeout(window.mineSweep.timer as ReturnType<typeof setTimeout>); // null is a no-op
		window.mineSweep.timer = null;
		window.mineSweep.pending = {};
		window.mineSweep.units = {};

		if (window.savedOrders && typeof window.savedOrders.showNotice === "function") {
			window.savedOrders.showNotice("Live mine sweeping is switched off - mines a unit finds now show when it commits.");
		}
		window.gamedata.getMyActiveShips().forEach(function (ship: Ship) {
			window.webglScene.customEvent("ShipMovementChanged", { ship: ship });
		});

		window.mineSweep.settle();
	},

	/* ============================== THE COMMIT (§1.4.2) ============================== */

	/* Before a Movement commit: send whatever is still waiting out the debounce, and wait until
	   nothing is in flight. True when the commit may go ahead at once. Otherwise false, and `proceed`
	   runs once every answer is in - unless one brought a find, which stops the commit there with the
	   notice so the player can react. That includes a find on the last hex: the unit can still turn
	   or pivot there. */
	readyToCommit: function readyToCommit(proceed: () => void) {
		window.gamedata.getMyActiveShips().forEach(function (ship: Ship) {
			if (window.mineSweep.isSweeper(ship) && window.mineSweep.hexRows(ship).length > window.mineSweep.state(ship).final) {
				window.mineSweep.pending[String(ship.id)] = true;
			}
		});

		if (!window.mineSweep.inFlight && Object.keys(window.mineSweep.pending).length === 0) return true;

		if (!window.mineSweep.waiters.length) window.mineSweep.interruptedWhileWaiting = false;
		window.mineSweep.waiters.push(proceed);
		window.mineSweep.showOverlay();
		window.mineSweep.flush();
		return false;
	},

	/* Nothing in flight and nothing left to send: let a waiting commit go - or not, after a find. */
	settle: function settle() {
		if (window.mineSweep.inFlight || Object.keys(window.mineSweep.pending).length > 0) return;
		if (!window.mineSweep.waiters.length) return;

		let waiters = window.mineSweep.waiters;
		let interrupted = window.mineSweep.interruptedWhileWaiting;
		window.mineSweep.waiters = [];
		window.mineSweep.interruptedWhileWaiting = false;
		window.mineSweep.hideOverlay();

		if (interrupted) return; //the notice is up; the player commits again when ready
		waiters.forEach(function (proceed: () => void) {
			proceed();
		});
	},

	showOverlay: function showOverlay() {
		if (window.savedOrders && typeof window.savedOrders.showOverlay === "function") window.savedOrders.showOverlay("SWEEPING FOR MINES...");
	},

	hideOverlay: function hideOverlay() {
		if (window.savedOrders && typeof window.savedOrders.hideOverlay === "function") window.savedOrders.hideOverlay();
	},

	escape: function escape(text: string) {
		return window.$("<div>").text(String(text)).html();
	},

	/* ============================== THE RESTORE (§1.4.6) ============================== */

	/* Called by PhaseDirector after every phase-strategy activation, straight after Save Orders'
	   restore (T14: that one REPLACES this turn's rows, and the final rows are reconciled after it).
	   game.php inlines this player's swept units as window.fvMineSweep; each comes back locked. A
	   restored draft that begins with a unit's final hexes is kept - it only extends them; otherwise
	   the final rows replace it, through Save Orders' own applyPlottedMoves (sparse assignedThrust,
	   contraction, detach - Stage 7 T16). Spent on first use. */
	onStrategyActivated: function onStrategyActivated(gd: GameData, strategy?: MineSweepStrategy) {
		if (strategy) window.mineSweep.strategy = strategy;

		let pending = window.fvMineSweep;
		if (!pending || !gd || !gd.gameid) return;
		window.fvMineSweep = null;

		if (!window.mineSweep.isLive()) return; //the server sends none while switched off; belt and braces
		if (gd.replay || gd.waiting || Number(gd.gamephase) !== 2 || Number(pending.turn) !== Number(gd.turn)) return;

		let reselect = false;
		for (let id in (pending.ships || {})) {
			let rec = pending.ships[id] || {};
			let ship = window.gamedata.getShip(id);
			if (!ship || ship.userid !== window.gamedata.thisplayer || window.gamedata.getMyActiveShips().indexOf(ship) === -1) continue;

			let final = Number(rec.hexes) || 0;
			let rows = window.mineSweep.playerRows(rec.moves, gd.turn);
			if (final <= 0) continue;

			window.mineSweep.state(ship).final = final;
			window.mineSweep.state(ship).sent = 0;
			window.mineSweep.state(ship).mode = true; //it swept those hexes, so it was in Minesweeping Mode - and stays in it

			if (!window.mineSweep.beginsWith(window.mineSweep.hexPositions(ship.movement, gd.turn), window.mineSweep.hexPositions(rows, gd.turn), final)) {
				window.savedOrders.applyPlottedMoves(ship, rows, gd.turn);
				window.savedOrders.refreshMovementCaches(ship);
				reselect = true;
			}

			window.webglScene.customEvent("ShipMovementChanged", { ship: ship });
		}

		//As after a draft restore: the unit activation picked may have finished moving now.
		if (reselect && strategy && typeof strategy.selectActiveShip === "function") strategy.selectActiveShip();
	},

	/* The player's own plotted rows among those stored - the shape a Save Orders draft keeps (id -1,
	   not preturn, committed). Rows the server sent stay where the load put them. */
	playerRows: function playerRows(moves: unknown, turn?: number) { //a stored record's rows: server JSON, checked by Array.isArray
		let out: MovementEntry[] = [];
		if (!Array.isArray(moves)) return out;
		for (let i = 0; i < moves.length; i++) {
			let move = moves[i];
			if (!move || move.turn != turn || move.id != -1 || move.preturn) continue;
			if (move.commit === false) break;
			out.push(move);
		}
		return out;
	},

	hexPositions: function hexPositions(moves?: MovementEntry[] | null, turn?: number) {
		let out: string[] = [];
		for (let i = 0; i < (moves || []).length; i++) {
			let move = (moves as MovementEntry[])[i]; // i < length, which is 0 when moves is null
			if (!move || move.turn != turn || move.commit === false || !move.position) continue;
			if (move.type === "move" || move.type === "slipleft" || move.type === "slipright") {
				out.push(Number(move.position.q) + "," + Number(move.position.r));
			}
		}
		return out;
	},

	beginsWith: function beginsWith(list: string[], prefix: string[], count: number) {
		if (prefix.length < count || list.length < count) return false;
		for (let i = 0; i < count; i++) {
			if (list[i] !== prefix[i]) return false;
		}
		return true;
	}
};
}
