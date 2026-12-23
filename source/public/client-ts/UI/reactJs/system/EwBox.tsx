import * as React from "react";
import styled from "styled-components";
import theme from "../styled/theme";
import { ewLabelColor, formatEW } from "../shipWindow/ShipWindowEw";
import type { Ship } from "../../../model/ship";
import type { EWEntry } from "../../../types/entries";
import type { MenuButton } from "../../shipTooltipMenu";
import type { ShipTooltipInitialOrdersMenu } from "../../shipTooltipInitialOrdersMenu";

/* The selected ship's electronic warfare beside the bottom weapon icons, desktop only (user 2026-12-23): its targets as a
   table, and under them its own lines. Each line but DEW has − and +; DEW is what is left unspent, never set by hand.
   Mine and stealth detection are left to the ship card, as rare.

   The − and + are the ship card's own buttons (ShipTooltipInitialOrdersMenu.ewButtons: conditions, action, right-click for
   max), so the rules live there alone. */

const TARGET_TYPES = ["OEW", "DIST", "JAM", "SOEW", "SDEW"];

interface Line { type: string; targetid: number }

/** Has this unit an EW box? Ships, and the one flight class that allocates OEW (the Mapmaker). */
export function hasEwBox(ship: Ship): boolean {
    if (ship.mine) return false;
    return !ship.flight || window.ew.isFlightEwPool(ship);
}

/** May the player move this ship's EW now? Initial Orders, or the late window an EW Detector opens. */
function canEdit(ship: Ship): boolean {
    if (!window.gamedata.isMyShip(ship) || window.gamedata.waiting || window.gamedata.replay) return false;
    return window.gamedata.gamephase === 1 || window.ew.isLateEwWindowOpen(ship);
}

type EwButton = MenuButton<ShipTooltipInitialOrdersMenu>;

/** The ship card's button for one half of a line, or undefined when its conditions do not offer it. */
function buttonFor(menu: ShipTooltipInitialOrdersMenu, type: string, role: "add" | "remove"): EwButton | undefined {
    const button = window.ShipTooltipInitialOrdersMenu.ewButtons.find((b) => b.group === type && b.role === role);
    if (!button) return undefined;
    return ([] as EwButton["condition"][]).concat(button.condition).every((test) => !test || (test as (this: unknown) => unknown).call(menu)) ? button : undefined;
}

function Step({ role, type, ship, target }: { role: "add" | "remove"; type: string; ship: Ship; target?: Ship }) {
    const menu = new window.ShipTooltipInitialOrdersMenu(ship, target || ship, window.gamedata.turn, null as never); // no EW button reads the hexagon
    const button = buttonFor(menu, type, role);
    const enabled = Boolean(button) && window.ShipTooltip.ewStepperCanAct(role, type, ship, target);
    const act = (max: boolean) => { if (enabled && button) button.action.call(menu, max); };

    return (<StepButton
        type="button"
        disabled={!enabled}
        title={button && enabled && typeof button.info === "string" ? button.info : undefined}
        aria-label={`${role === "add" ? "Add" : "Remove"} ${type}${target ? ` on ${target.name}` : ""}`}
        onMouseDown={(e) => e.preventDefault()} // no focus: space would press it again instead of playing the replay
        onClick={() => act(false)}
        onContextMenu={(e) => { e.preventDefault(); act(true); }}
    >{role === "add" ? "+" : "\u2212"}</StepButton>);
}

interface EwBoxProps { ship: Ship }

class EwBox extends React.Component<EwBoxProps> {
    /* The target lines seen since this ship was selected. One taken down to 0 stays, so the line below does not slide under the
       pointer and lose points to the next click, and so the point can be given back. */
    declare seen: Line[];
    declare seenFor: string;
    declare endHover: (() => void) | null;

    constructor(props: EwBoxProps) {
        super(props);
        this.seen = [];
        this.seenFor = "";
        this.endHover = null;
    }

    override componentDidUpdate(before: EwBoxProps) {
        if (before.ship.id !== this.props.ship.id) this.hoverOff();
    }

    override componentWillUnmount() {
        this.hoverOff();
    }

    hoverOff() {
        if (this.endHover) this.endHover();
        this.endHover = null;
    }

    /** Emphasise something on the map while the pointer is on a line: `event` with active true, and false once it leaves. */
    hover(event: string, payload: Record<string, unknown>) {
        const show = (active: boolean) => window.uiEvents.relay(event, { shipId: this.props.ship.id, ...payload, active });
        return {
            onMouseEnter: () => {
                this.hoverOff();
                show(true);
                this.endHover = () => show(false);
            },
            onMouseLeave: () => this.hoverOff()
        };
    }

