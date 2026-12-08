// Port of client/renderer/phaseStrategy/ReplayPhaseStrategy.js (published as window.ReplayPhaseStrategy). The replay: turn navigation, play/pause/seek, sound, and driving ReplayAnimationStrategy.
//
// A constructor function, as in the legacy file. createReplayPhaseStrategy(BasePhaseStrategy) is the legacy IIFE: it builds
// its prototype from PhaseStrategy's while loading, so the loader passes that in; everywhere else the
// legacy code named PhaseStrategy at call time, so those uses read window.PhaseStrategy. Ported by the
// checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13).
import { addAllTurnsButton, addCinematicButton, replaySettings, showBallisticMarkers, showCinematicHidden } from '../replaySettings';
import type { EWIconContainer, PhaseStrategy, PhaseStrategyConstructor } from './PhaseStrategy';
import type { GameData } from '../../types/gamedata';
import type { Ship } from '../../model/ship';
import type { ShipIconContainer } from '../icon/ShipIconContainer';
import type { BoardPayload, KeyPayload } from '../../types/events';
import type { FireOrder } from '../../types/entries';
import type { CoordinateConverter } from '../../lib/coordinateConverter';
import type { BallisticIconContainer } from '../icon/BallisticIconContainer';
import type { ShipWindowManager } from '../shipWindowManager';
import type { webglScene as WebglScene } from '../webglScene';
import type { Scene } from 'three';
import type { ReplayUI, ReplayTransportState } from '../../UI/replayUI';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface ReplayPhaseStrategy extends PhaseStrategy {
    animationStrategy: Any; // a ReplayAnimationStrategy, or an IdleAnimationStrategy before the first replay data; Replay-only members (isDone, toMovementPhase, animations...) read on either
    webglScene: WebglScene | null;
    currentTurn: number; // TYPE-ODDITY: null until activate; used in arithmetic after it
    currentPhase: number; // TYPE-ODDITY: null until activate; compared after it
    replayTurn: number; // TYPE-ODDITY: null until activate; stepped and compared after it
    replayPhase: null; // never set after the constructor, never read
    allBallistics: FireOrder[] | null;
    loading: boolean;
    replaySpeed: number;
    lastDirectionForward: boolean;
    shipIconContainer: ShipIconContainer;
    replayUI: ReplayUI; // TYPE-ODDITY: null until activate's createReplayUI; read unguarded after it
    createReplayUI(gamedata?: GameData): void; // TYPE-ODDITY: this override reads no gamedata, and activate passes none
    setSelectShip(ship: Ship | null, payload?: BoardPayload): void; // TYPE-ODDITY: empty body; activate calls it with null
    onTogglePlayPause(payload: KeyPayload): void;
    onToggleSound(payload: KeyPayload): void;
    /** The "All turns" replay is on: each finished turn goes straight on to the next (chainNext), playing. */
    chaining: boolean;
    /** The "All turns" button (addAllTurnsButton): switched off here when the chain ends. */
    allTurnsButton: { set(on: boolean): void } | null;
    /** The next turn's replay data, asked for while the turn before it plays (chaining). */
    prefetched: { turn: number; data: Promise<unknown> } | null;
}

export interface ReplayPhaseStrategyConstructor {
    new (coordinateConverter: CoordinateConverter): ReplayPhaseStrategy;
    prototype: ReplayPhaseStrategy;
}

