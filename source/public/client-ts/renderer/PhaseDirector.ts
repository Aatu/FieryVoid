// Port of client/renderer/PhaseDirector.js (published as window.phaseDirector). Builds the icon
// containers and the ship-window manager, picks the phase strategy for the current game data,
// and relays scene events to the strategy and the containers. The containers, strategies,
// UIManager, jQuery and the optional savedOrders / mineSweep / moveLock / officers modules are
// read from window at call time.
import { legacyPrototype } from '../legacyCompat';
import type { GameData } from '../types/gamedata';
import type { ShipIconContainer } from './icon/ShipIconContainer';
import type { BallisticIconContainer } from './icon/BallisticIconContainer';
import type { ShipWindowManager } from './shipWindowManager';
import type { CoordinateConverter } from '../lib/coordinateConverter';
import type { EWIconContainer, PhaseStrategy } from './phaseStrategy/PhaseStrategy';
import type { AnimationStrategy } from './animationStrategy/AnimationStrategy';
import type { Scene } from 'three';
import type { webglScene as WebglScene } from './webglScene';

type PhaseStrategyClass = new (coordinateConverter: CoordinateConverter) => PhaseStrategy; // any of the window.*PhaseStrategy constructors

export class phaseDirector {
    declare graphics: Window['graphics'];
    declare shipIconContainer: ShipIconContainer;
    declare ewIconContainer: EWIconContainer; // TYPE-ODDITY: null until init sets it
    declare ballisticIconContainer: BallisticIconContainer; // TYPE-ODDITY: null until init sets it
    declare timeline: unknown[]; // never filled
    declare animationStrategy: AnimationStrategy | null; // never set beyond null
    declare phaseStrategy: PhaseStrategy | null;
    declare coordinateConverter: CoordinateConverter; // TYPE-ODDITY: null until init sets it
    declare shipWindowManager: ShipWindowManager; // TYPE-ODDITY: null until init sets it

    constructor(graphics: Window['graphics']) {
        this.graphics = graphics;
        this.shipIconContainer = null as unknown as ShipIconContainer; // TYPE-ODDITY: null until init sets it (set before any use)
        this.ewIconContainer = null as unknown as EWIconContainer; // TYPE-ODDITY: see the field
        this.ballisticIconContainer = null as unknown as BallisticIconContainer; // TYPE-ODDITY: see the field
        this.timeline = [];

        this.animationStrategy = null;
        this.phaseStrategy = null;
        this.coordinateConverter = null as unknown as CoordinateConverter; // TYPE-ODDITY: see the field
        this.shipWindowManager = null as unknown as ShipWindowManager; // TYPE-ODDITY: see the field
    }

    init(coordinateConverter: CoordinateConverter, scene: Scene): void {
        this.coordinateConverter = coordinateConverter;
        this.shipIconContainer = new window.ShipIconContainer(this.coordinateConverter, scene);
        this.ewIconContainer = new window.EWIconContainer(this.coordinateConverter, scene, this.shipIconContainer);
        this.ballisticIconContainer = new window.BallisticIconContainer(this.coordinateConverter, scene);
        this.shipWindowManager = new window.ShipWindowManager(new window.UIManager(window.$("body")[0]));
    }

    receiveGamedata(gamedata: GameData, webglScene: WebglScene): void {
        resolvePhaseStrategy.call(this, gamedata, webglScene);
    }

    relayEvent(name: string | undefined, payload: unknown): void { // name undefined for an unbound key (webglScene.customEvent)
        if (!this.phaseStrategy || this.phaseStrategy.inactive) {
            return;
        }

        this.phaseStrategy.onEvent(name as string, payload); // TYPE-ODDITY: may be undefined (unbound key); on'undefined' is then looked up
        this.shipIconContainer.onEvent(name as string, payload);
        this.ewIconContainer.onEvent(name as string, payload);
        this.ballisticIconContainer.onEvent(name as string, payload);
    }

    render(scene: Scene, coordinateConverter: CoordinateConverter, zoom: number): void {
        if (!this.phaseStrategy || this.phaseStrategy.inactive) {
            return;
        }

        this.phaseStrategy.render(coordinateConverter, scene, zoom);
    }

