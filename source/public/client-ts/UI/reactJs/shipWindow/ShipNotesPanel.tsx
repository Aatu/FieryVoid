import * as React from "react";
import styled from "styled-components";
import theme from "../styled/theme";
import buildComplement from "../helpers/buildComplement";
import type { Ship } from "../../../model/ship";

/*Lobby datasheet (SHIPWINDOW_REDESIGN_PLAN.md Stage 3b) — the always-visible
  replacement for the legacy window's overlap-prone `.notes` column. Two pieces:

  - ManoeuvreStats: the manoeuvre block (TC/TD, Acc/Pivot/Roll, Profile, Ini),
    rendered in the window's ctrl column directly beneath the Hit Chart button
    (user layout decision 2026-07-17: stats left, complement/notes right).
  - ShipNotesPanel (default export): hangar capacity (fighters + default
    shuttles), ship notes, metadata (limited/variant/ISD/custom flags) and
    purchased enhancements. In the grid window it occupies the `ew` grid area —
    the exact place the Electronic Warfare panel has in game.php (feedback
    2026-07-17) — so it reads as the same chrome and can never be obscured by
    ship icon elements. Flight windows render it as a side rail, compact
    windows (mines) as a full-width block.

  Both read the ship object AFTER lobbyEnhancements.apply() has mutated it, so
  enhancement-driven stat changes (Elite Crew initiative, Improved Thrust, ...)
  show live. Rendering is read-only — enhancement mutations stay in
  lobbyEnhancements (blueprints share static data, arch_client_system_shared_reference).*/

/*Transparent stack container - each Block inside is its own dotted-bordered panel
  (feedback 2026-07-17 round 2: Notes gets its own bordered box with a gap below
  Hangar Capacity, exactly like Ship Stats sits below the Hit Chart button; the 4px
  gap matches ControlsArea's).
  $grid: occupies the `ew` grid cell (150px). $full: full-width (compact mine
  windows). Default: 200px side rail (flights).*/
const Rail = styled.div<{ $grid?: boolean; $full?: boolean }>`
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
    line-height: 1.4;
    color: ${theme.colors.textAccent};
    ${props => {
        if (props.$grid) {
            return `
    grid-area: ew;
    justify-self: center;
    align-self: start;
    position: relative; /*above the watermark + ship-click underlay*/
    z-index: 1;
    width: 150px;`;
        }
        if (props.$full) {
            return `
    width: 100%;
    padding: 4px;`;
        }
        return `
    flex: 0 0 auto;
    width: 200px;
    padding: 4px;`;
    }}
`;

const Block = styled.div<{ $gold?: boolean }>`
    background-color: ${theme.colors.panelBgGlass};
    /*$gold: the Enhancements block matches its bronze header border (user request
      2026-07-18) so the whole panel reads as the gold-accented one*/
    border: 1px dotted ${props => props.$gold ? theme.colors.enhLine : theme.colors.line};
    padding: 0 8px 3px;
    /*$gold: the enhancement lines in the gold body text on every window (user request 2026-10-11).
      The grid's EnhancementsPanel got it from its EnhArea wrapper, but a flight's block sits in
      the blue Rail and read blue; set here, both read the same.*/
    ${props => props.$gold ? `color: ${theme.colors.enhText};` : ''}
`;

const BlockTitle = styled.div<{ $gold?: boolean }>`
    /*flex-centred fixed-height bar (user request 2026-07-22): consistent vertical
      centring across every chrome title/header bar in the ship window*/
    display: flex;
    align-items: center;
    box-sizing: border-box;
    min-height: 15px;
    line-height: 1;
    font-size: 8px;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    color: ${props => props.$gold ? theme.colors.enhTitle : theme.colors.text};
    /*shaded header-bar blue (same as the hit chart section names) so the block
      headers stand out against the glass panels (feedback 2026-07-17).
      $gold: muted bronze variant for the Enhancements blocks (user request
      2026-07-18) - stands out from the blue chrome without going garish.*/
    background-color: ${props => props.$gold ? theme.colors.enhBg : 'rgba(73, 103, 145, 0.25)'};
    border-bottom: 1px solid ${props => props.$gold ? theme.colors.enhLine : theme.colors.line};
    margin: 0 -8px 3px;
    padding: 0 6px 0 4px;
`;

const Row = styled.div`
    padding: 1px 0;
`;

