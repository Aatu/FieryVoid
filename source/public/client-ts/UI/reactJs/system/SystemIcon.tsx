import * as React from "react";
import styled from "styled-components"
import theme from "../styled/theme";
import { canApplyPreBattleDamage } from "./SystemInfoButtons";
import { MENU_CHROME, SECTION_INK } from "./menuControls";
import { isMenuTarget } from "../helpers/menuTarget";
import { isCardPinned } from "./SystemCard";
import type { Ship } from "../../../model/ship";
import type { ShipSystem, Weapon } from "../../../model/shipSystem";
import type { FireOrder } from "../../../types/entries";
import { smartBackground } from '../../smartBackground';

/* The class hooks and flags this icon reads that ShipSystem does not declare, each set by some system classes only
   (optional), so any ShipSystem is assignable. */
export interface IconSystem extends ShipSystem {
    isSpentLocked?(): boolean; // GraviticAugmenter (declared on WeaponData only); typeof-tested
    clickableWhenDestroyed?: boolean;
    reopenSpecialTargeting?: (ship: Ship) => boolean;
    activeMeansOff?: boolean;
    suppressActiveBoost?: boolean;
    showDockedVisual?: boolean;
    activeEffective?: boolean;
    dockedWithOrbital?: boolean;
    hasPendingDockingOrder?: () => boolean;
    getVortexIconLoad?: () => number | string | null | undefined;
    stowedArcStart?: number | null; // a Weapon field (Kirishiac weapons), read here of any system
    canChangeShots?: boolean; // weapons with a variable shot count
    outputDisplay?: string | number | null; // set by some systems (the lobby's stripped JSON omits it)
}

interface SystemIconProps {
    ship: Ship;
    system: IconSystem;
    scs?: boolean;
    fighter?: boolean;
    destroyed?: boolean;
    mirror?: boolean;
    $destroyed?: boolean; // passed by FighterIcon but never read: the icon reads `destroyed` (refactor list)
}

/* confirm.js's dialogs this icon opens (window.confirm is replaced by that object; the DOM typings keep the browser's). */
interface HangarConfirm {
    hangarDeployDock: (ship: Ship) => void; // each typeof-tested before the call
    hangarLaunch: (ship: Ship) => void;
    lcvLaunch: (ship: Ship) => void;
}

interface HealthBarProps {
    $health: number | string;
    $docked?: boolean;
    $criticals?: boolean;
    $criticalsBenign?: boolean;
}

interface SystemStyleProps {
    $background?: string;
    $mirror?: boolean;
    $destroyed?: boolean;
    $highlight?: string | false | null; // hasBorderHighlight: a colour name, false or null
    $offline?: boolean;
    $loading?: boolean;
    $loadedAlternate?: boolean;
    $selected?: boolean;
    $firing?: unknown; // hasFiringOrder's answer: an order, "self", or falsy
    $intercepting?: boolean;
    $meteorDefence?: boolean;
    $calledShot?: boolean;
    $boosted?: boolean;
    $docked?: boolean;
    $orderPending?: boolean;
    $menuTarget?: boolean;
    $officerPick?: boolean;
}

type InsigniaState = keyof typeof INSIGNIA_COLOUR;

const HealthBar = styled.div<HealthBarProps>`
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 7px;
    border: 2px solid black;
    box-sizing: border-box;
    
    background-color: black;

    &::before {
        content: "";
        position:absolute;
        width:  ${props => props.$health}%;
        height: 100%;
        left: 0;
        bottom: 0;
        background-color: ${props => {
        if (props.$docked) return '#00ffff'; //docked Kirishiac Orbital - same cyan as docked fighters
        if (!props.$criticals) return '#427231';
        return props.$criticalsBenign ? '#00ffff' : '#ed6738'; //cyan when the only crit is HangarOperations
    }};
    }
`;

/*The number sits on the health bar, so the text box stops 6.5px above the icon's inner bottom edge (the bar is 7px tall).
  It was 5px, which put the digits' baseline only ~0.3px above the bar. That held at 100%, but at a fractional scale
  (110%/125%/150% display or browser zoom, or a ship window resized with its grip) the text and the bar round to device
  pixels separately, and on some rows the digits dropped a pixel or two under the bar's black top border (user report
  2026-11-12: a whole row of numbers clipped). Which rows suffer depends on where each row lands on the device-pixel
  grid, so anything that moves the rows changes it (window position, scale, or what sits above). 6.5px renders exactly like 6px at 100% (a 1px gap) but keeps
  the digits clear at every scale measured; 6px alone still touched the bar in a shrunk window on a 110% screen.*/
export const SystemText = styled.div`
    width:100%;
    height: calc(100% - 6.5px);
    color: white;
    font-family: tahoma; /* changed form arial*/
    font-size: 10px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    text-shadow: black 0 0 6px, black 0 0 6px;
`;

/* ✦ - "this system carries a bought enhancement" (WEAPON_ENHANCEMENTS_PLAN.md §6.2).
   pointer-events:none so it never steals the icon's click; the text-shadow keeps it legible
   over a light hull image.

   ⚠️ COSMETIC ONLY, and the plan says so out loud (§6.3): several of the enhanced STAT
   VALUES have to reach the enemy for their own hit-chance and damage previews to be right
   (shield output, armour, thruster output), so the badge hides the LABEL, not the fact.
   It is not an information-hiding mechanism - see §12 if real masking is ever wanted. */
//exported for a section's Structure health bar (ShipSection), whose block has no icon of its own to wear it
export const EnhancementStar = styled.div`
    /*11px on a 32px icon: the 7px it launched at was legible only if you already knew to
      look for it (user report 2026-08-15). Still small enough to clear the icon art and the
      [n/n] load counter, which sits along the BOTTOM edge.*/
    font-size: 11px;
    line-height: 11px;
    color: ${theme.colors.enhTitle};
    text-shadow: black 0 0 3px, black 0 0 3px, black 0 0 3px;
`;

/* The top-left marker row: the ✦ and the officer insignia side by side (OFFICERS_PLAN.md D11), so a
   system carrying both never stacks one on the other. Top-RIGHT stays the meteor badge's. */
const BadgeRow = styled.div`
    position: absolute;
    top: 0px;
    left: 1px;
    z-index: 1;
    display: flex;
    align-items: flex-start;
    gap: 1px;
    pointer-events: none;
`;

/* ⭐ The officer insignia (D11): a double chevron, one per post however many officers live there.
   GOLD while one of them serves; GREY once all are out of action; grey with a RED SLASH when killed.
   A fallen officer stays shown - it is what tells the player why a bonus stopped. The drop-shadow
   keeps it legible over light hull art, as the star's text-shadow does.
   ⚠️ Cosmetic secrecy, like the star: it is drawn only from officers.listFor, which an enemy's
   payload never feeds (plan §4.6 lists the numbers that still reach the enemy). */
const Insignia = styled.svg`
    display: block;
    width: 11px;
    height: 11px;
    overflow: visible;
    filter: drop-shadow(0 0 1px black) drop-shadow(0 0 1px black);
`;

/* The out-of-action grey is LIGHT on purpose: a disabled officer's post is usually a DESTROYED system,
   whose whole icon is blurred (System's filter) - a filter no child can escape - so a mid grey vanished
   into the darkened art. Light grey still reads as "not gold".
   MOVING (OFFICERS_PLAN.md Stage 10): the post an officer is leaving this turn and the one he is moving to,
   in the Officers blue (#90b1ee - the Officers menu's and the Buy dialog's Officers section's). */
const OFFICER_BLUE = SECTION_INK.officer.bar;
const INSIGNIA_COLOUR = { serving: theme.colors.enhTitle, disabled: '#c4c4c4', killed: '#c4c4c4', moving: OFFICER_BLUE };

