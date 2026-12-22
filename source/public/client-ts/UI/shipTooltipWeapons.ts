/* The WEAPON STRIP (user, 2026-12-16): the selected ship's weapons that can fire at the unit on a pinned
   card, drawn as their system icons in a column beside the card, each with its hit chance. A click on an
   icon declares that weapon's fire at the unit at once - no selecting in the ship window first - and a
   click on one already firing at it withdraws the order.

   Which weapons: the ones weaponManager.targetShip would declare against the unit if it were the only one
   selected, read through the same helpers (arc, range, line of sight, phase, fire control, hit chance) and
   selectWeapon's refusals (unloaded, offline, auto-fire only, out of ammo...). A weapon already firing at
   this unit is shown whatever the rest says, so its order can be withdrawn here. The rest of targetShip's
   rules (skin dancing, boarding attachment, linked firing, ramming) still speak when the icon is clicked:
   the click IS targetShip.

   A FLIGHT (user 2026-12-20): every live craft's guns, one icon each (a flight of six shows its gun six
   times), the same gun of every craft side by side. A RAMMING ATTACK is left out, ship or flight (user
   2026-12-20: so rare it would only clutter the strip) - unless it already rams this unit, so the order
   can be withdrawn.

   A MAGAZINE (user 2026-12-22: the Ballistic Torpedo; any weapon with shotsHeld): one icon per shot held, joined into
   one tile, and one hit chance under them all. A click acts on one shot: fires it here, withdraws it, or moves it here
   from its other target (grey) - and changes the icon that was clicked, no other (user 2026-12-23), though the game
   knows no order among the shots: each keeps its place, whichever unit's card is open. */

import type { Ship } from '../model/ship';
import type { ShipSystem, Weapon } from '../model/shipSystem';
import type { FireOrder } from '../types/entries';
import { getFighters, getSystemArray, valuesOf } from '../model/accessors';
import { getText as systemIconText, type IconSystem } from './reactJs/system/SystemIcon';

export interface StripWeapon {
    weapon: Weapon;
    /** the hit chance against the unit, in % (a ballistic may show 0 or less: it launches anyway) */
    chance: number;
    /** firing at this unit already; `elsewhere`: at another target or a hex */
    firing: boolean;
    elsewhere: boolean;
    /** a magazine's shot: its place among the `shots` held (from 0) */
    shot?: number;
    shots?: number;
}

/** The strip's icons per column (user 2026-12-16); a longer magazine is cut to columns of this many. */
export const STRIP_ROWS = 6;

function phaseAllows(weapon: Weapon): boolean {
    let phase = Number(window.gamedata.gamephase);
    if (weapon.ballistic) return phase === 1;
    if (weapon.preFires) return phase === 5;
    return phase === 3;
}

/** The weapon's standing offensive orders of this turn. */
function declared(weapon: Weapon): FireOrder[] {
    return valuesOf(weapon.fireOrders).filter(fire => !!fire && fire.turn == window.gamedata.turn && !fire.rolled
        && String(fire.type || '').toLowerCase().indexOf('intercept') === -1
        && !window.weaponManager.isMeteorDefenceOrder(fire));
}

/* A magazine's places, each with the shot declared from it. By order OBJECT: an id may be used again. */
const shotPlaces = new WeakMap<Weapon, (FireOrder | null)[]>();

/** The magazine's places as they stand: a shot stays where it was declared; one declared elsewhere (the ship window, a
    reload) takes the first free place. */
function placesOf(weapon: Weapon): (FireOrder | null)[] {
    let orders = declared(weapon);
    let shots = Math.max(weapon.shotsHeld ? weapon.shotsHeld() : 0, orders.length);
    let before = shotPlaces.get(weapon) ?? [];
    let places = Array.from({ length: shots }, (_, i) => {
        let order = before[i];
        return order && orders.includes(order) ? order : null;
    });
    for (const order of orders) if (!places.includes(order)) places[places.indexOf(null)] = order;
    shotPlaces.set(weapon, places);
    return places;
}

