import styled from 'styled-components';
import theme from '../styled/theme';

/* Shared ticker controls for the system menus (WEAPON_ENHANCEMENTS_PLAN.md §6.1).
 *
 * These lived in ApplyDamageMenu.js until SystemEnhancementsSection needed the same
 * [-] [ n ] [+] row. They were lifted here rather than forked, because two copies of a
 * ticker are two places to fix the next time one of them is nudged.
 *
 * ⚠️ THERE IS NO $gold TICKER ANY MORE (2026-08-16). ActionButton and ValueInput carried a
 * bronze variant so the enhancement rows would not have blue buttons sitting in them - but
 * the reason blue buttons fought those rows was that the chrome was a SATURATED blue. Once
 * the chassis was drained to near-neutral (see MENU_CHROME below) a chassis ticker sits
 * inside a bronze row without arguing with it, and the variant was the last thing keeping
 * those rows half-gold: bronze buttons either side of a cold navy number well.
 * $gold survives on MenuRow and MenuHint, which tint TEXT. The rule the menu now follows is
 * that section ink paints bars, rails and body text, and never a control.
 */

/* ⚠️ Every consumer of these sits inside SystemInfoMenu's absolutely-positioned tooltip,
   which is SHRINK-TO-FIT capped at 500px - so a max-content width anywhere in here feeds
   straight back into how wide the menu draws. Keep the fixed flex bases below fixed. */

/* ⭐ THE CHASSIS - frame, body fill, title bar, every ticker, every number well, every dim
 * label. Shared by all three lobby damage editors (ApplyDamageMenu, FighterDamageMenu,
 * MineDamageMenu). Defined here at the top because the controls below read it.
 *
 * ⚠️ WHY IT IS NOT BLUE ANY MORE (user request 2026-08-16). The chrome used to be
 * theme.colors.line #496791, which is H215 S33 - and the Damage section bar is #23506b,
 * H202 S51. Thirteen degrees apart. Two of the menu's four surfaces were the same colour at
 * two strengths, so the window read as "a blue menu" and the Damage section had no identity
 * of its own; it was just the chassis, slightly greener. That was the unintended cost of the
 * 2026-08-15 fix which moved the title bar onto the 202°/225° hue midpoint - correct in
 * itself, but it parked the frame right on top of a section's hue.
 *
 * The fix is NOT to re-hue any section. It is to drain the chrome and leave all three
 * section colours exactly as they are: frame and title fall from S33 to S21/S25, the tickers
 * from S38 to S23. Nothing else moves, and the sections get louder by comparison without
 * being touched. The rule this encodes: ONLY THE SECTIONS ARE ALLOWED TO BE SATURATED.
 *
 * ⚠️ Deliberately NOT a retune of theme.colors.line / chromeText, which have ~100 usages
 * across the React UI - that is a token-level change with a whole-app blast radius and wants
 * its own pass. These three menus therefore sit a step apart from the rest of the chrome on
 * purpose. If the neutral reads better everywhere, promote it; do not copy the literals.
 *
 * ⚠️ NO element `opacity` anywhere that reads these - the translucency is entirely in bg's
 * alpha. See the note on theme.colors.overlayBgSoft: element opacity fades TEXT as well, and
 * stacking the two compounds.
 *
 * ⭐ THE LOBBY'S PANEL LOOK (user request 2026-09-27, CREATE_GAME_GAMELOBBY_REDESIGN_PLAN.md
 * §12.16). These menus only ever open in the lobby, so the chassis now wears gamelobby's
 * .lb-panel: its navy gradient (OPAQUE, as the Buy dialog's is - it floats over the ship
 * window), its #2a6b8f frame, 6px corners and shadow, and its panel-head band for the title.
 * That puts the chrome back on a blue, which is what the note above warned about - so the
 * sections do not lean on the chassis being grey any more: each bar carries its own solid
 * rail and wash (SECTION_INK below), the same band the Buy dialog's section heads wear.
 * `bg` and `titleBg` are gradients now: paint them with `background`, never
 * `background-color`. */
