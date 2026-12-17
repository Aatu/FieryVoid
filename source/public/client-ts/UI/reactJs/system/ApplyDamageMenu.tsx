import React, { Component } from 'react';
import styled from 'styled-components';
import CriticalEffectsSection, { critRowsFromMap, CheckBox, CheckText } from './CriticalEffectsSection';
import SystemEnhancementsSection from './SystemEnhancementsSection';
import nonPassiveWheel from '../helpers/nonPassiveWheel';
import {
    ActionButton, ValueInput, SectionDivider, DamageSectionHeader,
    SectionBody, SECTION_INK, MENU_CHROME
} from './menuControls';
import type { Ship } from '../../../model/ship';
import type { LobbyShipFields } from '../../../types/ship';
import type { ShipSystem } from '../../../model/shipSystem';
import type { RemovedEnhancement } from '../../../types/enhancements';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface ApplyDamageMenuProps {
    ship: Ship & Pick<LobbyShipFields, 'preBattleCritTransient'>; // a bought lobby ship: the menu is lobby-only
    system: ShipSystem;
}

/* Enhancement + pre-battle-damage editor for ONE system of a bought lobby ship.
 * Design: PREBATTLE_DAMAGE_PLAN.md §5.2 and WEAPON_ENHANCEMENTS_PLAN.md §6.1.
 * State lives in window.battleDamage and window.systemEnhancements.
 *
 *   ┌ ✦ ENHANCEMENTS ──────────────────────────┐  bronze
 *   ┃ Gunsights            [-] [ 1 ] [+]   12p │
 *   ┃                          Refits: 30 pts  │
 *   ╞══════════════════════════════════════════╡  the hard visual break
 *   ├ Damage ──────────────────────────────────┤  teal
 *   ┃ Twin Array #14  [-] [  8 ] [+] ☐ Destroy │
 *   ├ Critical Effects ────────────────────────┤  rust
 *   ┃ Output altered by -1      [-] [ 2 ] [+]  │
 *   ┃ [ + Add effect…                        ] │
 *   └──────────────────────────────────────────┘
 *
 * The ┃ is the RAIL - each section's ink carried down its own rows (menuControls.SectionBody),
 * which is what lets the bars name the sections without having to shout. There is no title
 * bar: it said "Apply Damage & Critical Effects" over a Damage bar and a Critical Effects
 * bar, which is its own contents joined by an ampersand (user request 2026-08-16).
 *
 * The two halves are deliberately one menu with a hard break, not two: the player is
 * dressing ONE system, and a refit and a wound are both things they are doing to it.
 * ⚠️ That also means they can destroy a system they refitted thirty seconds ago - see
 * refresh(), which is where D11's sweep lives.
 *
 * The damage row NAMES THE SYSTEM (user request 2026-08-08) rather than saying
 * "Structure / 8": with several menus open, or on a ship carrying six Twin Arrays, the
 * only thing that told them apart was which icon you happened to have clicked. The id is
 * shown beside it because it is what the payload, tac_damage and the ship blueprint are
 * all keyed by, so a report can name a system unambiguously.
 *
 * The field shows REMAINING HEALTH, not damage — that is the number on the SCS the
 * player is looking at. Wheel up heals, wheel down damages. Reaching 0 ticks Destroy,
 * because a system with no structure left IS destroyed (the payload enforces the same
 * invariant server-side, so preview and game agree).
 */

/* ⚠️ max-width is LOAD-BEARING, not cosmetic. This menu's only ancestor is
   SystemInfoMenu's absolutely-positioned tooltip, which is SHRINK-TO-FIT (capped at
   500px) - so every descendant's max-content width feeds straight back into how wide the
   menu draws. The critical picker's <select> takes its intrinsic width from its LONGEST
   OPTION, so ticking "All" (which swaps a handful of hit-chart entries for every storable
   critical in the game) stretched the whole menu to the 500px ceiling (user report
   2026-08-08). A max-width here clamps the max-content contribution at source, which is
   the only thing that reins a <select> in: flex:1 / min-width:0 on the select itself let
   it SHRINK but do not stop it ASKING. */
