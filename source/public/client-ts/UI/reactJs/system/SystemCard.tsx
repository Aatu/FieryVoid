import * as React from "react";
import styled from "styled-components";
import theme from "../styled/theme";
import placeTooltip, { EDGE } from "../helpers/placeTooltip";
import { parseRulesText, briefCount, rulesBlocks, boldSegments } from "../helpers/rulesText";
import type { RulesBlock, RulesItem } from "../helpers/rulesText";
import type { Box } from "../helpers/besideWindow";
import type { ShipSystem } from "../../../model/shipSystem";

/* What SystemInfo hands the card and its pieces (types from SystemInfo.js's usage). */
export type ChipKind = "class" | "damage" | "flag";
export interface ChipItem {
    kind: ChipKind;
    label: string;
    color?: string;
}
export interface StructureProps {
    remaining: number;
    max: number;
    crit?: boolean;
}
export interface CellItem {
    label: string;
    value: unknown; // printed through String()
    crit?: boolean;
}
export interface CritLine {
    key: string;
    count: number;
    text: React.ReactNode;
    until?: string;
}
export interface ShotRowItem {
    label: React.ReactNode;
    pct?: number | string | null;
    note?: string;
}
export interface ModeItem {
    name: React.ReactNode;
    active?: boolean;
}
export interface ProfileRow {
    label: unknown; // printed through String()
    value?: unknown;
    big?: boolean;
    aux?: React.ReactNode;
    crit?: boolean;
    fc?: unknown;
    modes?: ModeItem[];
}
type RuleKind = RulesItem["kind"] | "table";

interface SystemCardProps {
    subject: ShipSystem; // the system shown: compared by identity (touch mode) and read by briefCount
    boundingBox: Box;
    avoidBox: Box | null | undefined;
    closeEvent?: string;
    name: React.ReactNode;
    id?: string | number | null;
    chips?: ChipItem[];
    rules?: string | null;
    footer?: React.ReactNode;
    children?: React.ReactNode;
}

interface SystemCardState {
    shift: boolean;
}

/* THE SYSTEM TOOLTIP AS A DATASHEET CARD (user choice 2026-11-08, from a set of options: the Datasheet look,
   "Brief + Shift" for long rules text, the platform UI face, square corners).

   SystemInfo.js decides WHAT a system says; this file decides how it is drawn, where it goes and how much of the
   rules text shows.
   - Built like the ship window it pops out of: square, framed in the SCS line, a header band carrying the class
     chips, structure as the SCS box track, fire control in three cells, numbers in Consolas.
   - One section order on every system: status, criticals, called shot, officers and numbers - what the player
     hovered to learn - then the rules text, then the resolution priority. The old box drew criticals and the
     called-shot chances AFTER the rules, so on a long system they were the first lines pushed off the screen.
   - The rules text shows its first lines and a "+N more" row until Shift is held. Shift is tracked for the
     whole page (below), so a card that opens while it is already down opens expanded.
   - Measured, then placed (helpers/placeTooltip): next to the icon, on the side facing the ship window's middle
     (2026-12-06; until then beside the whole window), else above or below it, never off the screen. A card still too tall opens WIDE - numbers on the left, the rules flowing into as many columns as they need.
   - As wide as its content, between CARD_MIN_WIDTH and CARD_WIDTH (user request 2026-11-12): a system with little to
     say draws a narrow card, and rules text wraps at the full width.
   - Drawn at CARD_ZOOM on every screen (2026-11-23; from 2026-11-12 only a smaller screen shrank it), by CSS zoom on the Scaled wrapper inside the frame
     rather than a transform: zoom scales the LAYOUT, so text renders at its real size and box edges still land on
     whole device pixels. The frame itself is not zoomed, so its left/top, offsetWidth and offsetHeight are screen px;
     an element INSIDE the wrapper reports offsetWidth/offsetHeight in its own unzoomed px (multiply by the zoom for
     screen px), while its getBoundingClientRect is on screen px in Chrome and Firefox (see snapTracks for older zoom).
   - Opened by a touch long-press (SystemIcon), it shows everything, stays up when the finger lifts, scrolls,
     and closes on the next tap outside it.
   - Opacity is two hand-tuned constants (CARD_OPACITY on the whole card, CARD_BG_OPACITY on its fills; user request
     2026-12-06). Keep CARD_OPACITY near 1: it fades every letter, as the old box's opacity 0.8 did (the
     alpha-compounding trap, project_visual_unification); see-through belongs in CARD_BG_OPACITY.
   - The lobby's gamesNew.css sets Arial on EVERY element (* {...}), which beats an inherited face, so the face
     goes on each element here and the Consolas parts take theirs back with a doubled class (&&). */

/* The structure track: one box per point, always ONE full-width row - the boxes widen or narrow to fill it (user choice
   2026-11-09: a 6-box Twin Array draws wide boxes, a Structure block thin ones). Past TRACK_MAX boxes the plain bar
   takes over.
   Every box is placed on whole DEVICE pixels after the card is placed (snapTracks, 2026-11-12). Laid out by CSS alone,
   a 2px gap on a 110% screen is 2.2 device px, and each one rounded to 2 or 3 depending on where it fell - the
   "random gaps" the user reported, which no TRACK_MAX could fix. Snapped, every gap is the same width and the boxes
   differ by at most one device pixel. */
