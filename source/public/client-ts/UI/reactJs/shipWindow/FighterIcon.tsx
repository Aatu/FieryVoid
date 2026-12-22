import * as React from "react";
import styled from "styled-components"
import SystemIcon, { OfficerInsignia } from "../system/SystemIcon"
import type { Ship } from "../../../model/ship";
import type { Fighter, ShipSystem } from "../../../model/shipSystem";
import type { DamageEntry } from "../../../types/entries";
import { smartBackground } from '../../smartBackground';

//gamelobby.php is the only page whose gamedata reports gamephase -2 (buy phase);
//mirrors ShipWindow.js's local isLobby(). Used to suppress the fighter-image
//hover tooltip in the lobby only (still wanted in game.php).
const isLobby = () => Boolean(window.gamedata) && window.gamedata.gamephase === -2;

//A craft that LEFT through hyperspace (Mapmaker probes' own drive, or a jump point) is taken off the
//board by a HyperspaceJump damage entry, so it reads destroyed like a lost one. The per-craft half of
//shipManager.hasJumpedNotDestroyed: it carries a jump entry, and the damage that is NOT jump damage
//had not already killed it.
const hasJumpedOut = (fighter: Fighter) => {
    let jumped = false;
    let nonJump = 0;
    for (const i in fighter.damage) {
        const entry = fighter.damage[i] as DamageEntry; // a for...in key of the craft's damage array
        if (entry.damageclass === 'HyperspaceJump') {
            jumped = true;
            continue;
        }
        nonJump += Math.max(0, entry.damage - entry.armour);
    }
    return jumped && nonJump < fighter.maxhealth;
};


/* Outer card frame: holds the border + dimensions but does NOT apply the
 * destroyed fade. The fade is applied on the inner FadedContent so the
 * OverlayLabel (a sibling of FadedContent) stays crisp.
 */
const FighterIconContainer = styled.div<ContainerProps>`
    position: relative;
    width: 114px;
    height: 150px;
    background-color: black;
    border: 1px solid #496791;
    box-sizing: border-box;
    margin: 5px;

    -webkit-user-select: none;
    -webkit-touch-callout: none;
    user-select: none;
`;

/* Faded inner layer: background icon + flex column of system rows +
 * healthbar. opacity/filter live here so the overlay label can sit
 * outside this subtree and render at full opacity.
 */
const FadedContent = styled.div<{ $img: string; $destroyed: boolean }>`
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    width: 100%;
    height: 100%;
    background-image: url(${props => props.$img});
    background-size: 80%;
    background-position: center;
    background-repeat: no-repeat;
    filter: ${props => props.$destroyed ? 'blur(1px)' : 'none'};
    opacity: ${props => props.$destroyed ? '0.5' : '1'};
`;

/* Hangar Ops Stage 9.1: overlay label rendered above the faded icon when
 * a fighter has left the flight. Color encodes the state — cyan DOCKED
 * (matches the fleet-list "Docked" row), orange DROPOUT (the B5W dropout
 * mechanic, internally a DisengagedFighter critical applied when a
 * damaged fighter fails its dropout roll), red DESTROYED. Sibling of
 * FadedContent so the parent's opacity doesn't cascade in; border
 * matches $color.
 */
const OverlayLabel = styled.div<{ $color: string }>`
    position: absolute;
    top: 55px;
    left: 9px;
    width: 96px;
    text-align: center;
    font-size: 12px;
    font-weight: bold;
    padding: 5px 0;
    background-color: black;
    color: ${props => props.$color};
    border: 1px solid ${props => props.$color};
    z-index: 2;
    pointer-events: none;
    opacity: 0.7;
`;

/* A fighter officer's insignia (OFFICERS_PLAN.md D11, Stage 4): his post is the flight's first craft,
   so it sits on that craft's card - on the card's own top-left CORNER, straddling its border (the card's
   5px margin has room), because just inside it sat on the first weapon icon and read as that gun's. A
   sibling of FadedContent, as the overlay label is, so a lost craft's fade does not swallow it - the
   grey (and the red slash) say he is gone. */
const CardBadge = styled.div`
    position: absolute;
    top: -5px;
    left: -5px;
    z-index: 3;
    pointer-events: none;
`;

const Container = styled.div`
    display: flex;
    width: 100%;
    flex-wrap: wrap;
    height: 50%;
    justify-content: space-evenly;
    align-items: flex-start;
`;

const ContainerSystems = styled(Container)`
    height: calc(50% - 16px);
    align-items: flex-end;
`;


