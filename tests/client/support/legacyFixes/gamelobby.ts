/** Legacy patches for the ts-client-fixes "gamelobby" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const gamelobbyFixes: LegacyFix[] = [
    {
        file: 'client/gamelobby.js',
        why: 'gamelobby: "is this slot readied" compares lastphase to the NUMBER -2 (to the string "-2" a string lastphase compared as text)',
        find: `.lastphase >= "-2"`,
        replace: `.lastphase >= -2`,
        count: 11
    },
    {
        file: 'client/gamelobby.js',
        why: 'gamelobby buyBulk/buyShip/copyShip/editShip: with no slot selected (after Leave Slot) they return instead of throwing a TypeError',
        find: `		var selectedSlot = playerManager.getSlotById(slotid);
		if (selectedSlot.lastphase >= `,
        replace: `		var selectedSlot = playerManager.getSlotById(slotid);
		if (!selectedSlot) return false;
		if (selectedSlot.lastphase >= `,
        count: 4
    },
    {
        file: 'client/gamelobby.js',
        why: 'gamelobby onLeaveClicked: leaves only once every own slot is checked (an unready first slot navigated away even when a later one was readied)',
        find: `					return;
				} else {
					window.location = "gamelobby.php?gameid=" + gamedata.gameid + "&leave=true";
				}
			}
		} else {`,
        replace: `					return;
				}
			}
			if (mySlots.length > 0) window.location = "gamelobby.php?gameid=" + gamedata.gameid + "&leave=true";
		} else {`
    }
];