//exported for the fighter card (FighterIcon), a fighter officer's post being the craft itself (Stage 4)
export const OfficerInsignia = ({ state, title }: { state: InsigniaState; title: string }) => (
    <Insignia viewBox="0 0 12 12" role="img" aria-label={title}>
        <title>{title}</title>
        <path d="M1.5 5.5 L6 2 L10.5 5.5 M1.5 10 L6 6.5 L10.5 10" fill="none"
            stroke={INSIGNIA_COLOUR[state]} strokeWidth="2" strokeLinecap="square" />
        {state === 'killed' && <path d="M1 11.5 L11 0.5" stroke="#ff4d4f" strokeWidth="1.8" strokeLinecap="round" />}
    </Insignia>
);

/* ☄ - "committed to meteor defence this turn", top RIGHT so it never sits on the enhancement star.
   The amber state colour alone would leave it to colour vision. */
export const MeteorBadge = styled.div`
    position: absolute;
    top: 0px;
    right: 1px;
    z-index: 1;
    pointer-events: none;
    font-size: 11px;
    line-height: 11px;
    color: #ffd27a;
    text-shadow: black 0 0 3px, black 0 0 3px, black 0 0 3px;
`;

/* ⚡ - an EM shield under a standing Storm Defence order (EM_STORM_PLAN.md). Same corner as the meteor badge: a shield
   never carries that one. */
export const StormBadge = styled(MeteorBadge)`
    color: #9fe3ff;
`;

/* The icon in the weapon list at the bottom of the screen. The ship windows draw WindowSystem, below. */
const System = styled.div<SystemStyleProps>`
    position: relative;
    box-sizing: border-box;
    width: 32px;
    height: 32px;
    margin: 2px;
   border: ${props => {
        if (props.$firing && props.$calledShot) {
            return '2px solid #ff3366'; // Called shot - magenta border
        } else if (props.$meteorDefence) {
            return '1px solid #d9a441'; // Committed to meteor defence for the turn - amber, not the offensive orange
        } else if (props.$firing && props.$intercepting) {
            return '1px solid #52b352'; // Interception only - green, not the offensive orange
        } else if (props.$firing) {
            return '1px solid #eb5c15';
        } else if (props.$orderPending) {
            return '2px solid #00e5ff'; //Kirishiac Orbital with a pending dock/deploy order - status changes next turn
        } else if (props.$highlight === 'Yellow') {
            return '1px solid #e1b000'; // Some systems get a different border
        } else if (props.$highlight === 'Orange') {
            return '2px solid #ff6d3c'; // Some systems get a different border            
        } else if (props.$highlight === 'Red') {
            return '2px solid #ff0000'; // Some systems get a different border            
        } else {
            return '1px solid #496791';
        }
    }};
     background-color:  ${props => {
        if (props.$selected) {
            return '#4e6c91';
        } else if (props.$meteorDefence) {
            return '#5c4318'; //dark amber - committed to meteor defence, may not fire or intercept this turn
        } else if (props.$firing && props.$intercepting) {
            return '#2f7a3a'; //green - this weapon has committed to interception only
        } else if (props.$firing) {
            return '#e06f01'; //orange
        } else if (props.$boosted) {
            return '#cca300'; //darkyellow
        } else if (props.$loading && props.$loadedAlternate) { //weapon not ready in current mode, but  alternate mode is ready
            return '#CD9E9E'; //pale red
        } else {
            //slightly translucent; state colours above stay fully opaque for readability
            return 'rgba(0, 0, 0, 0.7)';
        }
    }};
    box-shadow: ${props => {
        if (props.$selected) {
            return '0px 0px 15px #0099ff';
        } else if (props.$firing && props.$calledShot) {
            return '0px 0px 12px #ff3366'; // Called shot glow
        } else if (props.$meteorDefence) {
            return '0px 0px 12px #d9a441'; // Meteor defence glow
        } else if (props.$firing && props.$intercepting) {
            return '0px 0px 15px #52b352'; // Interception-only glow
        } else if (props.$firing) {
            return '0px 0px 15px #eb5c15'; // ts-client-fixes: was 'box-shadow: ...' inside the value (invalid CSS, no glow)
        } else if (props.$orderPending) {
            return '0px 0px 12px #00e5ff'; //pending dock/deploy order glow
        } else {
            return 'none';
        }
    }};
    /*The lobby's system menu is open on this system (helpers/menuTarget, user request 2026-10-16): an outline
      drawn just inside the edge, so no border state moves and nothing reflows, in the menu's own focus blue.*/
    ${props => props.$menuTarget ? `
        outline: 2px solid ${MENU_CHROME.focus};
        outline-offset: -2px;
        box-shadow: 0 0 8px ${MENU_CHROME.focus};
    ` : ''}
    /*A post the officer being moved may go to (OFFICERS_PLAN.md Stage 10, officers.isPickTarget): the same inset
      outline, in the Officers blue, while "Move Officer" waits for the player's click.*/
    ${props => props.$officerPick ? `
        outline: 2px solid ${OFFICER_BLUE};
        outline-offset: -2px;
        box-shadow: 0 0 8px ${OFFICER_BLUE};
    ` : ''}
    /*$mirror (rolled ship, port/starboard drawn swapped): the icon ART is flipped
      horizontally on an ::after layer so its facing matches the drawn side, while
      text, health bar and state overlays stay unflipped and readable*/
    background-image: ${props => props.$mirror ? 'none' : `url(${props.$background})`};
    background-size: cover;
    ${props => props.$mirror ? 'z-index: 0;' : ''} /*own stacking context keeps the z:-1 art layer inside this icon*/
    ${props => props.$mirror ? `
    &::after {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-image: url(${props.$background});
        background-size: cover;
        transform: scaleX(-1);
        z-index: -1;
    }
    ` : ''}
    filter: ${props => props.$destroyed ? 'blur(1px)' : 'none'};
    cursor: pointer;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
    
    ${SystemText} {
        display: ${props => props.$offline ? 'none' : 'flex'};
        /*docked Kirishiac Orbital: keep the icon text ([n/5] regeneration counter) fully
        readable above the blue fade - the ::before overlay is positioned, so the static
        text would otherwise paint underneath it*/
        ${props => props.$docked ? 'position: relative; z-index: 1;' : ''}
    }


    &::before {
        content: "";
        position:absolute;
        width: 100%;
        height: 100%;
        opacity: ${props => {
        if (props.$destroyed || props.$offline || props.$loading || props.$docked) {
            return '0.5';
        }

        return '0';
    }};

        background-color: ${props => {
        if (props.$destroyed || props.$offline) {
            return 'black';
        } else if (props.$loading) {
            return 'orange'
        } else if (props.$docked) {
            return '#1a4a6e'; //deep blue fade - docked Kirishiac Orbital
        }

        return 'transparent';
    }};

        background-image: ${props => {
        if (props.$offline) {
            return 'url(./img/offline.png)';
        }

        return 'none';
    }};
    }
`

/* ── The ship windows' icon (design of 2026-12-23) ────────────────────────────────────────────────
   No border: the BACKGROUND shows the weapon's orders and the bar at the bottom what is wrong with the system (yellow
   damage, red critical, none when healthy). LegendPanel draws these same parts, so the "Legend" tab cannot drift. */
interface WindowSystemProps extends SystemStyleProps {
    $overPicture?: boolean; // on a fighter's card: no black square over the craft's picture
}

