import * as React from "react";
import styled from "styled-components";
import theme from "../styled/theme";
import { ewLabelColor, formatEW } from "../shipWindow/ShipWindowEw";
import type { Ship } from "../../../model/ship";
import type { EWEntry } from "../../../types/entries";
import type { MenuButton } from "../../shipTooltipMenu";
import type { ShipTooltipInitialOrdersMenu } from "../../shipTooltipInitialOrdersMenu";

/* The selected ship's electronic warfare above the bottom weapon icons, desktop only (user 2026-12-23): its targets as a
   table in two columns, and under them its own numbers in a row of cells: the EW table of the ship window's design. Each but DEW has − and +; DEW is what is left unspent, never set by hand.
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
                        {editable && <Step role="remove" type={type} ship={ship} target={target} />}
                        <Value>{formatEW(window.ShipTooltip.ewValue(type, ship, target))}</Value>
                        {editable && <Step role="add" type={type} ship={ship} target={target} />}
                    </Row>
                ))}
                {targets.length % 2 === 1 && <EmptyRow />}
            </Targets>}
            <Own>
                <Cell title="Defensive EW: the points you have not spent">
                    <Reading>
                        <Label $color={ewLabelColor("DEW", ship)}>DEW</Label>
                        <Value>{formatEW(dew)}</Value>
                    </Reading>
                </Cell>
                {own.map((type) => (
                    <Cell key={type} {...(type === "BDEW" ? this.hover("EwRangeHover", { type }) : {})}>
                        {editable && <Step role="remove" type={type} ship={ship} />}
                        <Reading>
                            <Label $color={ewLabelColor(type, ship)}>{type}</Label>
                            <Value>{formatEW(window.ShipTooltip.ewValue(type, ship))}</Value>
                        </Reading>
                        {editable && <Step role="add" type={type} ship={ship} />}
                    </Cell>
                ))}
            </Own>
        </Box>);
    }
}

const Box = styled.div`
    flex: none;
    width: 490px;
    max-width: 100%;
    box-sizing: border-box;
    background-color: rgba(0, 0, 0, 0.65);
    border: 1px solid ${theme.colors.scsLine};
    padding: 5px 6px;
    font-family: Arial, sans-serif;
    color: ${theme.colors.text};
    user-select: none;
    pointer-events: auto;

    @media (max-width: 1024px), (max-height: 500px) {
        display: none;
    }
`;

const Targets = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 12px;
    max-height: min(152px, 25vh);
    margin-bottom: 5px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #3c5574 #0d1620;

    @media (max-width: 1250px) {
        grid-template-columns: minmax(0, 1fr);
    }
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    height: 19px;
    box-sizing: border-box;
    padding-left: 4px;
    border-bottom: 1px solid #16273c;

    &:hover {
        background-color: rgba(73, 103, 145, 0.25);
    }
`;

/* Completes the last line of the table when the targets are odd. */
const EmptyRow = styled(Row)`
    &:hover {
        background: none;
    }

    @media (max-width: 1250px) {
        display: none;
    }
`;

const Own = styled.div`
    display: flex;
    flex-wrap: wrap; /* only in a narrow window */
    gap: 4px;
`;

const Cell = styled.div`
    flex: 1 1 0;
    min-width: max-content;
    display: flex;
    height: 21px;
    box-sizing: border-box;
    background-color: ${theme.colors.scsTab};
    border: 1px solid ${theme.colors.scsLine};
`;

const Reading = styled.div`
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    white-space: nowrap;
`;

const Label = styled.span<{ $color?: string }>`
    font-size: 9px;
    font-weight: bold;
    letter-spacing: 0.6px;
    color: ${(props) => props.$color};

    ${Row} > & {
        flex: 0 0 36px;
    }
`;

const Target = styled.span`
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11px;
    color: #c6d8ec;
    cursor: pointer;

    &:hover {
        color: #fff;
    }
`;

const Value = styled.span`
    font-family: ${theme.fonts.mono};
    font-size: 12px;
    color: #fff;

    ${Row} > & {
        flex: 0 0 auto;
        min-width: 22px;
        padding: 0 4px;
        box-sizing: border-box;
        text-align: center;
    }
`;

const StepButton = styled.button`
    flex: 0 0 22px;
    height: 100%;
    padding: 0;
    font: bold 13px/1 Arial, sans-serif;
    color: ${theme.colors.textAccent};
    background: none;
    border: none;
    cursor: pointer;

    &:hover:not(:disabled) {
        color: #fff;
        background-color: rgba(73, 103, 145, 0.6);
    }

    &:disabled {
        opacity: 0.25;
        cursor: default;
    }
`;

export default EwBox;
