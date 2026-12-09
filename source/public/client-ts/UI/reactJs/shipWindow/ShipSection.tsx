import * as React from "react";
import styled from "styled-components"
import SystemIcon, { OfficerInsignia, EnhancementStar } from "../system/SystemIcon"
import { canApplyPreBattleDamage, canApplyMineDamage } from "../system/SystemInfoButtons"
import { SECTION_INK, MENU_CHROME } from "../system/menuControls";
import { isMenuTarget } from "../helpers/menuTarget";
import { isCardPinned } from "../system/SystemCard";
import theme from "../styled/theme";
import type { Ship } from "../../../model/ship";
import type { ShipSystem } from "../../../model/shipSystem";

/*SCS-style section panel (SHIPWINDOW_REDESIGN_PLAN.md Stage 1a): dotted panel with a
  header line reading "PORT 54/60 A6" whose background fill IS the structure health bar
  (same colour semantics as the old bottom bar: green, orange when criticals). The panel
  background is translucent so the window's watermark hull art reads through the gaps.

  Grid placement (grid-area / vertical alignment / width class) is decided by ShipWindow
  and passed in via props; outside the grid (terrain / mine compact windows) those props
  are simply omitted. `displayLocation` is the location whose *visual side* this section
  is drawn on - it differs from `location` only for rolled ships (port/starboard swap)
  and only affects the icon mirroring, never the section name.*/

const SECTION_NAMES: Record<number, string> = {
    0: "Primary",
    1: "Forward",
    2: "Aft",
    3: "Port",
    4: "Starboard",
    5: "",
    31: "Port Fwd",
    32: "Port Aft",
    41: "Stbd Fwd",
    42: "Stbd Aft"
};

/* Grid placement and look, decided by ShipWindow (omitted outside the grid). */
interface ShipSectionProps {
    ship: Ship;
    systems: ShipSystem[];
    location: number;
    displayLocation?: number;
    area?: string;
    valign?: string;
    justify?: string;
    wide?: boolean;
    isTerrain?: boolean;
    minHeight?: number;
    nameOverride?: string;
    hidden?: boolean;
}

interface ContainerProps {
    $location: number;
    $area?: string;
    $valign?: string;
    $justify?: string;
    $wide?: boolean;
    $isTerrain?: boolean;
    $minHeight?: number;
    $hidden?: boolean;
}

interface HeaderProps {
    $health: number;
    $criticals: boolean;
    $damageable: boolean;
    $officerPick: boolean;
    $menuTarget: boolean;
}

const ShipSectionContainer = styled.div<ContainerProps>`
    position: relative;
    z-index: 1; /*above the watermark + ship-hover underlay*/
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    background-color: ${theme.colors.panelBgGlass};
    ${props => props.$area ? `grid-area: ${props.$area};` : ''}
    ${props => props.$valign ? `align-self: ${props.$valign};` : ''}
    ${props => props.$justify ? `justify-self: ${props.$justify};` : ''}
    width: ${props => {
        if (props.$isTerrain) return '125px';
        //fixed widths keep the icon rows at 4-wide (centre column) and 3-wide (side
        //columns) - the pick/pickOuter symmetric grouping assumes those row lengths.
        //Side columns are 128px, not the bare 120px the three 32px icons need: the extra
        //room lets the header line fit 3-figure structure text ("STARBOARD 540/600 A8")
        //without clipping. 128 is the ceiling that still holds 3-wide rows - at 130px a
        //4th 32px icon (zero horizontal margin) would fit and break the symmetric layout.
        return props.$wide ? '156px' : '128px';
    }};
    ${props => props.$minHeight ? `min-height: ${props.$minHeight}px;` : ''}
    /*Ship Art toggle (item 3, 2026-07-22): hide the whole section (header + icons) but
      keep its grid footprint so the window/watermark never resize while the art shows*/
    ${props => props.$hidden ? 'visibility: hidden;' : ''}
    margin: ${props => props.$area ? '0' : '2px'};

    -webkit-user-select: none;
    -webkit-touch-callout: none;
    user-select: none;

    border: ${props => {
        switch (props.$location) {
            case 0:
                //Primary keeps the heavier solid border for emphasis, in the shared line colour
                return `1px solid ${theme.colors.line}`;
            default:
                return `1px dotted ${theme.colors.line}`;
        }
    }};
`;