function orderAt(weapon: Weapon, target: Ship): 'here' | 'elsewhere' | null {
    let orders = declared(weapon);
    if (orders.some(fire => fire.targetid == target.id)) return 'here';
    return orders.length ? 'elsewhere' : null;
}

/** Whether the shooter may declare fire at the target at all (targetShip's opening refusals). */
function canShootAt(shooter: Ship, target: Ship): boolean {
    if (!shooter || !target) return false;
    if (!window.gamedata.isMyShip(shooter) || window.gamedata.isMyOrTeamOneShip(target)) return false;
    if (window.shipManager.isDestroyed(shooter)) return false;
    if (!shooter.flight && window.shipManager.isDisabled(shooter)) return false; //as targetShip: a flight is never "disabled"
    if (shooter.mine && target.mine) return false;
    if (target.Huge > 0) return false; //only an abduction may take it, and that is the drive's own flow
    if (!window.shipManager.isTargetable(target)) return false;
    if (window.weaponManager.isHidden(shooter)) return false;
    if (window.shipManager.movement.isUncontrolled(shooter)) return false;
    let phase = Number(window.gamedata.gamephase);
    return phase === 1 || phase === 3 || phase === 5;
}

/** Whether the weapon could be declared against the target now, on its own. */
function canFire(shooter: Ship, target: Ship, weapon: Weapon, losBlocked: boolean): boolean {
    if (window.shipManager.systems.isDestroyed(shooter, weapon)) return false;
    if (!window.weaponManager.isLoaded(weapon)) return false;
    if (window.shipManager.power.isOffline(shooter, weapon)) return false;
    if (weapon.stowed && weapon.stowedArcStart == null) return false;
    if (weapon.autoFireOnly || weapon.hextarget || weapon.canOnlyCalledShot) return false;
    if (weapon.ramProw && weapon.ballistic) return false;
    if (weapon.weaponClass == 'Support') return false;
    if (!phaseAllows(weapon)) return false;
    if (typeof weapon.isSpentLocked === 'function' && weapon.isSpentLocked()) return false;
    if (window.weaponManager.hasMeteorDefence(shooter, weapon)) return false;
    if (!weapon.isRammingAttack && (window.shipManager.movement.isJumpFireForbidden(shooter) || window.shipManager.isDockingRider(shooter))) return false;
    if (window.nebula && window.nebula.isActive() && window.nebula.isEmDisabled(shooter, weapon, weapon.firingMode)) return false;
    if (window.weaponManager.checkOutOfAmmo(shooter, weapon, true)) return false;
    if (losBlocked && !weapon.ignoresLoS) return false;
    //the attachment rules: an attached ship fires only boarding actions at its host; nobody fires at its own pod
    if (shooter.hasAttached && shooter.hasAttached[target.id] !== undefined) return false;
    if (shooter.attached && shooter.attached[target.id] !== undefined && !weapon.isBoardingAction) return false;
    //fire control by the target's size
    if (target.flight) {
        if (weapon.fireControl[0] === null) return false;
    } else if (target.shipSizeClass < 2) {
        if (weapon.fireControl[1] === null && !(target.mine && weapon.canShootMines)) return false;
    } else if (weapon.fireControl[2] === null) return false;
    if (!window.weaponManager.isOnWeaponArc(shooter, target, weapon)) return false;
    if (!window.weaponManager.checkIsInRange(shooter, target, weapon)) return false;
    return true;
}

function hitChance(shooter: Ship, target: Ship, weapon: Weapon): number {
    try {
        return window.weaponManager.calculateHitChange(shooter, target, weapon, -1).hitChance;
    } catch (e) {
        return NaN;
    }
}

/** The shooter's weapons for the strip, in the ship's system order (a flight: its guns' order on its craft).
    Empty when it may not fire at the target. */
