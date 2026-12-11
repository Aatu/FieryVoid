// Port of client/UI/gameInfo.js (published as window.gameInfoManager on game.php and
// gamelobby.php). fleetListManager is still legacy, read from window at call time.

export const gameInfoManager = {

    prepare: function prepare(): void {
        window.fleetListManager.prepare();
    }

};