export function createReplayPhaseStrategy(BasePhaseStrategy: PhaseStrategyConstructor): ReplayPhaseStrategyConstructor {

    const ReplayPhaseStrategy = function ReplayPhaseStrategy(this: ReplayPhaseStrategy, coordinateConverter: CoordinateConverter) {
        window.PhaseStrategy.call(this, coordinateConverter);
        this.webglScene = null;
        this.currentTurn = null as unknown as number; // TYPE-ODDITY: see the field
        this.currentPhase = null as unknown as number; // TYPE-ODDITY: see the field
        this.replayTurn = null as unknown as number; // TYPE-ODDITY: see the field
        this.replayPhase = null;
        this.allBallistics = null;  //New variable added so that ballisticLineIcons can be rendered during Replay - DK 12/24

        this.loading = false;

        // Replay playback speed, shared by both Play and Rewind. Adjusted by the
        // −/+ Speed buttons (clamped to the REPLAY_SPEEDS range); persists across
        // play/pause/direction changes so the user's chosen speed sticks for the
        // whole replay. The simultaneous replay starts at SIMULTANEOUS_SPEED.
        this.replaySpeed = defaultSpeed();

        // Direction the spacebar resumes in. AnimationStrategy.pause() discards
        // goingBack, so we remember the last running direction here: spacebar
        // pause records it, spacebar play replays in it (defaults to forward).
        this.lastDirectionForward = true;

        this.chaining = false;
        this.allTurnsButton = null;
        this.prefetched = null;
    } as unknown as ReplayPhaseStrategyConstructor;

    ReplayPhaseStrategy.prototype = Object.create(BasePhaseStrategy.prototype);

    ReplayPhaseStrategy.prototype.activate = function (this: ReplayPhaseStrategy, shipIcons: ShipIconContainer, ewIconContainer: EWIconContainer, ballisticIconContainer: BallisticIconContainer, gamedata: GameData, webglScene: WebglScene, shipWindowManager: ShipWindowManager) {
        this.shipIconContainer = shipIcons;
        this.ewIconContainer = ewIconContainer;
        this.ewIconContainer.hide();
        this.ballisticIconContainer = ballisticIconContainer;
        this.gamedata = gamedata;
        this.webglScene = webglScene;
        this.inactive = false;
        this.currentTurn = gamedata.turn;
        this.currentPhase = gamedata.gamephase;
        this.setSelectShip(null);
        this.shipIconContainer.setAllSelected(false);
        this.replayTurn = getInitialReplayTurn.call(this);

        this.shipIconContainer.consumeGamedata(this.gamedata);
        this.ewIconContainer.consumeGamedata(this.gamedata);
        this.shipWindowManager = shipWindowManager;
        gamedata.replay = true;

        /* OPTIONS tab -> "Play Sound Effects" off: every replay starts muted. Here in activate,
           NOT update - a new strategy is built on each replay ENTRY, while update runs on every
           turn stepped inside one, and must not undo a player who turned the speaker back on.
           ⚠️ On a page that opens straight into replay (observer, finished game) this runs
           inside webglScene.init, BEFORE EwButtons mounts, so nobody hears the event - the
           button reads gamedata.playAudio in its constructor for that case. */
        if (window.gameOptions && !window.gameOptions.get("playSoundEffects") && gamedata.playAudio) {
            gamedata.playAudio = false;
            window.dispatchEvent(new CustomEvent("soundToggled"));
        }

        this.createReplayUI();

        startReplayOrRequestGamedata.call(this);

        // Previous phase strategy's deactivate() hid every ballistic launch/target sprite.
        // For in-turn replays, consumeGamedata above re-uses the existing icons via
        // updateBallisticIcon and so never re-shows them — re-show them explicitly here.
        this.ballisticIconContainer.show();
        showBallisticMarkers(this.ballisticIconContainer); // not in the simultaneous replay
        showCinematicHidden(this.shipIconContainer, this.ballisticIconContainer); // the jump points' arrows, the area weapons' areas

        activatePause.call(this);

        this.setPhaseHeader(false);
        this.showAppropriateHighlight();
        this.showAppropriateEW();

        // No informPhase() here: the phase banner reports the live game phase, not
        // the replayed one, and overlaps the ReplayUI. informPhase() is guarded
        // against gamedata.replay anyway, but skip it outright on replay entry.

        /* THE PRINT CONTROLS GO, THE LOG STAYS (regression fix, 2026-08-31).

           This used to hide #combatLogContainer, and that WAS right when it was written:
           back then that element was a separate absolutely-positioned overlay carrying only
           the print buttons and #LogActual, while the live replay entries were appended
           straight into #log and so were untouched by it.

           LOG_PANEL_REDESIGN_PLAN.md Stage 2 made #combatLogContainer the WHOLE combat log -
           control bar, live stream (#logLive) and print (#LogActual) in one flex column - so
           the same line started hiding the replay log itself. A participant watching a replay
           saw the shots animate with nothing written against them; the entries were in the
           DOM the whole time, inside a display:none subtree.

           The CONTROL BAR is the thing that actually has to go: its turn stepper drives the
           PRINTED log and would fight the ReplayUI's own turn controls. #LogActual is already
           blanked on replay entry by clearCombatLogs -> showCurrent, so #logLive is left with
           the whole body, which is what a replay wants.

           Observers are permanently in replay (PhaseDirector.resolvePhaseStrategy), so they
           KEEP the bar - it is their only route to a printed turn. Same reasoning, same
           two-arm shape, as the line this replaces. */
        let combatLogButtons = document.getElementById('combatLogButtons');
        if (combatLogButtons) {
            combatLogButtons.style.display = gamedata.isPlayerInGame() ? 'none' : '';
        }

        //Self-heal: a session that ran the old code still carries its inline display on the
        //container. Clearing it costs a line and stops a stale value outliving this fix.
        let combatLogContainer = document.getElementById('combatLogContainer');
        if (combatLogContainer) combatLogContainer.style.display = '';
        return this;
    };

    ReplayPhaseStrategy.prototype.deactivate = function (this: ReplayPhaseStrategy) {
        window.PhaseStrategy.prototype.deactivate.call(this, true);
        window.gamedata.replay = false;
        showCinematicHidden(this.shipIconContainer, this.ballisticIconContainer); // back for the game
        /* '', NOT 'block'. The bar is display:flex in the stylesheet, and so is the
           container this line used to target - a literal 'block' would have left the element
           in normal flow rather than restoring the rule, quietly breaking the flex column
           that gives #logLive its height for the rest of the page's life. Clearing the
           inline value hands it back to logPanel.css. */
        let combatLogButtons = document.getElementById('combatLogButtons');
        if (combatLogButtons) combatLogButtons.style.display = ''; //Print-log controls come back

        let combatLogContainer = document.getElementById('combatLogContainer');
        if (combatLogContainer) combatLogContainer.style.display = '';
        return this;
    };

    ReplayPhaseStrategy.prototype.update = function (this: ReplayPhaseStrategy, gamedata: GameData) {
        this.gamedata = gamedata;
        this.shipIconContainer.consumeGamedata(this.gamedata);
        // @ts-expect-error -- legacy passes an extra argument (the icon container), which consumeGamedata ignores
        this.ewIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);

        startReplayOrRequestGamedata.call(this);
    };

    ReplayPhaseStrategy.prototype.done = function (this: ReplayPhaseStrategy) { };

    ReplayPhaseStrategy.prototype.onHexClicked = function (this: ReplayPhaseStrategy, payload: BoardPayload) {
        window.PhaseStrategy.prototype.onHexClicked.call(this, payload);
    };

    ReplayPhaseStrategy.prototype.selectShip = function (this: ReplayPhaseStrategy, ship: Ship, payload: BoardPayload) {
        let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn);
        this.showShipTooltip(ship, payload, menu, false);
    };

    /* NOTHING IS SELECTABLE IN A REPLAY. selectShip above already declines to select - a
       replay is a recording, so clicking a hull shows its tooltip and nothing more - but
       that is the MAP's door, and PROGRAMMATIC selection comes through canSelectShip
       instead (PhaseStrategy.onScrollToShip and onOpenShipWindowFor). Without this the
       fleet list's rows and the confirm dialogs' ship links would select during playback,
       which no click on the board can do. Same reasoning as MovementPhaseStrategy's
       override: the answer is whatever a click on the board would have done here. */
    ReplayPhaseStrategy.prototype.canSelectShip = function (this: ReplayPhaseStrategy, ship: Ship) {
        return false;
    };

    ReplayPhaseStrategy.prototype.setSelectShip = function (this: ReplayPhaseStrategy, ship: Ship | null, payload?: BoardPayload) {
    };

    ReplayPhaseStrategy.prototype.targetShip = function (this: ReplayPhaseStrategy, ship: Ship, payload: BoardPayload) {
        let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn);
        this.showShipTooltip(ship, payload, menu, false);
    };

    ReplayPhaseStrategy.prototype.onMouseOverShip = function (this: ReplayPhaseStrategy, ship: Ship, payload: BoardPayload) {
        if (this.animationStrategy.isPaused()) {
            window.PhaseStrategy.prototype.onMouseOverShip.call(this, ship, payload);
        }
    };

    ReplayPhaseStrategy.prototype.createReplayUI = function (this: ReplayPhaseStrategy, gamedata?: GameData) {
        this.replayUI = new window.ReplayUI(true, {
            playPause: toggleDirection.bind(this, true),
            back: toggleDirection.bind(this, false),
            slower: adjustSpeed.bind(this, -1),
            faster: adjustSpeed.bind(this, 1),
            turnForward: turnForward.bind(this),
            turnBack: turnBack.bind(this),
            endReplay: requestPlayableGamedata.bind(this),
            toMovementPhase: toMovementPhase.bind(this),
            toFiringPhase: toFiringPhase.bind(this)
        }).activate();
        this.replayUI.setSpeed(this.replaySpeed);
        // the "Simultaneous" box beside the controls (replaySettings.ts): switching it replays the turn in the new mode
        addCinematicButton(() => replayTurnAgain.call(this));
        // "All turns": the whole game from turn 1, each turn going on to the next
        this.chaining = false;
        this.allTurnsButton = addAllTurnsButton((on) => setChaining.call(this, on));
    };

    ReplayPhaseStrategy.prototype.render = function (this: ReplayPhaseStrategy, coordinateConverter: CoordinateConverter, scene: Scene, zoom: number) {
        window.PhaseStrategy.prototype.render.call(this, coordinateConverter, scene, zoom);

        if (this.animationStrategy && this.animationStrategy.isDone && this.animationStrategy.isDone()) {
            // "All turns": a turn played to its end goes on to the next (not one paused there, or rewound)
            if (this.chaining && !this.loading && !this.animationStrategy.isPaused() && !this.animationStrategy.goingBack) {
                chainNext.call(this);
                return;
            }
            activatePause.call(this);
        }
    };

    ReplayPhaseStrategy.prototype.showAppropriateEW = function (this: ReplayPhaseStrategy) {
        this.shipIconContainer.getArray().forEach((icon) => {
            icon.hideEW();
            icon.hideBDEW();
            icon.hideMDEW();
        });

        this.ewIconContainer.hide();
        if (this.selectedShip) {
            this.showShipEW(this.selectedShip);
        }
    }

    ReplayPhaseStrategy.prototype.showAppropriateHighlight = function (this: ReplayPhaseStrategy) {
        this.shipIconContainer.getArray().forEach((icon) => {
            icon.showSideSprite(false);
            icon.setHighlighted(false);
        })
    }

    function toMovementPhase(this: ReplayPhaseStrategy) {
        this.animationStrategy.toMovementPhase();
        resetAudio.call(this);
        window.combatLog.critsShown = {}; //Empty crits shown array
        window.combatLog.critAnimations = {}; //Empty crit animations shown array
        this.animationStrategy.pause();
        this.lastDirectionForward = true; // Seeked to a phase start: resume forward.
        syncPlayPause.call(this);
        // Idle render-loop gating (perf #2): goToTime only sets the target time; the
        // ships aren't repositioned until render() replays the animations to it. We then
        // pause(), so isAnimating() is false and the loop won't paint until Play. Kick
        // the render budget so the seek-to-phase shows immediately. A paused render draws
        // the icons at the new time without advancing the clock.
        if (window.webglScene && window.webglScene.requestRender) {
            window.webglScene.requestRender();
        }
    }

    function toFiringPhase(this: ReplayPhaseStrategy) {
        this.animationStrategy.toFiringPhase();
        resetAudio.call(this);
        window.combatLog.critsShown = {}; //Empty crits shown array
        window.combatLog.critAnimations = {}; //Empty crit animations shown array
        this.animationStrategy.pause();
        this.lastDirectionForward = true; // Seeked to a phase start: resume forward.
        syncPlayPause.call(this);
        // See toMovementPhase: kick the render budget so the seek-to-firing-phase paints
        // immediately instead of waiting for Play to restart the animation loop.
        if (window.webglScene && window.webglScene.requestRender) {
            window.webglScene.requestRender();
        }
    }

    //To reset audio when player clicks on Movement or Firing buttons in Replay, otherwise the sound only plays once.
    function resetAudio(this: ReplayPhaseStrategy, value: boolean = false) {
        for (const animContainer of this.animationStrategy.animations) {

            // --- 🏃 0. Skip pure movement animations (no audio at all) ---
            const isMovementAnimation =
                animContainer?.shipIcon &&
                animContainer?.turnCurve &&
                !animContainer?.emitters &&
                !animContainer?.particleEmitterContainer &&
                !animContainer?.movementAnimations;

            if (isMovementAnimation) continue;

            // --- 1. Handle emitter-based containers (Bolt/Missile/Torpedo) ---
            if (animContainer.emitters?.length) {
                const firstEmitter = animContainer.emitters[0];
                if (firstEmitter?.reservations?.length) {
                    for (const reservation of firstEmitter.reservations) {
                        const anim = reservation.animation;
                        if (
                            anim instanceof window.BoltEffect ||
                            anim instanceof window.MissileEffect ||
                            anim instanceof window.TorpedoEffect ||
                            anim instanceof window.BlinkEffect
                        ) {
                            anim.playedLaunchSound = value;
                            anim.playedImpactSound = value;
                        }
                    }
                }
                continue;
            }

            if (animContainer instanceof window.ShipDestroyedAnimation || animContainer instanceof window.ShipJumpAnimation) {
                animContainer.explosionTriggered = value;
                (animContainer as Any).soundTriggered = value; // 🔊 Fix: Reset sound flag too! (ShipJumpAnimation has no such field: it is added here)
                continue;
            }

            // A jump point forming or collapsing (animateVortexLifecycle pushes the effect itself,
            // which is what lets it make a sound at all). Its own flag, because it is the bare
            // effect in the list rather than an animation wrapping one.
            if (animContainer instanceof window.ShipJumpPoint) {
                animContainer.playedSound = value;
                continue;
            }

            // --- 2. Handle AllWeaponFireAgainstShipAnimation containers ---
            const isAllWeaponFire =
                animContainer?.movementAnimations &&
                animContainer?.shipIconContainer &&
                animContainer?.particleEmitterContainer &&
                animContainer?.logAnimation &&
                !animContainer?.emitters;

            if (isAllWeaponFire) {
                for (const effect of animContainer.animations) {
                    if (effect instanceof window.LaserEffect) {
                        effect.playedSound = value;
                    }

                    // Handle anonymous Gravitic Mine pull effects if they expose the flag
                    if (effect.playedPullSound !== undefined) {
                        effect.playedPullSound = value;
                    }

                    // Handle anonymous mine explosion effects
                    if (effect.playedImpactSound !== undefined) {
                        effect.playedImpactSound = value;
                    }
                }
            }
        }
    }


    // Spacebar toggles replay play/pause (see Settings.TogglePlayPause). Only the
    // ReplayPhaseStrategy handles it, so the key is inert outside replay.
    ReplayPhaseStrategy.prototype.onTogglePlayPause = function (this: ReplayPhaseStrategy, payload: KeyPayload) {
        if (payload.up) return; // Fire once on keydown, not on key hold / keyup.
        togglePlayPause.call(this);
    };

    ReplayPhaseStrategy.prototype.onToggleSound = function (this: ReplayPhaseStrategy, payload: KeyPayload) {
        if (payload.up) return; // Prevent repeats

        const now = Date.now();

        if (window.gamedata.playAudio) {
            // 🔇 Turn sound OFF            
            window.gamedata.playAudio = false;
        } else {
            // 🔊 Turn sound ON            
            window.gamedata.playAudio = true;

        }

        window.dispatchEvent(new CustomEvent("soundToggled"));
    };

    function startReplayOrRequestGamedata(this: ReplayPhaseStrategy) {
        if (this.replayTurn === this.gamedata.turn) {
            //Refresh ballistic icons with replay flag so weapons suppressed in live phase 3
            //(e.g. GraviticMine, see BallisticIconContainer createBallisticIcon) appear in the replay
            //without needing the user to tab away and back.
            this.allBallistics = window.weaponManager.getAllFireOrdersForAllShipsForTurn(this.gamedata.turn, 'ballistic');
            this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer, this.allBallistics);
            showBallisticMarkers(this.ballisticIconContainer);
            showCinematicHidden(this.shipIconContainer, this.ballisticIconContainer); // the jump points' arrows, the area weapons' areas
            this.changeAnimationStrategy(new window.ReplayAnimationStrategy(this.gamedata, this.shipIconContainer, window.webglScene.scene,
                replaySettings.simultaneous ? window.ReplayAnimationStrategy.type.PHASE : window.ReplayAnimationStrategy.type.INFORMATIVE,
                this.ballisticIconContainer)); //the container: drifting terrain's hexes follow it
            this.replayUI.setTurn(this.replayTurn);
            if (this.chaining) startChainedTurn.call(this);
        } else {
            if (!this.animationStrategy) {
                this.changeAnimationStrategy(new window.IdleAnimationStrategy(this.shipIconContainer, this.gamedata.turn));
                this.animationStrategy.update(this.gamedata);
            }

            requestReplayGamedata.call(this);
        }
    }

    function activatePause(this: ReplayPhaseStrategy) {
        this.animationStrategy.pause();
        // syncPlayPause repaints both transport buttons to their paused glyphs.
        syncPlayPause.call(this);
    }

    // Mirror the transport buttons onto the live animation state: Pause (❚❚)
    // appears in place of whichever direction is running (rewind/forward), or
    // both show their normal glyphs when paused/stopped. Call this after every
    // transition that can start or stop playback.
    function syncPlayPause(this: ReplayPhaseStrategy) {
        if (!this.replayUI || !this.animationStrategy) {
            return;
        }
        let state: ReplayTransportState = "paused";
        if (!this.animationStrategy.isPaused()) {
            state = this.animationStrategy.goingBack ? "rewind" : "forward";
        }
        this.replayUI.setTransportState(state);
    }

    // Selectable replay speeds, adjusted by the −/+ Speed buttons. Ordered
    // slowest→fastest; 1× is the default. Both Play and Rewind use the chosen
    // rate (multiplier <1 slows playback, >1 speeds it up).
    let REPLAY_SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
    /** The simultaneous replay's starting speed (one of REPLAY_SPEEDS). */
    const SIMULTANEOUS_SPEED = 0.5;

    // Play (forward=true) and Rewind (forward=false). Both run at the current
    // replaySpeed; speedMultiplier 1 is identical to the old play()/back().
    function playDirection(this: ReplayPhaseStrategy, forward: boolean) {
        if (this.loading) {
            return;
        }

        // Resuming forward motion clears any printed combat log so the live
        // replay log isn't drawn over the static print (matches old play()).
        if (forward) {
            window.combatLog.showCurrent();
        }

        // Remember the direction so the spacebar resumes the way it was last
        // moving (AnimationStrategy.pause() forgets it — see lastDirectionForward).
        this.lastDirectionForward = forward;
        this.animationStrategy.fastSeek(this.replaySpeed, forward);
        syncPlayPause.call(this); // Repaints the active direction button as Pause.
    }

    // Per-button toggle: Pause appears in place of the active direction, so the
    // Play button pauses while playing forward and the Rewind button pauses
    // while rewinding. Pressing a direction button that isn't the active one
    // starts playback that way.
    function toggleDirection(this: ReplayPhaseStrategy, forward: boolean) {
        if (this.loading) {
            return;
        }

        let running = this.animationStrategy && !this.animationStrategy.isPaused();
        let thisDirection = running && this.animationStrategy.goingBack === !forward;

        if (thisDirection) {
            activatePause.call(this);
        } else {
            playDirection.call(this, forward);
        }
    }

    // Spacebar toggle: pause if anything is running (either direction),
    // otherwise resume playback in the last direction it was moving (forward by
    // default), so pausing a rewind and hitting space again keeps rewinding.
    function togglePlayPause(this: ReplayPhaseStrategy) {
        if (this.loading) {
            return;
        }

        if (this.animationStrategy && !this.animationStrategy.isPaused()) {
            activatePause.call(this);
        } else {
            playDirection.call(this, this.lastDirectionForward);
        }
    }

    // Step the speed one notch slower (direction -1) or faster (+1), clamped to
    // the REPLAY_SPEEDS range. The chosen speed sticks; if motion is already
    // running it's re-applied live in the current direction, otherwise it just
    // takes effect on the next Play/Rewind.
    function adjustSpeed(this: ReplayPhaseStrategy, direction: number) {
        if (this.loading) {
            return;
        }

        let idx = REPLAY_SPEEDS.indexOf(this.replaySpeed);
        let next = idx + direction;
        if (next < 0 || next >= REPLAY_SPEEDS.length) {
            return; // Already at the slowest / fastest setting.
        }

        this.replaySpeed = REPLAY_SPEEDS[next] as number; // 0 <= next < length
        this.replayUI.setSpeed(this.replaySpeed);

        // Apply immediately to in-progress playback (paused playback picks the
        // new speed up when Play/Rewind is next pressed).
        if (this.animationStrategy && !this.animationStrategy.isPaused()) {
            this.animationStrategy.fastSeek(this.replaySpeed, !this.animationStrategy.goingBack);
        }
    }

    /* Which turn does the replay open on? The live turn, unless the live turn has not been played
       yet - which is the case for every phase that runs BEFORE movement: Initial Orders (1) and,
       ⭐ since REINFORCEMENTS made it a phase that recurs mid-battle, the DEPLOYMENT phase (-1).
       Both sit at the top of turn N with nothing in turn N to show, so they replay N-1.

       ⚠️ `<= 1`, NOT `=== 1`. Deployment's phase id is -1, so an equality test sent it down the
       "replay the live turn" path and asked replay.php for a turn that had not happened - an empty
       replay in the one phase (DEPLOYMENT: REINFORCEMENTS) that most needs a full one. The turn-1
       floor is the same expression: turn 1 Deployment and turn 1 Initial Orders both land on 0,
       which is the "nothing has been played at all" value turnBack() guards against below. */
    function getInitialReplayTurn(this: ReplayPhaseStrategy) {

        if (this.currentPhase <= 1) {
            return this.currentTurn - 1;
        }

        return this.currentTurn;
    }

    // `<= 1`, not `== 1`: getInitialReplayTurn() legitimately starts this at 0 (turn 1, phase 1 or
    // Deployment), and from there an == test let the button walk straight past the floor to
    // turn -1, which replay.php rejects with a 400 and an AJAX error dialog. Only reachable at
    // all now that surrender can drop a player into replay from the Deployment Phase of turn 1
    // (user report 2026-08-03) - previously nothing but a spectator arriving at that exact moment
    // could sit on replay turn 0. Both directions are already no-ops at 0, which is correct: turn
    // 1 has not been played, so there is nothing on either side of it to show.
    function turnBack(this: ReplayPhaseStrategy) {
        if (this.replayTurn <= 1 || this.loading) {
            return;
        }

        clearCombatLogs();
        this.replayTurn--;
        this.lastDirectionForward = true; // Jumped to a new turn: resume forward.
        activatePause.call(this);
        requestReplayGamedata.call(this);
    }

    function turnForward(this: ReplayPhaseStrategy) {
        if (this.replayTurn === getInitialReplayTurn.call(this) || this.loading) {
            return;
        }

        clearCombatLogs();
        this.replayTurn++;
        this.lastDirectionForward = true; // Jumped to a new turn: resume forward.
        activatePause.call(this);
        requestReplayGamedata.call(this);
    }

    // The Cinematic button switched: the same turn again, built in the new mode (as a turn step does).
    function replayTurnAgain(this: ReplayPhaseStrategy) {
        if (this.loading) {
            return;
        }

        clearCombatLogs();
        this.lastDirectionForward = true;
        // the mode's own default speed (the player can change it as before)
        this.replaySpeed = defaultSpeed();
        this.replayUI.setSpeed(this.replaySpeed);
        activatePause.call(this);
        requestReplayGamedata.call(this);
    }

    /** The replay's starting speed: SIMULTANEOUS_SPEED in the simultaneous replay, else 1. */
    function defaultSpeed(): number {
        return replaySettings.simultaneous ? SIMULTANEOUS_SPEED : 1;
    }

        // Changing the replayed turn must wipe both combat-log surfaces: the printed
    // log (#LogActual via showCurrent) and the live replay messages (.logentry in
    // #log via onTurnStart). Otherwise the previous turn's entries linger and the
    // new turn's replay log renders over the top of them.
    function clearCombatLogs() {
        window.combatLog.showCurrent();
        window.combatLog.onTurnStart();
    }

    /*
    function requestReplayGamedata() {
        startLoading.call(this);

        jQuery.ajax({
            type: 'GET',
            url: 'replay.php',
            dataType: 'json',
            data: {
                turn: this.replayTurn,
                gameid: this.gamedata.gameid,
                time: new Date().getTime()
            },
            success: function (data) {
                gamedata.parseServerData(data); 
                //New section called at this point so that ballisticIcons can be rendered during Replay - DK 10/24  
                this.allBallistics = weaponManager.getAllFireOrdersForAllShipsForTurn(gamedata.turn, 'ballistic');		
                this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer, this.allBallistics);
                showBallisticMarkers(this.ballisticIconContainer);
                showCinematicHidden(this.shipIconContainer, this.ballisticIconContainer); // the jump points' arrows, the area weapons' areas
                stopLoading.call(this);
            }.bind(this),
            error: ajaxInterface.errorAjax
        });
    } 

    function requestPlayableGamedata() {
        startLoading.call(this);

        jQuery.ajax({
            type: 'GET',
            url: 'gamedata.php',
            dataType: 'json',
            data: {
                turn: -1,
                phase: 0,
                activeship: -1,
                gameid: gamedata.gameid,
                playerid: gamedata.thisplayer || -1,
                time: new Date().getTime(),
                force: true
            },
            success: function (data) {
                gamedata.replay = false;
                stopLoading.call(this);
                gamedata.parseServerData(data);
            }.bind(this),
            error: ajaxInterface.errorAjax
        });
    }    
    
*/
    //New versions to use ajaxWithRetry()
    function requestReplayGamedata(this: ReplayPhaseStrategy) {
        startLoading.call(this);

        // "All turns": this turn's data asked for while the turn before it played
        const prefetched = this.prefetched;
        this.prefetched = null;
        if (prefetched && prefetched.turn === this.replayTurn) {
            const turn = this.replayTurn;
            prefetched.data.then((data) => {
                if (turn !== this.replayTurn) return; // moved on meanwhile
                applyReplayData.call(this, data);
                stopLoading.call(this);
            }, () => {
                stopLoading.call(this);
                if (turn === this.replayTurn) requestReplayGamedata.call(this); // asked again, the usual way
            });
            return;
        }

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'replay.php',
            dataType: 'json',
            data: {
                turn: this.replayTurn,
                gameid: this.gamedata.gameid,
                time: new Date().getTime()
            },
            success: function (this: ReplayPhaseStrategy, data: Any) {
                applyReplayData.call(this, data);
            }.bind(this),
            error: window.ajaxInterface.errorAjax,
            complete: function (this: ReplayPhaseStrategy) {
                stopLoading.call(this);
            }.bind(this)
        });
    }

    /** A turn's replay data (replay.php) taken in: the board and the ballistics set to it. */
    function applyReplayData(this: ReplayPhaseStrategy, data: Any) {
        window.gamedata.parseServerData(data);
        window.gamedata.replay = true;
        // New section so ballisticIcons render during Replay
        this.allBallistics = window.weaponManager.getAllFireOrdersForAllShipsForTurn(
            window.gamedata.turn,
            'ballistic'
        );

        this.ballisticIconContainer.consumeGamedata(
            this.gamedata,
            this.shipIconContainer,
            this.allBallistics
        );
        showBallisticMarkers(this.ballisticIconContainer);
        showCinematicHidden(this.shipIconContainer, this.ballisticIconContainer); // the jump points' arrows, the area weapons' areas
    }

    /* "ALL TURNS": the replay chained through the whole game. Switched on, it goes to turn 1 and plays;
       each turn played to its end goes on to the next (render -> chainNext) without pausing, the combat
       log adding on rather than clearing, and the next turn's data is asked for as soon as a turn starts
       playing (prefetchNext), so it is there when the turn ends. At the last turn it stops, as a turn does. */
    function setChaining(this: ReplayPhaseStrategy, on: boolean) {
        this.chaining = on;
        this.prefetched = null;
        if (!on || this.loading) {
            if (on) this.allTurnsButton?.set(this.chaining = false); // busy loading: try again
            return;
        }
        clearCombatLogs();
        this.replayTurn = Math.min(1, getInitialReplayTurn.call(this));
        if (this.replayTurn < 1) {
            this.allTurnsButton?.set(this.chaining = false); // nothing played yet
            return;
        }
        this.lastDirectionForward = true;
        activatePause.call(this);
        requestReplayGamedata.call(this);
    }

    /** A chained turn is built: it plays, and the next one is asked for. */
    function startChainedTurn(this: ReplayPhaseStrategy) {
        this.lastDirectionForward = true;
        this.animationStrategy.fastSeek(this.replaySpeed, true);
        syncPlayPause.call(this);
        prefetchNext.call(this);
    }

    function prefetchNext(this: ReplayPhaseStrategy) {
        const turn = this.replayTurn + 1;
        if (turn > getInitialReplayTurn.call(this) || this.prefetched?.turn === turn) return;
        const query = new URLSearchParams({ turn: String(turn), gameid: String(this.gamedata.gameid), time: String(Date.now()) });
        const data = fetch('replay.php?' + query.toString(), { credentials: 'same-origin' }).then((r) => {
            if (!r.ok) throw new Error('replay.php ' + r.status);
            return r.json();
        });
        data.catch(() => undefined); // a failure is handled where it is used (asked again then)
        this.prefetched = { turn, data };
    }

    /** A chained turn has ended: on to the next, or, after the last, the chain is over. */
    function chainNext(this: ReplayPhaseStrategy) {
        if (this.replayTurn >= getInitialReplayTurn.call(this)) {
            this.chaining = false;
            this.allTurnsButton?.set(false);
            activatePause.call(this);
            return;
        }
        this.replayTurn++;
        activatePause.call(this);
        requestReplayGamedata.call(this);
    }

    function requestPlayableGamedata(this: ReplayPhaseStrategy) {
        startLoading.call(this);

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'gamedata.php',
            dataType: 'json',
            data: {
                turn: -1,
                phase: 0,
                activeship: -1,
                gameid: window.gamedata.gameid,
                playerid: window.gamedata.thisplayer || -1,
                time: new Date().getTime(),
                force: true
            },
            success: function (data: Any) {
                window.gamedata.replay = false;
                window.gamedata.parseServerData(data);
            }.bind(this),
            error: window.ajaxInterface.errorAjax,
            complete: function (this: ReplayPhaseStrategy) {
                stopLoading.call(this);
            }.bind(this)
        });
    }


    function startLoading(this: ReplayPhaseStrategy) {
        this.loading = true;
        this.replayUI.startLoading();
    }

    function stopLoading(this: ReplayPhaseStrategy) {
        this.loading = false;
        this.replayUI.stopLoading();
    }

    return ReplayPhaseStrategy;
}