export const MENU_CHROME = {
    bg: 'linear-gradient(180deg, rgb(27, 45, 62), rgb(18, 32, 45))',   //.lb-panel's fill, opaque
    line: '#2a6b8f',                //.lb-panel's frame - frame, section-break rules, control borders
    radius: '6px',                  //.lb-panel's corners
    shadow: '0 8px 28px rgba(0, 0, 0, 0.6)',
    //.lb-panel-head's band, made OPAQUE over the panel (its 0.58 / 0.22 of #496791 over the navy):
    //the fighter and mine menus pin their title while the rows scroll underneath it.
    titleBg: 'linear-gradient(180deg, rgb(54, 79, 110), rgb(36, 57, 80))',
    title: '#c6e2ff',               //--fv-text-accent - the panel-head title
    text: '#deebff',                //--fv-text
    dim: '#8ca5c0',                 //--fv-text-dim
    btnBg: '#081420',               //ticker fill - the lobby's input and stepper fill
    btnText: '#deebff',             //ticker glyph
    well: '#000000',                //number-input fill - the Buy dialog's value box
    focus: '#8bcaf2',               //focused input border - --fv-accent
};

/* ⭐ THE SECTION INKS. One entry per section, and every coloured thing that section owns is
 * derived from it: the rail down its rows, and its ticker's fill, border and glyph.
 *
 * ⚠️ The tickers TAKE THE SECTION'S COLOUR (user request 2026-08-16), which reverses the rule
 * this file carried for about an hour. That rule - "ink paints bars, rails and text, never a
 * control" - was written against a chassis that was still a saturated blue, where a tinted
 * control had to fight the chrome around it. Deep hull recedes far enough that the opposite
 * problem showed up: a chassis ticker at L12 on a body at L5 barely registered, and the one
 * interactive thing in each row was the quietest thing in it. Tinting them puts the emphasis
 * back on what the player actually clicks.
 *
 * The three btnBg values are one lightness and one chroma in three hues (L12/S35, matching
 * MENU_CHROME.btnBg exactly), so the tickers stay one control that changes colour rather than
 * three differently-weighted buttons. btnText is each section's own rail lifted to ~L75.
 *
 * ⚠️ Solid hexes, not alphas over the body fill. MENU_CHROME.bg already carries 0.96, and
 * layering a translucent fill on a translucent panel is the compounding trap the note on
 * theme.colors.overlayBgSoft exists to warn about - it would also make the ticker's weight
 * depend on whatever the tooltip happens to be floating over.
 *
 * Both SectionBody and ActionButton/ValueInput take one of these as $ink and read the part
 * they need, so a section is one object at one call site and cannot half-change.
 *
 * The lobby look (2026-09-27) added three parts per section - the BAND its bar wears (`bar`,
 * `wash`, `title`: the Buy dialog's section head, in this section's ink) - and moved Damage from
 * the 202° slate to a 190° teal, because the chassis is a 201° navy now and the old slate sat on
 * it like part of the frame. `bar` is also the stripe down the section's rows (SectionBody), so
 * the bar's left edge runs on unbroken; `rail` stays the dimmer control border. */
/** One SECTION_INK entry: every coloured part a section owns. */
export interface SectionInk {
    rail: string;
    bar: string;
    wash: string;
    title: string;
    btnBg: string;
    btnText: string;
}

/** What the controls read from an ink: a SECTION_INK entry, or CHASSIS_INK (no band). */
export type ControlInk = Pick<SectionInk, 'rail' | 'bar' | 'btnBg' | 'btnText'>;

