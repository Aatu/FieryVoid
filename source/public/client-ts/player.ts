// Port of client/player.js (published as window.playerManager on game.php and gamelobby.php).
// gamedata is still legacy, read from window at call time.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Slot = any;

export const playerManager = {

    isOccupiedSlot: function isOccupiedSlot(slot: Slot): boolean {
        if (slot.playerid) return true;

        return false;
    },

    getPlayerInSlot: function getPlayerInSlot(slot: Slot): { id: unknown; name: unknown } {
        return { id: slot.playerid, name: slot.playername };
    },

    isInGame: function isInGame(): boolean {
        const gamedata = window.gamedata;

        for (const i in gamedata.slots) {
            const slot = gamedata.slots[i];
            if (slot.playerid == gamedata.thisplayer) return true;
        }

        return false;
    },

    getSlotById: function getSlotById(id: unknown): Slot | null {
        const gamedata = window.gamedata;
        for (const i in gamedata.slots) {
            const slot = gamedata.slots[i];
            if (slot.slot == id) return slot;
        }

        return null;
    }
};