const windowBackground = (props: WindowSystemProps) => {
    if (props.$selected) return '#4e6c91';
    if (props.$meteorDefence) return '#5c4318'; //dark amber - may not fire or intercept this turn
    if (props.$firing && props.$intercepting) return '#2f7a3a';
    if (props.$firing) return '#e06f01';
    if (props.$boosted) return '#cca300';
    return props.$overPicture ? 'transparent' : 'black';
};

const windowGlow = (props: WindowSystemProps) => {
    if (props.$officerPick) return `0 0 8px ${OFFICER_BLUE}`;
    if (props.$menuTarget) return `0 0 8px ${MENU_CHROME.focus}`;
    if (props.$selected) return '0 0 10px #0099ff';
    if (props.$firing && props.$calledShot) return '0 0 6px 2px #ff3399';
    if (props.$meteorDefence) return '0 0 10px #d9a441';
    if (props.$firing && props.$intercepting) return '0 0 10px #52b352';
    if (props.$firing) return '0 0 10px #eb5c15';
    if (props.$orderPending) return '0 0 10px 1px #00e5ff'; //an Orbital docking or deploying next turn
    if (props.$highlight === 'Yellow') return '0 0 10px 1px #e1b000';
    if (props.$highlight === 'Orange') return '0 0 10px 1px #ff6d3c';
    if (props.$highlight === 'Red') return '0 0 10px 1px #ff0000';
    return 'none';
};

const isWindowDead = (props: WindowSystemProps) => props.$destroyed && !props.$docked; //a destroyed Orbital regenerates while docked
const isWindowLoading = (props: WindowSystemProps) => props.$loading && !props.$firing && !props.$offline;

/* What lies over the picture and the background, under the number: the lightning bolt, the loading dark, the docked blue. */
const windowOverlay = (props: WindowSystemProps) => {
    if (isWindowDead(props)) return 'background: none;';
    if (props.$offline) return `background: ${props.$overPicture ? 'transparent' : 'black'} url(./img/offline.png); opacity: 0.5;`;
    if (isWindowLoading(props) && !(props.$overPicture && !props.$boosted)) return 'background: rgba(0, 0, 0, 0.72);';
    if (props.$docked) return 'background: #1a4a6e; opacity: 0.5;';
    return 'background: none;';
};

/* On a fighter's card the weapon alone goes dark while loading, not the square around it. */
const windowArtFilter = (props: WindowSystemProps) => {
    if (isWindowDead(props)) return 'grayscale(1) brightness(0.4)';
    if (isWindowLoading(props) && props.$overPicture && !props.$boosted) return 'brightness(0.28)';
    return 'none';
};

export const WindowSystem = styled.div<WindowSystemProps>`
    position: relative;
    z-index: 0; /*own stacking context: keeps the art layer (z -1) inside this icon*/
    width: 32px;
    height: 32px;
    margin: 3px 0;
    background-color: ${windowBackground};
    box-shadow: ${windowGlow};
    ${props => props.$menuTarget || props.$officerPick ? `
        outline: 2px solid ${props.$officerPick ? OFFICER_BLUE : MENU_CHROME.focus};
        outline-offset: -2px;
    ` : ''}
    cursor: pointer;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    user-select: none;

    /*the picture, on a layer of its own so that greying or flipping it (a rolled ship) leaves the badges and the number alone*/
    &::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -1;
        background: url(${props => props.$background}) center / cover no-repeat;
        filter: ${windowArtFilter};
        ${props => props.$mirror ? 'transform: scaleX(-1);' : ''}
    }

    &::before {
        content: "";
        position: absolute;
        inset: 0;
        ${windowOverlay}
    }

    ${SystemText} {
        position: relative;
        z-index: 1;
        display: ${props => isWindowDead(props) || props.$offline || (props.$firing && props.$calledShot) ? 'none' : 'flex'};
        color: ${props => isWindowLoading(props) ? '#ffb52e' : 'white'};
    }
`;

/* $criticals: red, full when the system has no damage; $docked and $criticalsBenign: cyan; else yellow, for damage. */
export const WindowHealthBar = styled.div<HealthBarProps>`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 5px;
    border-top: 1px solid black;
    background: ${props => {
        const [full, empty] = props.$docked || (props.$criticals && props.$criticalsBenign) ? ['#00ffff', '#064a4a']
            : props.$criticals ? ['#ff2d20', '#4d0b07'] : ['#ffc83d', '#4a3305'];
        return `linear-gradient(90deg, ${full} ${props.$health}%, ${empty} ${props.$health}%)`;
    }};
`;

class SystemIcon extends React.Component<SystemIconProps> {
    declare longPressTimer: ReturnType<typeof setTimeout> | null;
    declare ignoreNextClick: boolean;
    declare touchActive: boolean;
    declare touchStartX: number;
    declare touchStartY: number;


    constructor(props: SystemIconProps) {
        super(props);
        this.longPressTimer = null;
        this.ignoreNextClick = false;
        this.touchActive = false;
    }