export const SECTION_INK: Record<'enh' | 'damage' | 'crit' | 'officer', SectionInk> = {
    enh: {
        rail: theme.colors.enhLine,     //#8a6d3b - bronze, from the shared gold set
        bar: '#c39a52',
        wash: theme.colors.enhBg,       //rgba(169, 128, 56, 0.30)
        title: theme.colors.enhTitle,   //#e8cf93
        btnBg: '#292114',
        btnText: theme.colors.enhTitle,
    },
    damage: {
        rail: '#2f7f92',
        bar: '#4cb8d0',
        wash: 'rgba(58, 159, 181, 0.26)',
        title: '#e0f5fa',
        btnBg: '#0f262d',
        btnText: '#b6e3ee',
    },
    crit: {
        rail: '#a85c33',
        bar: '#dd7643',
        wash: 'rgba(168, 92, 51, 0.34)',
        title: '#ffe8dc',
        btnBg: '#291914',
        btnText: '#eab99e',
    },
    /* Placed officers (OFFICERS_PLAN.md Stage 8) - the Buy dialog's Officers section colours (confirm.css, the
       default --buy-sec-* block: bar #90b1ee, title --fv-text-bright), so an officer reads the same in both
       places (user request 2026-10-16). */
    officer: {
        rail: '#5d79a8',
        bar: '#90b1ee',
        wash: 'rgba(144, 177, 238, 0.24)',
        title: '#ffffff',
        btnBg: '#141b29',
        btnText: '#b8cdf2',
    },
};

/* The fallback for a ticker drawn outside any section - shaped like a SECTION_INK entry so
   the components below need only one code path. */
const CHASSIS_INK: ControlInk = {
    rail: MENU_CHROME.line,
    bar: MENU_CHROME.line,
    btnBg: MENU_CHROME.btnBg,
    btnText: MENU_CHROME.btnText,
};
const inkOf = (props: { $ink?: ControlInk }) => props.$ink || CHASSIS_INK;

/* 10px in on the left: clear of the section's 3px stripe (SectionBody), as the lobby's rows sit
   clear of their panel's edge. */
export const MenuRow = styled.div<{ $gold?: boolean }>`
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 4px 8px 4px 10px;
    font-size: 11px;
    color: ${props => props.$gold ? theme.colors.enhText : MENU_CHROME.text};
`;

export const MenuRowLabel = styled.div`
    flex: 1;
    min-width: 0;
    user-select: none;
    display: flex;
    align-items: baseline;
    gap: 4px;
`;

/* A long label ("Advanced Defensive Targeting", "Antimatter Shredder") must not push the
   ticker off the menu, so it ellipsises rather than widening the container. Consumers pair
   it with a `title` so the full text is still readable on hover. */
export const MenuLabelText = styled.span`
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

export const MenuHint = styled.span<{ $gold?: boolean }>`
    flex: 0 0 auto;
    color: ${props => props.$gold ? theme.colors.enhText : MENU_CHROME.dim};
    font-size: 10px;
    opacity: ${props => props.$gold ? 0.75 : 1};
`;

/* THE one ticker button in these menus. It used to have a twin - CriticalEffectsSection's
   own TickerButton, 18x16, identical colours, differing only in being smaller for no reason
   anyone could name. Folded in here at 24x18: one component, and bigger touch targets on the
   phones the lobby damage menus actually get used on. The crit rows lose 12px of label width
   to it, which they were already wrapping inside.

   $ink is one of SECTION_INK's entries; without it the button falls back to chassis. Hovering
   fills with the section's rail colour, so the hover state is the same stripe the section is
   already marked with rather than a fourth value to keep in step. */
export const ActionButton = styled.div<{ $ink?: ControlInk; disabled?: boolean }>`
    width: 24px;
    height: 20px;
    flex: 0 0 24px;
    box-sizing: border-box;
    background: ${props => inkOf(props).btnBg};
    border: 1px solid ${props => inkOf(props).rail};
    border-radius: 2px;
    color: ${props => inkOf(props).btnText};
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 12px;
    line-height: 1;
    opacity: 0.9;
    user-select: none;

    &:hover {
        background: ${props => inkOf(props).rail};
        color: #ffffff;
        opacity: 1;
    }

    ${props => props.disabled && `
        opacity: 0.3;
        cursor: not-allowed;
        &:hover {
            background: ${inkOf(props).btnBg};
            color: ${inkOf(props).btnText};
        }
    `}
