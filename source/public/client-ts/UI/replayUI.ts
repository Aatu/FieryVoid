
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

export function createReplayUI(): ReplayUIConstructor {

    let template =
        '<div id="replayUI">\n'
        + '    <div class="replay-inactive">\n'
        + '        <button id="activateReplay">Replay</button>\n'
        + '    </div>\n'
        + '    <div class="replay-active">\n'
        + '        <div class="replay-container">\n'
        + '            <button id="deactivateReplay">Resume game</button>\n'
        + '        </div>\n'
        + '        <div class="replay-container">\n'
        + '            <div class="selected-replay"></div>\n'
        + '            <button id="toMovement">Movement</button>\n'
        + '            <button id="toFiring">Firing</button>\n'
        + '        </div>\n'
        + '        <div class="replay-container replay-buttons">\n'
        + '            <button id="turnBack" title="Previous turn">❚◀</button>\n'
        + '            <button id="back" title="Rewind"><span class="glyph">◀</span></button>\n'
        + '            <span class="speed-control">\n'
        + '                <button id="slower" title="Slower">−</button>\n'
        + '                <span class="rate">1×</span>\n'
        + '                <button id="faster" title="Faster">+</button>\n'
        + '            </span>\n'
        + '            <button id="playPause" title="Play"><span class="glyph">▶</span></button>\n'
        + '            <button id="turnForward" title="Next turn">▶❚</button>\n'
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
        window.jQuery("#replayUI .selected-replay", this.element).html('Turn ' + turn);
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

        window.jQuery(".glyph", rewind).text(rewinding ? "❚❚" : "◀");
        rewind.attr("title", rewinding ? "Pause" : "Rewind");
        rewind.toggleClass("active", rewinding);

        window.jQuery(".glyph", play).text(forward ? "❚❚" : "▶");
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
