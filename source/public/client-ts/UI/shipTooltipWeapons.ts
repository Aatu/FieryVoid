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

   A FLIGHT (user 2026-12-20): one icon per kind of gun - grouped as the ship window's "all similar weapons"
   (weaponManager.selectAllWeapons: the base display name) - standing for that gun on every craft that can
   fire it. A click declares them all at the unit, or withdraws them all when any is firing at it. */

import type { Ship } from '../model/ship';
import type { ShipSystem, Weapon } from '../model/shipSystem';
import { getFighters, getSystemArray, valuesOf } from '../model/accessors';
import { getText as systemIconText, type IconSystem } from './reactJs/system/SystemIcon';

export interface StripWeapon {
    /** the icon's weapon: for a flight, the first of `weapons` */
    weapon: Weapon;
    /** what a click acts on: the weapon alone on a ship; on a flight, that gun on every craft that can fire it (or is firing at the unit) */
    weapons: Weapon[];
    /** the hit chance against the unit, in % (a ballistic may show 0 or less: it launches anyway) */
    chance: number;
    /** firing at this unit already; `elsewhere`: at another target or a hex */
    firing: boolean;
    elsewhere: boolean;
}

function phaseAllows(weapon: Weapon): boolean {
    let phase = Number(window.gamedata.gamephase);
    if (weapon.ballistic) return phase === 1;
    if (weapon.preFires) return phase === 5;
    return phase === 3;
}

function orderAt(ship: Ship, weapon: Weapon, target: Ship): 'here' | 'elsewhere' | null {
    let found: 'here' | 'elsewhere' | null = null;
    for (const fire of valuesOf(weapon.fireOrders)) {
        if (!fire || fire.turn != window.gamedata.turn || fire.rolled) continue;
        if (String(fire.type || '').toLowerCase().indexOf('intercept') !== -1) continue;
        if (window.weaponManager.isMeteorDefenceOrder(fire)) continue;
        if (fire.targetid == target.id) return 'here';
        found = 'elsewhere';
    }
    return found;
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
    //each weapon with what it may do here: null when it is not shown
    let judge = function (weapon: Weapon) {
        let order = orderAt(shooter, weapon, target);
        if (order !== 'here' && !canFire(shooter, target, weapon, losBlocked)) return null;
        let chance = hitChance(shooter, target, weapon);
        if (order !== 'here' && !weapon.ballistic && !(chance >= 1)) return null; //targetShip declares nothing below 1%
        return { chance: chance, order: order };
    };
    let list: StripWeapon[] = [];
    if (!shooter.flight) {
        for (const system of getSystemArray(shooter)) {
            if (!system || !system.weapon) continue;
            let weapon = system as Weapon;
            let seen = judge(weapon);
            if (!seen) continue;
            list.push({ weapon: weapon, weapons: [weapon], chance: seen.chance, firing: seen.order === 'here', elsewhere: seen.order === 'elsewhere' });
        }
        return list;
    }
    let groups = new Map<string, { weapons: Weapon[]; chance: number; here: boolean; free: boolean }>();
    for (const craft of valuesOf(getFighters(shooter))) { //valuesOf: some flights keep their craft id-keyed
        if (!craft || window.shipManager.systems.isDestroyed(shooter, craft) || window.shipManager.criticals.isDisengagedFighter(craft)) continue;
        for (const system of valuesOf(craft.systems)) {
            if (!system || !system.weapon) continue;
            let weapon = system as Weapon;
            let seen = judge(weapon);
            if (!seen) continue;
            let name = String(window.weaponManager.stripPairingSuffix(weapon.displayName) ?? "");
            let group = groups.get(name);
            if (!group) groups.set(name, group = { weapons: [], chance: seen.chance, here: false, free: false });
            group.weapons.push(weapon);
            if (seen.order === 'here') group.here = true;
            if (seen.order === null) group.free = true;
        }
    }
    for (const group of groups.values()) {
        //firing here when any is (a click withdraws them); elsewhere only when every one is busy at another target
        list.push({
            weapon: group.weapons[0] as Weapon, weapons: group.weapons, chance: group.chance,
            firing: group.here, elsewhere: !group.here && !group.free
        });
    }
    return list;
}