`;

/* ⚠️ The well takes the section's BORDER but keeps the chassis fill and a white number.
   It has to move with the buttons: [-] [ n ] [+] is one control, and tinting two thirds of it
   is precisely the half-gold look the bronze variant used to have - bronze buttons either
   side of a cold navy box. The NUMBER stays white in every section though, because it is data
   rather than chrome, and a player comparing two open menus should not have to decide whether
   a colour difference means anything. Red is reserved for one state. */
export const ValueInput = styled.input<{ $ink?: ControlInk; $destroyed?: boolean }>`
    flex: 0 0 44px;
    width: 44px;
    height: 20px;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    text-align: center;
    font-family: ${theme.fonts.mono};
    font-size: 12px;
    color: ${props => props.$destroyed ? '#ff8a80' : '#ffffff'};
    background-color: ${MENU_CHROME.well};
    border: 1px solid ${props => inkOf(props).rail};
    border-radius: 2px;
    outline: none;

    &:focus {
        border-color: ${props => inkOf(props).btnText};
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
`;

/* The window's name. $sticky for the two menus whose body scrolls (max-height + overflow),
   so the title stays put while the fighter/mine rows run past underneath.

   ⚠️ ApplyDamageMenu NO LONGER RENDERS ONE (user request 2026-08-16). Its title was only ever
   its own section names joined by an ampersand - "Apply Damage & Critical Effects" over a
   Damage bar and a Critical Effects bar - so once the three bars were doing the labelling the
   title was pure restatement. FighterDamageMenu and MineDamageMenu keep theirs: they have ONE
   section each, so the title is the only thing naming the window.
   That is also why SectionBar drops its top hairline when it is first (see below): with no
   title above it, the topmost bar butts straight onto the container's own border.

   Worn like gamelobby's .lb-panel-head (2026-09-27): its band, Orbitron caps, the accent title,
   left-aligned. z-index for $sticky: base.css makes every checkbox position: relative, and a
   later positioned box paints over an earlier one as the rows scroll under the title. */
export const MenuHeader = styled.div<{ $sticky?: boolean }>`
    padding: 6px 10px 5px;
    background: ${MENU_CHROME.titleBg};
    border-bottom: 1px solid ${MENU_CHROME.line};
    color: ${MENU_CHROME.title};
    text-align: left;
    font-family: ${theme.fonts.display};
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    user-select: none;
    ${props => props.$sticky ? 'position: sticky; top: 0; z-index: 1;' : ''}
`;

/* ⭐ THE THREE SECTION BARS, in one place so they cannot drift.
 *
 * The menu stacks three editors in one shrink-to-fit tooltip, and the player needs to know at
 * a glance which one they are typing into. One bar per section, identical geometry, three
 * inks:
 *
 *   ✦ ENHANCEMENTS    bronze   - "this was BOUGHT; it is not standard equipment"
 *   Damage            teal     - the hull itself
 *   Critical Effects  rust     - what the hull is SUFFERING
 *
 * ⚠️ Criticals used to be INDIGO, which was the fault the bronze bar was being blamed for.
 * Orange is the game's critical colour everywhere else - SystemIcon and the structure bar
 * both go theme.colors.healthCrit #ed6738 the moment a system carries one - and the crit rows
 * in this menu have always been warm. So the bar was naming one thing and its body another.
 * It is rust now: the same lightness and chroma as the Damage bar, mirrored across the wheel,
 * so the two are unmistakably one geometry in two inks (Damage 202°, Criticals 14°).
 *
 * Two warm sections is fine, and the layout is what makes it fine: Damage sits between bronze
 * and rust, and in the commonest case (no enhancements offered) the bronze bar is not drawn at
 * all. They are also different KINDS of warm - bronze is dull and metallic at S40, rust is hot
 * at S52. Bought equipment versus a burning system.
 *
 * ⚠️ Kept as literals here rather than promoted into styled/theme.js. The GOLD set is in
 * the theme because two files paint gold surfaces and copied literals are how they drift
 * ([[project_visual_unification]]); these three are painted here and nowhere else, and a
 * token nothing else reads is just indirection. If a fourth section bar ever appears in
 * another file, move all three at once.
 */

/* The band every section bar wears (2026-09-27): the Buy dialog's section head - Orbitron caps
   on a wash that fades off the title, a solid 3px bar on the left - in the section's own ink.
   7px + the 3px bar puts the title on the same 10px line as the rows' text beneath it. */
const band = (ink: SectionInk) => `
    color: ${ink.title};
    background-color: ${ink.wash};
    background-image: linear-gradient(to right, ${ink.wash}, rgba(0, 0, 0, 0) 75%);
    border-left: 3px solid ${ink.bar};
    border-top: 1px solid ${ink.rail};
    border-bottom: 1px solid ${ink.rail};
`;

const SectionBar = styled.div`
    padding: 5px 10px 4px 7px;
    text-align: left;
    font-family: ${theme.fonts.display};
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65);
    user-select: none;

    /*ApplyDamageMenu has no title bar any more, so whichever bar comes first butts straight
      onto the container's own 1px border - two hairlines in two colours, which reads as a
      rendering fault rather than as a frame. Self-maintaining: it is always whichever section
      happens to be on top, and Enhancements is absent more often than not.*/
    &:first-child {
        border-top: none;
    }
