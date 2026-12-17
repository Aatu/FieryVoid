
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The replay controls' click handlers (each defaults to a no-op). */
export type ReplayUICallback = () => void;

export interface ReplayUICallbacks {
    playPause?: ReplayUICallback;
    back?: ReplayUICallback;
    slower?: ReplayUICallback;
    faster?: ReplayUICallback;
    turnForward?: ReplayUICallback;
    turnBack?: ReplayUICallback;
    endReplay?: ReplayUICallback;
    toFiringPhase?: ReplayUICallback;
    toMovementPhase?: ReplayUICallback;
}

/** "forward" (playing forward), "rewind" (playing back), "paused". */
export type ReplayTransportState = 'forward' | 'rewind' | 'paused';

export interface ReplayUI {
    replayActive: boolean;
    element: JQuery; // TYPE-ODDITY: null until activate() (then #topcontainer, which append returns); a null jQuery context searches the document| null; // #topcontainer after activate() (append returns it)
    playPause: ReplayUICallback;
    back: ReplayUICallback;
    slower: ReplayUICallback;
    faster: ReplayUICallback;
    turnForward: ReplayUICallback;
    turnBack: ReplayUICallback;
    endReplay: ReplayUICallback;
    toFiringPhase: ReplayUICallback;
    toMovementPhase: ReplayUICallback;
    activate(): ReplayUI;
    deactivate(): ReplayUI;
    startReplay(): void;
    startLoading(): void;
    stopLoading(): void;
    setTurn(turn: number): void;
    setTransportState(state: ReplayTransportState): void;
    setSpeed(multiplier: number): void;
}

export interface ReplayUIConstructor {
    new (replayActive?: boolean, callbacks?: ReplayUICallbacks): ReplayUI;
    prototype: ReplayUI;
}

const svg = (body: string): string =>
    '<svg class="replay-svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + body + '</svg>';

/** The replay bar's icons (24 x 24, currentColor). */
export const REPLAY_ICONS = {
    play: svg('<path d="M8 5.5v13l10.5-6.5z"/>'),
    rewind: svg('<path d="M16 5.5v13L5.5 12z"/>'),
    pause: svg('<rect x="6.5" y="5.5" width="4" height="13" rx="1"/><rect x="13.5" y="5.5" width="4" height="13" rx="1"/>'),
    turnBack: svg('<rect x="5" y="5.5" width="2.6" height="13" rx="1"/><path d="M19 5.5v13L9 12z"/>'),
    turnForward: svg('<rect x="16.4" y="5.5" width="2.6" height="13" rx="1"/><path d="M5 5.5v13L15 12z"/>'),
    exit: svg('<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10v-2H6V6h4z"/><path d="M14.5 7.5 13 9l2 2H9v2h6l-2 2 1.5 1.5L19 12z"/>'),
    /** The cinematic replay (replaySettings.addCinematicButton): a strip of film. */
    cinematic: svg('<path fill-rule="evenodd" d="M5.5 3.5h13A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V5a1.5 1.5 0 0 1 1.5-1.5zM5.5 6h2v2h-2zM5.5 11h2v2h-2zM5.5 16h2v2h-2zM16.5 6h2v2h-2zM16.5 11h2v2h-2zM16.5 16h2v2h-2zM9 6h6v12H9z"/>'),
};