    // Idle render-loop gating: true while something on the board is moving
    // (playing animations). webglScene uses this to decide whether the next
    // frame needs a full render or can be skipped. Conservatively returns true
    // if the strategy is missing the accessor.
    isAnimating(): boolean {
        if (!this.phaseStrategy || this.phaseStrategy.inactive) {
            return false;
        }

        if (typeof this.phaseStrategy.isAnimating !== 'function') {
            return true;
        }

        return this.phaseStrategy.isAnimating();
    }
}

legacyPrototype(phaseDirector, ['init', 'receiveGamedata', 'relayEvent', 'render', 'isAnimating']);

function resolvePhaseStrategy(this: phaseDirector, gamedata: GameData, scene: WebglScene): void {
    if (!gamedata.isPlayerInGame() || gamedata.replay || gamedata.status === "SURRENDERED" || gamedata.status === "FINISHED") {
        return activatePhaseStrategy.call(this, window.ReplayPhaseStrategy, gamedata, scene);
    }

    if (gamedata.waiting) {
        return activatePhaseStrategy.call(this, window.WaitingPhaseStrategy, gamedata, scene);
    }

    switch (gamedata.gamephase) {
        case -1:
            return activatePhaseStrategy.call(this, window.DeploymentPhaseStrategy, gamedata, scene);
        case 1:
            return activatePhaseStrategy.call(this, window.InitialPhaseStrategy, gamedata, scene);
        case 2:
            return activatePhaseStrategy.call(this, window.MovementPhaseStrategy, gamedata, scene);
        case 5:
            return activatePhaseStrategy.call(this, window.PreFiringPhaseStrategy, gamedata, scene);
        case 3:
            return activatePhaseStrategy.call(this, window.FirePhaseStrategy, gamedata, scene);
        default:
            return activatePhaseStrategy.call(this, window.WaitingPhaseStrategy, gamedata, scene);
    }
}

function activatePhaseStrategy(this: phaseDirector, phaseStrategy: PhaseStrategyClass, gamedata: GameData, scene: WebglScene, onDoneCallback?: (() => void) | null): void {
    if (this.phaseStrategy && (this.phaseStrategy as unknown) instanceof phaseStrategy) { // as unknown: keeps the else branch from narrowing to never
        this.phaseStrategy.update(gamedata);
        return;
    }

    if (this.phaseStrategy) {
        this.phaseStrategy.deactivate();
    }

    this.phaseStrategy = new phaseStrategy(this.coordinateConverter).activate(this.shipIconContainer, this.ewIconContainer, this.ballisticIconContainer, gamedata, scene, this.shipWindowManager, onDoneCallback);

    /* Save Orders (SAVE_ORDERS_PLAN.md §1.3). A draft game.php inlined goes back in HERE, after
       activate() - which has just re-copied last turn's power and re-declared any standing
       abduction or maintained vortex - so the restore can replace this turn's entries rather
       than be added to (trap T3). One site for all three phase strategies; the draft is spent on
       first use. Also keeps the OPTIONS block in step with replay, waiting and phase changes. */
    if (window.savedOrders) window.savedOrders.onStrategyActivated(gamedata, this.phaseStrategy);

    /* Live sweeping (MINE_DETECTION_PLAN.md §1.4.6): the steps this player's units have already
       swept come back, locked - AFTER the draft above, which replaces this turn's rows (T14). */
    if (window.mineSweep) window.mineSweep.onStrategyActivated(gamedata, this.phaseStrategy);

    /* Movement locks (OFFICERS_PLAN.md Stage 31, client/moveLock.js): a unit's moves up to an order it can no longer take back
       (an Expert Graviton Controller's rotation) come back, locked - after both restores above, which replace this turn's rows. */
    if (window.moveLock) window.moveLock.onStrategyActivated(gamedata, this.phaseStrategy);

    /* A Redline Pilot's afterburner clip (OFFICERS_PLAN.md Stage 32): picked and fetched in idle time when a Movement phase opens for a player
       with a flight that may burn - never at page load, never for anyone else. */
    if (window.officers && typeof window.officers.prefetchRedlineClip === 'function') window.officers.prefetchRedlineClip();
}
