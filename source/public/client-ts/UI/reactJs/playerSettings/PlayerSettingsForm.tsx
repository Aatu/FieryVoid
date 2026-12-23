import * as React from "react";
import styled from 'styled-components';
import { Backdrop, Clickable } from "../styled";
import theme from "../styled/theme";
import { InputAndLabel } from "../common";
import type { KeyBinding } from "../../../Settings";
import type { PlayerSettingsProps } from "./PlayerSettings";

export type PlayerSettingsFormProps = PlayerSettingsProps & { close: () => void };


class PlayerSettingsForm extends React.Component<PlayerSettingsFormProps> {

    getOnChange(key: string) {
        return (e: React.ChangeEvent<HTMLInputElement>) => {
            this.props.set(key, e.target.value);
            this.props.save();
            this.forceUpdate();
        };
    }

    getOnKeyDown(key: string) {
        return (e: React.KeyboardEvent<HTMLInputElement>) => {

            e.preventDefault();
            e.stopPropagation();

            if (!keyCodes[e.keyCode]) {
                return;
            }

            const keyDefinition = {
                keyCode: e.keyCode,
                shiftKey: e.shiftKey,
                altKey: e.altKey,
                ctrlKey: e.ctrlKey,
                metaKey: e.metaKey
            };

            this.props.set(key, keyDefinition);
            this.props.save();
            this.forceUpdate();
        };
    }

    getKey(key: string) {
        return keyToString(this.props.settings[key]);
    }

    get(key: string) {
        return this.props.settings[key];
    }

    setValue(key: string, value: unknown) {
        this.props.set(key, value);
        this.props.save();
        this.forceUpdate();
    }

    /** One mouse button does one thing: picking the other job's button swaps the two. */
    setCameraButton(key: "CameraPanButton" | "CameraRotateButton", button: number) {
        const other = key === "CameraPanButton" ? "CameraRotateButton" : "CameraPanButton";
        if (this.props.settings[other] === button) this.props.set(other, this.props.settings[key]);
        this.props.set(key, button);
        this.props.save();
        this.forceUpdate();
    }