const Container = styled.div`
    display: flex;
    flex-direction: column;
    margin-top: 0px;
    width: 100%;
    min-width: 200px;
    max-width: 300px;
    box-sizing: border-box;
    /*Fill and frame from ./menuControls, shared with the fighter and mine editors - see the
      note there on why the title bar is no longer the old teal, and why none of the three
      carries an element opacity any more. overflow: hidden so the section bars keep to the
      rounded corners.*/
    background: ${MENU_CHROME.bg};
    border: 1px solid ${MENU_CHROME.line};
    border-radius: ${MENU_CHROME.radius};
    box-shadow: ${MENU_CHROME.shadow};
    overflow: hidden;
`;

/* No header component here any more - see the sketch above. MenuHeader still lives in
   ./menuControls for the fighter and mine menus, which have one section each and so need a
   title to name the window. */

const Row = styled.div`
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 5px 8px 5px 10px;
    font-size: 11px;
    color: ${MENU_CHROME.text};
`;

const RowLabel = styled.div`
    flex: 1;
    min-width: 0;
    user-select: none;
    display: flex;
    align-items: baseline;
    gap: 4px;
`;

/* ActionButton and ValueInput now live in ./menuControls, shared with
   SystemEnhancementsSection - a gold variant of the same ticker is one prop, and two
   copies would be two places to fix the next time either is nudged. */

const DestroyLabel = styled.label<{ $on?: boolean; $disabled?: boolean }>`
    display: flex;
    align-items: center;
    gap: 3px;
    flex: 0 0 auto;
    cursor: ${props => props.$disabled ? 'not-allowed' : 'pointer'};
    user-select: none;
    opacity: ${props => props.$disabled ? 0.4 : 1};
    color: ${props => props.$on ? '#ff8a80' : MENU_CHROME.dim};
`;

const MaxText = styled.span`
    flex: 0 0 auto;
    color: ${MENU_CHROME.dim};
    font-size: 10px;
`;

/* The system's name is the row label now, and a long one ("Antimatter Shredder") must not
   push the ticker off the menu. */
