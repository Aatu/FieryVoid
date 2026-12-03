/** Legacy patches for the ts-client-fixes "renderer" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const rendererFixes: LegacyFix[] = [
    {
        file: 'client/renderer/sprite/ShipSelectedSprite.js',
        why: 'ShipSelectedSprite: drop the unused DEW/CCEW copied from ShipEWSprite (nothing reads them)',
        find: `        this.DEW = 0;
        this.CCEW = 0;
        webglSprite.call(this, null, size, z);`,
        replace: `        webglSprite.call(this, null, size, z);`
    },
    {
        file: 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js',
        why: 'HexTargetedWeaponFireAnimation: a null x reaches the "no hex" guard (new hexagon.Offset(null, y) threw)',
        find: `        var endPosition = window.coordinateConverter.fromHexToGame(new hexagon.Offset(fire.fireOrder.x, fire.fireOrder.y));`,
        replace: `        var endPosition = fire.fireOrder.x === null ? null
            : window.coordinateConverter.fromHexToGame(new hexagon.Offset(fire.fireOrder.x, fire.fireOrder.y));`
    },
    {
        file: 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js',
        why: 'HexTargetedWeaponFireAnimation: remember the weapon\'s own mode before switching it to the fired one',
        find: `        var modeIteration = fire.fireOrder.firingMode; //change weapons data to reflect mode actually used - DK - 6 Jan 24`,
        replace: `        var modeBefore = weapon.firingMode;
        var modeIteration = fire.fireOrder.firingMode; //change weapons data to reflect mode actually used - DK - 6 Jan 24`
    },
    {
        file: 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js',
        why: 'HexTargetedWeaponFireAnimation: put the weapon back in its own mode once the shot is built (replaying the live turn left it in the fired mode)',
        find: `            duration += 1000;
        }

        return duration;`,
        replace: `            duration += 1000;
        }

        var restoreGuard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
        while (modeBefore != weapon.firingMode && restoreGuard-- > 0) weapon.changeFiringMode();

        return duration;`
    },
    {
        file: 'client/renderer/icon/EWIconContainer.js',
        why: 'EWIconContainer.onZoomEvent: line widths rescaled when zooming back in past 0.5 too (they stayed thin)',
        find: `            this.zoomScale = 1;
        }
    };`,
        replace: `            this.zoomScale = 1;
            this.ewIcons.forEach(function (icon) {
                icon.sprite.setLineWidth(getOEWLineWidth.call(this, icon.amount));
            }, this);
        }
    };`
    },
    {
        file: 'client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js',
        why: 'AllWeaponFireAgainstShipAnimation: the mine-from-landing-hex test reads the animated order\'s targetid (was the array\'s: always true)',
        find: `weapon.specialPosNoLauncher && weapon.fireOrders.targetid != -1`,
        replace: `weapon.specialPosNoLauncher && incomingFire.fireOrder.targetid != -1`
    },
    {
        file: 'client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js',
        why: 'AllWeaponFireAgainstShipAnimation.getShotTargetVariance: no re-seed per shot (the fire is seeded once), so a volley\'s shots scatter',
        find: `    function getShotTargetVariance(target, incomingFire, shotsFired) {

        Math.seedrandom(incomingFire.id);
`,
        replace: `    function getShotTargetVariance(target, incomingFire, shotsFired) {
`
    }
];
