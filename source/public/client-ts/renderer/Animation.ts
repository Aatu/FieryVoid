// Port of client/renderer/Animation.js (published as window.animation, lower case; not to be
// confused with animationStrategy/animation/Animation.js, window.Animation). An empty constructor
// nothing constructs; ships.js reads animation.turningspeed / movementspeed from it, which are
// undefined (TYPESCRIPT_CLIENT_REFACTOR.md). Kept a plain function so it stays callable without
// `new`, as the legacy one was.
export const legacyLowercaseAnimation = function () {
    function Animation(): void {}

    return Animation;
}();