const CustomFlag = styled.div`
    padding: 1px 0;
    font-weight: bold;
    /*font-style: italic;*/
    color: ${theme.colors.custom};
`;

/*stat rows read like the Notes lines (feedback round 3): 10px, sentence-case
  labels in the notes blue, values in white*/
const StatRow = styled.div`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px;
    padding-top: 1px;
`;

const StatLabel = styled.span`
    font-size: 10px;
    color: ${theme.colors.textAccent};
    white-space: nowrap;
    margin-left: 5px;    
`;

const StatValue = styled.span<{ $changed?: boolean }>`
    font-family: ${theme.fonts.mono};
    font-size: 10px;
    /*$changed: this turn's live cost differs from the ship's own blueprint figure -
      attached ships, docked LCVs, a reversing submarine (user request 2026-07-26).
      Flagged in the custom-content yellow so a modified cost is never misread as the
      hull's own stat.*/
    color: ${props => props.$changed ? theme.colors.custom : theme.colors.text};
    margin-right: 5px;
`;

/*Manoeuvre block, styled as a sibling of the ctrl buttons and the datasheet panels
  opposite - same 150px width (feedback 2026-07-17: chrome columns symmetric).
  $bare (game.php Ship Stats popup, user request 2026-07-26): rows only. The popup already
  has PopupHolder's frame and drops from a button that says "Ship Stats", so the panel's
  own border and title bar were both saying it twice. Width is kept so the label/value
  columns sit exactly where they do in the lobby block.*/
const StatsPanel = styled.div<{ $bare?: boolean }>`
    width: 150px;
    box-sizing: border-box;
    ${props => props.$bare ? `
    padding: 0;` : `
    background-color: ${theme.colors.panelBgGlass};
    border: 1px dotted ${theme.colors.line};
    padding: 2px 4px 3px;`}
`;

const StatsTitle = styled.div`
    display: flex;
    /*centred, matching the Hit Chart button and every other title bar (user request
      2026-07-22); the bar-graph glyph centres alongside the text*/
    align-items: center;
    box-sizing: border-box;
    min-height: 15px;
    line-height: 1;
    gap: 4px; /*matches the Hit Chart button's icon/label gap so the title lines up*/
    font-size: 8px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    color: ${theme.colors.text};
    /*shaded header-bar blue, matching BlockTitle / the ctrl buttons*/
    background-color: rgba(73, 103, 145, 0.25);
    margin: -2px -4px 2px;
    padding: 0 4px;
    border-bottom: 1px solid ${theme.colors.line};
`;

/*Small CSS bar-graph glyph left of the "Ship Stats" title so the title lines up with
  the Hit Chart button's ⊕ directly above it (user request 2026-07-18). Drawn in CSS
  rather than an emoji to stay monochrome and match the chrome; sized to the 12px
  CtrlIcon footprint so "Ship Stats" starts at the same x as "Hit Chart".
  Exported because game.php's Ship Stats control button reuses the exact same glyph
  (user request 2026-07-26) - one definition, so the button and the block it opens can
  never drift apart.*/
export const StatsIcon = styled.span`
    display: inline-flex;
    align-items: flex-end;
    justify-content: center;
    gap: 1px;
    flex: 0 0 auto;
    width: 12px;
    height: 9px;
    i {
        display: block;
        width: 2px;
        background-color: ${theme.colors.text};
    }
    i:nth-child(1) { height: 45%; }
    i:nth-child(2) { height: 70%; }
    i:nth-child(3) { height: 100%; }
`;

const AgileRow = styled.div`
    text-align: center;
    font-size: 10px;
    color: ${theme.colors.warning};
    padding-top: 2px;
`;

/*Dedicated header for the Enhancements box (user request 2026-07-19): its own styled
  component so it can be tweaked freely without touching the other block titles
  (Notes / Hangar Capacity / Flight Stats). Seeded from the former gold BlockTitle
  ($gold) look, so it starts identical - change anything below to taste.*/
const EnhTitle = styled.div`
    /*flex-centred fixed-height bar (user request 2026-07-22), matching BlockTitle*/
    display: flex;
    align-items: center;
    box-sizing: border-box;
    min-height: 15px;
    line-height: 1;
    font-size: 8px;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    color: ${theme.colors.enhTitle};
    background-color: ${theme.colors.enhBg};
    border-bottom: 1px solid ${theme.colors.enhLine};
    margin: 0 -8px 3px;
    padding: 0 6px 0 4px;
`;

