import * as React from "react";
import styled from "styled-components";
import theme from "../styled/theme";
import { smartBackground } from '../../smartBackground';
import { MeteorBadge, StormBadge, SystemText, WindowHealthBar, WindowSystem } from "../system/SystemIcon";

/* The ship window's Legend tab: what each look of a system icon means. Drawn with the icons' own parts (SystemIcon), at their
   own size, so a change to the icons shows here too. */

type IconLook = Omit<React.ComponentProps<typeof WindowSystem>, 'children'>;
interface LegendEntry {
    label: string;
    look?: IconLook;
    bar?: React.ComponentProps<typeof WindowHealthBar>;
    text?: string;
    image?: string;
    badge?: React.ReactNode;
}

const DAMAGED = { $health: 50 };
const CRITICAL = { $health: 100, $criticals: true };
const CRITICAL_DAMAGED = { $health: 50, $criticals: true };
const DOCKED = { $health: 100, $docked: true };
const ORBITAL = 'KirishiacOrbitalC1';

const LEGEND: LegendEntry[] = [
    { label: 'Healthy' },
    { label: 'Damaged', bar: DAMAGED },
    { label: 'Critical', bar: CRITICAL },
    { label: 'Critical and damaged', bar: CRITICAL_DAMAGED },
    { label: 'Destroyed', look: { $destroyed: true } },
    { label: 'Loading', look: { $loading: true }, text: '2/3' },
    { label: 'Selected', look: { $selected: true } },
    { label: 'Firing', look: { $firing: true }, text: '' },
    { label: 'Called shot', look: { $firing: true, $calledShot: true } },
    { label: 'Intercepting', look: { $firing: true, $intercepting: true }, text: '' },
    { label: 'Boosted', look: { $boosted: true } },
    { label: 'Boosted, loading', look: { $boosted: true, $loading: true }, text: '2/3' },
    { label: 'Switched off', look: { $offline: true } },
    { label: 'Overloading', look: { $highlight: 'Yellow' } },
    { label: 'Sabotaged', look: { $highlight: 'Red' }, bar: CRITICAL },
    { label: 'Meteor defence', look: { $meteorDefence: true }, text: '1/1', image: 'interceptor', badge: <MeteorBadge>☄</MeteorBadge> },
    { label: 'Storm defence', text: '3', image: 'shield', badge: <StormBadge>⚡</StormBadge> },
    { label: 'Docked Orbital', look: { $docked: true }, bar: DOCKED, text: '-', image: ORBITAL },
    { label: 'Orbital docking or deploying next turn', look: { $orderPending: true }, text: '-', image: ORBITAL },
    { label: 'Docked, weapon still works', bar: DOCKED, text: '1/1', image: 'AntigravityBeam' },
];

const Grid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
    gap: 6px 4px;
    padding: 2px 0;
`;

const Entry = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    font-size: 10px;
    line-height: 1.2;
    color: ${theme.colors.textAccent};

    ${WindowSystem} { cursor: default; flex-shrink: 0; margin: 3px 0 5px; }
`;

const LegendPanel = () => (
    <Grid>
        {LEGEND.map(({ label, look, bar, text = '3/3', image = 'mediumPlasma', badge }) => (
            <Entry key={label}>
                <WindowSystem $background={smartBackground(`./img/systemicons/${image}.png`)} {...look}>
                    {badge}
                    <SystemText>{text}</SystemText>
                    {bar && <WindowHealthBar {...bar} />}
                </WindowSystem>
                {label}
            </Entry>
        ))}
    </Grid>
);

export default LegendPanel;
