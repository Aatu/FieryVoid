// The fade-out ShipDestroyedAnimation and ShipJumpAnimation share: the ship icon is fully visible until
// fadeoutTime, fades linearly over fadeoutDuration, then stays hidden; the icon is only touched on a change.
import type { ShipIcon } from '../../icon/ShipIcon';

export interface ShipFadeOut {
    shipIcon: ShipIcon;
    fadeoutTime: number;
    fadeoutDuration: number;
    currentOpacity: number;
}

export function updateShipFadeOut(animation: ShipFadeOut, t: number): void {
    let opacity: number;
    if (t > animation.fadeoutTime && t < animation.fadeoutTime + animation.fadeoutDuration) {
        opacity = 1 - (t - animation.fadeoutTime) / animation.fadeoutDuration;
    } else if (t < animation.fadeoutTime) {
        opacity = 1;
    } else {
        opacity = 0;
    }

    if (animation.currentOpacity !== opacity) {
        animation.currentOpacity = opacity;
        animation.shipIcon.setOpacity(opacity);
    }
}