/*Enhancements as a standalone bottom-right grid panel (feedback round 3): keeping it
  out of the `ew` datasheet stack stops long enhancement lists inflating grid row 1
  and pushing Forward away from Primary.*/
const EnhArea = styled.div`
    grid-area: enh;
    justify-self: center;
    align-self: start; /*top of its cell - starts directly below the Starboard section (feedback round 5)*/
    /*>>> ENHANCEMENTS-BOX GAP <<< minimum space above the Enhancements box (between it
      and the Starboard section above), applied on BOTH game.php and the lobby since they
      share this component. Adjust this one value to taste.*/
    margin-top: 0px;
    position: relative; /*above the watermark + ship-click underlay*/
    z-index: 1;
    /*150px on BOTH screens (user 2026-08-02): the game.php box was 130px on the strength of
      "matches the EW panel it sits below", but EwPanel is 150px (ShipWindowEw.js) - as are the
      lobby's datasheet panels in the same column - so 130 was the odd one out and read as a
      narrower box stacked under a wider one. One width for the whole right-hand column; change
      it here and in EwPanel together.*/
    width: 150px;
    box-sizing: border-box;
    font-size: 10px;
    line-height: 1.4;
    color: ${theme.colors.enhText};
`;

/* liveShipStats' result: each figure with its `*Changed` flag; the turn rows only when the movement engine could work them out. */
interface LiveStats {
    profile?: string;
    profileChanged?: boolean;
    initiative?: number;
    initiativeChanged?: boolean;
    turnCost?: string;
    turnDelay?: string;
    turnCostChanged?: boolean;
    turnDelayChanged?: boolean;
}

//legacy parity: TC/TD to two decimals, Profile as defense * 5, Ini raw
const fix2 = (value: number | string) => (typeof value === 'number' ? value.toFixed(2) : value);

//a stat as the window shows it: a lobby officer's change is added at read time (officers.displayStat)
const statOf = (ship: Ship, field: string) => (window.officers ? window.officers.displayStat(ship, field) : (ship as unknown as Record<string, number>)[field] as number); // copy-by-name read of a numeric stat
//OFFICERS_PLAN.md Stage 36: what an Expert Electrician's shunted power adds to a flight this turn - its direct fire's OB ('ob') or its thrust
const shuntOf = (ship: Ship, field: string) => (window.officers && ship.flight ? (field === 'ob' ? window.officers.shuntOb(ship) : window.officers.shuntThrust(ship)) : 0);

const profileText = (front: number, side: number) => (front * 5) + '/' + (side * 5);

//"<thrust> (<rate>)" - the ship tooltip's turn-cost format
const costText = (thrust: number, rate: number) => thrust + ' (' + fix2(rate) + ')';

/*The ship's stats AS THEY STAND THIS TURN, for the game.php Ship Stats popup (user
  request 2026-07-26; the lobby has no game state and keeps the blueprint figures it
  always showed). Every entry is paired with a `*Changed` flag - true when the live figure
  differs from the ship's own blueprint one - which the renderer paints in the custom
  yellow. A stat the SERVER already sends modified (an enhancement-raised initiative, a
  crit-changed rate) is not "changed" by that test and correctly isn't flagged: it IS the
  ship's current stat, and the delta this highlights is the transient one.

  Deliberately NOT live: Accel/decel, Pivot and Roll are flat thrust costs the client
  engine never modifies for ships - combat pivot (x1.5) exists only in the firing phase,
  which only flights may pivot in (movement.canPivot), and game flight windows carry no
  control block at all.*/