const HealthBar = styled.div<HealthBarProps>`
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: calc(100% - 4px);
    height: 16px;
    box-sizing: border-box;
    background-color: black;
    cursor: ${props => props.$clickable ? 'pointer' : 'default'};
    color: ${props => props.$health === 0 ? 'transparent' : 'white'};
    font-family: arial;
    font-size: 11px;
    text-shadow: black 0 0 6px, black 0 0 6px;
    border: 1px solid #496791;
    margin: 2px;

    -webkit-user-select: none;
    -webkit-touch-callout: none;
    user-select: none;

    &::before {
        box-sizing: border-box;
        content: "";
        position:absolute;
        width:  ${props => props.$health}%;
        height: 100%;
        left: 0;
        bottom: 0;
        z-index: 0;
        background-color: ${props => {
        if (props.$docked) return '#00b8e6';
        if (props.$criticals) return props.$criticalsBenign ? '#00ccff' : '#ed6738'; //cyan when the only crit is LaunchedThisTurn
        return '#427231';
    }};
        border: 1px solid black;
    }
`;

const HealthText = styled.div`
    z-index: 1;
`;




/* InputDeviceCapabilities (Chromium only; not in the DOM typings). */
interface TouchAwareEvent extends Event {
    sourceCapabilities?: InputCapabilities | null;
}

interface InputCapabilities {
    firesTouchEvents: boolean;
}

interface FighterIconProps {
    ship: Ship;
    fighter: Fighter;
}

/* $docked: passed by render, read by no style (refactor list). */
interface ContainerProps {
    $docked?: boolean;
}

interface HealthBarProps {
    $health: number;
    $criticals: boolean;
    $criticalsBenign: boolean;
    $docked: boolean;
    $clickable: boolean;
}

class FighterIcon extends React.Component<FighterIconProps> {
    declare touchActive: boolean;
    declare ignoreNextClick: boolean;
    declare longPressTimer: ReturnType<typeof setTimeout> | null;
    declare touchStartX: number;
    declare touchStartY: number;

    onSystemMouseOver(event: React.MouseEvent<HTMLDivElement>) {
        //SHIPWINDOW_REDESIGN: suppress the fighter-image hover tooltip in the
        //gamelobby screen only — it stays useful in game.php.
        if (isLobby()) return;
        if (this.touchActive) return;
        if (window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < 1000) return;

        // Mobile browsers fire a synthetic 'mouseover' event immediately after 'touchend'.
        // Because child SystemIcons call stopPropagation() on their touch events,
        // FighterIcon never activates its own this.touchActive shield.
        // We must detect if this is a synthetic event (e.g. sourceCapabilities.firesTouchEvents)
        if (event.nativeEvent && (event.nativeEvent as TouchAwareEvent).sourceCapabilities && ((event.nativeEvent as TouchAwareEvent).sourceCapabilities as InputCapabilities).firesTouchEvents) {
            return;
        }

        let { ship, fighter } = this.props;

        //`craft`: the card hovered, so ShipInfo shows only the officers aboard THIS craft of a pod flight
        window.uiEvents.relay('SystemMouseOver', {
            ship: ship,
            system: ship,
            craft: fighter,
            element: event.target
        });
    }

    onSystemMouseOut() {
        //Paired with onSystemMouseOver's lobby guard — no fighter-image tooltip
        //is created in the lobby, so there is nothing to hide here either.
        if (isLobby()) return;
        if (this.touchActive) return;
        if (window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < 1000) return;

        // @ts-expect-error -- legacy relays without a payload
        window.uiEvents.relay('SystemMouseOut');
    }

    onFighterTouchStart(event: React.TouchEvent<HTMLDivElement>) {
        //Lobby: no fighter-image info popup on touch long-press either (the info
        //is already visible without it). Skipping the arm is safe — the other
        //touch handlers degrade to no-ops when longPressTimer/touchActive are
        //unset, and the mouse-over shield they feed is itself lobby-gated above.
        if (isLobby()) return;
        this.touchActive = true;
        this.ignoreNextClick = false;
        window.lastTouchActiveTime = Date.now();

        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
        }

        const target = event.currentTarget;
        const touch = event.touches[0] as React.Touch; // a touch event carries one
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;