/** The click: withdraw the entry's orders at the target, or declare them - targetShip with its weapons alone
    selected, the player's own selection put back afterwards. */
export function toggleStripWeapon(shooter: Ship, target: Ship, entry: StripWeapon): void {
    let here = entry.weapons.filter(w => orderAt(shooter, w, target) === 'here' && !w.canSplitShots);
    if (here.length) {
        for (const weapon of here) {
            window.weaponManager.removeFiringOrder(shooter, weapon);
            window.webglScene.customEvent('SystemDataChanged', { ship: shooter, system: weapon });
        }
        window.gamedata.shipStatusChanged(shooter);
        return;
    }
    let selection = window.gamedata.selectedSystems;
    let saved = selection.slice();
    selection.length = 0;
    for (const weapon of entry.weapons) selection.push(weapon);
    window.weaponManager.targetShip(shooter, target);
    //a split weapon with shots left stays selected (targetShip's own rule); the rest of the selection comes back
    let kept = entry.weapons.filter(w => selection.includes(w));
    selection.length = 0;
    for (const w of saved) if (!entry.weapons.includes(w)) selection.push(w);
    for (const w of kept) selection.push(w);
    window.webglScene.customEvent('SystemDataChanged', { ship: shooter, system: entry.weapon });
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

/** Builds the strip's element (empty when there is nothing to show). */
export function renderWeaponStrip(shooter: Ship, target: Ship, onChanged: () => void): JQuery<HTMLElement> | null {
    let weapons = stripWeapons(shooter, target);
    if (!weapons.length) return null;
    let $ = window.jQuery;
    let strip = $('<div class="fv-shipcard__weapons"></div>');
    for (const entry of weapons) {
        let weapon = entry.weapon;
        //aria-label, not title: the hover card replaces the browser's tooltip
        let label = weapon.displayName + (entry.weapons.length > 1 ? ' x' + entry.weapons.length : '') + (entry.firing ? ' - firing at this unit (click to withdraw)'
            : entry.elsewhere ? ' - firing at another target (click to fire here instead)' : ' - click to fire')
            + '; right click for its menu and firing modes';
        let button = $('<button type="button" class="fv-shipcard__weapon"></button>')
            .attr('aria-label', label)
            .attr('data-weapon-id', String(weapon.id))
            .toggleClass('fv-shipcard__weapon--firing', entry.firing)
            .toggleClass('fv-shipcard__weapon--elsewhere', entry.elsewhere);
        //the url twice: as the picture, and as --fv-weapon-icon for the firing state's orange silhouette (shipTooltip.css)
        let url = 'url("' + iconUrl(weapon) + '")';
        let icon = $('<span class="fv-shipcard__weaponicon"></span>').css('background-image', url);
        //absolute: a url() in a custom property resolves against the STYLESHEET that uses it (styles/), not the page
        (icon[0] as HTMLElement).style.setProperty('--fv-weapon-icon', 'url("' + new URL(iconUrl(weapon), document.baseURI).href + '")');
        icon.append($('<span class="fv-shipcard__weapontext"></span>').text(iconText(shooter, weapon)));
        button.append(icon);
        button.append($('<span class="fv-shipcard__weaponhit"></span>').text(chanceText(entry.chance)));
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
            toggleStripWeapon(shooter, target, entry);
            onChanged();
            //the card was rebuilt (and may have moved): show the system card again on the icon now under the pointer
            //(:hover is not updated until the pointer moves), or close it when no icon is there
            let under = document.elementFromPoint(Number(e.clientX), Number(e.clientY));
            let again = under ? under.closest('.fv-shipcard__weapon') as HTMLElement | null : null;
            let id = again ? Number(again.getAttribute('data-weapon-id')) : NaN;
            let all = shooter.flight ? valuesOf(getFighters(shooter)).flatMap(craft => valuesOf(craft.systems)) : getSystemArray(shooter);
            let system = isFinite(id) ? all.find(w => w && w.id == id) : undefined;
            if (again && system) relayOver(shooter, system as Weapon, again);
            else relayOut();
        });
        strip.append(button);
    }
    return strip;
}