export function createReplayUI(): ReplayUIConstructor {

    // One row (the replay bar): the turn, the transport, the speed, the phase jumps and the cinematic switch
    // (replaySettings.addCinematicButton puts it in .replay-mode), then Resume. Icons are inline SVG in currentColor.
    let template =
        '<div id="replayUI">\n'
        + '    <div class="replay-inactive">\n'
        + '        <button id="activateReplay">Replay</button>\n'
        + '    </div>\n'
        + '    <div class="replay-active">\n'
        + '        <div class="replay-container replay-bar">\n'
        + '            <div class="replay-group replay-turn"><div class="selected-replay"></div></div>\n'
        + '            <div class="replay-group replay-buttons replay-transport">\n'
        + '                <button id="turnBack" class="replay-icon" title="Previous turn">' + REPLAY_ICONS.turnBack + '</button>\n'
        + '                <button id="back" class="replay-icon" title="Rewind"><span class="glyph">' + REPLAY_ICONS.rewind + '</span></button>\n'
        + '                <button id="playPause" class="replay-icon replay-play" title="Play"><span class="glyph">' + REPLAY_ICONS.play + '</span></button>\n'
        + '                <button id="turnForward" class="replay-icon" title="Next turn">' + REPLAY_ICONS.turnForward + '</button>\n'
        + '            </div>\n'
        + '            <div class="replay-group replay-buttons replay-speed">\n'
        + '                <span class="speed-control" title="Replay speed">\n'
        + '                    <button id="slower" title="Slower">−</button>\n'
        + '                    <span class="rate">1×</span>\n'
        + '                    <button id="faster" title="Faster">+</button>\n'
        + '                </span>\n'
        + '            </div>\n'
        + '            <div class="replay-group replay-phases">\n'
        + '                <button id="toMovement" title="To the movement" data-short="Mov">Movement</button>\n'
        + '                <button id="toFiring" title="To the firing" data-short="Fire">Firing</button>\n'
        + '            </div>\n'
        + '            <div class="replay-group replay-mode"></div>\n'
        + '            <div class="replay-group replay-exit">\n'
        + '                <button id="deactivateReplay" title="Back to the game">' + REPLAY_ICONS.exit + '<span>Resume</span></button>\n'
        + '            </div>\n'
        + '        </div>\n'
        + '        <div class="replay-container loading-indicator">\n'
        + '            Loading replay...\n'
        + '        </div>\n'
        + '    </div>\n'
        + '</div>';

    const ReplayUI = function ReplayUI(this: ReplayUI, replayActive?: boolean, callbacks?: ReplayUICallbacks) {
        this.replayActive = replayActive || false;
        this.element = null as unknown as JQuery; // TYPE-ODDITY: see ReplayUI.element
        if (!callbacks) {
            callbacks = {};
        }
        this.playPause = callbacks.playPause || function () { };
        this.back = callbacks.back || function () { };
        this.slower = callbacks.slower || function () { };
        this.faster = callbacks.faster || function () { };
        this.turnForward = callbacks.turnForward || function () { };
        this.turnBack = callbacks.turnBack || function () { };
        this.endReplay = callbacks.endReplay || function () { };
        this.toFiringPhase = callbacks.toFiringPhase || function () { };
        this.toMovementPhase = callbacks.toMovementPhase || function () { };
    } as unknown as ReplayUIConstructor;

    ReplayUI.prototype.activate = function (this: ReplayUI) {

        this.element = window.jQuery('#topcontainer').append(template);

        if (this.replayActive) {
            window.$("#replayUI").addClass('active').removeClass('inactive');
        } else {
            window.$("#replayUI").addClass('inactive').removeClass('active');
        }

        window.$("#replayUI #activateReplay").on("click", this.startReplay.bind(this));
        window.$("#replayUI #deactivateReplay").on("click", this.endReplay);

        window.jQuery("#replayUI #playPause").on("click", this.playPause);
        window.jQuery("#replayUI #back").on("click", this.back);
        window.jQuery("#replayUI #slower").on("click", this.slower);
        window.jQuery("#replayUI #faster").on("click", this.faster);
        window.jQuery("#replayUI #turnForward").on("click", this.turnForward);
        window.jQuery("#replayUI #turnBack").on("click", this.turnBack);
        window.jQuery("#replayUI #toMovement").on("click", this.toMovementPhase);
        window.jQuery("#replayUI #toFiring").on("click", this.toFiringPhase);

        return this;
    };

    ReplayUI.prototype.deactivate = function (this: ReplayUI) {

        window.jQuery("#replayUI", this.element).remove();

        return this;
    };

    ReplayUI.prototype.startReplay = function (this: ReplayUI) {
        window.gamedata.replay = true;
        window.webglScene.receiveGamedata(window.gamedata);
    };

    ReplayUI.prototype.startLoading = function (this: ReplayUI) {
        window.jQuery("#replayUI", this.element).addClass("loading");
    };

    ReplayUI.prototype.stopLoading = function (this: ReplayUI) {
        window.jQuery("#replayUI", this.element).removeClass("loading");
    };

    ReplayUI.prototype.setTurn = function (this: ReplayUI, turn: number) {
        window.jQuery("#replayUI .selected-replay", this.element).html('<span class="fv-turnword">Turn </span>' + turn); //the word goes on phones (replay.css)
    };

    // Pause appears in place of whichever direction is currently running: the
    // active direction button swaps its glyph to ❚❚ (and acts as the pause
    // control), while the other keeps its normal direction glyph. This is the
    // single source of truth for both transport buttons' glyph, tooltip and
    // active highlight; the strategy calls it on every play/pause/seek/done.
    //   state: "forward" (playing forward), "rewind" (playing back), "paused".
    ReplayUI.prototype.setTransportState = function (this: ReplayUI, state: ReplayTransportState) {
        let rewind = window.jQuery("#replayUI #back", this.element);
        let play = window.jQuery("#replayUI #playPause", this.element);

        let rewinding = state === "rewind";
        let forward = state === "forward";

        window.jQuery(".glyph", rewind).html(rewinding ? REPLAY_ICONS.pause : REPLAY_ICONS.rewind);
        rewind.attr("title", rewinding ? "Pause" : "Rewind");
        rewind.toggleClass("active", rewinding);

        window.jQuery(".glyph", play).html(forward ? REPLAY_ICONS.pause : REPLAY_ICONS.play);
        play.attr("title", forward ? "Pause" : "Play");
        play.toggleClass("active", forward);
    };

    // Update the rate readout to the current playback multiplier.
    // Applies to whichever direction (play/rewind) is currently active.
    ReplayUI.prototype.setSpeed = function (this: ReplayUI, multiplier: number) {
        window.jQuery("#replayUI .rate", this.element).text(multiplier + "×");
        // Subtle highlight while running off the default rate so it's clear the
        // setting is non-default.
        window.jQuery("#replayUI .speed-control", this.element).toggleClass("active", multiplier !== 1);
    };

    return ReplayUI;
}