const liveShipStats = (ship: Ship) => {
    const manager = window.shipManager;
    if (!manager) return null;

    const stats: LiveStats = {};

    /*PROFILE. The ProfileIncreased critical (marine sabotage, sensor/computer loss) adds
      +1 to EVERY hit-location profile, exactly as weapon.php does at resolution time
      (`$defence += $targetCnC->hasCritical("ProfileIncreased")`) - the crit rides the CnC
      and each one is worth 5%. Deliberately EW-FREE (user request 2026-07-26): defensive
      EW is a per-shot modifier applied on top, not a change to the hull's own profile.
      The map tooltip's "Defence (F/S)" remains the place to read the EW-modified number.*/
    const cnc = manager.systems ? manager.systems.getSystemByName(ship, "CnC") : null;
    const profileMod = (cnc && manager.criticals)
        ? manager.criticals.hasCritical(cnc, "ProfileIncreased")
        : 0;
    stats.profile = profileText(ship.forwardDefense + profileMod, ship.sideDefense + profileMod);
    stats.profileChanged = profileMod !== 0;

    /*INITIATIVE. Nothing to recompute: the server hands us the delta ready-made.
      `iniativeadded` is (this turn's bonus + common modifiers) - the blueprint bonus,
      filled in by ShipClasses::onConstructed expressly "for display to player". It covers
      the sub-speed-5 penalty, the CnC criticals (comms disrupted, reduced initiative,
      tractor-held, hangar ops, LCV launched) and per-hull rules alike. It is non-zero for
      most ships most turns - the speed penalty alone is -10 per point under speed 5 - so
      expect this row to be yellow far more often than the others.*/
    const iniMod = ship.iniativeadded || 0;
    stats.initiative = (ship.iniativebonus || 0) + iniMod;
    stats.initiativeChanged = iniMod !== 0;

    /*TURN COST / TURN DELAY. Arithmetic mirrors the ship tooltip's (UI/ShipTooltip.js,
      itself a copy of movement.js calculateRequiredThrust) so the two readouts can never
      disagree: `ceil(speed x rate)` THRUST, a turn never costing less than 1, plus a flat
      +1 per docked LCV; the rate from getTurnCost/getTurnDelayCost already carries any
      attached ships; a submarine reversing pays 1.33x on the turn (but not the delay).
      Skipped when the engine or the ship's movement history is missing - every figure
      derives from the last committed move - leaving the blueprint rates on show.*/
    const move = manager.movement;
    if (move && typeof move.getTurnCost === 'function' && ship.movement && ship.movement.length > 0) {
        const speed = move.getSpeed(ship);
        const lcv = move.getDockedLcvTurnSurcharge(ship);

        const delayRate = move.getTurnDelayCost(ship);
        //turn rate first, THEN the sub penalty, THEN the speed multiply - the tooltip's
        //exact operand order, so no float rounding can flip a ceil() between the two
        let turnRate = move.getTurnCost(ship);
        if (ship.submarine && move.isGoingBackwards(ship)) turnRate = turnRate * 1.33;

        const turnCost = Math.max(1, Math.ceil(speed * turnRate)) + lcv;
        /*ELITE / POOR CREW: the flat crew modifier on the DELAY only (-1 per Elite level, floored
          at 1; +1 per Poor level) - a crew's training does not change a turn's thrust cost. Same
          order as movement.js calculateTurndelayAtMove: crew first, LCV surcharge after.*/
        //OFFICERS_PLAN.md Stage 30: an Expert Quartermaster's +10% on the raw delay first (movement.js getQuartermasterTurnDelay)
        const rawDelay = Math.ceil(speed * delayRate);
        const turnDelay = move.applyCrewTurnDelay(ship,
            typeof move.getQuartermasterTurnDelay === 'function' ? move.getQuartermasterTurnDelay(ship, rawDelay) : rawDelay) + lcv;

        /*thrust for this turn, with the rate it came from in parens - the ship tooltip's
          format. One deliberate divergence: the parenthesised turn rate here is the
          EFFECTIVE one (post sub-reversing 1.33x), so the row's own arithmetic reads
          straight; the tooltip prints the unmodified rate beside the modified thrust.*/
        stats.turnCost = costText(turnCost, turnRate);
        stats.turnDelay = costText(turnDelay, delayRate);

        /*Highlight test compares the WHOLE rendered string against the one the hull's own
          rate alone would produce (no attached ships, no docked LCVs, no sub penalty).
          Comparing only the thrust missed the Primus-with-attached-claw case (game 4072,
          user report 2026-07-26): a rate raised from e.g. 1.33 to 1.83 can still ceil() to
          the same thrust at low speed, so the row displayed a changed rate in plain white.
          Speed is common to both sides, so speed alone still can never light the row up.*/
        stats.turnCostChanged = stats.turnCost !== costText(Math.max(1, Math.ceil(speed * ship.turncost)), ship.turncost);
        stats.turnDelayChanged = stats.turnDelay !== costText(Math.ceil(speed * ship.turndelaycost), ship.turndelaycost);
    }

    return stats;
};