    clickSystem(e: React.MouseEvent<HTMLDivElement>) {
        e.stopPropagation();
        e.preventDefault();

        if (this.ignoreNextClick) {
            this.ignoreNextClick = false;
            return;
        }

        let { system, ship } = this.props;
        system = window.shipManager.systems.initializeSystem(system);

        //The lobby sets waiting:true, which is what keeps it read-only. Pre-battle damage
        //(gamephase -2, own bought ship) is the one authoring action allowed there.
        const preBattleDamage = canApplyPreBattleDamage(ship, system);

        if ((window.gamedata.waiting || window.gamedata.replay) && !preBattleDamage) return;

        //OFFICERS_PLAN.md Stage 10 - "Move Officer" is waiting for the post to move him to: this click is its answer
        if (window.officers && window.officers.picking && window.officers.pickTarget(ship, system)) return;

        /* WALKERS_OF_SIGMA_PLAN.md 3.15 (Stage 17) - STOWED IS NOT DEAD, AND THIS ONE LINE IS WHY
           A DOCKED SHIP'S WHOLE WINDOW WAS INERT (user report 2026-09-12).
           shipManager.isDestroyed folds `removed` in, so every system icon of a ship sitting in a
           Traveler's Docking Bay - or of a rail-parked LCV, or a docked flight - failed this guard
           and no click did anything at all. isDestroyedByDamage is the codebase's existing name for
           the same question asked of the damage alone ("gone" vs "parked out of sight"), so a
           stowed unit is one that is removed and NOT a wreck.
           ⚠️⚠️ NOT a change to isDestroyed, which also stands in front of shouldBeHidden, the fleet
           list, the icon and every "is this unit on the board" test - widening it would put a
           docked ship back on the map (plan §3.16). It is carved out HERE and nowhere else, and a
           stowed unit is diverted straight to the info menu below rather than being let into the
           select / target / launch workflow it has no business in while it is inside a hangar. */
        const stowed = !!ship.removed && !window.shipManager.isDestroyedByDamage(ship);

        //clickableWhenDestroyed: a destroyed Kirishiac Orbital can still be recovered (docked) for regeneration, so its menu must stay reachable
        //preBattleDamage also passes: you must be able to UN-destroy what you just destroyed.
        if (!preBattleDamage && !stowed && (window.shipManager.isDestroyed(ship) || ((window.shipManager.isDestroyed as (ship: unknown, system: unknown) => boolean | undefined)(ship, system) && !system.clickableWhenDestroyed)) /*|| shipManager.isAdrift(ship)*/) return;//should work with disabled ship after all // TYPE-ODDITY: isDestroyed takes no system, so the second test repeats the first (see TYPESCRIPT_CLIENT_REFACTOR.md)!

        /* A stowed unit's icons open the INFO MENU and nothing else. That is the whole point of the
           carve-out: from Stage 17 the player manages a docked ship's own repair queue in this
           window, and from Stage 18 its power - but it is not on the board, so it must not reach
           weapon selection, called shots, a hangar launch dialog or an LCV rail below.
           Enemy/allied stowed units are simply refused: SystemTargeted on something inside a
           hangar is meaningless, and a docked enemy is masked out of the payload anyway. */
        if (stowed && !preBattleDamage) {
            if (window.gamedata.isMyShip(ship)) {
                window.uiEvents.relay('SystemClicked', { ship: ship, system: system, element: e.currentTarget, showMenu: true });
            }
            return;
        }

        //New block to allow called shots on allied ships
        if (window.gamedata.rules && window.gamedata.rules.friendlyFire === 1) {
            if (window.gamedata.isMyShip(ship)) {
                var selectedSystem = window.gamedata.selectedSystems.length > 0 ? window.gamedata.selectedSystems[0] : null;
                if (selectedSystem && selectedSystem.ship.id != ship.id && !window.weaponManager.isSelectedWeapon(system as Weapon)) { // weaponManager types it Weapon; legacy asks it of any system
                    window.uiEvents.relay('SystemTargeted', { ship: ship, system: system });
                    return;
                }
            }
        }

        //Gravitic Augmenter "spent & locked": once it has committed its order for the turn, it is
        //non-interactive outside that order's declaration phase (see GraviticAugmenter.isSpentLocked).
        //Skip the select/target workflow entirely but fall through so the read-only info popup still
        //opens. Guards the phase-3 case where the ballistic Mode 1/2 order would otherwise be treated
        //as an active firing order (offering a remove button and orange highlight).
        var spentLockedAugmenter = system.weapon
            && typeof system.isSpentLocked === 'function' && system.isSpentLocked();

        //The trailing clause is manual interception (MANUAL_INTERCEPTION_PLAN.md §4.7a): a missile
        //rack carrying Interceptor missiles is intercept-capable but BALLISTIC, so the phase-3
        //clause above refuses it and the player could never select it to hand-assign. The predicate
        //is narrow - Firing phase, own undamaged powered loaded weapon with an intercept rating in
        //some mode, nothing fired this turn, and a round in the magazine - so it can only ever ADD
        //the weapons this feature exists for.
        //WALKERS §3.18 (Stage 20): a Walker jump drive is not ballistic, so the Initial Orders clause
        //never selects it - but it declares an abduction in exactly that phase. Asked of the drive.
        var abductionSelectable = typeof system.canSelectForAbduction === 'function' && system.canSelectForAbduction(ship);

        if (!spentLockedAugmenter
            && (system.weapon && (window.gamedata.gamephase === 3 && !system.ballistic && !system.preFires) || (window.gamedata.gamephase === 1 && system.ballistic) || (window.gamedata.gamephase === 5 && system.preFires)
                || window.weaponManager.canManuallyInterceptWith(ship, system as Weapon) || abductionSelectable)) { // weaponManager types it Weapon; legacy asks it of any system
            //cannoct SELECT weapon when unit is adrift though!
            if (!window.shipManager.isAdrift(ship)) {
                if (window.gamedata.isMyShip(ship)) {
                    //Special-targeting weapons (Hypergraviton Blaster) with an existing
                    //TRANSFER fire order re-open their transfer-target window on icon click
                    //so the player can edit the list/order. reopenSpecialTargeting returns
                    //false for a plain (non-transfer) order, so those fall through to the
                    //normal select/unselect workflow.
                    if (system.hasSpecialTargeting
                        && typeof system.reopenSpecialTargeting === 'function'
                        && window.weaponManager.hasFiringOrder(ship, system)) {
                        if (system.reopenSpecialTargeting(ship)) return;
                    }
                    //A weapon that has already committed its shot is not selectable again -
                    //cancel the order first. selectAllWeapons has always applied this rule
                    //(the right-click "all similar weapons" route skips such a weapon); the
                    //single icon click never did, so the weapon joined gamedata.selectedSystems
                    //and reappeared in the tooltip's TARGETING list as though it were still
                    //available (user report 2026-08-24). Worse than cosmetic: targetShip does
                    //not screen its selection for existing orders, so the next click on a
                    //target would have declared a SECOND order for it.
                    //
                    //Three deliberate exemptions, matching selectAllWeapons plus one:
                    //  canSplitShots      - shots are declared one at a time, so an existing
                    //                       order says nothing about the remaining guns.
                    //  hasSpecialTargeting - a Hypergraviton Blaster re-click EDITS its order
                    //                       (see the reopen divert just above, and
                    //                       gravitic.js's own select-to-edit call).
                    //  a "self" order      - a selfIntercept marker is an OFFER to the
                    //                       automation, not a committed shot. It has to stay
                    //                       selectable or the manual-interception conversion
                    //                       (MANUAL_INTERCEPTION_PLAN.md §4.4) loses its input:
                    //                       declareManualIntercept trades the marker for a
                    //                       targeted order off gamedata.selectedSystems.
                    //                       hasFiringOrder returns the STRING "self" for these,
                    //                       which is truthy - test the value, not its truthiness.
                    var existingOrder = window.weaponManager.hasFiringOrder(ship, system);
                    var committed = existingOrder && existingOrder !== "self"
                        && !system.canSplitShots && !system.hasSpecialTargeting;

                    if (window.weaponManager.isSelectedWeapon(system as Weapon)) { // as above
                        //Unselect is never blocked: whatever put it in the selection, the
                        //player must be able to take it out again.
                        window.weaponManager.unSelectWeapon(ship, system as Weapon); // as above
                    } else if (!committed) {
                        window.weaponManager.selectWeapon(ship, system as Weapon); // as above
                    }
                }
            }
        }

        // Hangar Ops: clicking own hangar icon opens phase-appropriate dialog
        // (deployment → hangarDeployDock, firing → hangarLaunch). Fall through
        // to the SystemClicked menu when no dialog is applicable so the player
        // still gets the info popup for empty/queued hangars.
        if (window.gamedata.isMyShip(ship) && (system.name === 'hangar' || system.name === 'catapult' || system.name === 'fighterRail')) {
            //Stage S (S-f): the DEPLOYMENT dialog DOES apply to a ShadowHangar — the
            //player may pull integrated fighters OUT of the bay to start in space
            //(the reverse of deploy-docking; the dialog's release path handles it).
            if (window.gamedata.gamephase === -1
                && window.DeploymentDock
                && typeof window.DeploymentDock.shipHasOpenableDockDialog === 'function'
                && window.DeploymentDock.shipHasOpenableDockDialog(ship)
                && window.confirm && typeof (window.confirm as unknown as HangarConfirm).hangarDeployDock === 'function') {
                (window.confirm as unknown as HangarConfirm).hangarDeployDock(ship);
                return;
            }
            //Stage S (S-f): a ShadowHangar has NO Firing-Phase launch dialog — its
            //fighters leave only via the Fighter Bomb weapon. Skip the launch branch
            //(fall through to the info popup); ordinary hangars/catapults/rails keep it.
            if (window.gamedata.gamephase === 3
                && !system.isShadowHangar
                && !window.shipManager.movement.isRolling(ship)
                && !(window.shipManager.movement.isPivoting && window.shipManager.movement.isPivoting(ship) !== 'no')
                && window.confirm && typeof (window.confirm as unknown as HangarConfirm).hangarLaunch === 'function') {
                (window.confirm as unknown as HangarConfirm).hangarLaunch(ship);
                return;
            }
        }

        // LCV Rails: clicking an own LCV-rail icon during the Firing Phase opens
        // the LCV launch dialog when it holds a launchable LCV. (Docking is driven
        // from the LCV's own "Enter Hangar" button / the carrier's Recover button.)
        if (window.gamedata.isMyShip(ship)
            && (system.name === 'dockingCollar' || system.isLCVRail)
            && window.gamedata.gamephase === 3
            && !window.shipManager.movement.isRolling(ship)
            && !(window.shipManager.movement.isPivoting && window.shipManager.movement.isPivoting(ship) !== 'no')
            && typeof window.lcvRailLaunchable === 'function'
            && window.lcvRailLaunchable(ship, system)
            && window.confirm && typeof (window.confirm as unknown as HangarConfirm).lcvLaunch === 'function') {
            (window.confirm as unknown as HangarConfirm).lcvLaunch(ship);
            return;
        }

        if (window.gamedata.isMyShip(ship)) {
            window.uiEvents.relay('SystemClicked', { ship: ship, system: system, element: e.currentTarget, showMenu: true });
        } else {
            window.uiEvents.relay('SystemTargeted', { ship: ship, system: system });
        }
    }