const TRACK_MAX = 120;
const TRACK_WIDE_GAPS = 60;  //up to this many boxes the gaps are 2px; past it 1px, so the boxes keep some width
const TRACK_MIN_BOX = 6;     //a track keeps its boxes at least this wide: a long track holds a narrow card open
const trackGap = (count: number) => count > TRACK_WIDE_GAPS ? 1 : 2;
const TOUCH_WINDOW = 1500;   //ms after SystemIcon's touchstart stamp within which a new card counts as opened by touch
/* The card's width inside its frame (2026-11-12): as wide as its content, between these two. The 10px padding either side
   leaves CARD_WIDTH - 20 for the content - the 284px pane the wide layout's numbers keep (WIDE_LEFT). */
const CARD_WIDTH = 304;
const CARD_MIN_WIDTH = 198;
/* The card's zoom on EVERY screen (user request 2026-11-23: at full size the card hid too much of the map, e.g. the
   firing arcs). It was the small-screen size: from 2026-11-12 the zoom followed the screen (1 at 1024 x 640 and up,
   down to a 0.75 floor); now every screen gets that floor. 0.75 puts body text at 9px - the legibility floor. */
const CARD_ZOOM = 0.75;
/* Hand-tuned see-through (user request 2026-12-06), so the map shows through a card lying beside its icon:
   CARD_OPACITY fades the WHOLE card - text, chips and frame with it (1 = solid); CARD_BG_OPACITY is the alpha of the
   fills alone (the panel and its header band), the text staying as solid as CARD_OPACITY leaves it. The two multiply:
   the panel shows at CARD_OPACITY x CARD_BG_OPACITY. */
const CARD_OPACITY = 0.95;
const CARD_BG_OPACITY = 0.9;
const zoomWorks = () => typeof CSS !== "undefined" && Boolean(CSS.supports) && CSS.supports("zoom", "0.5");
/* x the settings dialog's "System tooltip size" (gameOptions systemCardSize, 2026-12-02): 100% = CARD_ZOOM. Without
   gameOptions (the lobby, a harness) the standing size. */
const playerScale = () => {
    try {
        const percent = window.gameOptions ? Number(window.gameOptions.get("systemCardSize")) : 100;
        return percent > 0 ? percent / 100 : 1;
    } catch (e) {
        return 1;
    }
};
const cardZoom = () => zoomWorks() ? Math.round(CARD_ZOOM * playerScale() * 1000) / 1000 : 1;
const WIDE_LEFT = 284;       //the numbers pane when the card opens wide
const WIDE_COLUMN = 296;     //one rules column when the card opens wide
const WIDE_GAP = 18;
const WIDE_MAX_COLUMNS = 4;
const FC_LABELS = ["Ftr", "Med", "Cap"];

/* THE TYPE SCALE - three sizes and no others (user feedback 2026-11-08: the first build used eight, 8.5px to 16px, and
   read as uneven). Emphasis comes from weight and colour instead: the damage figure is bold white, not bigger. */
const SIZE = {
    micro: "10px",   //uppercase labels, chips, section heads, the footer, the "+N more" row
    body: "12px",    //every value and every line of text
    title: "13px",   //the system's name
};