//Bases don't manoeuvre: only their Profile is relevant (feedback 2026-07-17),
//so the movement rows are dropped for them.
//`live` (game.php Ship Stats popup): show the stats as they stand THIS turn instead of
//the blueprint ones, yellowing whatever the game state has moved. Each row falls back to
//its blueprint figure on its own if the live one couldn't be worked out.
//`bare`: rows only, no title bar or panel frame - for the popup, whose own frame and
//button already carry both.
//            {Boolean(ship.agile) && <AgileRow>Agile ship</AgileRow>} Can re-add if we want the Agile notification here too
export const ManoeuvreStats = ({ ship, live, bare }: { ship: Ship; live?: boolean; bare?: boolean }) => {
    const mobile = !ship.base;
    const now = live ? liveShipStats(ship) : null;
    return (
        <StatsPanel $bare={bare}>
            {!bare && <StatsTitle><StatsIcon><i /><i /><i /></StatsIcon>Ship Stats</StatsTitle>}
            {/*turn, accel, pivot and roll through statOf: a lobby Expert Navigator's change at read time*/}
            {mobile && <StatRow><StatLabel>Turn cost</StatLabel><StatValue $changed={Boolean(now && now.turnCostChanged)}>{now && now.turnCost ? now.turnCost : fix2(statOf(ship, 'turncost'))}</StatValue></StatRow>}
            {mobile && <StatRow><StatLabel>Turn delay</StatLabel><StatValue $changed={Boolean(now && now.turnDelayChanged)}>{now && now.turnDelay ? now.turnDelay : fix2(ship.turndelaycost)}</StatValue></StatRow>}
            {mobile && <StatRow><StatLabel>Accel/decel</StatLabel><StatValue>{statOf(ship, 'accelcost')}</StatValue></StatRow>}
            {mobile && <StatRow><StatLabel>Pivot</StatLabel><StatValue>{statOf(ship, 'pivotcost')}</StatValue></StatRow>}
            {mobile && <StatRow><StatLabel>Roll</StatLabel><StatValue>{statOf(ship, 'rollcost')}</StatValue></StatRow>}
            <StatRow><StatLabel>Profile - Front / Side</StatLabel><StatValue $changed={Boolean(now && now.profileChanged)}>{now ? now.profile : (window.officers ? profileText(window.officers.displayStat(ship, 'forwardDefense'), window.officers.displayStat(ship, 'sideDefense')) : profileText(ship.forwardDefense, ship.sideDefense))}</StatValue></StatRow>
            {mobile && <StatRow><StatLabel>Initiative</StatLabel><StatValue $changed={Boolean(now && now.initiativeChanged)}>{now ? now.initiative : (window.officers ? window.officers.displayIniativeBonus(ship) : ship.iniativebonus)}</StatValue></StatRow>}

        </StatsPanel>
    );
};

//standalone bottom-right Enhancements panel for the grid window (both the lobby and
//game.php, 2026-07-19); the rail keeps its inline block for flight/mine variants (no
//grid there)
export const EnhancementsPanel = ({ ship }: { ship: Ship }) => {
    const enhLines = splitHtmlLines(ship.enhancementTooltip);
    const officerLine = officerSummaryLine(ship);
    if (enhLines.length === 0 && !officerLine) return null;
    return (
        <EnhArea>
            <Block $gold>
                <EnhTitle>Enhancements</EnhTitle>
                {enhLines.map((line, i) => <Row key={`enh-${i}`}>{line}</Row>)}
                {officerLine && <Row key="officers">{officerLine}</Row>}
            </Block>
        </EnhArea>
    );
};

/* OFFICERS_PLAN.md §4.7 - the officers' ONE line in the gold Enhancements box, "Officers (2)", the way the
   per-system refits get "System Enhancements (n)" (user request 2026-10-11, replacing a list of names
   under a sub-title of their own): who they are and how they fare is on each post's own tooltip and
   insignia. Last, after the enhancement lines. Own team only, through officers.listFor (D4) - so, unlike
   the refit line, it never needs taking back out of anything the server sends an enemy. */
export const officerSummaryLine = (ship: Ship | null | undefined) => ((window.officers && ship) ? window.officers.summaryLine(ship) : null);

const splitHtmlLines = (text: string | null | undefined) =>
    (text || '')
        .split(/<br\s*\/?>/i)
        .map(line => line.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim())
        .filter(Boolean);