    targetLines(ship: Ship, editable: boolean): Line[] {
        const current: Line[] = (ship.EW || [])
            .filter((entry: EWEntry) => entry.turn === window.gamedata.turn && TARGET_TYPES.includes(entry.type) && entry.amount > 0)
            .map((entry: EWEntry) => ({ type: entry.type, targetid: entry.targetid }));

        const key = `${ship.id}/${window.gamedata.turn}/${window.gamedata.gamephase}`;
        if (!editable || this.seenFor !== key) this.seen = [];
        this.seenFor = key;
        for (const line of current) {
            if (!this.seen.some((old) => old.type === line.type && old.targetid === line.targetid)) this.seen.push(line);
        }
        return this.seen;
    }

    override render() {
        const { ship } = this.props;
        const editable = canEdit(ship);
        const dew = ship.flight ? window.ew.getFlightDEW(ship) : window.ew.getDefensiveEW(ship);
        const own = ship.flight ? [] : ["CCEW"];
        if (!ship.flight && (window.shipManager.isElint(ship) || window.ew.getBDEW(ship) > 0)) own.push("BDEW");

        const steps = (type: string, value: number, target?: Ship) => (<>
            {editable && <Step role="remove" type={type} ship={ship} target={target} />}
            <Value>{formatEW(value)}</Value>
            {editable && <Step role="add" type={type} ship={ship} target={target} />}
        </>);

        const targets = this.targetLines(ship, editable)
            .map((line) => ({ type: line.type, target: window.gamedata.getShip(line.targetid) }))
            .filter((line) => line.target);

        return (<Box>
            {targets.length > 0 && <Targets>
                {targets.map(({ type, target }) => (
                    <Row key={`${type}-${target.id}`} {...this.hover("EwTargetHighlight", { targetId: target.id, type })}>
                        <Label $color={ewLabelColor(type, ship)}>{type}</Label>
                        <Target title={target.name} onClick={() => {
                            if (!window.shipManager.shouldBeHidden(target)) window.uiEvents.relay("ScrollToShip", { shipId: target.id });
                        }}>{target.name}</Target>
                        {steps(type, window.ShipTooltip.ewValue(type, ship, target), target)}
                    </Row>
                ))}
            </Targets>}
            {own.slice().reverse().map((type) => (
                <Row key={type} {...(type === "BDEW" ? this.hover("EwRangeHover", { type }) : {})}>
                    <Label $color={ewLabelColor(type, ship)}>{type}</Label>
                    <Target as="span" />
                    {steps(type, window.ShipTooltip.ewValue(type, ship))}
                </Row>
            ))}
            <Row title="Defensive EW: the points you have not spent">
                <Label $color={ewLabelColor("DEW", ship)}>DEW</Label>
                <Target as="span" />
                {editable && <Gap />}
                <Value>{formatEW(dew)}</Value>
                {editable && <Gap />}
            </Row>
        </Box>);
    }
}

const Box = styled.div`
    flex: none;
    width: 260px;
    box-sizing: border-box;
    background-color: rgba(0, 0, 0, 0.65);
    border: 1px solid ${theme.colors.scsLine};
    border-bottom: none;
    border-radius: 6px 6px 0 0;
    padding: 3px 0;
    font-family: Arial, sans-serif;
    font-size: 12px;
    color: ${theme.colors.text};
    user-select: none;
    pointer-events: auto;

    /* standing on the icons (WeaponList's BottomBar) */
    @media (max-width: 1500px) {
        border-bottom: 1px solid ${theme.colors.scsLine};
        border-radius: 6px;
    }

    @media (max-width: 1024px), (max-height: 500px) {
        display: none;
    }
`;

const Targets = styled.div`
    max-height: min(168px, 25vh);
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #3c5574 #0d1620;
    margin-bottom: 3px;
    padding-bottom: 3px;
    border-bottom: 1px solid ${theme.colors.scsLine};
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 8px;

    &:hover {
        background-color: rgba(73, 103, 145, 0.25);
    }
`;

const Label = styled.span<{ $color?: string }>`
    flex: 0 0 38px;
    font-size: 11px;
    font-weight: bold;
    color: ${(props) => props.$color};
`;

const Target = styled.span`
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;

    &:empty {
        cursor: default;
    }
`;

const Value = styled.span`
    flex: 0 0 30px;
    text-align: center;
    font-weight: bold;
`;

const StepButton = styled.button`
    flex: 0 0 20px;
    height: 20px;
    padding: 0;
    font: bold 14px/1 Arial, sans-serif;
    color: ${theme.colors.text};
    background-color: rgba(73, 103, 145, 0.35);
    border: 1px solid ${theme.colors.scsLine};
    border-radius: 3px;
    cursor: pointer;

    &:hover:not(:disabled) {
        background-color: rgba(73, 103, 145, 0.75);
    }

    &:disabled {
        opacity: 0.3;
        cursor: default;
    }
`;

const Gap = styled.span`
    flex: 0 0 20px;
`;

export default EwBox;