const SectionHeader = styled.div<HeaderProps>`
    position: relative;
    height: 15px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    padding: 0 4px;
    box-sizing: border-box;
    background-color: black;
    border-bottom: 1px solid ${theme.colors.healthOk};
    overflow: hidden;
    /*lobby pre-battle damage: the bar is the only way to reach a section's Structure,
      which has no icon of its own in the grid - and (OFFICERS_PLAN.md Stage 19) an Expert Targeter's menu or pick*/
    ${props => props.$damageable ? 'cursor: pointer;' : ''}
    /*A block the officer being moved may go to (officers.isPickTarget, Stage 19): SystemIcon's pick outline, in the Officers
      blue, drawn on the bar's own edge (a 15px bar has no room for it inside)*/
    ${props => props.$officerPick ? `
        cursor: pointer;
        outline: 2px solid ${SECTION_INK.officer.bar};
        outline-offset: 0;
        box-shadow: 0 0 8px ${SECTION_INK.officer.bar};
    ` : ''}
    /*The lobby's system menu is open on this block (helpers/menuTarget - SystemIcon's outline, user request 2026-10-20), in
      the menu's focus blue, on the bar's edge as the pick outline is*/
    ${props => props.$menuTarget ? `
        outline: 2px solid ${MENU_CHROME.focus};
        outline-offset: 0;
        box-shadow: 0 0 8px ${MENU_CHROME.focus};
    ` : ''}

    /*structure health fill - the header line doubles as the section's health bar*/
    &::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        bottom: 0;
        width: ${props => props.$health}%;
        background-color: ${props => props.$criticals ? theme.colors.healthCrit : theme.colors.healthOk};
    }
`;

/*The structure readout keeps the mono (SCS datasheet) font the user prefers (2026-07-22
  revert). Mono (Consolas) and the arial name centre at slightly different heights under
  the header's align-items:center, so the name read a touch high against the readout (the
  "top-aligned label vs centred value" report). Rather than force one font, the NAME gets
  a small downward nudge to sit level with the readout, which stays the visual reference
  (it already looked centred). Tweak the name's `top` if it needs a hair more/less.*/
const SectionName = styled.span`
    position: relative;
    top: 1px; /*nudge the name down to line up with the mono readout (2026-07-22)*/
    z-index: 1;
    font-size: 8px;
    line-height: 1;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    white-space: nowrap;
    color: ${theme.colors.text};
    text-shadow: black 0 0 4px, black 0 0 4px;
    /*A bar with badges after its name (Stage 19: the ✦, an officer's insignia) can run out of room - a Starboard block of 100+
      boxes in a 128px side column. The NAME gives way, with an ellipsis, so the badges and the readout stay whole. The padding
      and the negative margin cancel out: they only give the text shadow room inside the clipped box.*/
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 3px 2px;
    margin: -3px -2px;
`;

/*The name and its badges, kept together on the left so the readout stays right-aligned: the ✦ of a block carrying a system
  enhancement (Hardened Armour - user request 2026-10-20; the bar is the block's only icon) and, on a block that hosts an officer
  (OFFICERS_PLAN.md Stage 19, user ruling 2026-10-20: "in the bar, after the name"), his insignia - SystemIcon's own two, in its
  badge row's order and gap. They sit over the health fill, as the name does.*/
const SectionLabel = styled.span`
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
`;

const BadgeSlot = styled.span`
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 1px;
`;

const StructureText = styled.span<{ $destroyed: boolean }>`
    position: relative;
    z-index: 1;
    flex-shrink: 0; /*the readout never gives way - the name does (SectionName)*/
    font-family: ${theme.fonts.mono};
    font-size: 10px;
    line-height: 1;
    white-space: nowrap;
    color: ${props => props.$destroyed ? 'transparent' : theme.colors.text};
    filter: ${props => props.$destroyed ? 'blur(1px)' : 'none'};
    text-shadow: black 0 0 6px, black 0 0 6px;
`;

