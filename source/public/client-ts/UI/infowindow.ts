
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { FireOrder } from '../types/entries';
import type { Weapon } from '../model/shipSystem';
type Any = any;

export function createInfowindow() {
return {

    infoElement: null as Any,

    initInfo: function initInfo() {
        if (window.infowindow.infoElement != null) return;

        window.infowindow.infoElement = window.$("#infowindow");
    },

    informPhase: function informPhase(timeout: number, callback?: (() => void) | null) {
        // The phase banner reports the live game phase, not the replayed one, and
        // overlaps the ReplayUI, so suppress it entirely during replay.
        if (window.gamedata.replay) {
            return;
        }

        window.infowindow.initInfo();

        let e = window.infowindow.infoElement;

        let h = window.$("h2", e);

        if (window.gamedata.status == "FINISHED" || window.gamedata.status == "SURRENDERED") {
            h.html("TURN " + window.gamedata.turn + ", GAME OVER");
        } else {

            if (window.gamedata.gamephase == -1) {
                h.html(window.gamedata.getPhasename());
            }

            if (window.gamedata.gamephase == 5) {
                h.html("TURN " + window.gamedata.turn + ": " + window.gamedata.getPhasename());
            }

            if (window.gamedata.gamephase == 4) {
                h.html("TURN " + window.gamedata.turn + ": " + window.gamedata.getPhasename());
            }

            if (window.gamedata.gamephase == 3) {
                h.html("TURN " + window.gamedata.turn + ": " + window.gamedata.getPhasename());
            }

            if (window.gamedata.gamephase == 2) {
                h.html("TURN " + window.gamedata.turn + ": " + window.gamedata.getPhasename());// + " " + gamedata.getActiveShipName());
            }

            if (window.gamedata.gamephase == 1) {
                h.html("TURN " + window.gamedata.turn + ": " + window.gamedata.getPhasename());
            }
        }

        window.infowindow.infoElement.fadeTo(1000, 0.65);
        window.infowindow.hideInfo(timeout);
        if (callback) {
            setTimeout(callback, timeout + 1000);
        }
    },

    hideInfo: function hideInfo(timeout: number) {
        setTimeout(function () {
            window.infowindow.infoElement.fadeTo(1000, 0).hide();
        }, timeout);
    },

    informFire: function informFire(timeout: number, fire: FireOrder, firstcallback?: () => void, callback?: () => void) {
        window.infowindow.initInfo();

        let e = window.infowindow.infoElement;
        let h = window.$("h2", e);
        let target = window.gamedata.getShip(fire.targetid);
        let shooter = window.gamedata.getShip(fire.shooterid);
        let weapon = window.shipManager.systems.getSystem(shooter, fire.weaponid) as Weapon; // TYPE-ODDITY: assumes the fire order's weapon exists (null would throw)
        let header = "";

        if (fire.rolled <= fire.needed) {
            header = shooter.name + " hitting " + target.name + " with " + weapon.displayName;
        } else {
            header = shooter.name + " missing " + target.name + " with " + weapon.displayName;
        }
        h.html(header);

        window.infowindow.infoElement.fadeTo(500, 0.65);
        window.infowindow.hideInfo(timeout);

        if (firstcallback) {
            setTimeout(firstcallback, 1000);
        }

        if (callback) {
            setTimeout(callback, timeout + 1000);
        }
    }
};
}