    override render() {
        return (<Overlay onClick={this.props.close}>
            <Panel onClick={(e) => e.stopPropagation()}>
                <Header>
                    <HeaderTitle>Player Settings</HeaderTitle>
                    <CloseButton onClick={this.props.close} title="Close">✕</CloseButton>
                </Header>
                <Body>
                    <Intro>Settings apply to this browser and device only.</Intro>

                    <GameOptionsSection close={this.props.close} />

                    <SectionLabel>Keys</SectionLabel>
                    <InputAndLabel label={"Display ALL Electronic Warfare (EW)"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ShowAllEW")} value={this.getKey.call(this, "ShowAllEW")} />
                    <InputAndLabel label={"Display FRIENDLY Electronic Warfare (EW)"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ShowFriendlyEW")} value={this.getKey.call(this, "ShowFriendlyEW")} />
                    <InputAndLabel label={"Display ENEMY Electronic Warfare (EW)"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ShowEnemyEW")} value={this.getKey.call(this, "ShowEnemyEW")} />
                    <InputAndLabel label={"Display ALL Ballistics"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ShowAllBallistics")} value={this.getKey.call(this, "ShowAllBallistics")} />
                    <InputAndLabel label={"Display FRIENDLY Ballistics"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ShowFriendlyBallistics")} value={this.getKey.call(this, "ShowFriendlyBallistics")} />
                    <InputAndLabel label={"Display ENEMY Ballistics"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ShowEnemyBallistics")} value={this.getKey.call(this, "ShowEnemyBallistics")} />
                    <InputAndLabel label={"Toggle RULER tool"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ToggleLoS")} value={this.getKey.call(this, "ToggleLoS")} />
                    <InputAndLabel label={"Toggle HEX numbers"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ToggleHexNumbers")} value={this.getKey.call(this, "ToggleHexNumbers")} />
                    <InputAndLabel label={"Toggle MAP background"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ToggleBackground")} value={this.getKey.call(this, "ToggleBackground")} />
                    <InputAndLabel label={"Close all SHIP WINDOWS and tooltips"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "CloseAllWindows")} value={this.getKey.call(this, "CloseAllWindows")} />

                    <SectionLabel>Replay</SectionLabel>
                    <InputAndLabel label={"Play / pause Replay"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "TogglePlayPause")} value={this.getKey.call(this, "TogglePlayPause")} />

                    <SectionLabel>Sound</SectionLabel>
                    <InputAndLabel label={"Toggle sound in Replay"} onChange={() => { }} onKeydown={this.getOnKeyDown.call(this, "ToggleSound")} value={this.getKey.call(this, "ToggleSound")} />

                    <SectionLabel>View</SectionLabel>
                    <SegmentRow label="Default view when a game opens" options={VIEWS} value={this.get.call(this, "DefaultView")} onPick={(view) => this.setValue("DefaultView", view)} />

                    <SectionLabel>3D camera</SectionLabel>
                    <MouseButtonRow label="Pan (drag the board) with" value={this.get.call(this, "CameraPanButton")} onPick={(b) => this.setCameraButton("CameraPanButton", b)} />
                    <MouseButtonRow label="Rotate and tilt with" value={this.get.call(this, "CameraRotateButton")} onPick={(b) => this.setCameraButton("CameraRotateButton", b)} />

                    <SectionLabel>Visual</SectionLabel>
                    <InputAndLabel placeholder="0" type="number" label={"Zoom level to switch to strategic view"} onChange={this.getOnChange.call(this, "ZoomLevelToStrategic")} value={this.get.call(this, "ZoomLevelToStrategic")} />

                    <Disclaimer>Fiery Void is an unofficial fan-made game inspired by Babylon 5 Wars. It is not endorsed by or affiliated with any official rights holders. All trademarks remain the property of their respective owners.</Disclaimer>
                </Body>
            </Panel>
        </Overlay>)
    }
}

/** game.php's #gameoptions: display options, Saved Orders and Save Fleet, filled by gameOptions.ts, savedOrders.ts
 *  and savedFleets.ts. The dialog borrows the element while it is open. Draws nothing on a page without it. */
function GameOptionsSection({ close }: { close: () => void }) {
    const host = React.useRef<HTMLDivElement>(null);
    const [panel] = React.useState(() => document.getElementById("gameoptions"));

    React.useLayoutEffect(() => {
        if (!panel || !host.current) return;
        const home = panel.parentNode;
        const next = panel.nextSibling;
        host.current.appendChild(panel);
        panel.style.display = "";
        window.$(panel).trigger("onshow");
        return () => {
            panel.style.display = "none";
            home?.insertBefore(panel, next && next.parentNode === home ? next : null);
        };
    }, [panel]);

    if (!panel) return null;

    // The two buttons open a dialog or a notice of their own: get out of its way.
    return (<GameOptions ref={host} onClick={(e) => {
        if ((e.target as HTMLElement).matches("input[type='button']")) close();
    }} />);
}

const MOUSE_BUTTONS: { button: number; name: string }[] = [
    { button: 0, name: "Left" },
    { button: 1, name: "Middle" },
    { button: 2, name: "Right" }
];

const VIEWS: { value: string; name: string }[] = [
    { value: "2d", name: "2D" },
    { value: "3d", name: "3D" }
];

/** A setting row picking one of a few values as a segmented switch. */
function SegmentRow<T>({ label, options, value, onPick }: { label: string; options: { value: T; name: string }[]; value: T; onPick: (value: T) => void }) {
    return (<ButtonRow>
        <ButtonRowLabel>{label}</ButtonRowLabel>
        <Segments role="radiogroup" aria-label={label}>
            {options.map((option) => (
                <Segment key={String(option.value)} type="button" role="radio" aria-checked={value === option.value}
                    className={value === option.value ? "active" : ""} onClick={() => onPick(option.value)}>{option.name}</Segment>
            ))}
        </Segments>
    </ButtonRow>);
}

/** A setting row picking one mouse button: Left / Middle / Right. */
const MouseButtonRow = ({ label, value, onPick }: { label: string; value: number; onPick: (button: number) => void }) => (
    <SegmentRow label={label} options={MOUSE_BUTTONS.map(({ button, name }) => ({ value: button, name }))} value={value} onPick={onPick} />
);

const ButtonRow = styled.div`
    width: 100%;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 5px 14px;
    border-bottom: 1px solid rgba(88, 126, 141, 0.14);

    &:hover {
        background-color: rgba(73, 196, 212, 0.05);
    }

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        padding: 4px 10px;
        gap: 8px;
    }
`;

const ButtonRowLabel = styled.span`
    flex: 1;
    min-width: 0;
    font-size: 13px;
    line-height: 1.3;
    color: #b8cfe6;

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        font-size: 11px;
    }
`;

const Segments = styled.div`
    flex: 0 0 auto;
    display: flex;
    border: 1px solid #3a6570;
    border-radius: 4px;
    overflow: hidden;
`;

const Segment = styled.button`
    min-width: 54px;
    padding: 5px 8px;
    font-size: 11px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #7fa6b3;
    background-color: #041e24;
    border: none;
    cursor: pointer;
    transition: color 0.15s ease, background-color 0.15s ease;

    & + & {
        border-left: 1px solid #3a6570;
    }

    &:hover {
        color: #d6f7fd;
    }

    &.active {
        color: #d6f7fd;
        background-color: rgba(73, 196, 212, 0.25);
    }

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        min-width: 44px;
        padding: 4px 6px;
        font-size: 10px;
    }
`;

const keyToString = (key: KeyBinding) => {
    let value = keyCodes[key.keyCode] as string; // an unbound code is undefined, and toUpperCase below throws (as in legacy)

    value = value.toUpperCase();

    if (key.shiftKey) {
        value += " + shift";
    }

    if (key.altKey) {
        value += " + alt";
    }

    if (key.ctrlKey) {
        value += " + ctrl";
    }

    if (key.metaKey) {
        value += " + cmd";
    }

    return value;
};

/* Full-screen dim + centring layer. Extends the shared Backdrop (which handles
   the fixed cover + z-index) and adds flex centring for the compact Panel plus a
   light blur so the board reads as pushed back. Click the dim area to close. */
const Overlay = styled(Backdrop)`
    /* Pin to the viewport (not the #playerSettings mount box) so the centred
       Panel is always screen-centred regardless of where the root sits. */
    position: fixed;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-backdrop-filter: blur(2px);
    backdrop-filter: blur(2px);
`;

/* Compact modal card. Sits centred over the Backdrop; the panel itself scrolls
   internally (Body) so it never overflows a short viewport.

   Roadmap item 6, Stage 4 surface 4: this is a MODAL, so it converted with the .confirm
   dialogs rather than with the map overlays, and it takes the same answers they did -
   the opaque panel fill (a dialog has to stay readable over a busy map) and
   theme.radii.modal. Its palette used to be tuned to the phase header, which has since
   moved too, so the two still agree - they just agree on the SCS values now. */
const Panel = styled.div`
    display: flex;
    flex-direction: column;
    width: 520px;
    max-width: calc(100% - 24px);
    max-height: 88vh;
    background-color: ${theme.colors.panelBg};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.modal};
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.65);
    color: ${theme.colors.chromeText};
    font-family: ${theme.fonts.body};
    overflow: hidden;

    /* Portrait phones OR short landscape phones (wider than 765px). */
    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        max-height: 94vh;
        max-width: calc(100% - 12px);
    }
`;

/* Fixed title bar; stays put while the Body scrolls beneath it. */
const Header = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    padding: 10px 8px 10px 16px;
    background-color: ${theme.colors.windowBg};
    border-bottom: 1px solid ${theme.colors.line};
`;

const HeaderTitle = styled.span`
    font-size: 15px;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #deebff;
    text-shadow: black 0 0 10px, black 0 0 3px;

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        font-size: 13px;
    }
`;

const CloseButton = styled.div`
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    line-height: 1;
    color: #7ba2ea;
    border: 1px solid transparent;
    border-radius: 4px;
    transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
    ${Clickable}

    &:hover {
        color: #d6f7fd;
        border-color: #49c4d4;
        background-color: rgba(73, 196, 212, 0.12);
    }
`;

/* Scrollable content region. */
const Body = styled.div`
    overflow-y: auto;
    overflow-x: hidden; /* rows are box-sized to fit; never scroll sideways */
    padding: 4px 0 12px;

    &::-webkit-scrollbar {
        width: 10px;
    }
    &::-webkit-scrollbar-track {
        background: #0d1620;
    }
    &::-webkit-scrollbar-thumb {
        background: #3c5574;
        border-radius: 6px;
    }
    &::-webkit-scrollbar-thumb:hover {
        background: #5a7ea8;
    }
`;

const Intro = styled.p`
    margin: 10px 14px 4px;
    font-size: 12px;
    line-height: 1.4;
    color: #6689ba;

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        font-size: 11px;
        margin: 8px 10px 2px;
    }
`;

/* Section divider: small uppercase cyan label with a hairline rule trailing off
   to the right, echoing the replay UI accent colour. */
const SectionLabel = styled.div`
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 14px 14px 4px;
    font-size: 11px;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: #49c4d4;

    &::after {
        content: "";
        flex: 1;
        height: 1px;
        background: linear-gradient(to right, rgba(73, 196, 212, 0.4), transparent);
    }

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        margin: 10px 10px 2px;
    }
`;

/* The borrowed #gameoptions, dressed as the rows and section labels around it. */
const GameOptions = styled.div`
    .fv-opt-heading {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 14px 14px 4px;
        font-size: 11px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.14em;
        color: #49c4d4;

        &::after {
            content: "";
            flex: 1;
            height: 1px;
            background: linear-gradient(to right, rgba(73, 196, 212, 0.4), transparent);
        }
    }

    .fv-opt-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 7px 14px;
        border-bottom: 1px solid rgba(88, 126, 141, 0.14);
        cursor: pointer;
        user-select: none;

        &:hover {
            background-color: rgba(73, 196, 212, 0.05);
        }
    }

    .fv-opt-row--range {
        cursor: default;
    }

    .fv-opt-label {
        flex: 1;
        min-width: 0;
        font-size: 13px;
        line-height: 1.3;
        color: #b8cfe6;
    }

    .fv-opt-check {
        order: 1; /* on the right, as every other control here */
        flex: none;
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: #49c4d4;
        cursor: pointer;
    }

    .fv-opt-range {
        flex: none;
        width: 120px;
        margin: 0;
        accent-color: #49c4d4;
        cursor: pointer;
    }

    .fv-opt-value {
        flex: none;
        min-width: 4ch;
        text-align: right;
        font-size: 12px;
        color: #d6f7fd;
    }

    p {
        margin: 4px 14px 8px;
        font-size: 12px;
        line-height: 1.4;
        color: #6689ba;
    }

    .fv-opt-action {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 0 14px 4px;

        p {
            margin: 0;
            min-width: 0;
        }

        input {
            flex: none;
            height: 26px;
        }

        input:disabled {
            opacity: 0.4;
            cursor: not-allowed;
        }
    }

    @media (max-width: 765px), (max-height: 500px) and (orientation: landscape) {
        .fv-opt-heading {
            margin: 10px 10px 2px;
        }

        .fv-opt-row {
            padding: 5px 10px;
            gap: 8px;
        }

        .fv-opt-label,
        p {
            font-size: 11px;
        }

        p {
            margin: 4px 10px 6px;
        }

        .fv-opt-action {
            padding: 0 10px 4px;
        }
    }
`;

const Disclaimer = styled.p`
    margin: 18px 14px 4px;
    padding-top: 12px;
    border-top: 1px solid rgba(88, 126, 141, 0.2);
    font-size: 10px;
    line-height: 1.4;
    text-align: center;
    color: #567;
    opacity: 0.85;
`;

const keyCodes: Record<number, string> = {
    27: "esc",
    32: "space",
    48: "0",
    49: "1",
    50: "2",
    51: "3",
    52: "4",
    53: "5",
    54: "6",
    55: "7",
    56: "8",
    57: "9",
    58: ":",
    65: "a",
    66: "b",
    67: "c",
    68: "d",
    69: "e",
    70: "f",
    71: "g",
    72: "h",
    73: "i",
    74: "j",
    75: "k",
    76: "l",
    77: "m",
    78: "n",
    79: "o",
    80: "p",
    81: "q",
    82: "r",
    83: "s",
    84: "t",
    85: "u",
    86: "v",
    87: "w",
    88: "x",
    89: "y",
    90: "z",
};
export default PlayerSettingsForm;