    onSystemMouseOver(event: React.MouseEvent<HTMLDivElement>) {
        if (this.touchActive) return; // Ignore native mouseover if touch is active
        if (window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < 1000) return; // Ignore ghost mouseover after touch

        event.stopPropagation();
        event.preventDefault();

        //Moving between the icon's own parts (its number overlay, health bar, badges) is not a new hover. Without this,
        //entering one icon fired over/out 2-3 times, and each pair tore the system card down and built it again (2026-11-08).
        if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget as Node)) return; // a mouse event's relatedTarget is an element

        let { system, ship } = this.props;
        system = window.shipManager.systems.initializeSystem(system);

        window.uiEvents.relay('SystemMouseOver', {
            ship: ship,
            system: system,
            element: event.currentTarget,
            showInfo: true
        });

    }

    onSystemMouseOut(event: React.MouseEvent<HTMLDivElement>) {
        if (this.touchActive) return;
        if (window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < 1000) return; // Ignore ghost mouseout after touch

        event.stopPropagation();
        event.preventDefault();
        if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget as Node)) return; //still on the icon - see onSystemMouseOver
        // @ts-expect-error -- legacy relays without a payload
        window.uiEvents.relay('SystemMouseOut');
    }

    onTouchStart(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        this.touchActive = true;
        this.ignoreNextClick = false;
        window.lastTouchActiveTime = Date.now();

        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
        }

        const target = event.currentTarget;
        const touch = event.touches[0] as React.Touch; // a touchstart/touchmove carries at least one touch
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;

        this.longPressTimer = setTimeout(() => {
            this.ignoreNextClick = true; // Prevent click from firing after long press
            let { system, ship } = this.props;
            system = window.shipManager.systems.initializeSystem(system);

            // Long Press -> generic tooltip
            window.uiEvents.relay('SystemMouseOver', {
                ship: ship,
                system: system,
                element: target,
                showInfo: true
            });

            this.longPressTimer = null;
        }, 400); // 400ms hold required for info window
    }

    onTouchMove(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        if (!this.longPressTimer) return;

        const touch = event.touches[0] as React.Touch; // a touchstart/touchmove carries at least one touch
        const dx = touch.clientX - this.touchStartX;
        const dy = touch.clientY - this.touchStartY;

        // Cancel if they move more than 10 pixels
        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
    }

    onTouchCancel(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        this.touchActive = false;
        // @ts-expect-error -- legacy relays without a payload
        window.uiEvents.relay('SystemMouseOut');
    }

    onTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        if (this.longPressTimer) {
            // Timer didn't pop, meaning this was a short tap
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
            // Short tap should not show arcs, clickSystem will handle selection and showing Action Menu.
        } else if (isCardPinned()) {
            // Long press, and its system card is up: it stays, pinned and scrollable, until the next tap anywhere
            // outside it - SystemCard closes it then (user choice 2026-11-08; it used to hide on release).
            // Restart the ghost-mouse shield from the RELEASE, so a compatibility mouseout fired now cannot close it.
            window.lastTouchActiveTime = Date.now();
        } else {
            // Long press with no card up (a click menu holds the tooltip root): clear the hover on release, as before.
            // @ts-expect-error -- legacy relays without a payload
            window.uiEvents.relay('SystemMouseOut');
        }

        setTimeout(() => {
            this.touchActive = false;
        }, 300); // Clear touch active after giving click events time to fire/be ignored
    }



    onContextMenu(e: React.MouseEvent<HTMLDivElement>) {
        e.stopPropagation();
        e.preventDefault();

        if (window.matchMedia("(pointer: coarse)").matches) {
            return; // Disable Right-click select all on touch devices, as they have a dedicated Action Menu button instead!
        }

        let { system, ship } = this.props;
        system = window.shipManager.systems.initializeSystem(system);

        if (system.weapon) {
            // @ts-expect-error -- legacy leaves touchToggleOverride out
            window.weaponManager.selectAllWeapons(ship, system as Weapon); // behind system.weapon
        }
    }

    renderBar(system: IconSystem) {
        const { ship, fighter, destroyed } = this.props;
        if (fighter && !hasCriticals(system)) return null;
        /*A destroyed system shows an EMPTY bar, matching the non-interactive render below. It cannot just read
          getStructureLeft: a system destroyed by the STRUCTURE CASCADE (its block is gone, or the lobby preview said so)
          carries no damage of its own, so the bar would draw full.*/
        return <HealthBar $health={(getDestroyed(ship, system) || destroyed) ? 0 : getStructureLeft(ship, system)} $criticals={hasCriticals(system)} $criticalsBenign={hasOnlyHangarOps(system)} $docked={hasDockedHealthbar(system)} />;
    }

    /* The ship windows' bar: only when something is wrong (or the system is docked). A fighter's damage is on its card. */
    renderWindowBar(system: IconSystem) {
        const { ship, fighter, destroyed } = this.props;
        const dead = getDestroyed(ship, system) || destroyed;
        const docked = hasDockedHealthbar(system);
        if (dead && !docked) return null;

        const criticals = hasCriticals(system);
        const health = dead ? 0 : getStructureLeft(ship, system);
        if (!criticals && !docked && (fighter || !(health < 100))) return null;
        return <WindowHealthBar $health={health} $criticals={criticals} $criticalsBenign={hasOnlyHangarOps(system)} $docked={docked} />;
    }

    override render() {
        let { system, ship, scs, fighter, destroyed, mirror } = this.props;

        system = window.shipManager.systems.initializeSystem(system);

        system = window.shipManager.systems.initializeSystem(system);

        /*
        console.log('SystemIcon render:', {
            name: system.name,
            $health: getStructureLeft(ship, system),
            $offline: isOffline(ship, system),
            $destroyed: getDestroyed(ship, system)
        });
        */

        const Frame = scs ? WindowSystem : System;
        const onPicture = scs && fighter ? { $overPicture: true } : {};

        //clickableWhenDestroyed systems (Kirishiac Orbital) keep the interactive render - a
        //destroyed orbital can still be recovered (docked) for regeneration.
        //PRE-BATTLE DAMAGE keeps it too: clickSystem already lets that case through its
        //destroyed bail so you can UN-destroy what you just destroyed, but this earlier
        //return dropped onClick entirely, so the click never reached it and a system
        //destroyed in the lobby could not be taken back (user report 2026-08-08).
        if ((getDestroyed(ship, system) || destroyed)
            && !system.clickableWhenDestroyed
            && !canApplyPreBattleDamage(ship, system)) {
            return (
                <Frame $background={getBackgroundImage(system)} $destroyed $mirror={mirror} {...onPicture}>
                    {renderBadges(ship, system)}
                    {!scs && <HealthBar $health="0" />}
                </Frame>
            )
        }

        return (
            <Frame
                {...onPicture}
                $highlight={hasBorderHighlight(ship, system)} // Pass criticals here to System
                $destroyed={getDestroyed(ship, system) || destroyed}
                onClick={this.clickSystem.bind(this)}
                onMouseOver={this.onSystemMouseOver.bind(this)}
                onMouseOut={this.onSystemMouseOut.bind(this)}
                onTouchStart={this.onTouchStart.bind(this)}
                onTouchMove={this.onTouchMove.bind(this)}
                onTouchEnd={this.onTouchEnd.bind(this)}
                onTouchCancel={this.onTouchCancel.bind(this)}
                onContextMenu={this.onContextMenu.bind(this)}
                $background={getBackgroundImage(system)}
                $mirror={mirror}
                $offline={isOffline(ship, system) || isOff(system)}
                $loading={isLoading(system)}
                $loadedAlternate={isLoadedAlternate(system)} //alternate mode ready while primary is not
                $selected={isSelected(system)}
                $firing={isFiring(ship, system)}
                $intercepting={isIntercepting(ship, system)}
                $meteorDefence={isMeteorDefence(ship, system)}
                $calledShot={isCalledShot(ship, system)}
                $boosted={isBoosted(ship, system)}
                $docked={isDockedOrbital(system)}
                $orderPending={hasPendingDockOrder(system)}
                $menuTarget={isMenuTarget(ship, system)}
                $officerPick={Boolean(window.officers) && window.officers.isPickTarget(ship, system)}
            >
                {renderBadges(ship, system)}
                {isMeteorDefence(ship, system) && <MeteorBadge title="Committed to meteor defence this turn">☄</MeteorBadge>}
                {isStormDefence(system) && <StormBadge title="Storm Defence (until withdrawn): takes an EM storm strike on a side it faces">⚡</StormBadge>}
                <SystemText>{getText(ship, system)}</SystemText>
                {scs ? this.renderWindowBar(system) : this.renderBar(system)}
            </Frame>
        )
    }
}