const SystemName = styled.span`
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

class ApplyDamageMenu extends Component<ApplyDamageMenuProps> {
    declare wheelRef: ReturnType<typeof nonPassiveWheel>;

    constructor(props: ApplyDamageMenuProps) {
        super(props);
        //Built once, not in render(): a ref callback rebuilt every pass would detach and
        //reattach the native listener on every keystroke. See helpers/nonPassiveWheel.
        this.wheelRef = nonPassiveWheel(e => this.step(e.deltaY < 0 ? 1 : -1));
    }

    entry() {
        const { ship, system } = this.props;
        return window.battleDamage.getEntry(ship, window.battleDamage.KIND_SYSTEM, system.id) || {};
    }

    /* Remaining health currently represented by the payload. */
    remaining() {
        const { system } = this.props;
        const entry = this.entry();
        if (entry.k) return 0;
        return Math.max(0, system.maxhealth - (parseInt(entry.d, 10) || 0));
    }

    isDestroyed() {
        return Boolean(this.entry().k);
    }

    /* A reactor may be damaged but not killed: destroying it destroys the primary structure
       block, and a ship with no primary structure is a destroyed ship - so it would arrive
       at the battle already dead. battleDamage.isIndestructible is the shared answer (PHP
       twin: PreBattleDamage::isIndestructible) and battleDamage.setSystem clamps the write
       regardless; this is what stops the UI OFFERING the state. */
    isIndestructible() {
        return window.battleDamage.isIndestructible(this.props.system);
    }

    /* The lowest structure this system may be left on: 1 for a reactor, 0 (destroyed) for
       everything else. */
    floor() {
        return this.isIndestructible() ? 1 : 0;
    }

    /* Write remaining health back as damage. Reaching 0 means destroyed, always. */
    setRemaining(value: number) {
        const { ship, system } = this.props;
        const max = system.maxhealth;
        const floor = Math.min(this.floor(), max);

        let remaining = parseInt(value, 10);
        if (isNaN(remaining)) remaining = max;
        remaining = Math.max(floor, Math.min(max, remaining));

        const damage = max - remaining;
        const destroyed = remaining === 0 && max > 0;

        //Typing/ticking down to 0 destroys the system, so remember what it was on the way
        //past - unticking Destroy afterwards should still return to the dialled-in value.
        if (destroyed) this.rememberHealth();

        window.battleDamage.setSystem(ship, system.id, { d: damage, k: destroyed ? 1 : 0 });
        this.refresh();
    }

    /* Stash the current remaining health, unless it is already 0/destroyed (that would
       overwrite the value we are trying to preserve).

       ⚠️ Kept on the SHIP, keyed by system id (battleDamage.rememberHealth), NEVER on this
       component. UIManager.showSystemInfoMenu re-renders the same #systemInfoReact root, so
       clicking a second system REUSES this instance with new props - React reconciles
       same-type elements in place rather than remounting - and an instance field leaked
       from one system to the next: destroy a 36-box Structure, destroy an 8-box gun, untick
       the Structure, and it came back with EIGHT (user report 2026-08-08, Vree Xonn). */
    rememberHealth() {
        const { ship, system } = this.props;
        if (this.isDestroyed()) return;
        window.battleDamage.rememberHealth(ship, window.battleDamage.KIND_SYSTEM, system.id, this.remaining());
    }

    setDestroyed(on: boolean) {
        const { ship, system } = this.props;

        //The checkbox is disabled for these, so this is belt-and-braces against a future
        //caller; battleDamage.setSystem would clamp the write in any case.
        if (on && this.isIndestructible()) return;

        if (on) {
            this.rememberHealth();
            window.battleDamage.setSystem(ship, system.id, { d: system.maxhealth, k: 1 });
            this.refresh();
            return;
        }

        //Un-destroying restores the health the player had dialled in before ticking
        //Destroy; full health only when they never amended it. Clamped to THIS system's
        //maxhealth, so even a stale value can never invent structure it does not have.
        const remembered = window.battleDamage.healthMemory(ship, window.battleDamage.KIND_SYSTEM, system.id);
        const restored = remembered > 0
            ? Math.min(system.maxhealth, remembered)
            : system.maxhealth;

        window.battleDamage.setSystem(ship, system.id, { d: system.maxhealth - restored, k: 0 });
        this.refresh();
    }

    /* ⭐ EVERY damage, critical and enhancement write funnels through here, which is why
       D11's sweep lives here rather than in each writer. */
    refresh() {
        const { ship } = this.props;
        window.battleDamage.applyToShip(ship);

        /* D11: a refit on a system that has just been destroyed is REMOVED and REFUNDED,
           one way. Deliberately AFTER applyToShip, never before and never off the payload's
           `k` flags: applyToShip is what writes the STRUCTURE CASCADE (destroying a
           Structure block destroys every system in its location), so sweeping any earlier
           catches only the box the player clicked.
           The refund has to be visible in the same tick - a refund the player does not see
           reads as a pricing bug - so calculateFleet re-runs and one warning names what
           went. Un-ticking Destroy does NOT bring it back; the wording says "removed", not
           "suspended", so that is not a surprise. */
        let removed: RemovedEnhancement[] = [];
        if (window.systemEnhancements) {
            const bucketBefore = parseFloat(ship.pointCostSysEnh) || 0;
            removed = window.systemEnhancements.dropDestroyed(ship);   //recomputes pointCostSysEnh
            if (removed.length) this.settleRefitCost(ship, bucketBefore);
        }
        /* OFFICERS_PLAN.md Stage 15 (user ruling 2026-10-17): ANY officer whose post is destroyed here is removed and
           refunded - the placed ones went with the refits above, this is a ship-level officer (a Helmsman whose C&C was
           just destroyed). officers.dropDestroyedPosts moves pointCostEnh and pointCost itself; one warning names all. */
        if (window.officers && typeof window.officers.dropDestroyedPosts === 'function') {
            const gone = window.officers.dropDestroyedPosts(ship);
            if (gone.length) {
                removed = removed.concat(gone);
                if (window.gamedata && typeof window.gamedata.calculateFleet === 'function') window.gamedata.calculateFleet();
            }
        }

        //Repaints icons, health bars and section headers of every open ship window.
        if (window.shipWindowManagerReact) window.shipWindowManagerReact.update();
        //Lobby only: keep the fleet-list row - badge, point cost and the "System
        //Enhancements (n)" line - in step as we edit.
        if (window.gamedata && typeof window.gamedata.refreshFleetRow === 'function') {
            window.gamedata.refreshFleetRow(ship);
        }
        this.forceUpdate();

        if (removed.length && window.confirm && typeof (window.confirm as typeof confirm).warning === 'function') { // FieryVoid's confirm object, not the DOM's confirm()
            (window.confirm as typeof confirm).warning(window.systemEnhancements.describeRemoved(removed));
        }
    }

    /* ⭐ THE one place ship.pointCost is moved when the refit bucket changes.

       The invariant every lobby path maintains is
           pointCost = bare hull + pointCostEnh + pointCostEnh2 + pointCostSysEnh
       so when the third bucket moves, pointCost moves by exactly the same amount. Applying
       the DELTA rather than recomputing the total is what makes this safe from here: a
       recompute would have to peel the buy dialog's arithmetic back apart (flight scaling,
       bulk counts), which getPristinePointCost only manages because it has a blueprint to
       fall back on. Pass the bucket value read BEFORE the write. */
    settleRefitCost(ship: Ship, bucketBefore: number) {
        const bucketAfter = parseFloat(ship.pointCostSysEnh) || 0;
        ship.pointCost = (parseFloat(ship.pointCost) || 0) - (bucketBefore - bucketAfter);

        //Panel and fleet-list row move in the SAME tick as the points - a refund the player
        //does not see reads as a pricing bug.
        if (window.gamedata && typeof window.gamedata.calculateFleet === 'function') {
            window.gamedata.calculateFleet();
        }
    }

    /* Buy / un-buy one refit on this system.
       REFUSES and restores the previous count rather than letting the fleet go over budget
       (§5.2), because there is no dialog here to cancel out of - the write has already
       landed on the ship by the time we can ask. */
    setEnhancement(enhID: string, count: number) {
        const { ship, system } = this.props;
        if (!window.systemEnhancements) return;

        const bucketBefore = parseFloat(ship.pointCostSysEnh) || 0;
        const previous = window.systemEnhancements.taken(ship, system.id, enhID);
        if (count === previous) return;

        window.systemEnhancements.set(ship, system.id, enhID, count);
        this.settleRefitCost(ship, bucketBefore);

        const affordable = !window.gamedata
            || typeof window.gamedata.canAffordRefit !== 'function'
            || window.gamedata.canAffordRefit(ship);

        if (!affordable) {
            //Put it back exactly as it was, points included, then say so.
            const revertFrom = parseFloat(ship.pointCostSysEnh) || 0;
            window.systemEnhancements.set(ship, system.id, enhID, previous);
            this.settleRefitCost(ship, revertFrom);
            window.systemEnhancements.apply(ship);
            this.forceUpdate();
            if (window.confirm && typeof (window.confirm as typeof confirm).error === 'function') { // FieryVoid's confirm object
                (window.confirm as typeof confirm).error("You cannot afford that enhancement!", function () { });
            }
            return;
        }

        window.systemEnhancements.apply(ship);
        this.refresh();
    }

    /* OFFICERS_PLAN.md Stage 15 - the Officers footer's MOVE: the officer posted here (enhID) waits for the next click on
       one of the systems officers.lobbyDestinations allows - outlined in the ship window, as in game - and is moved there
       at once, free (officers.lobbyMove). The menu closes so the window is free to click, as the game's Move Officer does. */
    startMove(enhID: string) {
        const { ship, system } = this.props;
        if (!window.officers) return;
        const entry = window.officers.lobbyEntryAt(ship, system.id, enhID);
        if (!entry || window.officers.lobbyDestinations(ship, entry).length === 0) return;
        window.officers.startPick(ship, entry);
        // @ts-expect-error -- legacy relays CloseSystemInfo without a payload
        if (window.uiEvents) window.uiEvents.relay('CloseSystemInfo');
    }

    /* OFFICERS_PLAN.md Stage 19 - the Officers footer's SIDE selector: the Expert Targeter on a Medium ship's one block covers the
       other side now, free (officers.lobbySwitchSide trades his row for the other side's). The menu stays open, showing it. */
    switchSide(enhID: string) {
        const { ship, system } = this.props;
        if (!window.officers) return;
        const entry = window.officers.lobbyEntryAt(ship, system.id, enhID);
        if (entry && window.officers.lobbySwitchSide(ship, entry)) this.forceUpdate();
    }

    step(direction: number) {
        this.setRemaining(this.remaining() + direction);
    }

    onInput(e: React.ChangeEvent<HTMLInputElement>) {
        const digits = String(e.target.value).replace(/[^0-9]/g, '');
        this.setRemaining(digits === '' ? 0 : parseInt(digits, 10));
    }

    override render() {
        const { ship, system } = this.props;
        if (!system || !(system.maxhealth > 0)) return null;

        const remaining = this.remaining();
        const destroyed = this.isDestroyed();
        const indestructible = this.isIndestructible();
        const entry = this.entry();
        const critRows = critRowsFromMap(
            entry.c, ship.preBattleCritDesc, ship.preBattleCritTransient, entry.p);

        /* The gold half. Empty on most systems of most hulls, on every system of an
           Ancient hull, and - by D11 - on a destroyed one, in which case
           SystemEnhancementsSection renders nothing at all and the menu is the damage
           editor it has always been. */
        const enhRows = (window.systemEnhancements && !destroyed)
            ? window.systemEnhancements.menuRowsFor(ship, system)
            : [];

        return (
            <Container onClick={e => e.stopPropagation()}>
                <SystemEnhancementsSection
                    rows={enhRows}
                    onChange={(enhID, count) => this.setEnhancement(enhID, count)}
                    onMove={enhID => this.startMove(enhID)}
                    onSide={enhID => this.switchSide(enhID)}
                />
                {enhRows.length > 0 && <SectionDivider />}

                <DamageSectionHeader>Damage</DamageSectionHeader>

                <SectionBody $ink={SECTION_INK.damage}>
                <Row>
                    <RowLabel title={`${system.displayName || system.name} (system id ${system.id})`}>
                        <SystemName>{system.displayName || system.name}</SystemName>
                        <MaxText>#{system.id}</MaxText>
                    </RowLabel>
                    <ActionButton
                        $ink={SECTION_INK.damage}
                        title={indestructible && remaining <= 1
                            ? "A reactor cannot be destroyed before the battle"
                            : "More damage"}
                        disabled={destroyed || remaining <= this.floor()}
                        onClick={() => this.step(-1)}
                    >&minus;</ActionButton>
                    {/*ref, not onWheel: React's own wheel listener is passive, so
                       preventDefault there cannot stop the page scrolling behind the menu.*/}
                    <ValueInput
                        ref={this.wheelRef}
                        $ink={SECTION_INK.damage}
                        type="text"
                        $destroyed={destroyed}
                        disabled={destroyed}
                        value={destroyed ? 0 : remaining}
                        onChange={e => this.onInput(e)}
                    />
                    <ActionButton
                        $ink={SECTION_INK.damage}
                        title="Repair"
                        disabled={destroyed || remaining >= system.maxhealth}
                        // ts-client-fixes: a styled div, so `disabled` only greys it - Repair on a destroyed system still
                        // brought it back at 1, bypassing the health the Destroy box remembers. Untick Destroy instead.
                        onClick={() => { if (!destroyed) this.step(1); }}
                    >+</ActionButton>
                    {/* No Destroy for a reactor - the ship would arrive already dead. The
                        label is kept (greyed, explained on hover) rather than removed, so
                        the row does not reflow between systems as the player clicks about. */}
                    <DestroyLabel
                        $on={destroyed}
                        $disabled={indestructible}
                        title={indestructible
                            ? "A reactor cannot be destroyed before the battle: losing it destroys the primary structure, which destroys the ship"
                            : "Mark this system destroyed before the battle starts"}
                    >
                        <CheckBox
                            type="checkbox"
                            checked={destroyed}
                            disabled={indestructible}
                            onChange={e => this.setDestroyed(e.target.checked)}
                        />
                        <CheckText>Destroy</CheckText>
                    </DestroyLabel>
                </Row>
                </SectionBody>

                {/* Criticals can be added, amended or removed here. The picker's contents
                    come from the per-class catalogue (systemCriticals.php), which
                    CriticalEffectsSection fetches for itself. */}
                <CriticalEffectsSection
                    ship={ship}
                    kind={window.battleDamage.KIND_SYSTEM}
                    reference={system.id}
                    rows={critRows}
                    editable
                    onChange={() => this.refresh()}
                />
            </Container>
        );
    }
}

export default ApplyDamageMenu;