export function stripWeapons(shooter: Ship, target: Ship): StripWeapon[] {
    if (!canShootAt(shooter, target)) return [];
    let blocked = window.gamedata.blockedHexes;
    let losBlocked = false;
    if (blocked && blocked.length > 0) {
        losBlocked = window.mathlib.isLoSBlocked(window.shipManager.getShipPosition(shooter), window.shipManager.getShipPosition(target), blocked);
    }
    let list: StripWeapon[] = [];
    for (const weapon of candidates(shooter)) {
        let order = orderAt(weapon, target);
        if (order !== 'here' && (weapon.isRammingAttack || !canFire(shooter, target, weapon, losBlocked))) continue;
        let chance = hitChance(shooter, target, weapon);
        if (order !== 'here' && !weapon.ballistic && !(chance >= 1)) continue; //targetShip declares nothing below 1%
        if (typeof weapon.shotsHeld === 'function') {
            placesOf(weapon).forEach((shot, i, all) => list.push({
                weapon: weapon, chance: chance, firing: !!shot && shot.targetid == target.id, elsewhere: !!shot && shot.targetid != target.id,
                shot: i, shots: all.length
            }));
            continue;
        }
        list.push({ weapon: weapon, chance: chance, firing: order === 'here', elsewhere: order === 'elsewhere' });
    }
    return list;
}

/** A ship's weapons in its system order; a flight's live craft's, the first gun of every craft, then the second... */
function candidates(shooter: Ship): Weapon[] {
    if (!shooter.flight) return getSystemArray(shooter).filter((system): system is Weapon => !!system && !!system.weapon);
    let perCraft: Weapon[][] = [];
    for (const craft of valuesOf(getFighters(shooter))) { //valuesOf: some flights keep their craft id-keyed
        if (!craft || window.shipManager.systems.isDestroyed(shooter, craft) || window.shipManager.criticals.isDisengagedFighter(craft)) continue;
        perCraft.push(valuesOf(craft.systems).filter((system): system is Weapon => !!system && !!system.weapon));
    }
    let list: Weapon[] = [];
    let most = Math.max(0, ...perCraft.map(guns => guns.length));
    for (let i = 0; i < most; i++) {
        for (const guns of perCraft) if (guns[i]) list.push(guns[i] as Weapon);
    }
    return list;
}

/** The click: withdraw the weapon's order at the target, or declare it - targetShip with this weapon
    alone selected, the player's own selection put back afterwards. */
export function toggleStripWeapon(shooter: Ship, target: Ship, weapon: Weapon): void {
    if (orderAt(weapon, target) === 'here' && !weapon.canSplitShots) {
        window.weaponManager.removeFiringOrder(shooter, weapon);
        window.webglScene.customEvent('SystemDataChanged', { ship: shooter, system: weapon });
        window.gamedata.shipStatusChanged(shooter);
        return;
    }
    let selection = window.gamedata.selectedSystems;
    let saved = selection.slice();
    selection.length = 0;
    selection.push(weapon);
    window.weaponManager.targetShip(shooter, target);
    //a split weapon with shots left stays selected (targetShip's own rule); the rest of the selection comes back
    let keep = selection.includes(weapon);
    selection.length = 0;
    for (const w of saved) if (w !== weapon) selection.push(w);
    if (keep) selection.push(weapon);
    window.webglScene.customEvent('SystemDataChanged', { ship: shooter, system: weapon });
}

/** The click on a magazine's shot: withdraw it from the target, or fire it there - taken from its other target when it
    is already fired elsewhere. The player's own selection is left as it was. */