/* ⭐ Overlay markers for one system icon, extracted so the TWO return paths above cannot
   drift: SystemIcon short-circuits for a destroyed system before the interactive render, and
   a destroyed-but-enhanced system must STILL show its star - you paid for it (§6.2).

   OWN-TEAM ONLY, decided server-side (D8): the star is driven by ship.systemEnhancements,
   which only ever reaches the owner - in the LOBBY the array is local to that player's
   browser, and in GAME the enemy's stripped payload carries none. There is deliberately no
   client-side userid comparison here, matching the isRevealedToCurrentViewer pattern.
   The officer insignia follows the same rule through officers.listFor (OFFICERS_PLAN.md D4), and
   rides this helper for the same reason the star does: a destroyed post keeps its insignia. */
const renderBadges = (ship: Ship, system: IconSystem) => {
    if (!ship || !system) return null;
    const star = Boolean(window.systemEnhancements) && window.systemEnhancements.hasAny(ship, system.id);
    const officerState = window.officers ? window.officers.postState(ship, system.id) : null;
    if (!star && !officerState) return null;
    return (
        <BadgeRow>
            {star && <EnhancementStar title="Carries a system enhancement">✦</EnhancementStar>}
            {officerState && <OfficerInsignia state={officerState} title={window.officers.describePost(ship, system.id)} />}
        </BadgeRow>
    );
};

//A "spent & locked" Gravitic Augmenter shows the spent (dimmed) look, not the active-firing orange
//border — its committed order is not being fired/edited in the current phase (see isSpentLocked).
//WALKERS §3.18 (Stage 20): a Walker drive's abduction reads orange in Initial Orders like a jump point
//declaration - hasFiringOrder cannot see it there, the drive being a legacy one (plan trap 58).
const isFiring = (ship: Ship, system: IconSystem) => (window.weaponManager.hasFiringOrder(ship, system) || isDeclaringAbduction(system))
    && !(typeof system.isSpentLocked === 'function' && system.isSpentLocked());

const isDeclaringAbduction = (system: IconSystem) => window.gamedata.gamephase === 1
    && typeof system.getAbductionOrder === 'function' && Boolean(system.getAbductionOrder());

/* A weapon whose entire contribution this turn is DEFENSIVE - one or more manual 'intercept'
   orders, or a 'selfIntercept' permission marker, and nothing aimed at anyone - reads GREEN rather
   than the offensive orange. It has committed itself either way, so it still counts as $firing;
   only the colour differs, which is the whole point: at a glance the player can see which weapons
   they have held back for interception. A weapon that mixes an offensive shot with a manual
   intercept (a split-shot mount spending one gun each way) stays orange - it IS shooting at
   someone. */
const isIntercepting = (ship: Ship, system: IconSystem) => window.weaponManager.isInterceptOnly(ship, system as Weapon); // weaponManager types it Weapon; legacy asks it of any system

/* Declared against meteors in Initial Orders (METEOR_DEFENCE_PLAN.md). NOT $firing: the weapon is
   not shooting at anything, and reading orange would tell the player it is. It is committed for the
   whole turn all the same - it cannot be selected to fire or intercept - so it gets a state of its own,
   amber with a comet badge. */
const isMeteorDefence = (ship: Ship, system: IconSystem) => Boolean(system.weapon) && window.weaponManager.hasMeteorDefence(ship, system as Weapon); // behind system.weapon

//An EM shield's Storm Defence declaration (EM_STORM_PLAN.md) - window.emStorm is game.php's alone.
const isStormDefence = (system: IconSystem) => Boolean(window.emStorm) && window.emStorm.isActive() && window.emStorm.isEMShield(system) && window.emStorm.isDeclared(system);

const isCalledShot = (ship: Ship, system: IconSystem) => {
    if (!system.weapon || !window.weaponManager.hasFiringOrder(ship, system)) return false;
    return window.weaponManager.getCalledShotInfo(ship, system) !== null;
};

//The Gravitic Augmenter reads as "spent" (dimmed) once it has committed its order for the turn and
//we're outside that order's declaration phase — see GraviticAugmenter.isSpentLocked. This is a
//display-only signal, so it must NOT go through turnsloaded (which would break firing eligibility).
const isLoading = (system: IconSystem) => system.weapon
    && (!window.weaponManager.isLoaded(system as Weapon) // behind system.weapon
        || (typeof system.isSpentLocked === 'function' && system.isSpentLocked()));

const isLoadedAlternate = (system: IconSystem) => system.weapon && window.weaponManager.isLoadedAlternate(system as Weapon); // behind system.weapon

const isOffline = (ship: Ship, system: IconSystem) => window.shipManager.power.isOffline(ship, system);

//A system whose active flag means "switched OFF" (the Kotha's dropped grav shield) looks powered down - the lightning
//bolt (user 2026-12-23) - not boosted/yellow.
const isOff = (system: IconSystem) => Boolean(system.activeMeansOff && system.active);
//suppressActiveBoost: system uses $active for state (Kirishiac Orbital docking) and must not read as power-boosted yellow
const isBoosted = (ship: Ship, system: IconSystem) => window.shipManager.power.isBoosted(ship, system) || (system.active && !system.activeMeansOff && !system.suppressActiveBoost);
//docked Kirishiac Orbital - full docked treatment (blue fade + cyan healthbar; state in EFFECT
//this turn, not the pending order). Shared by: the orbital itself, a stowed non-operational
//beam (standard orbital's Antigravity Beam), and a Heavy Orbital's attached Self Repair while
//docked (dockedWithOrbital, sent by the server each load).
const isDockedOrbital = (system: IconSystem) => Boolean((system.showDockedVisual && system.activeEffective) || (system.stowed && system.stowedArcStart == null) || system.dockedWithOrbital);
//cyan healthbar WITHOUT the fade: a docked Heavy Orbital's weapon (stowed WITH a stowed arc
//set) remains operational - the icon renders normally, only the bar marks the docked state.
const hasDockedHealthbar = (system: IconSystem) => isDockedOrbital(system) || Boolean(system.stowed);
//pending dock/deploy order (status changes next turn): cyan border + glow on the orbital icon
const hasPendingDockOrder = (system: IconSystem) => Boolean(system.showDockedVisual
    && typeof system.hasPendingDockingOrder === 'function' && system.hasPendingDockingOrder());