const IconArea = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: space-around;
    align-content: flex-start;
    flex-grow: 1;
    padding: 1px 0 2px;
`;

/*Structure arc indicator (STRUCTURE_ARCS_PLAN.md): hovering (or long-pressing) a section's
  health bar draws that section's facing wedge on the 3D icon, so a player can see at a glance
  which bearings feed damage into the bar they are looking at. The header raises its OWN
  StructureMouseOver/Out event rather than SystemMouseOver, so it never disturbs the weapon-arc
  show/hide. Both handlers (PhaseStrategy on game.php, the lobby's uiEvents handler, which has no
  map to draw on) also open the block's Structure card from it (2026-11-08).

  Touch mirrors SystemIcon: 400ms hold, 10px move cancels, plus the shared
  window.lastTouchActiveTime guard against the ghost mouse events a tap emits afterwards.*/
class ShipSection extends React.Component<ShipSectionProps> {
    declare longPressTimer: ReturnType<typeof setTimeout> | null;
    declare touchActive: boolean;
    declare ignoreNextClick: boolean;
    declare arcShown: boolean;
    declare touchStartX: number;
    declare touchStartY: number;
    declare headerElement: HTMLDivElement | null;

    constructor(props: ShipSectionProps) {
        super(props);
        this.longPressTimer = null;
        this.touchActive = false;
        this.ignoreNextClick = false; //set by a completed long-press, consumed by its ghost click
        this.arcShown = false; //so only a section that actually raised a wedge asks for the sweep
        this.onStructureMouseOver = this.onStructureMouseOver.bind(this);
        this.onStructureMouseOut = this.onStructureMouseOut.bind(this);
        this.onStructureTouchStart = this.onStructureTouchStart.bind(this);
        this.onStructureTouchMove = this.onStructureTouchMove.bind(this);
        this.onStructureTouchEnd = this.onStructureTouchEnd.bind(this);
        this.onStructureTouchCancel = this.onStructureTouchCancel.bind(this);
        this.onStructureClick = this.onStructureClick.bind(this);
    }

    /*Pre-battle damage (PREBATTLE_DAMAGE_PLAN.md §5.2): a section's Structure is deliberately
      filtered OUT of the icon grid (filterStructure) - the health bar IS its icon - so the bar
      is the only place a player can click to damage it. Relays the ordinary SystemClicked
      event with the Structure system, so the lobby's existing handler opens the same
      ApplyDamageMenu every other system uses, and destroying it runs battleDamage's mirror of
      ShipSystem::isDestroyed's cascade over the section.
      Gated on canApplyPreBattleDamage, so game.php is untouched: the bar has never been
      clickable there and nothing else listens for a SystemClicked carrying a Structure.
      OFFICERS_PLAN.md Stage 19 - the Expert Targeter lives in a block, so the bar is also his post: it answers a "Move" pick
      (lobby and game, as SystemIcon.clickSystem does), and in Initial Orders it opens his Officers menu (officers.canManage -
      Move Officer, or a Medium ship's side selector), the menu game.php opens for any other system.*/
    onStructureClick(event: React.MouseEvent<HTMLDivElement>) {
        const { ship, systems } = this.props;
        const structure = getStructure(systems);

        if (this.ignoreNextClick) {
            this.ignoreNextClick = false;
            return;
        }

        if (structure && window.officers && window.officers.picking && window.officers.pickTarget(ship, structure)) {
            event.stopPropagation();
            this.hideStructureArc();
            return;
        }

        if (structure && window.officers && !canApplyPreBattleDamage(ship, structure) && window.officers.canManage(ship, structure)) {
            event.stopPropagation();
            this.hideStructureArc();
            window.uiEvents.relay('SystemClicked', {
                ship: ship, system: structure, element: event.currentTarget, showMenu: true
            });
            return;
        }

        //A bought MINE has no per-system menu: only its structure can take damage, and a
        //bulk purchase carries one number per copy, so the bar opens the per-copy editor.
        if (canApplyMineDamage(ship)) {
            event.stopPropagation();
            this.hideStructureArc();
            window.uiEvents.relay('MineDamageClicked', {
                ship: ship, element: event.currentTarget
            });
            return;
        }

        if (!structure || !canApplyPreBattleDamage(ship, structure)) return;

        event.stopPropagation();
        this.hideStructureArc();
        window.uiEvents.relay('SystemClicked', {
            ship: ship, system: structure, element: event.currentTarget, showMenu: true
        });
    }

    override componentWillUnmount() {
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        //a section unmounting under the cursor/finger (window closed, turn refresh) never fires
        //mouse-out, so its wedge would be left stranded on the map
        this.hideStructureArc();
    }

    /*`element`: the bar, which the block's Structure card opens beside (it names an Expert Targeter posted there - Stage 19)*/
    showStructureArc() {
        const { ship, systems } = this.props;
        this.arcShown = true;
        window.uiEvents.relay('StructureMouseOver', { ship: ship, structure: getStructure(systems), element: this.headerElement });
    }

    hideStructureArc() {
        if (!this.arcShown) return;
        this.arcShown = false;
        // @ts-expect-error -- legacy relays without a payload
        window.uiEvents.relay('StructureMouseOut');
    }

    onStructureMouseOver(event: React.MouseEvent<HTMLDivElement>) {
        if (this.touchActive) return;
        if (window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < 1000) return; //ghost mouseover after a tap

        event.stopPropagation();
        //crossing the bar's own parts (name, badges, readout) is not a new hover - each pair rebuilt the Structure card
        if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget as Node)) return;
        this.showStructureArc();
    }

    onStructureMouseOut(event: React.MouseEvent<HTMLDivElement>) {
        if (this.touchActive) return;
        if (window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < 1000) return;

        event.stopPropagation();
        if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget as Node)) return; //still on the bar
        this.hideStructureArc();
    }

    onStructureTouchStart(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        this.touchActive = true;
        window.lastTouchActiveTime = Date.now();

        if (this.longPressTimer) clearTimeout(this.longPressTimer);

        const touch = event.touches[0] as React.Touch; // a touch event carries one
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;

        this.longPressTimer = setTimeout(() => {
            this.showStructureArc();
            this.longPressTimer = null;
        }, 400);
    }

    onStructureTouchMove(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        if (!this.longPressTimer) return;

        const touch = event.touches[0] as React.Touch; // a touch event carries one
        if (Math.abs(touch.clientX - this.touchStartX) > 10 || Math.abs(touch.clientY - this.touchStartY) > 10) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
    }

    onStructureTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        if (this.longPressTimer) { //short tap - the hold never completed, so no arc was shown
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        } else {
            //the hold DID complete, so this touch was "show me the arc", not "damage this
            //section" - swallow the click the browser synthesises after touchend
            this.ignoreNextClick = true;
            if (isCardPinned()) {
                //the block's Structure card came up pinned (2026-11-08): it and the wedge stay until the next tap outside
                //the card, which closes both (SystemCard relays StructureMouseOut). The card owns that close now, so the
                //bar forgets its wedge - a later hideStructureArc must not relay a stale mouse-out over another bar's card.
                //The ghost-mouse shield restarts from the release, as SystemIcon's does.
                this.arcShown = false;
                window.lastTouchActiveTime = Date.now();
            } else {
                this.hideStructureArc();
            }
        }

        setTimeout(() => {
            this.touchActive = false;
        }, 300);
    }

    onStructureTouchCancel(event: React.TouchEvent<HTMLDivElement>) {
        event.stopPropagation();
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        this.touchActive = false;
        this.hideStructureArc();
    }

    override render() {
        const { ship, systems, location, displayLocation, area, valign, justify, wide, isTerrain, minHeight, nameOverride, hidden } = this.props;

        const structure = getStructure(systems);
        /*A bought bulk mine draws ONE window for N mines, and that window is MINE 1 - the
          same convention a flight's fighter card follows. Its pre-battle damage lives per
          copy in the payload rather than on the shared blueprint system, so the bar has to
          read it from there or a damaged purchase would show a full structure bar.*/
        const mineDamage = canApplyMineDamage(ship);
        const mineLeft = mineDamage ? window.battleDamage.mineHealth(ship, 1) : 0;
        const mineMax = mineDamage ? window.battleDamage.mineMaxHealth(ship) : 0;

        const health = mineDamage ? (mineLeft / mineMax) * 100
            : (structure ? getStructureLeft(ship, structure) : 0);
        const orderLocation = displayLocation !== undefined ? displayLocation : location;
        //rolled ship: this section is drawn on the opposite side - flip the icon art
        //horizontally so weapon/thruster facings match the drawn side
        const mirrored = displayLocation !== undefined && displayLocation !== location;
        //OFFICERS_PLAN.md Stage 19: an officer posted in this block (own team only - officers.listFor, D4), as SystemIcon shows one
        const officerState = (structure && window.officers) ? window.officers.postState(ship, structure.id) : null;
        const officerPick = Boolean(structure && window.officers) && window.officers.isPickTarget(ship, structure as ShipSystem); // Boolean(structure && ...) guards
        const officerMenu = Boolean(structure && window.officers) && window.officers.canManage(ship, structure as ShipSystem); // Boolean(structure && ...) guards
        //a block's system enhancement (Hardened Armour): SystemIcon's star rule - own team only, through ship.systemEnhancements
        const star = Boolean(structure && window.systemEnhancements) && window.systemEnhancements.hasAny(ship, (structure as ShipSystem).id); // Boolean(structure && ...) guards
        /*"Starboard" is the one name that does not leave a 128px side column room for a badge (measured over every hull with
          3-digit side blocks, officersE2E/lobby19.mjs): with one it reads "Stbd", the window's own quarter-section spelling.
          Anything still too long shortens with an ellipsis (SectionName).*/
        const sectionName = nameOverride || SECTION_NAMES[location] || "";
        const shownName = ((star || officerState) && sectionName === "Starboard") ? "Stbd" : sectionName;

        return (
            <ShipSectionContainer $location={location} $area={area} $valign={valign} $justify={justify} $wide={wide} $isTerrain={isTerrain} $minHeight={minHeight} $hidden={hidden}>
                {/*sections without structure exist purely for icon placement - no header*/}
                {/*nameOverride: ships with a single side structure spread over both
                   quarter sections read plain "Port"/"Starboard" (set by ShipWindow)*/}
                {structure && <SectionHeader
                    ref={el => { this.headerElement = el; }}
                    $health={health}
                    $criticals={hasCriticals(structure)}
                    $damageable={canApplyPreBattleDamage(ship, structure) || canApplyMineDamage(ship) || officerMenu}
                    $officerPick={officerPick}
                    $menuTarget={isMenuTarget(ship, structure)}
                    onClick={this.onStructureClick}
                    onMouseOver={this.onStructureMouseOver}
                    onMouseOut={this.onStructureMouseOut}
                    onTouchStart={this.onStructureTouchStart}
                    onTouchMove={this.onStructureTouchMove}
                    onTouchEnd={this.onStructureTouchEnd}
                    onTouchCancel={this.onStructureTouchCancel}>
                    <SectionLabel>
                        <SectionName>{shownName}</SectionName>
                        {(star || officerState) && <BadgeSlot>
                            {star && <EnhancementStar title="Carries a system enhancement">✦</EnhancementStar>}
                            {officerState && <OfficerInsignia state={officerState} title={window.officers.describePost(ship, structure.id)} />}
                        </BadgeSlot>}
                    </SectionLabel>
                    <StructureText $destroyed={health === 0}>
                        {mineDamage ? mineLeft : structure.maxhealth - window.damageManager.getDamage(ship, structure)}/{mineDamage ? mineMax : structure.maxhealth} A{window.shipManager.systems.getArmour(ship, structure)}
                    </StructureText>
                </SectionHeader>}
                <IconArea>
                    {orderSystems(systems, orderLocation, wide).map(system => (<SystemIcon scs mirror={mirrored} key={`system-scs-${location}-${ship.id}-${system.id}`} system={system} ship={ship} />))}
                </IconArea>
            </ShipSectionContainer>
        )
    }
}

const getStructureLeft = (ship: Ship, system: ShipSystem) => (system.maxhealth - window.damageManager.getDamage(ship, system)) / system.maxhealth * 100;

const hasCriticals = (system: ShipSystem) => window.shipManager.criticals.hasCriticals(system)

/*name check, NOT instanceof (matches systems.js getStructureSystem): lobby fleet
  ships are jQuery.extend clones of the blueprint whose systems lose their prototype
  chain - instanceof Structure was false for them, so bought-ship sections rendered
  headerless (no health bar) and the structure leaked into the icon grid as a "0".*/
const isStructure = (system: ShipSystem) => system.name === 'structure';

const getStructure = (systems: ShipSystem[]) => systems.find(isStructure)

const filterStructure = (systems: ShipSystem[]) => systems.filter(system => !isStructure(system))

const orderSystems = (systems: ShipSystem[], location: number, wide: boolean | undefined) => {
    systems = filterStructure(systems);

    //a section rendered at centre-column width (156px) fits 4 icons per row - used for
    //big-base quarter sections so their many systems spread wide instead of stacking
    //tall. pickOuter rows are symmetric by construction, so no mirroring is needed.
    if (wide) {
        return orderSystemsFourWide(systems);
    }

    if ([4, 41, 42].includes(location)) {
        return orderSystemsThreeWide(systems);
    } else if ([3, 31, 32].includes(location)) {
        return reverseRowsOfThree(orderSystemsThreeWide(systems));
    } else if ([1, 2, 0].includes(location)) {
        return orderSystemsFourWide(systems);
    } else {
        return orderWide(systems)
    }
}

const reverseRowsOfThree = (systems: ShipSystem[]) => {
    let list: ShipSystem[] = [];

    systems.forEach((system, i) => {
        const j = i % 3;
        if (j === 0) {
            list[i + 2] = system;
        } else if (j === 1) {
            list[i] = system;
        } else {
            list[i - 2] = system;
        }
    })

    return list;
}

const orderWide = (systems: ShipSystem[]) => {
    systems = filterStructure(systems);

    let list: ShipSystem[] = [];

    if (systems.length === 3) {
        return orderSystemsThreeWide(systems);
    } else if (systems.length === 4) {
        return orderSystemsFourWide(systems);
    } else {
        return systems;
    }
}

const orderSystemsFourWide = (systems: ShipSystem[]) => {
    systems = filterStructure(systems);

    let list: ShipSystem[] = [];

    //4 equal systems
    while (true) {

        const { picked, remaining } = pickOuter(systems, 4);

        if (picked.length === 0) {
            break;
        }

        systems = remaining;

        list = list.concat(picked);
    }


    //2 systems, plus optionally 2 other systems in the middle
    while (true) {

        const { picked, remaining } = pickOuter(systems, 2);

        if (picked.length === 0) {
            break;
        }


        systems = remaining;

        const secondPick = pickOuter(systems, 2);

        if (secondPick.picked.length > 0) {
            systems = secondPick.remaining;
            list = list.concat([picked[0], secondPick.picked[0], secondPick.picked[1], picked[1]] as ShipSystem[]); // pickOuter(.., 2) picks two
        } else {
            //list = list.concat([picked[0], systems.pop(), systems.pop(), picked[1]]) //use shift so system order is not reversed
            list = (list as (ShipSystem | undefined)[]).concat([picked[0], systems.shift(), systems.shift(), picked[1]]).filter(system => system) as ShipSystem[]; // shift() may come back empty: filtered
        }
    }

    list = list.concat(systems);

    return list;
}

const orderSystemsThreeWide = (systems: ShipSystem[]) => {
    systems = filterStructure(systems);

    let list: ShipSystem[] = [];

    while (true) {

        const { picked, remaining } = pick(systems, 3);

        if (picked.length === 0) {
            break;
        }

        systems = remaining;

        list = list.concat(picked);
    }

    while (true) {

        const { picked, remaining } = pick(systems, 2);

        if (picked.length === 0) {
            break;
        }

        const { three, remainingSystems } = findFriendForTwo(picked, remaining);

        systems = remainingSystems;

        list = list.concat(three);
    }

    list = list.concat(systems);

    return list;
}

const findFriendForTwo = (two: ShipSystem[], systems: ShipSystem[]): { three: ShipSystem[]; remainingSystems: ShipSystem[] } => {

    const onePick = pick(systems, 1);

    /* singleton in the middle - does not look that good on the sides! changing to singleton on the inside
    if (onePick.picked.length === 1) {
        return {three: [two[0], onePick.picked[0], two[1]], remainingSystems: onePick.remaining}
    }

    if (systems.length > 0) {
        return {three: [two[0], systems.pop(), two[1]], remainingSystems: systems}
    }
    */
    if (onePick.picked.length === 1) {
        return { three: [onePick.picked[0], two[0], two[1]] as ShipSystem[], remainingSystems: onePick.remaining } // pick(.., 1) picked one, pick(.., 2) two
    }

    if (systems.length > 0) {
        /*return {three: [systems.pop(), two[0], two[1] ], remainingSystems: systems}*/ //use shift so system order is not reversed
        return { three: [systems.shift(), two[0], two[1]] as ShipSystem[], remainingSystems: systems } // systems is not empty here
    }

    return { three: [two[0], two[1]] as ShipSystem[], remainingSystems: systems } // pick(.., 2) picked two
}

const pick = (systems: ShipSystem[], amount = 3) => {
    const one = systems.find(system => {
        const count = systems.reduce((all, otherSystem) => {
            if (otherSystem.name === system.name) {
                return all + 1;
            }

            return all;
        }, 0)

        if (amount === 1) {
            return count === amount;
        } else {
            return count >= amount;
        }
    });

    if (!one) {
        return { picked: [], remaining: systems };
    }

    let picked: ShipSystem[] = [];
    // this gets first X...
    const remaining = systems.filter(otherSystem => {
        if (otherSystem.name === one.name && amount > 0) {
            amount--;
            picked.push(otherSystem);
            return false;
        }

        return true;
    })

    return { picked, remaining };
}


//like pick(), but instead of picking first X elements - picks outer X elements
const pickOuter = (systems: ShipSystem[], amount = 3) => {
    const one = systems.find(system => {
        const count = systems.reduce((all, otherSystem) => {
            if (otherSystem.name === system.name) {
                return all + 1;
            }

            return all;
        }, 0)

        if (amount === 1) {
            return count === amount;
        } else {
            return count >= amount;
        }
    });

    if (!one) {
        return { picked: [], remaining: systems };
    }

    let picked: ShipSystem[] = [];
    let picked2: ShipSystem[] = [];
    // this gets outer X...
    const remaining = systems.filter(otherSystem => {
        if (otherSystem.name === one.name /*&& amount > 0*/) {
            //amount--;
            picked2.push(otherSystem);
            return false;
        }

        return true;
    })

    var fromBeginning = Math.ceil(amount / 2);
    var fromEnding = Math.floor(amount / 2);
    for (var i = 0; i < picked2.length; i++) {
        if ((i < fromBeginning) || (i >= (picked2.length - fromEnding))) { //elements from beginning and end get picked
            picked.push(picked2[i] as ShipSystem); // i < picked2.length
        } else {//remaining elements (from the middle) get returned to the pool
            remaining.unshift(picked2[i] as ShipSystem); // i < picked2.length //return to the beginning - so they're picked first in next row!
        }
    }

    return { picked, remaining };
}


export default ShipSection;