export function toggleStripShot(shooter: Ship, target: Ship, entry: StripWeapon): void {
    let weapon = entry.weapon;
    let at = Number(entry.shot);
    let places = placesOf(weapon).slice(); //the strip may be redrawn midway: the places are settled at the end
    let shot = places[at];
    if (shot) {
        window.weaponManager.removeFiringOrderMulti(shooter, weapon, window.gamedata.getShip(shot.targetid), true);
        //the game withdraws any one of the shots at that unit: if not this one, this one takes the other's place
        let standing = declared(weapon);
        let gone = places.findIndex(order => !!order && !standing.includes(order));
        if (gone === -1) return;
        places[gone] = shot;
        places[at] = null;
    }
    if (!entry.firing) {
        window.shipManager.systems.initializeSystem(weapon); //its count of shots left, which the declaration reads
        let selected = window.gamedata.selectedSystems.includes(weapon);
        toggleStripWeapon(shooter, target, weapon);
        //targetShip keeps a magazine with shots left selected; here it stays so only if the player had selected it
        if (!selected && window.gamedata.selectedSystems.includes(weapon)) window.weaponManager.unSelectWeapon(shooter, weapon);
        places[at] = declared(weapon).find(order => !places.includes(order)) ?? null;
    }
    shotPlaces.set(weapon, places);
    if (entry.firing) window.gamedata.shipStatusChanged(shooter);
}

function iconUrl(system: ShipSystem): string {
    let path = system.iconPath ? system.iconPath : system.name + '.png';
    return window.AssetManager.getSmartImagePath('./img/systemicons/' + path);
}

function chanceText(chance: number): string {
    return isFinite(chance) ? Math.round(chance) + '%' : '';
}

/** The number the ship window's icon shows for the weapon (load/recharge, shots, called-shot mark...). */
function iconText(shooter: Ship, weapon: Weapon): string {
    try {
        let text = systemIconText(shooter, weapon as unknown as IconSystem); // a Weapon is a ShipSystem; IconSystem only adds optional hooks
        return text === undefined || text === null ? '' : String(text);
    } catch (e) {
        return '';
    }
}

/* Hovering an icon raises the same system card as the ship window's icon (and draws the weapon's arc):
   the SystemMouseOver / SystemMouseOut events SystemIcon relays (user 2026-12-17). */
function relayOver(shooter: Ship, weapon: Weapon, element: HTMLElement): void {
    window.uiEvents.relay('SystemMouseOver', {
        ship: shooter,
        system: window.shipManager.systems.initializeSystem(weapon),
        element: element,
        showInfo: true
    });
}

function relayOut(): void {
    // @ts-expect-error -- legacy relays without a payload (as SystemIcon does)
    window.uiEvents.relay('SystemMouseOut');
}

/* A right click opens the weapon's system menu - the one a click on its icon in the ship window opens, with
   the firing-mode buttons (user 2026-12-20) - by relaying the same SystemClicked. A right click again on the
   same weapon closes it, as there (PhaseStrategy.onSystemClicked). */
export function openWeaponMenu(shooter: Ship, weapon: Weapon, element: HTMLElement): void {
    window.uiEvents.relay('SystemClicked', {
        ship: shooter,
        system: window.shipManager.systems.initializeSystem(weapon),
        element: element,
        showMenu: true
    });
}

/* Each icon's weapon (and which shot of a magazine). Not looked up by id: a fighter's gun has the same id on every
   craft of its flight. */
const iconEntry = new WeakMap<Element, StripWeapon>();

/** The strip's icon now showing the weapon of `icon` - an icon of a strip since rebuilt (a menu opened from it
    follows it, PhaseStrategy.onSystemDataChanged). null: none, or `icon` is no strip icon. */
export function currentStripIcon(icon: Element): HTMLElement | null {
    let entry = iconEntry.get(icon);
    if (!entry) return null;
    for (const other of Array.from(document.querySelectorAll('.fv-shipcard__weapon'))) {
        let now = iconEntry.get(other);
        if (now && now.weapon === entry.weapon && now.shot === entry.shot) return other as HTMLElement;
    }
    return null;
}