const getStructureLeft = (ship: Ship, system: IconSystem) => {
    if (system.name === 'ThirdspaceShield' || system.name === 'ThoughtShield') {
        if (system.baseRating) {
            return Math.min(100, ((system.currentHealth as number) / system.baseRating) * 100); // the shields always carry currentHealth
        }
    }
    return (system.maxhealth - window.damageManager.getDamage(ship, system)) / system.maxhealth * 100;
}

const getDestroyed = (ship: Ship, system: IconSystem) => window.shipManager.systems.isDestroyed(ship, system)

const getBackgroundImage = (system: IconSystem) => {
    if ((system.name == "thruster") && (!system.iconPath)) { //technical thrusters have predefined image!
        return smartBackground('./img/systemicons/thruster' + system.direction + '.png');
    } else if (system.iconPath) {
        return smartBackground(`./img/systemicons/${system.iconPath}`);
    } else {
        return smartBackground(`./img/systemicons/${system.name}.png`);
    }
}

const hasCriticals = (system: IconSystem) => window.shipManager.criticals.hasCriticalsIcon(system)

//Colour the healthbar cyan rather than orange when the only critical lighting it
//up is a benign initiative penalty: HangarOperations (-20 on a carrier CnC) or
//LCVLaunchedThisTurn (-10 on a launched LCV's CnC). Mirrors the forInfo-exclusion
//of hasCriticalsIcon above. Both are checked so an LCV that just launched shows
//cyan, not alarming orange.
const hasOnlyHangarOps = (system: IconSystem) =>
    window.shipManager.criticals.hasOnlyCritical(system, 'HangarOperations', true)
    || window.shipManager.criticals.hasOnlyCritical(system, 'LCVLaunchedThisTurn', true)

const hasBorderHighlight = (ship: Ship, system: IconSystem) => window.shipManager.systems.hasBorderHighlight(ship, system);

const isSelected = (system: IconSystem) => window.weaponManager.isSelectedWeapon(system as Weapon) // weaponManager types it Weapon; legacy asks it of any system

/* Exported for the weapon strip beside the pinned ship card (shipTooltipWeapons.ts), which shows the same number. */
export const getText = (ship: Ship, system: IconSystem) => {
    /*some systems have very specific visual output, rather than generic. The
      undefined/null guard matters in the LOBBY: game.php's inline staticShips carry
      outputDisplay for every system, but the lobby's default-stripped faction JSONs
      omit it, and `undefined != ''` is true - every generic system would return
      undefined here and render a blank icon. Loose `!= ''` on the last check is
      deliberate: systems that set a numeric 0 keep falling through to the generic
      display, exactly as before.*/
    if (system.outputDisplay !== undefined && system.outputDisplay !== null && system.outputDisplay != '') {
        return system.outputDisplay;
    } else if (system.weapon) {

        //Stowed weapon (Antigravity Beam with its Kirishiac Orbital docked): not operational -
        //shares the orbital's docked treatment (blue fade + cyan bar via $docked), so show
        //"Docked" instead of a misleading load counter. A stowed arc set (Heavy Orbital's beam)
        //keeps the weapon operational: fall through to the normal weapon display.
        if (system.stowed && system.stowedArcStart == null) {
            return "-";
        }

        //Spent & locked Gravitic Augmenter: order committed, not fireable this phase — show a spent
        //tick rather than a misleading load counter or crosshair (the icon is dimmed via isLoading).
        if (typeof system.isSpentLocked === 'function' && system.isSpentLocked()) {
            return "✓"; // ✓
        }

        /* JUMP_POINTS_PLAN.md Stage 6 - a Jump Engine holding a jump point open counts the JUMP
           POINT (turns open, out of four) instead of its own charge, which is the number that
           matters while one stands. JumpEngine.getVortexIconLoad returns null the rest of the
           time, so the engine falls through to the ordinary "charge / recharge time" display -
           16/16 at the start of a scenario, 0/16 the turn it opens one, climbing again from the
           turn after it closes.

           BEFORE the firing branch on purpose: a maintaining engine holds a mode-7 order all turn,
           and that branch has nothing to return for a weapon that cannot change shots and was not
           a called shot, so the icon came out blank.*/
        if (typeof system.getVortexIconLoad === 'function') {
            const vortexLoad = system.getVortexIconLoad();
            if (vortexLoad !== null && vortexLoad !== undefined) return vortexLoad;
        }

        const firing = window.weaponManager.hasFiringOrder(ship, system);

        if (firing && system.canChangeShots) {
            const fire = window.weaponManager.getFiringOrder(ship, system);
            return (fire as FireOrder).shots + "/" + system.shots; // firing: the order exists
        } else if (firing) {
            // Show crosshair symbol for called shots
            var calledInfo = window.weaponManager.getCalledShotInfo(ship, system);
            if (calledInfo) {
                return "\u2295"; // ⊕ crosshair symbol
            }
        } else if (!firing) {
            let load = window.weaponManager.getWeaponCurrentLoading(system as Weapon); // the weapon branch
            let loadingtime = (system as Weapon).loadingtime; // as above

            if ((system as Weapon).normalload > 0) { // as above
                loadingtime = (system as Weapon).normalload; // as above
            }

            if (load !== null && load > loadingtime) { // null (not loaded) is shown as before
                load = loadingtime;
            }

            let overloadturns = "";

            if ((system as Weapon).overloadturns > 0 && window.shipManager.power.isOverloading(ship, system)) { // the weapon branch
                overloadturns = "(" + (system as Weapon).overloadturns + ")"; // as above
            }

            if ((system as Weapon).overloadshots > 0) { // the weapon branch
                return "S" + system.overloadshots;
            } else {
                return load + overloadturns + "/" + loadingtime;
            }

        }
    } else if (system.outputType === "thrust") {
        //A hull with more than one engine: each icon shows that engine's OWN thrust (boost and criticals in, 0 when
        //offline) - the ship's remaining total on every one of them said nothing about which engine gives what.
        if (window.shipManager.systems.getSystemListByName(ship, "engine").length > 1) {
            return window.shipManager.systems.getOutput(ship, system);
        }
        return window.shipManager.movement.getRemainingEngineThrust(ship);
    } else if (system.outputType === "power") {
        let power = window.shipManager.power.getReactorPower(ship, system);
        if (window.gamedata.gamephase > 1 && power < 0) {
            return 0;
        }
        return power;
    } else {
        const output = window.shipManager.systems.getOutput(ship, system);
        /*A thruster RATED 99 is the ship files' convention for unlimited thrust: show ∞ rather than a
          number nobody could spend (user request 2026-11-21). Keyed on the rating, so a critical that
          trims it still reads ∞; a destroyed or offline one (output 0) still shows its 0. Every
          Thruster subclass shares the name "thruster" (BioThruster is its own system and is left alone).*/
        if (system.name === "thruster" && parseInt(system.output, 10) === 99 && output > 0) {
            return "∞";
        }
        return output;
    }
}
/*

const setSystemData = (ship: Ship, system: IconSystem) => {
    var parentWeapon = null;
    var parentWindow = null;

    if (system.parentId > 0) {
        parentWeapon = system;

        while (parentWeapon.parentId > 0) {
            parentWeapon = shipManager.systems.getSystem(ship, parentWeapon.parentId);
        }

        system.damage = parentWeapon.damage;

        //parentWindow = shipwindow.find(".parentsystem_" + parentWeapon.id);
    }

    shipManager.systems.initializeSystem(system);

    if (system.dualWeapon && system.weapons != null) {
        var weapon = system.weapons[system.firingMode];
        shipManager.systems.initializeSystem(weapon);
    }

    //var systemwindow = shipwindow.find(".system_" + system.id);

    if (systemwindow.length == 0 && system.parentId > -1) {
        //systemwindow = shipwindow.find(".parentsystem_" + system.parentId);
    }

    var output = shipManager.systems.getOutput(ship, system);
    var field = systemwindow.find(".efficiency.value");

    /*
    if (system.name == "structure") {
        systemwindow.find(".healthvalue ").html(system.maxhealth - damageManager.getDamage(ship, system) + "/" + system.maxhealth + " A" + shipManager.systems.getArmour(ship, system));
    }

    if (system.parentId > 0) {
        parentWindow.find(".healthbar").css("width", (system.maxhealth - damageManager.getDamage(ship, system)) / system.maxhealth * 100 + "%");
    } else {
        systemwindow.find(".healthbar").css("width", (system.maxhealth - damageManager.getDamage(ship, system)) / system.maxhealth * 100 + "%");
    }

    if (system.name == "thruster") {
        systemwindow.data("direction", system.direction);
        systemwindow.find(".icon").css("background-image", "url(./img/systemicons/thruster" + system.direction + ".png)");
    }
    */

