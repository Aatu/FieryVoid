// Port of client/player.js (published as window.playerManager on game.php and gamelobby.php).
// gamedata is read from window at call time.

import type { Slot } from './types/gamedata';

export const playerManager = {

    isOccupiedSlot: function isOccupiedSlot(slot: Slot): boolean {
        if (slot.playerid) return true;

        return false;
    },

    getPlayerInSlot: function getPlayerInSlot(slot: Slot): { id: Slot['playerid']; name: Slot['playername'] } {
        return { id: slot.playerid, name: slot.playername };
    },

    isInGame: function isInGame(): boolean {
        const gamedata = window.gamedata;

        for (const slot of Object.values(gamedata.slots || {})) {
            if (slot.playerid == gamedata.thisplayer) return true;
        }

        return false;
    },

    // TYPE-ODDITY: null when no slot has that id; legacy callers use the result without a guard.
    getSlotById: function getSlotById(id: unknown): Slot {
        const gamedata = window.gamedata;
        for (const slot of Object.values(gamedata.slots || {})) {
            if (slot.slot == id) return slot;
        }

        return null as unknown as Slot;
    }
};