/** Builds the strip's element (empty when there is nothing to show). */
export function renderWeaponStrip(shooter: Ship, target: Ship, onChanged: () => void): JQuery<HTMLElement> | null {
    let weapons = stripWeapons(shooter, target);
    if (!weapons.length) return null;
    let $ = window.jQuery;
    let strip = $('<div class="fv-shipcard__weapons"></div>');
    let magazine = strip; //the tile the shots of the current magazine go in
    weapons.forEach(function (entry) {
        let weapon = entry.weapon;
        //aria-label, not title: the hover card replaces the browser's tooltip
        let isShot = entry.shot !== undefined;
        let label = weapon.displayName + (isShot ? ', shot ' + (Number(entry.shot) + 1) + ' of ' + entry.shots : '') + (entry.firing ? ' - firing at this unit (click to withdraw)'
            : entry.elsewhere ? ' - firing at another target (click to fire here instead)' : ' - click to fire')
            + '; right click for its menu and firing modes';
        let button = $('<button type="button" class="fv-shipcard__weapon"></button>')
            .attr('aria-label', label)
            .toggleClass('fv-shipcard__weapon--firing', entry.firing)
            .toggleClass('fv-shipcard__weapon--elsewhere', entry.elsewhere);
        //the url twice: as the picture, and as --fv-weapon-icon for the firing state's orange silhouette (shipTooltip.css)
        let url = 'url("' + iconUrl(weapon) + '")';
        let icon = $('<span class="fv-shipcard__weaponicon"></span>').css('background-image', url);
        //absolute: a url() in a custom property resolves against the STYLESHEET that uses it (styles/), not the page
        (icon[0] as HTMLElement).style.setProperty('--fv-weapon-icon', 'url("' + new URL(iconUrl(weapon), document.baseURI).href + '")');
        //no number on a magazine's shots: the ship window's is the whole magazine's load, which the icons themselves show
        if (!isShot) icon.append($('<span class="fv-shipcard__weapontext"></span>').text(iconText(shooter, weapon)));
        button.append(icon);
        let hit = $('<span class="fv-shipcard__weaponhit"></span>').text(chanceText(entry.chance));
        if (!isShot) button.append(hit);
        button.on('mouseenter', function (this: HTMLElement) {
            relayOver(shooter, weapon, this);
        });
        button.on('mouseleave', function () {
            relayOut();
        });
        button.on('contextmenu', function (this: HTMLElement, e: JQuery.TriggeredEvent) {
            e.preventDefault();
            e.stopPropagation();
            openWeaponMenu(shooter, weapon, this);
        });
        button.on('click', function (e: JQuery.TriggeredEvent) {
            e.preventDefault();
            e.stopPropagation();
            if (isShot) toggleStripShot(shooter, target, entry);
            else toggleStripWeapon(shooter, target, weapon);
            onChanged();
            //the card was rebuilt (and may have moved): show the system card again on the icon now under the pointer
            //(:hover is not updated until the pointer moves), or close it when no icon is there
            let under = document.elementFromPoint(Number(e.clientX), Number(e.clientY));
            let again = under ? under.closest('.fv-shipcard__weapon') as HTMLElement | null : null;
            let shown = again ? iconEntry.get(again) : undefined;
            if (again && shown) relayOver(shooter, shown.weapon, again);
            else relayOut();
        });
        iconEntry.set(button[0] as HTMLElement, entry);
        if (!isShot) {
            strip.append(button);
            return;
        }
        if (Number(entry.shot) % STRIP_ROWS === 0) {
            magazine = $('<div class="fv-shipcard__magazine"></div>')
                .css('grid-row', 'span ' + Math.min(STRIP_ROWS, Number(entry.shots) - Number(entry.shot)));
            strip.append(magazine);
        }
        magazine.append(button);
        //one chance for the group: its shots at one ship are one volley with one roll, not a roll each (user 2026-12-23)
        if (Number(entry.shot) === Number(entry.shots) - 1) {
            magazine.append(hit.toggleClass('fv-shipcard__weaponhit--firing', weapons.some(other => other.weapon === weapon && other.firing)));
        }
    });
    return strip;
}