`;

/* ⭐ THE RAIL. A stripe of the section's own ink down the left of its ROWS, so the
 * section colour does not stop dead at the bar.
 *
 * Before this, each section was identified by a 14px stripe and nothing else - every row
 * underneath was chassis-coloured - so the menu read as one panel with three stripes laid on
 * top, and each bar had to shout to do its job. Carrying the ink down the body means identity
 * comes from how far it REACHES rather than from how loud the bar is, which is what lets the
 * bars stay exactly as tuned while the chrome around them goes quiet.
 *
 * 3px of the bar's own colour since 2026-09-27: it carries the bar's left edge straight on
 * down, so bar and rows read as one block per section.
 *
 * ⚠️ box-shadow, not border-left, and not a tinted background:
 *   - a border would shift every row right and mean compensating padding in five
 *     different components; an inset shadow paints over padding the rows already have.
 *   - a background wash would carry its own alpha on top of the chassis fill, and
 *     alpha compounding is the trap theme.colors.overlayBgSoft exists to warn about.
 */
export const SectionBody = styled.div<{ $ink?: ControlInk }>`
    display: flex;
    flex-direction: column;
    /*The menus above are shrink-to-fit tooltips capped with a max-width; nothing in here may
      ask to be wider than the menu it sits in.*/
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
    box-shadow: inset 3px 0 0 ${props => inkOf(props).bar};
`;

/* Bought equipment. Bronze, and the ✦ that marks the whole feature. */
export const EnhSectionHeader = styled(SectionBar)`
    ${band(SECTION_INK.enh)}
`;

/* The officers placed in this system - the Enhancements bar, in the Buy dialog's Officers colours. */
export const OfficerSectionHeader = styled(SectionBar)`
    ${band(SECTION_INK.officer)}
`;

/* Structure. Teal - taken off the old 202° slate (#23506b) when the chassis became the lobby's
   201° navy, where the slate would have read as more frame rather than as a section. */
export const DamageSectionHeader = styled(SectionBar)`
    ${band(SECTION_INK.damage)}
`;

/* Malfunctions. Rust - the dark end of the game's critical orange (theme.colors.healthCrit
   #ed6738), which is what the crit rows beneath it are already painted in, so the bar and its
   body name the same thing. */
export const CritSectionHeader = styled(SectionBar)`
    ${band(SECTION_INK.crit)}
`;

/* The hard visual break between two editors sharing one menu - they must not read as one
   list (§6.1). Three editors means two breaks, so there are two tones:

     default   bronze, the boundary of the section that COSTS POINTS
     $chrome   the standard chrome line, for a break between two peer sections

   Each sits directly above the next section's own top hairline, which is what gives the
   break its weight - a 2px rule alone would read as one more hairline among three. */
export const SectionDivider = styled.div<{ $chrome?: boolean }>`
    height: 2px;
    background-color: ${props => props.$chrome ? MENU_CHROME.line : theme.colors.enhLine};
    opacity: 0.8;
`;