//shipWindowManager.removeSystemClasses(systemwindow);

/*
if (shipManager.systems.isDestroyed(ship, system)) {
    if (system.parentId > 0) {
        if (shipManager.systems.getSystem(ship, system.parentId).duoWeapon) {
            // create an iconMask at the top of the DOM for the system.
            var iconmask_element = document.createElement('div');
            iconmask_element.className = "iconmask";
            parentWindow.find(".iconmask").remove();
            parentWindow.find(".icon").append(iconmask_element);
        }

        parentWindow.addClass("destroyed");
    } else {
        systemwindow.addClass("destroyed");
    }
    return;
}

if (shipManager.criticals.hasCriticals(system)) {
    if (system.parentId > 0) {
        parentWindow.addClass("critical");
    } else {
        systemwindow.addClass("critical");
    }
}

*/
/*
   if (shipManager.power.setPowerClasses(ship, system, systemwindow)) return;

   if (system.weapon) {
       var firing = weaponManager.hasFiringOrder(ship, system);

       // To avoid double overlay of loading icon mask in case of a
       // duoWeapon in a dualWeapon
       if (!weaponManager.isLoaded(system) && !(system.duoWeapon && system.parentId > 0)) {
           systemwindow.addClass("loading");
       } else {
           systemwindow.removeClass("loading");
       }

       if (weaponManager.isSelectedWeapon(system)) {
           systemwindow.addClass("selected");
       } else {
           systemwindow.removeClass("selected");
       }

       if (firing && firing != "self" && !system.duoWeapon && !systemwindow.hasClass("loading")) {
           systemwindow.addClass("firing");

           if (system.parentId > -1) {
               var parentSystem = shipManager.systems.getSystem(ship, system.parentId);

               if (parentSystem.duoWeapon) {
                   $(".system_" + system.parentId).addClass("duofiring");
               }
           }
       } else if (firing == "self") {
           systemwindow.addClass("firing");
           systemwindow.addClass("selfIntercept");
       } else {
           firing = false;
           systemwindow.removeClass("firing");
           systemwindow.removeClass("selfIntercept");
       }

       if (system.ballistic) {
           systemwindow.addClass("ballistic");
       } else {
           systemwindow.removeClass("ballistic");
       }

       //hideFiringModeSelector: the Jump Engine's seven "modes" are the vortex FACING, not
       //alternative ammunition, and they are set by the on-map facing control rather than by
       //cycling a letter here (JUMP_POINTS_PLAN.md section 3.5). Suppress the letter badge.
       if (!firing && !system.hideFiringModeSelector && (Object.keys(system.firingModes).length > 1 || system.dualWeapon)) {
           if (system.parentId >= 0) {
               var parentSystem = shipManager.systems.getSystem(ship, system.parentId);

               if (parentSystem.parentId >= 0) {
                   parentSystem = shipManager.systems.getSystem(ship, parentSystem.parentId);
                   $(".parentsystem_" + parentSystem.id).addClass("modes");
                   var modebutton = $(".mode", $(".parentsystem_" + parentSystem.id));
               } else {
                   $(".parentsystem_" + parentSystem.id).addClass("modes");
                   var modebutton = $(".mode", systemwindow);
               }

               modebutton.html("<span>" + parentSystem.firingModes[parentSystem.firingMode].substring(0, 1) + "</span>");
           } else {
               systemwindow.addClass("modes");

               var modebutton = $(".mode", systemwindow);
               modebutton.html("<span>" + system.firingModes[system.firingMode].substring(0, 1) + "</span>");
           }
       }

       if (firing && system.canChangeShots) {
           var fire = weaponManager.getFiringOrder(ship, system);

           if (fire.shots < system.shots) {
               systemwindow.addClass("canAddShots");
           } else {
               systemwindow.removeClass("canAddShots");
           }

           if (fire.shots > 1) {
               systemwindow.addClass("canReduceShots");
           } else {
               systemwindow.removeClass("canReduceShots");
           }

           field.html(fire.shots + "/" + system.shots);
       } else if (!firing) {
           if (system.duoWeapon) {
               var UI_active = systemwindow.find(".UI").hasClass("active");

               shipWindowManager.addDuoSystem(ship, system, systemwindow);

               if (UI_active) {
                   systemwindow.find(".UI").addClass("active");
               }
           } else {
               if (system.dualWeapon && system.weapons) {
                   system = system.weapons[system.firingMode];
               }

               var load = weaponManager.getWeaponCurrentLoading(system);
               var loadingtime = system.loadingtime;

               if (system.normalload > 0) {
                   loadingtime = system.normalload;
               }

               if (load > loadingtime) {
                   load = loadingtime;
               }

               var overloadturns = "";

               if (system.overloadturns > 0 && shipManager.power.isOverloading(ship, system)) {
                   overloadturns = "(" + system.overloadturns + ")";
               }

               if (system.overloadshots > 0) {
                   field.html("S" + system.overloadshots);
               } else {
                   field.html(load + overloadturns + "/" + loadingtime);
               }
           }

           
       }
   } else if (system.name == "thruster") {
       systemwindow.data("direction", system.direction);
       systemwindow.find(".icon").css("background-image", "url(./img/systemicons/thruster" + system.direction + ".png)");

       var channeled = shipManager.movement.getAmountChanneled(ship, system);
       if (channeled > output) {
           field.addClass("darkred");
       } else {
           field.removeClass("darkred");
       }

       if (channeled < 0) {
           channeled = 0;
       }

       field.html(channeled + "/" + output);
   } else if (system.name == "engine") {
       var rem = shipManager.movement.getRemainingEngineThrust(ship);

       field.html(rem + "/" + output);
   } else if (system.name == "reactor") {
       field.html(shipManager.power.getReactorPower(ship, system));
   } else if (system.output > 0) {
       field.html(output);
   }
}
*/
export default SystemIcon;