/* rgba() of a 6-digit theme colour, so a tint stays tied to its token */
const tint = (hex: string, alpha: number) => {
    const n = parseInt(String(hex).slice(1, 7), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/* a theme colour mixed toward white, so chip text reads on the dark header band whatever the class colour */
const lighten = (hex: string, amount: number) => {
    const n = parseInt(String(hex).slice(1, 7), 16);
    const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
    return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
};

/* Is Shift down? One page-wide tracker: keyboard events, plus the shiftKey every mouseover carries, so the state
   is right the moment the pointer reaches an icon. Window blur clears it (a key released in another window). */
let shiftDown = false;
type ShiftWatcher = (down: boolean) => void;
const shiftWatchers = new Set<ShiftWatcher>();
const setShift = (down: boolean) => {
    if (down === shiftDown) return;
    shiftDown = down;
    shiftWatchers.forEach(watcher => watcher(down));
};
const watchShift = (watcher: ShiftWatcher) => {
    shiftWatchers.add(watcher);
    return () => shiftWatchers.delete(watcher);
};
if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("keydown", event => { if (event.key === "Shift") setShift(true); }, true);
    window.addEventListener("keyup", event => { if (event.key === "Shift") setShift(false); }, true);
    window.addEventListener("mouseover", event => setShift(Boolean(event.shiftKey)), true);
    window.addEventListener("blur", () => setShift(false));
}

/* The card a touch long-press has pinned, if any. SystemIcon asks on release: with a pinned card up it leaves the
   hover alone (the card closes itself on the next tap); with none - a click menu holds the tooltip root, say - it
   clears the hover on release as it always did. */
let pinnedCard: SystemCard | null = null;
export const isCardPinned = () => pinnedCard !== null;

/* ── text helpers ── */
export const minusSign = (value: unknown) => String(value).replace(/^-(?=\d)/, "−");    //"-5" -> "−5"
export const rangeDash = (value: unknown) => String(value).replace(/(\d)-(\d)/g, "$1–$2"); //"24-60" -> "24–60"
const looksNumeric = (value: unknown) => /\d/.test(String(value)) && String(value).length <= 16;

/* A data value as the server writes it: <br> breaks lines, <b>..</b> is bold, everything else is text. */
export const RichText = ({ text }: { text: unknown }) => String(text == null ? "" : text).split(/<br\s*\/?>/i).map((line, i) => (
    <React.Fragment key={i}>
        {i > 0 && <br />}
        {boldSegments(line).map((segment, j) => segment.bold
            ? <b key={j}>{segment.text}</b>
            : <React.Fragment key={j}>{segment.text}</React.Fragment>)}
    </React.Fragment>
));

/* ── frame ── */
const Card = styled.div<{ $pinned: boolean }>`
    position: absolute;
    z-index: 20000;
    width: max-content;
    color: ${theme.colors.text};
    background-color: ${tint(theme.colors.panelBg, CARD_BG_OPACITY)};
    opacity: ${CARD_OPACITY};
    border: 1px solid ${theme.colors.line};
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.55);
    border-radius: 4px;
    text-align: left;
    /*A hover card never takes the pointer: it cannot be reached anyway, and it must not swallow clicks. A card
      pinned by touch takes it back, to scroll.*/
    pointer-events: ${props => props.$pinned ? "auto" : "none"};
    overflow-x: hidden;
    overflow-y: ${props => props.$pinned ? "auto" : "hidden"};
    ${props => props.$pinned ? `
        touch-action: pan-y;
        overscroll-behavior: contain;
        & [data-head] { position: sticky; top: 0; z-index: 1; }
    ` : ""}

    &, & * {
        box-sizing: border-box;
        font-family: ${theme.fonts.ui};
    }

    &[data-wide] [data-scale] { max-width: none; }
    &[data-wide] [data-body] { display: flex; align-items: flex-start; gap: ${WIDE_GAP}px; }
    &[data-wide] [data-left] { flex: none; width: ${WIDE_LEFT}px; }
    &[data-wide] [data-rules] { flex: none; margin-top: 0; column-gap: ${WIDE_GAP}px; }
`;

/* everything inside the frame: what layout() zooms (CARD_ZOOM), and what sets the card's width */
const Scaled = styled.div`
    width: max-content;
    min-width: ${CARD_MIN_WIDTH}px;
    max-width: ${CARD_WIDTH}px;
    font-size: ${SIZE.body};
    line-height: 1.4;
`;

const Head = styled.div`
    padding: 6px 10px 7px;
    background-color: ${tint(theme.colors.card, CARD_BG_OPACITY)};
    border-bottom: 1px solid ${theme.colors.line};
`;

const Title = styled.div`
    display: flex;
    align-items: baseline;
    gap: 8px;
`;

const Name = styled.span`
    flex: 1;
    min-width: 0;
    font-size: ${SIZE.title};
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
`;

const Id = styled.span`
    font-size: ${SIZE.micro};
    color: ${theme.colors.textDim};
    white-space: nowrap;
    && { font-family: ${theme.fonts.mono}; }
`;

const Chips = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 5px;
    margin-top: 5px;
`;

/* Three kinds of chip, three looks, so they never read as one another (user request 2026-11-08):
   - "class":  the weapon class - FILLED in the class colour (theme.chips.weaponClass, from its animation colour);
   - "damage": the damage type - OUTLINED in the type's colour (theme.chips.damageType);
   - "flag":   a property such as Uninterceptable - a faint accent chip (user preference 2026-11-08: the boxless
               diamond tried in its place was reverted). */
const chipLook = (kind: ChipKind | undefined, color: string) => {
    if (kind === "flag") return `
        color: ${theme.colors.accent};
        background-color: ${tint(theme.colors.accent, 0.08)};
        border: 1px solid ${tint(theme.colors.accent, 0.55)};
    `;
    if (kind === "damage") return `
        color: ${lighten(color, 0.3)};
        border: 1px solid ${tint(color, 0.75)};
    `;
    return `
        color: ${lighten(color, 0.45)};
        background-color: ${tint(color, 0.18)};
        border: 1px solid ${tint(color, 0.6)};
    `;
};

const Chip = styled.span<{ $kind?: ChipKind; $color?: string }>`
    padding: 0 6px;
    font-size: ${SIZE.micro};
    font-weight: 600;
    line-height: 15px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    border: 1px solid transparent;
    ${props => chipLook(props.$kind, props.$color || theme.chips.neutral)}
`;

const Body = styled.div`
    padding: 8px 10px 9px;
`;

const Left = styled.div`
    display: grid;
    gap: 8px;
`;

const Foot = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 10px;
    padding: 4px 10px 5px;
    border-top: 1px solid ${theme.colors.rule};
    font-size: ${SIZE.micro};
    color: ${theme.colors.textDim};
`;

const FootMono = styled.span`
    && { font-family: ${theme.fonts.mono}; }
`;

/* ── the pieces SystemInfo assembles ── */
export const Lab = styled.span`
    font-size: ${SIZE.micro};
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${theme.colors.textDim};
`;

export const SectionLabel = styled.div<{ $gold?: boolean }>`
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
    font-size: ${SIZE.micro};
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: ${props => props.$gold ? theme.colors.enhTitle : theme.colors.accent};

    &::after {
        content: "";
        flex: 1;
        height: 1px;
        background-color: ${props => props.$gold ? theme.colors.enhLine : theme.colors.rule};
    }
`;

//$minWidth: what the track needs for TRACK_MIN_BOX boxes (never past the full pane), which holds a narrow card open
const StructRow = styled.div<{ $minWidth?: number }>`
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: 4px;
    align-items: baseline;
    min-width: ${props => props.$minWidth || 0}px;
`;

const Num = styled.span`
    font-size: ${SIZE.body};
    color: ${theme.colors.text};
    && { font-family: ${theme.fonts.mono}; }
`;

const Of = styled.span`
    color: ${theme.colors.textDim};
    && { font-family: ${theme.fonts.mono}; }
`;

/* The grid is where the boxes sit until snapTracks places each one on device pixels (absolutely, inside the track). */
const Track = styled.span<{ $count: number }>`
    position: relative;
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(${props => props.$count}, minmax(0, 1fr));
    column-gap: ${props => trackGap(props.$count)}px;
    height: 10px;
`;

const TrackBox = styled.i<{ $lost?: boolean; $crit?: boolean }>`
    height: 10px;
    background-color: ${props => props.$lost ? "transparent" : (props.$crit ? theme.colors.healthCrit : theme.colors.healthOk)};
    box-shadow: ${props => props.$lost ? `inset 0 0 0 1px ${tint(theme.colors.line, 0.6)}` : "none"};
`;

const Bar = styled.span`
    grid-column: 1 / -1;
    height: 8px;
    background-color: ${tint(theme.colors.line, 0.12)};
    box-shadow: inset 0 0 0 1px ${tint(theme.colors.line, 0.45)};
`;

const BarFill = styled.i<{ $crit?: boolean }>`
    display: block;
    height: 100%;
    background-color: ${props => props.$crit ? theme.colors.healthCrit : theme.colors.healthOk};
`;

/* The SCS structure track: one box per point, lost boxes hollow, orange once the system holds criticals (the
   ship window's own health-bar rule). */
export const Structure = ({ remaining, max, crit }: StructureProps) => {
    const left = Math.max(0, remaining);
    const track = max > 0 && max <= TRACK_MAX;
    const minWidth = track ? Math.min(CARD_WIDTH - 20, max * TRACK_MIN_BOX + (max - 1) * trackGap(max)) : 0;
    return (
        <StructRow $minWidth={minWidth}>
            <Lab>Structure</Lab>
            <Num>{left}<Of>/{max}</Of></Num>
            {track
                ? <Track data-track="" $count={max}>{Array.from({ length: max }, (_, i) => <TrackBox key={i} $lost={i >= left} $crit={crit} />)}</Track>
                : <Bar><BarFill $crit={crit} style={{ width: (max > 0 ? 100 * left / max : 0) + "%" }} /></Bar>}
        </StructRow>
    );
};

const CellRow = styled.div<{ $count: number }>`
    display: grid;
    grid-template-columns: repeat(${props => props.$count}, minmax(0, 1fr));
    border: 1px solid ${theme.colors.rule};
`;

/* label over value, both centred, kept tight (user feedback 2026-11-08: the first cells were oversized for a "2") */
const Cell = styled.div`
    display: grid;
    justify-items: center;
    min-width: 0;
    padding: 2px 6px 3px;
    text-align: center;
    line-height: 1.3;

    & + & { border-left: 1px solid ${theme.colors.rule}; }
`;

/* $crit (user request 2026-11-16): a critical in force changes this stat (SystemInfo critStats) - its value is drawn
   in the critical orange (--fv-crit / theme healthCrit, the structure track's crit colour) so the player sees WHAT was
   affected; the Criticals block above says how. Applies to a cell's value and a profile row's value alike. */
const CellValue = styled.span<{ $crit?: boolean }>`
    max-width: 100%;
    font-size: ${SIZE.body};
    color: ${props => props.$crit ? theme.colors.healthCrit : theme.colors.text};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    && { font-family: ${theme.fonts.mono}; }
`;

//cells: { label, value, crit? }
export const Cells = ({ cells }: { cells: CellItem[] }) => (
    <CellRow $count={cells.length}>
        {cells.map((cell: CellItem) => (
            <Cell key={cell.label}>
                <Lab>{cell.label}</Lab>
                <CellValue $crit={cell.crit} title={String(cell.value)}>{String(cell.value)}</CellValue>
            </Cell>
        ))}
    </CellRow>
);

const CritRow = styled.div`
    display: flex;
    align-items: baseline;
    gap: 7px;
    padding: 3px 8px;
    color: ${theme.colors.text};
    background-color: ${tint(theme.colors.healthCrit, 0.13)};
    border-left: 3px solid ${theme.colors.healthCrit};

    & + & { margin-top: 2px; }
`;

const CritCount = styled.span`
    font-size: ${SIZE.body};
    font-weight: 700;
    color: ${theme.colors.healthCrit};
    && { font-family: ${theme.fonts.mono}; }
`;

const CritUntil = styled.span`
    color: ${theme.colors.textDim};
`;

export const Criticals = ({ lines }: { lines: CritLine[] }) => (
    <div>
        {lines.map((line: CritLine) => (
            <CritRow key={line.key}>
                {line.count > 1 && <CritCount>{"×" + line.count}</CritCount>}
                <span>{line.text}{line.until && <CritUntil>{" " + line.until}</CritUntil>}</span>
            </CritRow>
        ))}
    </div>
);

const ShotRow = styled.div`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    padding: 2px 0;

    & + & { border-top: 1px dotted ${theme.colors.rule}; }
`;

const ShotPct = styled.b`
    font-size: ${SIZE.body};
    font-weight: 700;
    color: ${theme.colors.text};
    && { font-family: ${theme.fonts.mono}; }
`;

const ShotNote = styled.span`
    color: ${theme.colors.textDim};
    text-align: right;
`;

/* rows: { label, pct } for a chance to hit, { label, note } for why there is none, { label } for a line alone */
export const CalledShot = ({ title, rows }: { title: React.ReactNode; rows: ShotRowItem[] }) => (
    <div>
        <SectionLabel>{title}</SectionLabel>
        {rows.map((row: ShotRowItem, i: number) => (
            <ShotRow key={i}>
                <span>{row.label}</span>
                {row.pct !== undefined && row.pct !== null
                    ? <ShotPct>{row.pct}%</ShotPct>
                    : (row.note ? <ShotNote>{row.note}</ShotNote> : null)}
            </ShotRow>
        ))}
    </div>
);

/* The officers block wears the gold set, like every enhancement surface (OFFICERS_PLAN.md D12). */
export const OfficerLine = styled.div<{ $out?: boolean }>`
    color: ${props => props.$out ? theme.colors.textDim : theme.colors.enhText};

    & + & { margin-top: 2px; }
`;

export const OfficerLabel = styled.span`
    font-weight: 700;
    color: ${theme.colors.enhTitle};
`;

//the label column is as wide as its longest label (a 92px floor came out 2026-11-12: it held short-label cards wide)
const ProfGrid = styled.div`
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 10px;
    row-gap: 2px;
    align-items: baseline;
`;

const ProfLab = styled(Lab)<{ $sub?: boolean }>`
    max-width: 150px;
    ${props => props.$sub ? "padding-left: 8px;" : ""}
`;

//$big (the damage figure) is set apart by weight and colour, not size - see SIZE; $crit: see CellValue
const ProfVal = styled.span<{ $big?: boolean; $crit?: boolean; $mono?: boolean }>`
    font-size: ${SIZE.body};
    font-weight: ${props => props.$big ? 700 : 400};
    color: ${props => props.$crit ? theme.colors.healthCrit : (props.$big ? theme.colors.text : theme.colors.textAccent)};
    ${props => props.$mono ? `&& { font-family: ${theme.fonts.mono}; }` : ""}
`;

const Aux = styled.span`
    margin-left: 6px;
    font-size: ${SIZE.micro};
    color: ${theme.colors.textDim};
`;

const ModeName = styled.span<{ $active?: boolean }>`
    color: ${props => props.$active ? theme.colors.text : theme.colors.textDim};
    font-weight: ${props => props.$active ? 600 : 400};
`;

const ModeGap = styled.span`
    color: ${theme.colors.textDim};
`;

/* Every firing mode, the one in use bright and the others dim (user feedback 2026-11-08: "Normal  1 of 2" read as a
   loading count). Drawn in the text face - mode names are words. */
const Modes = ({ modes }: { modes: ModeItem[] }) => modes.map((mode: ModeItem, i: number) => (
    <React.Fragment key={i}>
        {i > 0 && <ModeGap>{" · "}</ModeGap>}
        <ModeName $active={mode.active}>{mode.name}</ModeName>
    </React.Fragment>
));

const FcBox = styled.span`
    display: inline-grid;
    grid-template-columns: repeat(3, auto);
    border: 1px solid ${theme.colors.rule};
`;

const FcCell = styled.span`
    padding: 1px 7px 2px;
    text-align: center;
    font-size: ${SIZE.body};
    line-height: 1.3;
    color: ${theme.colors.textAccent};

    & + & { border-left: 1px solid ${theme.colors.rule}; }
    && { font-family: ${theme.fonts.mono}; }
`;

const FcLab = styled.small`
    display: block;
    font-size: ${SIZE.micro};
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${theme.colors.textDim};
`;

/* A HANGING minus (user feedback 2026-11-08): the digits centre under the heading, as a positive value's do, and the sign
   sits in the cell's left padding. Centring "−20" whole put its digits ~3px right of "FTR". */
const FcNumber = styled.span`
    position: relative;
    && { font-family: ${theme.fonts.mono}; }
`;

const FcSign = styled.span`
    position: absolute;
    right: 100%;
    && { font-family: ${theme.fonts.mono}; }
`;

const fcValue = (raw: string) => {
    if (raw === "-") return "—";
    if (/^-\d/.test(raw)) return <FcNumber><FcSign>−</FcSign>{raw.slice(1)}</FcNumber>;
    return raw;
};

/* "fighter/med/cap" as three labelled cells; anything not in that shape is printed as it came */
export const FireControl = ({ value }: { value: unknown }) => {
    const parts = String(value).split("/");
    if (parts.length !== 3) return <ProfVal $mono><RichText text={value} /></ProfVal>;
    return (
        <FcBox>
            {parts.map((part, i) => (
                <FcCell key={i}><FcLab>{FC_LABELS[i]}</FcLab>{fcValue(part.trim())}</FcCell>
            ))}
        </FcBox>
    );
};

/* rows: { label, value, big?, aux?, crit? }, { label, fc } or { label, modes } - a label starting " - " is a sub-item of
   the row above */
export const Profile = ({ rows }: { rows: ProfileRow[] }) => (
    <ProfGrid>
        {rows.map((row: ProfileRow, i: number) => (
            <React.Fragment key={i}>
                <ProfLab $sub={/^\s*-\s/.test(String(row.label))}>{String(row.label).replace(/^\s*-\s*/, "")}</ProfLab>
                <span>
                    {row.fc !== undefined ? <FireControl value={row.fc} />
                        : row.modes ? <Modes modes={row.modes} />
                            : <ProfVal $big={row.big} $crit={row.crit} $mono={looksNumeric(row.value)}><RichText text={row.value} /></ProfVal>}
                    {row.aux && <Aux>{row.aux}</Aux>}
                </span>
            </React.Fragment>
        ))}
    </ProfGrid>
);

export const CardNote = styled.div`
    color: ${theme.colors.chromeText};
`;

/* ── rules text ── */
const RulesPane = styled.div`
    min-width: 0;
    margin-top: 10px;
`;

const RuleList = styled.ul`
    margin: 0;
    padding: 0;
    list-style: none;
`;

const Rule = styled.li<{ $kind: RuleKind }>`
    position: relative;
    break-inside: avoid;
    margin: 0;
    margin-left: ${props => props.$kind === "sub" ? "13px" : "0"};
    padding-left: ${props => (props.$kind === "head" || props.$kind === "table") ? "0" : "13px"};
    font-weight: ${props => props.$kind === "head" ? 600 : 400};
    color: ${props => props.$kind === "warn" ? theme.colors.warningSoft
        : (props.$kind === "head" ? theme.colors.text : theme.colors.chromeText)};

    & + & { margin-top: ${props => props.$kind === "head" ? "7px" : (props.$kind === "sub" ? "2px" : "3px")}; }

    &::before {
        content: ${props => (props.$kind === "head" || props.$kind === "table") ? "none" : "\"\""};
        position: absolute;
        left: 2px;
        top: ${props => props.$kind === "sub" ? "0.72em" : "0.62em"};
        width: ${props => props.$kind === "sub" ? "6px" : "4px"};
        height: ${props => props.$kind === "sub" ? "1px" : "4px"};
        background-color: ${props => props.$kind === "warn" ? theme.colors.warning
            : (props.$kind === "sub" ? theme.colors.textDim : theme.colors.linePrimary)};
    }
`;

const Term = styled.b`
    font-weight: 700;
    color: ${theme.colors.text};
`;

const RuleTable = styled.span`
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 12px;
    row-gap: 2px;
    margin-left: 13px;
    padding: 4px 8px;
    background-color: ${tint(theme.colors.line, 0.1)};
    border-left: 1px solid ${tint(theme.colors.line, 0.6)};
`;

const RuleTableTerm = styled.span`
    font-size: ${SIZE.body};
    line-height: 1.4;
    white-space: nowrap;
    color: ${theme.colors.textAccent};
    && { font-family: ${theme.fonts.mono}; }
`;

const RuleTableText = styled.span`
    color: ${theme.colors.chromeText};
`;

const More = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 10px;
    margin-top: 8px;
    padding: 4px 8px;
    font-size: ${SIZE.micro};
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${theme.colors.textDim};
    border: 1px dashed ${tint(theme.colors.line, 0.6)};
`;

const Kbd = styled.kbd`
    padding: 0 5px;
    font-size: ${SIZE.micro};
    letter-spacing: 0;
    text-transform: none;
    line-height: 1.4;
    color: ${theme.colors.text};
    background-color: ${theme.colors.card};
    border: 1px solid ${theme.colors.line};
    border-bottom-width: 2px;
    && { font-family: ${theme.fonts.mono}; }
`;

const RuleLine = ({ item }: { item: RulesItem }) => item.term
    ? <React.Fragment><Term>{item.term}:</Term> {item.rest}</React.Fragment>
    : <RichText text={item.line} />;

const Rules = ({ blocks }: { blocks: RulesBlock[] }) => (
    <RuleList>
        {blocks.map((block: RulesBlock, i: number) => block.type === "table"
            ? (
                <Rule key={i} $kind="table">
                    <RuleTable>
                        {block.rows.map((row: RulesItem, j: number) => (
                            <React.Fragment key={j}>
                                <RuleTableTerm>{row.term}</RuleTableTerm>
                                <RuleTableText>{row.rest}</RuleTableText>
                            </React.Fragment>
                        ))}
                    </RuleTable>
                </Rule>
            )
            : <Rule key={i} $kind={block.item.kind}><RuleLine item={block.item} /></Rule>)}
    </RuleList>
);

/* ── the card ── */
class SystemCard extends React.Component<SystemCardProps, SystemCardState> {
    declare ref: React.RefObject<HTMLDivElement | null>;
    declare scaledRef: React.RefObject<HTMLDivElement | null>;
    declare touchSubject: unknown;
    declare touch: boolean;
    declare stopWatchingShift: (() => boolean) | undefined;


    constructor(props: SystemCardProps) {
        super(props);
        this.ref = React.createRef();
        this.scaledRef = React.createRef();
        this.state = { shift: shiftDown };
        this.touchSubject = undefined;
        this.touch = false;
        this.onDocumentPointerDown = this.onDocumentPointerDown.bind(this);
    }

    override componentDidMount() {
        this.stopWatchingShift = watchShift((down: boolean) => this.setState({ shift: down }));
        document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
        this.syncPinned();
        this.layout();
    }

    override componentDidUpdate() {
        this.syncPinned();
        this.layout();
    }

    override componentWillUnmount() {
        if (pinnedCard === this) pinnedCard = null;
        if (this.stopWatchingShift) this.stopWatchingShift();
        document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    }

    syncPinned() {
        if (this.touch) pinnedCard = this;
        else if (pinnedCard === this) pinnedCard = null;
    }

    /* Opened by a touch long-press? Decided once per system shown, from the stamp SystemIcon's touchstart leaves
       (the same stamp its ghost-mouse shield reads), so a later re-render of the same card keeps its mode. */
    isTouch() {
        if (this.touchSubject !== this.props.subject) {
            this.touchSubject = this.props.subject;
            this.touch = Boolean(window.lastTouchActiveTime && Date.now() - window.lastTouchActiveTime < TOUCH_WINDOW);
        }
        return this.touch;
    }

    /* A card pinned by touch closes on the next tap outside it; a tap on the card itself is a scroll. It closes the way
       its own hover would end - `closeEvent`: SystemMouseOut for an icon, StructureMouseOut for a section's health bar
       (which also takes the section's wedge off the map). */
    onDocumentPointerDown(event: Event) {
        if (!this.touch) return;
        const node = this.ref.current;
        if (node && node.contains(event.target as Node | null)) return;
        // @ts-expect-error -- legacy relays the close event without a payload
        if (window.uiEvents) window.uiEvents.relay(this.props.closeEvent || "SystemMouseOut");
    }

    /* Zoom the card for the screen, measure it as drawn, open it wide if it is taller than the screen, place it, then
       put the structure boxes on device pixels where it landed. Runs after every render, so it first undoes what the
       last pass set. Measurements of the frame (node) are screen px; of anything inside it, the card's own px. */
    layout() {
        const node = this.ref.current;
        const scaled = this.scaledRef.current;
        if (!node || !scaled) return;
        const view = {
            width: document.documentElement.clientWidth || window.innerWidth,
            height: document.documentElement.clientHeight || window.innerHeight
        };
        const zoom = cardZoom();
        const maxHeight = view.height - 2 * EDGE;
        const rules = node.querySelector<HTMLElement>("[data-rules]");

        scaled.style.zoom = zoom === 1 ? "" : String(zoom);
        delete node.dataset.wide;
        node.style.maxHeight = "";
        if (rules) {
            rules.style.width = "";
            rules.style.columnCount = "";
        }
        node.style.left = "0px";
        node.style.top = "0px";

        if (this.touch) {
            node.style.maxHeight = maxHeight + "px";           //it scrolls
        } else if (node.offsetHeight > maxHeight) {
            if (rules) this.openWide(node, rules, maxHeight, view.width, zoom);
            if (node.offsetHeight > maxHeight) node.style.maxHeight = maxHeight + "px";   //a window too small even for that
        }

        const position = placeTooltip(this.props.boundingBox, this.props.avoidBox,
            { width: node.offsetWidth, height: node.offsetHeight }, view);
        node.style.left = position.left + "px";
        node.style.top = position.top + "px";

        this.snapTracks(node, scaled, zoom);
    }

    /* Numbers on the left, the rules beside them in balanced columns: add a column until they are short enough, as
       many as the screen is wide enough for. A screen without room for even one column beside the numbers keeps the
       card as it was. Widths and heights inside the card are in its own px; `zoom` converts them to the screen's. */
    openWide(node: HTMLDivElement, rules: HTMLElement, maxHeight: number, viewWidth: number, zoom: number) {
        node.dataset.wide = "";
        rules.style.width = WIDE_COLUMN + "px";
        const fixed = node.offsetWidth - WIDE_COLUMN * zoom;       //frame, padding, the numbers pane and the gap beside it
        const widthAllows = Math.floor((viewWidth - 2 * EDGE - fixed + WIDE_GAP * zoom) / ((WIDE_COLUMN + WIDE_GAP) * zoom));
        if (widthAllows < 1) {
            delete node.dataset.wide;
            rules.style.width = "";
            return;
        }
        const body = node.querySelector("[data-body]") as HTMLElement; // Body always renders inside the card
        const bodyStyle = window.getComputedStyle(body);
        const chrome = node.offsetHeight - body.offsetHeight * zoom;     //frame, head and foot, in screen px
        const columnHeight = Math.max(160, (maxHeight - chrome) / zoom
            - parseFloat(bodyStyle.paddingTop) - parseFloat(bodyStyle.paddingBottom));
        const natural = rules.offsetHeight;
        if (natural <= columnHeight) return;
        const most = Math.min(WIDE_MAX_COLUMNS, widthAllows);
        for (let columns = Math.min(most, Math.max(2, Math.ceil(natural / columnHeight))); columns <= most; columns++) {
            rules.style.columnCount = String(columns);
            rules.style.width = (columns * WIDE_COLUMN + (columns - 1) * WIDE_GAP) + "px";
            if (rules.offsetHeight <= columnHeight) return;
        }
    }

    /* Each structure box placed on whole device pixels: the gap a fixed number of them, the boxes sharing what is left
       (so they differ by one at most). Worked in device px from where the track actually sits on the screen - its
       left edge is rarely on a pixel boundary - then written back as the box's left/width in the card's own px. Until
       this runs (and should it ever not) the boxes sit in the track's CSS grid. */
    snapTracks(node: HTMLDivElement, scaled: HTMLDivElement, zoom: number) {
        const tracks = node.querySelectorAll<HTMLElement>("[data-track]");
        if (tracks.length === 0) return;
        const dpr = window.devicePixelRatio || 1;
        const scale = dpr * zoom;                      //device px per card px
        /* getBoundingClientRect is in screen px in Chrome and Firefox; the older zoom (WebKit's) reports a zoomed element's
           rect in its own px. The wrapper's rect against its own offsetWidth tells the two apart - as a choice of the two,
           never the ratio itself: offsetWidth is a whole number, and its rounding alone moved every box ~0.35px. */
        const ratio = scaled.offsetWidth > 0 ? scaled.getBoundingClientRect().width / scaled.offsetWidth : zoom;
        const toScreen = Math.abs(ratio - zoom) <= Math.abs(ratio - 1) ? 1 : zoom;

        tracks.forEach(track => {
            const boxes = track.children;
            const count = boxes.length;
            const rect = track.getBoundingClientRect();
            if (count === 0 || !(rect.width > 0)) return;
            const origin = rect.left * toScreen * dpr;
            const width = rect.width * toScreen * dpr;
            const gap = Math.max(1, Math.round(trackGap(count) * scale));
            const pitch = (width + gap) / count;
            for (let i = 0; i < count; i++) {
                const start = Math.round(origin + i * pitch);
                const end = Math.round(origin + (i + 1) * pitch) - gap;
                const style = (boxes[i] as HTMLElement).style; // i < count
                style.position = "absolute";
                style.top = "0px";
                style.left = ((start - origin) / scale) + "px";
                style.width = (Math.max(1, end - start) / scale) + "px";
            }
        });
    }

    override render() {
        const { name, id, chips, children, rules, footer, subject } = this.props;
        const touch = this.isTouch();
        const items = parseRulesText(rules);
        const shown = (touch || this.state.shift) ? items.length : briefCount(items, subject);
        const hidden = items.length - shown;

        return (
            <Card ref={this.ref} $pinned={touch}>
                <Scaled ref={this.scaledRef} data-scale="">
                    <Head data-head="">
                        <Title>
                            <Name>{name}</Name>
                            {id !== undefined && id !== null && id !== "" && <Id>ID {id}</Id>}
                        </Title>
                        {chips && chips.length > 0 && (
                            <Chips>{chips.map((chip: ChipItem) => (
                                <Chip key={chip.kind + "-" + chip.label} $kind={chip.kind} $color={chip.color}>{chip.label}</Chip>
                            ))}</Chips>
                        )}
                    </Head>
                    <Body data-body="">
                        <Left data-left="">{children}</Left>
                        {items.length > 0 && (
                            <RulesPane data-rules="">
                                <SectionLabel>Special rules</SectionLabel>
                                <Rules blocks={rulesBlocks(items.slice(0, shown))} />
                                {hidden > 0 && (
                                    <More>
                                        <span>+{hidden} more rules {hidden === 1 ? "line" : "lines"}</span>
                                        <span>hold <Kbd>Shift</Kbd> for all</span>
                                    </More>
                                )}
                            </RulesPane>
                        )}
                    </Body>
                    {(footer || touch) && (
                        <Foot>
                            {footer ? <FootMono>{footer}</FootMono> : <span />}
                            {touch && <span>Tap outside to close</span>}
                        </Foot>
                    )}
                </Scaled>
            </Card>
        );
    }
}

export default SystemCard;