interface ShipNotesPanelProps {
    ship: Ship;
    full?: boolean;
    grid?: boolean;
    hideEnhancements?: boolean;
}

class ShipNotesPanel extends React.Component<ShipNotesPanelProps> {

    override render() {
        //hideEnhancements: the lobby grid window shows enhancements in the standalone
        //bottom-right EnhancementsPanel instead (feedback round 3)
        const { ship, full, grid, hideEnhancements } = this.props;

        const complement = buildComplement(ship);
        const noteLines = splitHtmlLines(ship.notes);
        const enhLines = hideEnhancements ? [] : splitHtmlLines(ship.enhancementTooltip);
        const officerLine = hideEnhancements ? null : officerSummaryLine(ship);

        const meta: string[] = [];
        if (ship.limited && ship.limited != 0) meta.push("Limited: " + ship.limited + "%");
        if (ship.variantOf) {
            const occ = ship.occurence
                ? ship.occurence.charAt(0).toUpperCase() + ship.occurence.slice(1) + " "
                : "";
            meta.push(occ + "variant of " + ship.variantOf);
        }
        if (ship.isd) meta.push("In-Service (ISD): " + ship.isd);

        let customFlag: string | null = null;
        if (ship.unofficial === 'S') customFlag = "Semi-Custom";
        else if (ship.unofficial) customFlag = "Custom";

        const hasNotesBlock = noteLines.length > 0 || meta.length > 0 || customFlag;

        return (
            <Rail $full={full} $grid={grid}>
                {ship.flight && (
                    <Block>
                        <BlockTitle>Flight Stats</BlockTitle>
                        <StatRow><StatLabel>Armor F/S/A</StatLabel><StatValue>{window.shipManager.systems.getFlightArmour(ship)}</StatValue></StatRow>
                        <StatRow><StatLabel>Offensive bonus</StatLabel><StatValue>{(statOf(ship, 'offensivebonus') + shuntOf(ship, 'ob')) * 5}</StatValue></StatRow>
                        {/*flights carry forwardDefense/sideDefense exactly like ships (the
                           lobby resets them from the blueprint on edit, and FtrPetals-style
                           systems mutate them live), so the profile reads the same way as
                           ManoeuvreStats' - user request 2026-07-23*/}
                        <StatRow><StatLabel>Profile - Front / Side</StatLabel><StatValue>{ship.forwardDefense * 5}/{ship.sideDefense * 5}</StatValue></StatRow>
                        <StatRow><StatLabel>Thrust</StatLabel><StatValue>{statOf(ship, 'freethrust') + shuntOf(ship, 'thrust')}</StatValue></StatRow>
                        <StatRow><StatLabel>Turn Cost / Delay</StatLabel><StatValue>{ship.turncost} / {ship.turndelaycost == 0 ? 0 : ship.turndelaycost}</StatValue></StatRow>
                        {<StatRow><StatLabel>Accel. / Pivot / Roll</StatLabel><StatValue>{ship.accelcost} / {ship.pivotcost} / {ship.rollcost}</StatValue></StatRow>}                                            
                        <StatRow><StatLabel>Initiative</StatLabel><StatValue>{statOf(ship, 'iniativebonus')}</StatValue></StatRow>
                    </Block>
                )}

                {complement.length > 0 && (
                    <Block>
                        <BlockTitle>Hangar Capacity</BlockTitle>
                        {complement.map((line, i) => <Row key={`comp-${i}`}>{line}</Row>)}
                    </Block>
                )}

                {hasNotesBlock && (
                    <Block>
                        <BlockTitle>Notes</BlockTitle>
                        {noteLines.map((line, i) => <Row key={`note-${i}`}>{line}</Row>)}
                        {meta.map((line, i) => <Row key={`meta-${i}`}>{line}</Row>)}
                        {customFlag && <CustomFlag>{customFlag}</CustomFlag>}
                    </Block>
                )}

                {(enhLines.length > 0 || officerLine) && (
                    <Block $gold>
                        <EnhTitle>Enhancements</EnhTitle>
                        {enhLines.map((line, i) => <Row key={`enh-${i}`}>{line}</Row>)}
                        {officerLine && <Row key="officers">{officerLine}</Row>}
                    </Block>
                )}
            </Rail>
        );
    }
}

export default ShipNotesPanel;
