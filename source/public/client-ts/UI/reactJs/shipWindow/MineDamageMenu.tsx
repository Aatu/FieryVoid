import React, { Component } from 'react';
import styled from 'styled-components';
import theme from '../styled/theme';
import { MenuHeader, MENU_CHROME } from '../system/menuControls';
import nonPassiveWheel from '../helpers/nonPassiveWheel';
import type { Box, MenuPosition } from '../helpers/besideWindow';
import type { ShipBlueprint } from '../../../model/ship';

/* boundingBox: the icon's getBoundingClientRect (getPosition reads its height too). */
interface MineDamageMenuProps {
    ship: ShipBlueprint;
    boundingBox: Box & { height: number };
}

/* Pre-battle damage editor for a BULK MINE PURCHASE. Sibling of FighterDamageMenu, and
 * deliberately the same shape: a bulk buy is ONE lobby object carrying bulkBuy = N, minted
 * into N separate ships server-side, exactly as a flight is one sample fighter plus a
 * number. So this menu is SYNTHETIC too - it renders `bulkBuy` rows from the one blueprint
 * and each row reads and writes mne[<ordinal>].
 *
 *   ┌ Mine Damage ─────────────┐
 *   │ Mine 1  [-][ 8 ][+] / 10 │
 *   │ Mine 2  [-][10 ][+] / 10 │
 *   │  … up to bulkBuy         │
 *   │ [ Apply Mine 1 to all ]  │
 *   └──────────────────────────┘
 *
 * STRUCTURE ONLY (user decision 2026-08-08): a mine's other systems are all untargetable,
 * and a mine cannot carry a critical effect worth taking into the next battle - so there
 * is no per-system menu and no Critical Effects section here, only the one number the
 * unit actually has. Like a fighter it is DAMAGED, NEVER DESTROYED: health floors at 1,
 * and a mine you lost is expressed by buying one fewer.
 */

const Tooltip = styled.div<{ $position: MenuPosition }>`
    position: absolute;
    z-index: 20000;
    ${props => Object.keys(props.$position).reduce((style, key) => {
        return style + "\n" + key + ':' + props.$position[key as keyof MenuPosition] + 'px;';
    }, '')}
    /*the lobby mounts #systemInfoReact inside a pointer-events: none overlay*/
    pointer-events: auto;
    max-height: 70vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    min-width: 210px;
    box-sizing: border-box;
    /*Fill and frame shared with the ship and fighter editors - see ../system/menuControls.
      No element opacity beside the fill's alpha: the two compound, and it faded the text.*/
    background: ${MENU_CHROME.bg};
    border: 1px solid ${MENU_CHROME.line};
    border-radius: ${MENU_CHROME.radius};
    box-shadow: ${MENU_CHROME.shadow};
`;

/* Header is MenuHeader from ../system/menuControls now, $sticky because this body scrolls.

   ⚠️ Every colour below is MENU_CHROME, not a literal (2026-08-16). This menu shares its
   frame and fill with ApplyDamageMenu, so when that chassis was drained to near-neutral these
   local copies of the old blue would have left the window a deep-hull frame wrapped around
   blue innards. If the chassis moves again it moves here for free. */

const Caption = styled.div`
    text-align: center;
    font-size: 10px;
    padding: 2px 4px;
    color: ${MENU_CHROME.dim};
    user-select: none;
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px 3px 10px;
    font-size: 11px;
    color: ${MENU_CHROME.text};

    /*the lobby panel-head blue, faint*/
    &:hover {
        background-color: rgba(73, 103, 145, 0.22);
    }
`;

const RowLabel = styled.div`
    flex: 1;
    min-width: 0;
    user-select: none;
`;

const MaxText = styled.span`
    flex: 0 0 auto;
    color: ${MENU_CHROME.dim};
    font-size: 10px;
    user-select: none;
`;

const ActionButton = styled.div<{ disabled?: boolean }>`
    width: 24px;
    height: 20px;
    flex: 0 0 24px;
    box-sizing: border-box;
    background: ${MENU_CHROME.btnBg};
    border: 1px solid ${MENU_CHROME.line};
    border-radius: 2px;
    color: ${MENU_CHROME.btnText};
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 12px;
    line-height: 1;
    opacity: 0.9;
    user-select: none;

    &:hover {
        background: ${MENU_CHROME.line};
        color: #ffffff;
        opacity: 1;
    }

    ${props => props.disabled && `
        opacity: 0.3;
        cursor: not-allowed;
        &:hover { background: ${MENU_CHROME.btnBg}; color: ${MENU_CHROME.btnText}; }
    `}
`;

const ValueInput = styled.input`
    flex: 0 0 40px;
    width: 40px;
    height: 20px;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    text-align: center;
    font-family: ${theme.fonts.mono};
    font-size: 12px;
    color: #ffffff;
    background-color: ${MENU_CHROME.well};
    border: 1px solid ${MENU_CHROME.line};
    border-radius: 2px;
    outline: none;

    &:focus { border-color: ${MENU_CHROME.focus}; }
`;

/* The lobby's button: Orbitron caps, 2px corners (.lb-btn). */
const PropagateButton = styled.div`
    margin: 5px 8px 8px 10px;
    min-height: 24px;
    padding: 3px 8px;
    box-sizing: border-box;
    background: ${MENU_CHROME.btnBg};
    border: 1px solid ${MENU_CHROME.line};
    border-radius: 2px;
    color: ${MENU_CHROME.btnText};
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    text-align: center;
    font-family: ${theme.fonts.display};
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.7px;
    text-transform: uppercase;
    user-select: none;

    &:hover { background: ${MENU_CHROME.line}; color: #ffffff; }
`;

