import * as React from "react";
import styled from "styled-components"
import SystemIcon, { OfficerInsignia, SystemText } from "../system/SystemIcon"
import theme from "../styled/theme";
import { isRamming } from "../helpers/ramming";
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


/* How a craft stands, for the card's colours: `left` - gone from the flight but not lost (docked, split, dropped out, jumped). */
type CraftState = 'flying' | 'left' | 'lost';
const CARD_LINE: Record<CraftState, string> = { flying: theme.colors.scsLine, left: '#54400f', lost: theme.colors.scsLost };
const BAR_FILL: Record<CraftState, string> = { flying: theme.colors.scsBar, left: '#3d2e0a', lost: theme.colors.scsLost };

const FighterIconContainer = styled.div<ContainerProps>`
    position: relative;
    width: 118px;
    height: ${props => props.$short ? 124 : 150}px; /*short: no systems under the picture*/
    background-color: black;
    border: 1px solid ${props => CARD_LINE[props.$state]};
    box-sizing: border-box;
    margin: 4px;

    -webkit-user-select: none;
    -webkit-touch-callout: none;
    user-select: none;
`;

/* The picture and the systems. Greyed here, not on the card, so the label and the health bar stay readable. */
const CraftBody = styled.div<{ $img: string; $gone: boolean; $short: boolean }>`
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: calc(100% - 16px);
    background: url(${props => props.$img}) ${props => props.$short ? 'center 8px' : 'center'} / 91px no-repeat;
    ${props => props.$gone ? `
        filter: grayscale(1) brightness(0.4);
        ${SystemText} { visibility: hidden; }
    ` : ''}
`;

/* What became of a craft, over its greyed picture; CUT OFF is the one label a living craft carries. */
const OverlayLabel = styled.div<{ $color: string }>`
    position: absolute;
    top: 52%;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 11px;
    font-weight: bold;
    letter-spacing: 0.8px;
    color: ${props => props.$color};
    text-shadow: 0 0 5px black, 0 0 5px black;
    z-index: 2;
    pointer-events: none;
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

const IconRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: space-evenly;
    padding: 0 1px;
`;

/* The craft's health, on top of the card as a section's is on top of the section: yellow for damage, red for a critical,
   cyan when the only effect is LaunchedThisTurn. */
const HealthBar = styled.div<HealthBarProps>`
    box-sizing: border-box;
    height: 16px;
    border-bottom: 1px solid ${props => CARD_LINE[props.$state]};
    background: ${props => {
        const rest = BAR_FILL[props.$state];
        if (props.$state !== 'flying') return rest;
        const fill = props.$criticals ? (props.$criticalsBenign ? '#007a99' : theme.colors.scsCrit)
            : props.$health < 100 ? theme.colors.scsDamage : rest;
        return `linear-gradient(90deg, ${fill} ${props.$health}%, ${rest} ${props.$health}%)`;
    }};
    cursor: ${props => props.$clickable ? 'pointer' : 'default'};
    color: ${theme.colors.text};
    font-family: ${theme.fonts.mono};
    font-size: 10px;
    line-height: 15px;
    text-align: center;
    text-shadow: 0 0 4px black;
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

interface ContainerProps {
    $state: CraftState;
    $short: boolean;
}

interface HealthBarProps {
    $state: CraftState;
    $health: number;
    $criticals: boolean;
    $criticalsBenign: boolean;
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
        const state: CraftState = !destroyed ? 'flying' : (docked || launched || droppedOut || hasJumpedOut(fighter)) ? 'left' : 'lost';
        if (destroyed) {
            //A dead fighter shows its departure/death state. (A cut-off fighter that
            //then dies is just DESTROYED — the CUT OFF badge is for LIVING cut-off craft.)
            if (docked)          overlay = <OverlayLabel $color="#00b8e6">DOCKED</OverlayLabel>;
            else if (launched)   overlay = <OverlayLabel $color="#00b8e6">SPLIT</OverlayLabel>;
            else if (droppedOut) overlay = <OverlayLabel $color="#ffb52e">DROPOUT</OverlayLabel>;
            //the fleet list's "Jumped" orange (logPanel.css .fleetlistentry .jumped)
            else if (hasJumpedOut(fighter)) overlay = <OverlayLabel $color="#cc8500">JUMPED</OverlayLabel>;
            else                 overlay = <OverlayLabel $color={theme.colors.scsLostText}>DESTROYED</OverlayLabel>;
        } else if (cutOff) {
            //Living integrated fighter severed from its carrier — can fight, can't land.
            overlay = <OverlayLabel $color={theme.colors.scsLostText}>CUT OFF</OverlayLabel>;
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
            ? `${window.battleDamage.fighterHealth(ship, 1)}/${fighter.maxhealth}`
            : `${fighter.maxhealth - window.damageManager.getDamage(ship, fighter)}/${fighter.maxhealth}`;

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

        const aftSystems = getAftSystems(fighter);
        const short = aftSystems.length === 0;

        return (
            <FighterIconContainer $state={state} $short={short} onMouseOver={this.onSystemMouseOver.bind(this)} onMouseOut={this.onSystemMouseOut.bind(this)} onTouchStart={this.onFighterTouchStart.bind(this)} onTouchMove={this.onFighterTouchMove.bind(this)} onTouchEnd={this.onFighterTouchEnd.bind(this)} onTouchCancel={this.onFighterTouchCancel.bind(this)}>
                <HealthBar
                    $state={state}
                    $health={barHealth}
                    $criticals={barCrits.length > 0}
                    $criticalsBenign={barBenign}
                    $clickable={preBattle}
                    title={preBattle ? "Apply pre-battle damage to this flight" : undefined}
                    onClick={this.onHealthBarClick.bind(this)}
                >{destroyed ? null : barText}</HealthBar>
                <CraftBody $gone={destroyed} $short={short} $img={smartBackground(fighter.iconPath as string)}>
                    <IconRow>{toIcons(ship, fighter, getFwdSystems(fighter), destroyed)}</IconRow>
                    {!short && <IconRow>{toIcons(ship, fighter, aftSystems, destroyed)}</IconRow>}
                </CraftBody>
                {overlay}
                {officerState && <CardBadge><OfficerInsignia state={officerState} title={window.officers.describePost(ship, fighter.id)} /></CardBadge>}
            </FighterIconContainer>
        );
    }

}
const getStructureLeft = (ship: Ship, system: Fighter) => (system.maxhealth - window.damageManager.getDamage(ship, system)) / system.maxhealth * 100;

const getFwdSystems = (fighter: Fighter): ShipSystem[] => fighter.systems.filter((system: ShipSystem) => (system.location == 1) && !isRamming(system));
const getAftSystems = (fighter: Fighter): ShipSystem[] => fighter.systems.filter((system: ShipSystem) => (system.location != 1) && !isRamming(system));

const toIcons = (ship: Ship, fighter: Fighter, systems: ShipSystem[], destroyed: boolean) => {
    return systems.map((system, i) => {
        return <SystemIcon $destroyed={destroyed} fighter={true} overPicture key={`system-scs-fighter${fighter.id}-${ship.id}-${system.id}-${i}`} system={system} ship={ship} />
    })
}




export default FighterIcon;