        this.longPressTimer = setTimeout(() => {
            this.ignoreNextClick = true; // Prevent click from firing after long press
            let { ship, fighter } = this.props;

            // Long Press -> generic tooltip
            window.uiEvents.relay('SystemMouseOver', {
                ship: ship,
                system: ship,
                craft: fighter,
                element: target,
                showInfo: true
            });

            this.longPressTimer = null;
        }, 400); // 400ms hold required for info window
    }

    onFighterTouchMove(event: React.TouchEvent<HTMLDivElement>) {
        if (!this.longPressTimer) return;

        const touch = event.touches[0] as React.Touch; // a touch event carries one
        const dx = touch.clientX - this.touchStartX;
        const dy = touch.clientY - this.touchStartY;

        // Cancel if they move more than 10 pixels
        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
    }

    onFighterTouchCancel(_event: React.TouchEvent<HTMLDivElement>) {
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        this.touchActive = false;
        // @ts-expect-error -- legacy relays without a payload
        window.uiEvents.relay('SystemMouseOut');
    }

    onFighterTouchEnd(_event: React.TouchEvent<HTMLDivElement>) {
        if (this.longPressTimer) {
            // Timer didn't pop, meaning this was a short tap
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        } else {
            // Timer already fired (long press). Hide info on release.
            // @ts-expect-error -- legacy relays without a payload
            window.uiEvents.relay('SystemMouseOut');
        }

        setTimeout(() => {
            this.touchActive = false;
        }, 300); // Clear touch active after giving click events time to fire/be ignored
    }

    /* Pre-battle damage (PREBATTLE_DAMAGE_PLAN.md §5.2): the health bar of a BOUGHT
       lobby flight opens the synthetic per-ordinal fighter editor. stopPropagation keeps
       it clear of the fighter hover/long-press handlers on the card around it. */
    canApplyPreBattleDamage() {
        const { ship } = this.props;
        //Closed once the fleet is readied - it has been POSTed by then, so anything
        //authored afterwards would never be submitted. Same gate as the ship and mine
        //editors (SystemInfoButtons), asked of gamedata so all three agree.
        const committed = window.gamedata
            && typeof window.gamedata.fleetIsCommitted === 'function' && window.gamedata.fleetIsCommitted();

        return isLobby() && !committed && Boolean(ship) && ship.userid != 0 && Boolean(ship.flight);
    }

    onHealthBarClick(event: React.MouseEvent<HTMLDivElement>) {
        if (!this.canApplyPreBattleDamage()) return;
        event.stopPropagation();
        event.preventDefault();

        window.uiEvents.relay('FighterDamageClicked', {
            ship: this.props.ship,
            fighter: this.props.fighter,
            element: event.currentTarget
        });
    }

    override render() {
        const { ship, fighter } = this.props;

        const destroyed = window.shipManager.systems.isDestroyed(ship, fighter);
        const docked = window.shipManager.criticals.isDockedFighter(fighter);
        //Hangar Ops Stage 21.7: a fighter that launched out of a docked flight as a
        //"- Split" row — gone from this flight, but NOT destroyed/dropped out.
        const launched = !docked && window.shipManager.criticals.isSplitLaunchedFighter(fighter);
        //DisengagedFighter is the B5W dropout mechanic — applied when a
        //damaged fighter fails its dropout roll (fighter.php::testCritical).
        //Render it as DROPOUT so the label matches the rulebook term.
        const droppedOut = !docked && !launched && window.shipManager.criticals.isDisengagedFighter(fighter);
        //Stage S (S-d): a Shadow integrated fighter cut off from its carrier (tether
        //structure-box destroyed) — STILL ALIVE and fighting, but can never land.
        const cutOff = window.shipManager.criticals.isCutOffFighter(fighter);

        //State-label precedence: DOCKED > LAUNCHED > DROPOUT > JUMPED > DESTROYED for a fighter
        //that has LEFT the flight (all flagged destroyed server-side). CUT OFF is
        //different — the fighter is alive — so it renders on a LIVING fighter (and is
        //superseded by the destroyed labels if it later dies and leaves).
        let overlay = null;
        if (destroyed) {
            //A dead fighter shows its departure/death state. (A cut-off fighter that
            //then dies is just DESTROYED — the CUT OFF badge is for LIVING cut-off craft.)
            if (docked)          overlay = <OverlayLabel $color="#00b8e6">DOCKED</OverlayLabel>;
            else if (launched)   overlay = <OverlayLabel $color="#00b8e6">SPLIT</OverlayLabel>;
            else if (droppedOut) overlay = <OverlayLabel $color="#ff8c00">DROPOUT</OverlayLabel>;
            //the fleet list's "Jumped" orange (logPanel.css .fleetlistentry .jumped)
            else if (hasJumpedOut(fighter)) overlay = <OverlayLabel $color="#cc8500">JUMPED</OverlayLabel>;
            else                 overlay = <OverlayLabel $color="#ff5252">DESTROYED</OverlayLabel>;
        } else if (cutOff) {
            //Living integrated fighter severed from its carrier — can fight, can't land.
            overlay = <OverlayLabel $color="#ff5252">CUT OFF</OverlayLabel>;
        }

        /* The lobby draws ONE fighter card for the whole flight (a flight there is one
           sample fighter plus a number), and that card is FIGHTER 1 — so its bar reads
           fighter 1's structure, not the flight's total (user report 2026-08-08: a total
           of "48 / 48" on a card labelled like a single craft reads as a bug). The
           flight-wide figure is still shown, in the place it means something: the caption
           of the per-ordinal damage menu the bar opens.
           Everything else — game.php, replay, the store blueprint on the left — keeps its
           own per-fighter reading, which is what this already was. */
        const preBattle = this.canApplyPreBattleDamage();

        const barHealth = preBattle
            ? (window.battleDamage.fighterHealth(ship, 1) / fighter.maxhealth) * 100
            : getStructureLeft(ship, fighter);
        const barText = preBattle
            ? `${window.battleDamage.fighterHealth(ship, 1)} / ${fighter.maxhealth}`
            : `${fighter.maxhealth - window.damageManager.getDamage(ship, fighter)} / ${fighter.maxhealth}`;

        //own team only: officers.listFor is empty for anybody else's flight (D4)
        const officerState = window.officers ? window.officers.postState(ship, fighter.id) : null;

        /* The bar's crits: this craft's own, plus - for every OTHER craft still flying - the whole flight's, which the
           server parks on the first craft (shipManager.criticals.getFlightCriticals). They affect every craft, so
           every craft's bar says so, not the first one's alone (user request 2026-11-16). The first craft already
           carries them as its own; a craft that has left the flight is not affected. Cyan, as before, when the only
           effect is LaunchedThisTurn - which is also parked on the first craft, so now the whole flight goes cyan. */
        const ownCrits = window.shipManager.criticals.getAllCriticals(fighter);
        const flightCrits = (!destroyed && ship.flight && !window.shipManager.criticals.isSampleCraft(ship, fighter))
            ? window.shipManager.criticals.getFlightCriticals(ship) : [];
        const barCrits = ownCrits.concat(flightCrits);
        const barBenign = barCrits.length > 0 && barCrits.every((crit: { phpclass: string }) => crit.phpclass === 'LaunchedThisTurn');

        return (
            <FighterIconContainer $docked={docked} onMouseOver={this.onSystemMouseOver.bind(this)} onMouseOut={this.onSystemMouseOut.bind(this)} onTouchStart={this.onFighterTouchStart.bind(this)} onTouchMove={this.onFighterTouchMove.bind(this)} onTouchEnd={this.onFighterTouchEnd.bind(this)} onTouchCancel={this.onFighterTouchCancel.bind(this)}>
                <FadedContent $destroyed={destroyed} $img={smartBackground(fighter.iconPath as string)}>
                    <Container>{toIcons(ship, fighter, getFwdSystems(fighter), destroyed)}</Container>
                    <ContainerSystems>{toIcons(ship, fighter, getAftSystems(fighter), destroyed)}</ContainerSystems>
                    <HealthBar
                        $health={barHealth}
                        $criticals={barCrits.length > 0}
                        $criticalsBenign={barBenign}
                        $docked={docked}
                        $clickable={preBattle}
                        title={preBattle ? "Apply pre-battle damage to this flight" : undefined}
                        onClick={this.onHealthBarClick.bind(this)}
                    ><HealthText>{barText}</HealthText></HealthBar>
                </FadedContent>
                {overlay}
                {officerState && <CardBadge><OfficerInsignia state={officerState} title={window.officers.describePost(ship, fighter.id)} /></CardBadge>}
            </FighterIconContainer>
        );
    }

}
const getStructureLeft = (ship: Ship, system: Fighter) => (system.maxhealth - window.damageManager.getDamage(ship, system)) / system.maxhealth * 100;

const getWeapons = (fighter: Fighter) => fighter.systems.filter((system: ShipSystem) => system.weapon);

const getNotWeapons = (fighter: Fighter) => fighter.systems.filter((system: ShipSystem) => !system.weapon);

const getFwdSystems = (fighter: Fighter): ShipSystem[] => fighter.systems.filter((system: ShipSystem) => (system.location == 1));
const getAftSystems = (fighter: Fighter): ShipSystem[] => fighter.systems.filter((system: ShipSystem) => (system.location != 1));

const toIcons = (ship: Ship, fighter: Fighter, systems: ShipSystem[], destroyed: boolean) => {
    return systems.map((system, i) => {
        return <SystemIcon $destroyed={destroyed} fighter={true} scs key={`system-scs-fighter${fighter.id}-${ship.id}-${system.id}-${i}`} system={system} ship={ship} />
    })
}




export default FighterIcon;