const getPosition = (boundingBox: Box & { height: number }) => {
    const position: MenuPosition = {};

    if (boundingBox.top > window.innerHeight / 2) {
        position.bottom = window.innerHeight - boundingBox.top;
    } else {
        position.top = boundingBox.top + boundingBox.height;
    }

    if (boundingBox.left > window.innerWidth / 2) {
        position.right = window.innerWidth - boundingBox.right;
    } else {
        position.left = boundingBox.left;
    }

    return position;
};

class MineDamageMenu extends Component<MineDamageMenuProps> {
    declare wheelRefs: Record<number, (el: HTMLElement | null) => void>;

    constructor(props: MineDamageMenuProps) {
        super(props);
        //One ref callback per ordinal, cached: rebuilding them in render() would detach and
        //reattach the native listener on every keystroke. See helpers/nonPassiveWheel.
        this.wheelRefs = {};
    }

    wheelRef(ordinal: number) {
        if (!this.wheelRefs[ordinal]) {
            this.wheelRefs[ordinal] =
                nonPassiveWheel(e => this.step(ordinal, e.deltaY < 0 ? 1 : -1));
        }
        return this.wheelRefs[ordinal];
    }

    maxHealth() {
        return window.battleDamage.mineMaxHealth(this.props.ship);
    }

    setRemaining(ordinal: number, value: number) {
        const { ship } = this.props;
        const max = this.maxHealth();

        let remaining = Math.trunc(value); //a number already: parseInt would read a long typed value's exponent form (1e+22 -> 1)
        if (isNaN(remaining)) remaining = max;
        //Floors at 1: a mine reduced to nothing is one you did not buy.
        remaining = Math.max(1, Math.min(max, remaining));

        window.battleDamage.setMine(ship, ordinal, { d: max - remaining });
        this.refresh();
    }

    step(ordinal: number, direction: number) {
        this.setRemaining(ordinal, window.battleDamage.mineHealth(this.props.ship, ordinal) + direction);
    }

    onInput(ordinal: number, e: React.ChangeEvent<HTMLInputElement>) {
        const digits = String(e.target.value).replace(/[^0-9]/g, '');
        this.setRemaining(ordinal, digits === '' ? 0 : parseInt(digits, 10));
    }

    propagate() {
        const { ship } = this.props;
        const count = window.battleDamage.mineCount(ship);
        const source = window.battleDamage.getEntry(ship, window.battleDamage.KIND_MINE, 1);

        for (let ordinal = 2; ordinal <= count; ordinal++) {
            window.battleDamage.setWholeEntry(ship, window.battleDamage.KIND_MINE, ordinal, source);
        }
        this.refresh();
    }

    refresh() {
        const { ship } = this.props;
        window.battleDamage.applyToShip(ship);
        if (window.shipWindowManagerReact) window.shipWindowManagerReact.update();
        //Keep the fleet-list row (badge, cost, enhancement lines) in step as we edit.
        if (window.gamedata && typeof window.gamedata.refreshFleetRow === 'function') {
            window.gamedata.refreshFleetRow(ship);
        }
        this.forceUpdate();
    }

    override render() {
        const { ship, boundingBox } = this.props;
        const count = window.battleDamage.mineCount(ship);
        const max = this.maxHealth();

        //A mine whose structure is 1 (most proximity mines) has nothing to dial: any
        //damage at all would destroy it, and a destroyed mine is one you did not buy.
        if (!count || max < 2) return null;

        const summary = window.battleDamage.mineSummary(ship);
        const rows = [];

        for (let ordinal = 1; ordinal <= count; ordinal++) {
            const remaining = window.battleDamage.mineHealth(ship, ordinal);

            rows.push(
                <Row key={`mne-${ordinal}`}>
                    <RowLabel>Mine {ordinal}</RowLabel>
                    <ActionButton
                        title="More damage"
                        disabled={remaining <= 1}
                        onClick={() => this.step(ordinal, -1)}
                    >&minus;</ActionButton>
                    {/*ref, not onWheel: React's own wheel listener is passive, so
                       preventDefault there cannot stop the page scrolling behind it.*/}
                    <ValueInput
                        ref={this.wheelRef(ordinal)}
                        type="text"
                        value={remaining}
                        onChange={e => this.onInput(ordinal, e)}
                    />
                    <ActionButton
                        title="Repair"
                        disabled={remaining >= max}
                        onClick={() => this.step(ordinal, 1)}
                    >+</ActionButton>
                    <MaxText>/ {max}</MaxText>
                </Row>
            );
        }

        return (
            <Tooltip $position={getPosition(boundingBox)} onClick={e => e.stopPropagation()}>
                <MenuHeader $sticky>Mine Damage</MenuHeader>
                <Caption>{summary.remaining} / {summary.total} structure</Caption>
                {rows}
                {count > 1 && <PropagateButton
                    title="Copy Mine 1's damage to every mine in this purchase"
                    onClick={() => this.propagate()}
                >Apply Mine 1 to all</PropagateButton>}
            </Tooltip>
        );
    }
}

export default MineDamageMenu;
