// Port of client/renderer/icon/EWIconContainer.js (published as window.EWIconContainer). The
// offensive-EW lines between ships (OEW, DIST, SDEW, SOEW and Hunter-Killer jamming), kept in step
// with the gamedata. ew, gamedata and shipManager are still legacy, read from window at call time;
// LineSprite is read from window too.
//
// createEWIconContainer() is the legacy IIFE, run by the game loader: it builds the six line
// colours with THREE while loading, which the lobby (no THREE) must never do.
import { legacyPrototype } from '../../legacyCompat';
import type { ThreeObject } from '../../types/three';
import type { GameData } from '../../types/gamedata';
import type { Ship } from '../../model/ship';
import type { ShipIconContainer } from './ShipIconContainer';
import type { ShipIcon } from './ShipIcon';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface EWIcon {
    type: string;
    shipId: unknown;
    targetId: unknown;
    amount: number;
    shipIcon: ShipIcon;
    targetIcon: ShipIcon;
    sprite: InstanceType<Window['LineSprite']>;
    used: boolean;
    highlighted?: boolean;
    preHighlightVisible?: boolean;
}

export function createEWIconContainer() {
    const THREE = window.THREE;
    const COLOR_OEW_FRIENDLY = new THREE.Color(160 / 255, 250 / 255, 100 / 255).convertSRGBToLinear();
    const COLOR_OEW_ENEMY = new THREE.Color(255 / 255, 40 / 255, 40 / 255).convertSRGBToLinear();
    const COLOR_OEW_DIST = new THREE.Color(255 / 255, 157 / 255, 0 / 255).convertSRGBToLinear();
    const COLOR_SDEW = new THREE.Color(109 / 255, 189 / 255, 255 / 255).convertSRGBToLinear();
    const COLOR_OEW_SOEW = new THREE.Color(1, 1, 1).convertSRGBToLinear();
    const COLOR_JAM = new THREE.Color(210 / 255, 80 / 255, 255 / 255).convertSRGBToLinear(); //Hunter-Killer Jamming

    class EWIconContainer {
        declare ewIcons: EWIcon[];
        declare scene: ThreeObject;
        declare zoomScale: number;
        declare shipIconContainer: ShipIconContainer;

        // (coordinateConverter is accepted and unused, as in the legacy constructor.)
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        constructor(coordinateConverter: unknown, scene: ThreeObject, iconContainer: ShipIconContainer) {
            this.ewIcons = [];
            this.scene = scene;
            this.zoomScale = 1;
            this.shipIconContainer = iconContainer;
        }

        consumeGamedata(gamedata: GameData): void {
            const ew = window.ew;
            this.ewIcons.forEach(function (ewIcon) {
                ewIcon.used = false;
            });

            gamedata.ships.forEach(function (this: EWIconContainer, ship: Ship) {
                gamedata.ships.forEach(function (this: EWIconContainer, target: Ship) {

                    createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target));
                    createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "DIST"), "DIST");
                    createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "SDEW"), "SDEW");
                    createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "SOEW"), "SOEW");
                    createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "JAM"), "JAM");

                }, this);
            }, this);

            this.ewIcons = this.ewIcons.filter(function (this: EWIconContainer, icon: EWIcon) {
                if (!icon.used) {
                    this.scene.remove(icon.sprite.mesh);
                    icon.sprite.destroy();
                    return false;
                }

                return true;
            }, this);
        }

        updateForShip(ship: Ship): void {
            const ew = window.ew;

            const length = this.ewIcons.length;

            this.ewIcons.forEach(function (ewIcon) {
                if (ewIcon.shipId === ship.id) {
                    ewIcon.used = false;
                }
            });

            window.gamedata.ships.forEach(function (this: EWIconContainer, target: Ship) {
                createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target));
                createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "DIST"), "DIST");
                createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "SDEW"), "SDEW");
                createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "SOEW"), "SOEW");
                createOrUpdateOEW.call(this, ship, target, ew.getOffensiveEW(ship, target, "JAM"), "JAM");
            }, this);

            this.ewIcons = this.ewIcons.filter(function (this: EWIconContainer, icon: EWIcon) {
                if (!icon.used && icon.shipId === ship.id) {
                    this.scene.remove(icon.sprite.mesh);
                    icon.sprite.destroy();
                    return false;
                }

                return true;
            }, this);

            if (this.ewIcons.length > length) {
                this.showForShip(ship);
            }
        }

        hide(): void {
            this.ewIcons.forEach(function (icon) {
                icon.sprite.hide();
            });
        }

        showForShip(ship: Ship): void {
            this.ewIcons.filter(function (icon) {
                return icon.shipId === ship.id || icon.targetId === ship.id;
            }).forEach(function (icon) {
                icon.sprite.setStartAndEnd(icon.shipIcon.getPosition(), icon.targetIcon.getPosition());
                icon.sprite.show();
            }, this);
        }

        showByShip(ship: Ship): void {
            this.ewIcons.filter(function (icon) {
                return icon.shipId === ship.id;
            }).forEach(function (icon) {
                icon.sprite.setStartAndEnd(icon.shipIcon.getPosition(), icon.targetIcon.getPosition());
                icon.sprite.show();
            }, this);
        }

        //Ship-window EW strip hover (SHIPWINDOW_REDESIGN_PLAN.md Stage 1e): emphasise the
        //line sprite between shooter and hovered target - wider line, full opacity - and
        //restore it (including its previous visibility) on mouse-out. A hidden target has
        //no sprite at all (createOrUpdateOEW skips it), so this silently no-ops and never
        //leaks a stealthed/undeployed ship's position.
        highlightForTarget(shipId: unknown, targetId: unknown, type: string | undefined, active: unknown): void {
            this.ewIcons.forEach(function (this: EWIconContainer, icon: EWIcon) {
                if (icon.shipId !== shipId || icon.targetId !== targetId) return;
                if (type && icon.type !== type) return;

                if (active) {
                    if (icon.highlighted) return;
                    icon.highlighted = true;
                    icon.preHighlightVisible = icon.sprite.mesh.visible;
                    icon.sprite.setStartAndEnd(icon.shipIcon.getPosition(), icon.targetIcon.getPosition());
                    icon.sprite.setLineWidth(Math.max(getOEWLineWidth.call(this, icon.amount) * 2, 2));
                    icon.sprite.multiplyOpacity(2);
                    icon.sprite.show();
                } else {
                    if (!icon.highlighted) return;
                    icon.highlighted = false;
                    icon.sprite.setLineWidth(getOEWLineWidth.call(this, icon.amount));
                    icon.sprite.multiplyOpacity(1);
                    if (!icon.preHighlightVisible) {
                        icon.sprite.hide();
                    }
                }
            }, this);
        }

        onEwTargetHighlight(payload: { shipId: number; targetId: number; type?: string; active: boolean }): void {
            this.highlightForTarget(payload.shipId, payload.targetId, payload.type, payload.active);
        }

        onEvent(name: string, payload: unknown): void {
            const target = (this as Any)['on' + name];
            if (target && typeof target == 'function') {
                target.call(this, payload);
            }
        }

        // ⚠️ Zooming back in past 0.5 resets zoomScale but leaves the line widths as they were
        // (see TYPESCRIPT_CLIENT_REFACTOR.md). Ported as it behaves.
        onZoomEvent(payload: { zoom: number }): void {
            const zoom = payload.zoom;
            if (zoom <= 0.5) {
                this.zoomScale = 2 * zoom;
            } else {
                this.zoomScale = 1;
            }
            // ts-client-fixes: rescaled in both branches - zooming back in past 0.5 left the lines at the zoomed-out width.
            this.ewIcons.forEach(function (this: EWIconContainer, icon: EWIcon) {
                icon.sprite.setLineWidth(getOEWLineWidth.call(this, icon.amount));
            }, this);
        }
    }

    legacyPrototype(EWIconContainer, [
        'consumeGamedata', 'updateForShip', 'hide', 'showForShip', 'showByShip', 'highlightForTarget',
        'onEwTargetHighlight', 'onEvent', 'onZoomEvent'
    ]);

    function createOrUpdateOEW(this: EWIconContainer, ship: Ship, target: Ship, amount: number, type?: string): void {
        if (amount === 0) {
            return;
        }

        if ((window.shipManager.shouldBeHidden(ship)) || (window.shipManager.shouldBeHidden(target))) return;

        const icon = getOEWIcon.call(this, ship, target, type);
        if (icon) {
            updateOEWIcon.call(this, icon, ship, target, amount);
        } else {
            this.ewIcons.push(createOEWIcon.call(this, ship, target, amount, this.scene, type));
        }
    }

    function updateOEWIcon(this: EWIconContainer, icon: EWIcon, ship: Ship, target: Ship, amount: number): void {

        const shipIcon = this.shipIconContainer.getByShip(ship);
        const targetIcon = this.shipIconContainer.getByShip(target);

        icon.sprite.setLineWidth(getOEWLineWidth.call(this, amount));
        icon.sprite.setStartAndEnd(shipIcon.getPosition(), targetIcon.getPosition());
        icon.shipIcon = shipIcon;
        icon.targetIcon = targetIcon;
        icon.amount = amount;
        icon.used = true;
    }

    function createOEWIcon(this: EWIconContainer, ship: Ship, target: Ship, amount: number, scene: ThreeObject, type?: string): EWIcon {

        type = type || "OEW";

        const shipIcon = this.shipIconContainer.getByShip(ship);
        const targetIcon = this.shipIconContainer.getByShip(target);

        const OEWIcon: EWIcon = {
            type: type,
            shipId: ship.id,
            targetId: target.id,
            amount: amount,
            shipIcon: shipIcon,
            targetIcon: targetIcon,
            sprite: new window.LineSprite(shipIcon.getPosition(), targetIcon.getPosition(), getOEWLineWidth.call(this, amount), -5, getColor(ship, type), 0.5),
            used: true
        };

        OEWIcon.sprite.hide();
        scene.add(OEWIcon.sprite.mesh);

        return OEWIcon;
    }

    function getColor(ship: Ship, type: string): ThreeObject {
        switch (type) {
            case "OEW":
                return window.gamedata.isMyOrTeamOneShip(ship) ? COLOR_OEW_FRIENDLY : COLOR_OEW_ENEMY;
            case "DIST":
                return COLOR_OEW_DIST;
            case "SDEW":
                return COLOR_SDEW;
            case "SOEW":
                return COLOR_OEW_SOEW;
            case "JAM":
                return COLOR_JAM;
        }
        return undefined;
    }

    function getOEWLineWidth(this: EWIconContainer, amount: number): number {
        return this.zoomScale * amount;
    }

    function getOEWIcon(this: EWIconContainer, ship: Ship, target: Ship, type?: string): EWIcon | undefined {
        type = type || "OEW";

        return this.ewIcons.find(function (icon) {
            return icon.type === type && icon.shipId === ship.id && icon.targetId === target.id;
        });
    }

    return EWIconContainer;
}
