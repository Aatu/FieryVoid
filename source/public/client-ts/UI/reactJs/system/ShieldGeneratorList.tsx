import React, { Component } from 'react';
import styled from 'styled-components';
import { Clickable } from "../styled";
import theme from '../styled/theme';
import type { Ship } from '../../../model/ship';
import type { ShipSystem } from '../../../model/shipSystem';
import { nullAsZero } from '../../../serverNumbers';

/** A ThirdspaceShield / ThoughtShield (model/system/defensive.js): the fields and methods this menu uses. */
interface ShieldSystem extends ShipSystem {
    currentHealth: number;
    canIncrease(): boolean;
    canDecrease(): boolean;
    doIncrease(amount: number): void;
    doDecrease(amount: number): void;
    doMin(): void;
    doMax(): void;
}

/** A ThirdspaceShieldGenerator / ThoughtShieldGenerator (model/system/baseSystems.js). */
interface ShieldGeneratorSystem extends ShipSystem {
    storedCapacity: number;
    doEqualise(): void;
}

interface ShieldGeneratorListProps {
    ship: Ship;
    system: ShipSystem; // the clicked shield or generator
}

interface ShieldGeneratorListState {
    shieldInputs: Record<string, number | string>; // by shield id; '' while the player clears the field
}

/* Borders only — see the note in system/PowerCapacitor.js, which shares this pattern. */
const Container = styled.div`
    display: flex;
    flex-direction: column;
    margin-top: 5px;
    width: 100%;
    min-width: 250px;
    opacity: 0.95;
    background-color: rgba(16, 26, 38, 0.9);
    border: 1px solid ${theme.colors.line};
`;

const Header = styled.div`
    padding: 3px;
    background-color: #215a7a;
    border: 1px solid ${theme.colors.line};
    border-bottom: 1px solid ${theme.colors.line};
    color: ${theme.colors.chromeText};
    text-align: center;
    font-size: 12px;
    margin-bottom: 2px;
    opacity: 1 !important;     
    font-weight: bold;
`;

const ListContainer = styled.div`
    max-height: 250px;
    overflow-y: auto;
    display: block;
    padding: 0;
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    padding: 3px 8px;
    border-bottom: 1px solid #496791;
    font-size: 11px;
    color: #deebff;
    flex-wrap: wrap;

    &:hover {
        background-color: rgba(73, 103, 145, 0.4);
    }
`;

const Name = styled.div`
    flex: 1;
    min-width: 80px;
    font-weight: normal; 
`;

const Controls = styled.div`
    display: flex;
    align-items: center;     
    gap: 2px;
    margin-left: 10px;
`;

const InputField = styled.input`
    width: 30px;
    height: 18px;
    background: rgba(0,0,0,0.5);
    border: 1px solid #496791;
    color: gold;
    text-align: center;
    font-size: 12px; 
    
    // Hide spinner
    &::-webkit-inner-spin-button, 
    &::-webkit-outer-spin-button { 
        -webkit-appearance: none; 
        margin: 0; 
    }
    -moz-appearance: textfield;
`;

const ActionButton = styled.div<{ disabled?: boolean }>`
    width: 22px;
    height: 16px;
    background: #203348;
    border: 1px solid #496791;
    color: #deebff;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 9px;
    padding: 0;
    opacity: 0.9;
    user-select: none;

    &:hover {
        background: #496791;
        color: #ffffff;
        opacity: 1;
    }

    ${props => props.disabled && `
        opacity: 0.3;
        cursor: not-allowed;
        &:hover { background: #203348; color: #deebff; }
    `}

    &.small {
        width: 18px;
    }
`;

const Divider = styled.span`
    display: inline-block;
    width: 1px;
    height: 10px;
    background-color: #496791;
    margin: 0 6px;
    vertical-align: middle;
    opacity: 0.7;
`;

const EqualiseButton = styled.div`
    width: 100%;
    height: 24px;
    background: #203348;
    border-top: 1px solid #496791;
    color: #deebff;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 11px;
    font-weight: bold;
    user-select: none;
    transition: background 0.2s;

    &:hover {
        background: #2c4766;
        color: #ffffff;
    }

    &:active {
        background: #1b3348;
    }
`;

class ShieldGeneratorList extends Component<ShieldGeneratorListProps, ShieldGeneratorListState> {
    declare listRef: React.RefObject<HTMLDivElement | null>;

    constructor(props: ShieldGeneratorListProps) {
        super(props);
        this.listRef = React.createRef();
        this.state = {
            shieldInputs: {}
        };
    }

    getShieldLabel(shield: ShipSystem) {
        // Calculate mid-arc to determine facing
        let start = nullAsZero(shield.startArc); // null (no arc) did arithmetic as 0
        let end = nullAsZero(shield.endArc);

        // Handle 360 degree coverage or missing arcs
        if (start === undefined || end === undefined) return shield.displayName;

        let mid = (start + end) / 2;
        if (start > end) {
            mid = (start + end + 360) / 2;
        }
        mid = mid % 360;

        let prefix = '';

        // Map angle to 8-way direction (0 is Up/Front, Clockwise)
        // Segments are 45 degrees, centered on 0, 45, 90...
        // 0 (F): 337.5 - 22.5
        // 45 (FS): 22.5 - 67.5
        // 90 (S): 67.5 - 112.5
        // 135 (AS): 112.5 - 157.5
        // 180 (A): 157.5 - 202.5
        // 225 (AP): 202.5 - 247.5
        // 270 (P): 247.5 - 292.5
        // 315 (FP): 292.5 - 337.5

        if (mid >= 337.5 || mid < 22.5) prefix = 'Front';
        else if (mid >= 22.5 && mid < 67.5) prefix = 'Front Starboard';
        else if (mid >= 67.5 && mid < 112.5) prefix = 'Starboard';
        else if (mid >= 112.5 && mid < 157.5) prefix = 'Aft Starboard';
        else if (mid >= 157.5 && mid < 202.5) prefix = 'Aft';
        else if (mid >= 202.5 && mid < 247.5) prefix = 'Aft Port';
        else if (mid >= 247.5 && mid < 292.5) prefix = 'Port';
        else if (mid >= 292.5 && mid < 337.5) prefix = 'Front Port';

        if (prefix) {
            return `${prefix} - ${shield.displayName}`;
        }
        return shield.displayName;
    }

    getShieldSortPriority(shield: ShipSystem) {
        // Extract prefix from label or recalculate
        const label = this.getShieldLabel(shield).split(' - ')[0] as string; // split always returns at least one element

        // User requested order: Front, Port, Front Port, Starboard, Front Starboard, Aft Port, Aft Starboard, Aft
        const priorities: Record<string, number> = {
            'Front': 1,
            'Port': 2,
            'Front Port': 3,
            'Starboard': 4,
            'Front Starboard': 5,
            'Aft Port': 6,
            'Aft Starboard': 7,
            'Aft': 8
        };

        return priorities[label] || 99;
    }

    getGeneratorAndShields() {
        const { ship, system: selectedSystem } = this.props;

        let generator = null as ShieldGeneratorSystem | null; // a cast, not an annotation: assigned inside forEach, which narrowing can't follow
        let shields: ShieldSystem[] = [];
        let systemName = '';
        let generatorName = '';

        // Determine type based on selected system
        if (selectedSystem.name === 'ThirdspaceShield' || selectedSystem.name === 'ThirdspaceShieldGenerator') {
            systemName = 'ThirdspaceShield';
            generatorName = 'ThirdspaceShieldGenerator';
        } else if (selectedSystem.name === 'ThoughtShield' || selectedSystem.name === 'ThoughtShieldGenerator') {
            systemName = 'ThoughtShield';
            generatorName = 'ThoughtShieldGenerator';
        }

        if (!systemName) return { generator: null, shields: [] };

        // Iterate through all systems to find generator and shields
        if (ship.systems) {
            // Handle both array and object formats if necessary, though ship.systems is usually array/map-like
            const systemsList = Array.isArray(ship.systems) ? ship.systems : Object.values(ship.systems);

            systemsList.forEach((sys: ShipSystem) => {
                if (sys.name === generatorName) {
                    generator = sys as ShieldGeneratorSystem;
                }
                if (sys.name === systemName) {
                    shields.push(sys as ShieldSystem);
                }
            });
        }

        // Sort shields
        shields.sort((a, b) => {
            const priorityA = this.getShieldSortPriority(a);
            const priorityB = this.getShieldSortPriority(b);

            if (priorityA !== priorityB) return priorityA - priorityB;
            return a.id - b.id;
        });

        return { generator, shields, systemName };
    }

    handleIncrease(shield: ShieldSystem, amount: number) {
        if (!shield.canIncrease()) return;
        shield.doIncrease(amount);
        this.afterShieldChange(shield);
    }

    handleDecrease(shield: ShieldSystem, amount: number) {
        if (!shield.canDecrease()) return;
        shield.doDecrease(amount);
        this.afterShieldChange(shield);
    }

    handleMin(shield: ShieldSystem) {
        if (!shield.canDecrease()) return;
        shield.doMin();
        this.afterShieldChange(shield);
    }

    handleMax(shield: ShieldSystem) {
        if (!shield.canIncrease()) return;
        shield.doMax();
        this.afterShieldChange(shield);
    }

    afterShieldChange(shield: ShieldSystem) {
        this.forceUpdate();
        window.webglScene.customEvent('SystemDataChanged', { ship: this.props.ship, system: shield });
        this.updateInputState(shield);
    }

    handleInputChange(shield: ShieldSystem, value: string) {
        // Allow empty string for typing
        if (value === '') {
            this.setState(prevState => ({
                shieldInputs: {
                    ...prevState.shieldInputs,
                    [shield.id]: ''
                }
            }));
            return;
        }

        const newValue = parseInt(value, 10);
        if (isNaN(newValue)) return;

        // Calculate difference
        const current = shield.currentHealth; // Or whatever property holds the value
        const diff = newValue - current;

        if (diff > 0) {
            this.handleIncrease(shield, diff);
        } else if (diff < 0) {
            this.handleDecrease(shield, Math.abs(diff));
        }

        // We don't set state here immediately because handleIncrease/Decrease calls forceUpdate
        // which will re-read the values from the system.
        // However, if the operation allocated less than requested (e.g. not enough pool),
        // the input should reflect the ACTUAL value, not the typed value.
    }

    updateInputState(shield: ShieldSystem) {
        this.setState(prevState => ({
            shieldInputs: {
                ...prevState.shieldInputs,
                [shield.id]: shield.currentHealth
            }
        }));
    }

    handleWheel(e: React.WheelEvent, shield: ShieldSystem) {
        e.preventDefault(); // Prevent page scroll
        const delta = e.deltaY < 0 ? 1 : -1;

        if (delta > 0) {
            this.handleIncrease(shield, 1);
        } else {
            this.handleDecrease(shield, 1);
        }
    }

    handleMouseEnter(shield: ShipSystem) {
        if (window.webglScene && window.webglScene.phaseDirector && window.webglScene.phaseDirector.shipIconContainer) {
            const shipIcon = window.webglScene.phaseDirector.shipIconContainer.getByShip(this.props.ship);
            if (shipIcon) {
                shipIcon.showWeaponArc(this.props.ship, shield);
                // This hover mutates the THREE scene from React, bypassing the
                // canvas input handlers; kick the gated render loop so the arc paints.
                window.webglScene.requestRender();
            }
        }
    }

    handleMouseLeave(shield: ShipSystem) {
        if (window.webglScene && window.webglScene.phaseDirector && window.webglScene.phaseDirector.shipIconContainer) {
            const shipIcon = window.webglScene.phaseDirector.shipIconContainer.getByShip(this.props.ship);
            if (shipIcon) {
                shipIcon.hideWeaponArcs();
                window.webglScene.requestRender();
            }
        }
    }

    handleBoost(generator: ShieldGeneratorSystem | null) {
        if (!generator) return;
        window.shipManager.power.clickPlus(this.props.ship, generator);
        this.forceUpdate();
        window.webglScene.customEvent('SystemDataChanged', { ship: this.props.ship, system: generator });
    }

    handleDeBoost(generator: ShieldGeneratorSystem | null) {
        if (!generator) return;
        window.shipManager.power.clickMinus(this.props.ship, generator);
        this.forceUpdate();
        window.webglScene.customEvent('SystemDataChanged', { ship: this.props.ship, system: generator });
    }

    handleEqualise(generator: ShieldGeneratorSystem | null) {
        if (!generator) return;
        generator.doEqualise();
        this.forceUpdate();
        window.webglScene.customEvent('SystemDataChanged', { ship: this.props.ship, system: generator });
    }

    override componentDidMount() {
        const { generator, shields } = this.getGeneratorAndShields();
        const initialInputs: Record<string, number | string> = {};
        shields.forEach(s => initialInputs[s.id] = s.currentHealth);
        this.setState({ shieldInputs: initialInputs });

        // Add global listener for SystemDataChanged to update UI
        if (window.webglScene) {
            // This is a bit hacky in React if not using context/flux/redux, 
            // but the game seems to rely on custom events or parent re-renders.
            // If SystemInfoButtons re-renders, this component will re-render.
        }
    }

    // Update inputs when props (and thus system data) changes
    override componentDidUpdate(prevProps: ShieldGeneratorListProps) {
        // A naive check, better would be to see if values actually changed
        // But since we rely on forceUpdate from parent, we should sync input state

        const { generator, shields } = this.getGeneratorAndShields();
        const currentInputs = this.state.shieldInputs;
        const newInputs: Record<string, number | string> = {};
        let changed = false;

        shields.forEach(s => {
            // Only update if not currently being edited? 
            // Actually, for a "controlled" input logic where input reflects game state,
            // we should always overwrite unless focused?
            // But if user is typing "10", they type "1", value becomes 1, input shows 1.
            // Then they type "0", value becomes 10.
            // If we behave like a standard controlled input, it's fine.

            // To support typing "10" without jumping:
            // The handleInputChange logic already tries to apply the diff immediately.
            // If the user types "1", we apply +1 (from 0). State becomes 1.
            // If the user types "0" (making "10"), we apply +9. State becomes 10.
            // So we can just keep state in sync with system.currentHealth.
            if (currentInputs[s.id] !== s.currentHealth && document.activeElement !== document.getElementById(`shield-input-${s.id}`)) {
                newInputs[s.id] = s.currentHealth;
                changed = true;
            }
        });

        if (changed) {
            this.setState(prevState => ({
                shieldInputs: {
                    ...prevState.shieldInputs,
                    ...newInputs
                }
            }));
        }
    }

    override render() {
        const { generator, shields, systemName } = this.getGeneratorAndShields();

        if (!generator) return <div>No Generator Found</div>;

        return (
            <Container>
                <Header>
                    {systemName === 'ThirdspaceShield' ? 'Thirdspace Shields' : 'Thought Shields'}
                </Header>
                <div style={{ padding: '5px', textAlign: 'center', fontSize: '11px', color: '#deebff', borderBottom: '1px solid #496791' }}>
                    Unallocated Shield Energy: {generator.storedCapacity}
                </div>
                {systemName === 'ThirdspaceShield' && (
                    <div style={{ padding: '5px', textAlign: 'center', fontSize: '11px', color: '#deebff', borderBottom: '1px solid #496791', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px' }}>
                        Regeneration Rate: {window.shipManager.systems.getOutputNoBoost(this.props.ship, generator) + (window.shipManager.power.getBoost(generator) * shields.length)}
                        <ActionButton className="small" onClick={() => this.handleDeBoost(generator)} title="Reduce Boost">-</ActionButton>
                        <ActionButton className="small" onClick={() => this.handleBoost(generator)} title="Boost Generator">+</ActionButton>
                    </div>
                )}
                <ListContainer ref={this.listRef}>
                    {shields.map(shield => (
                        <Row key={shield.id} onMouseEnter={() => this.handleMouseEnter(shield)} onMouseLeave={() => this.handleMouseLeave(shield)}>
                            <Name>{this.getShieldLabel(shield)}</Name>
                            <Controls>
                                <ActionButton onClick={() => this.handleMin(shield)} disabled={!shield.canDecrease()} title="Drop shield to 0">Min</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleDecrease(shield, 25)} disabled={!shield.canDecrease()}>-25</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleDecrease(shield, 10)} disabled={!shield.canDecrease()}>-10</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleDecrease(shield, 5)} disabled={!shield.canDecrease()}>-5</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleDecrease(shield, 1)} disabled={!shield.canDecrease()}>-1</ActionButton>

                                <InputField
                                    id={`shield-input-${shield.id}`}
                                    type="number"
                                    value={this.state.shieldInputs[shield.id] !== undefined ? this.state.shieldInputs[shield.id] : shield.currentHealth}
                                    onChange={(e) => this.handleInputChange(shield, e.target.value)}
                                    onWheel={(e) => this.handleWheel(e, shield)}
                                />

                                <ActionButton className="small" onClick={() => this.handleIncrease(shield, 1)} disabled={!shield.canIncrease()}>+1</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleIncrease(shield, 5)} disabled={!shield.canIncrease()}>+5</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleIncrease(shield, 10)} disabled={!shield.canIncrease()}>+10</ActionButton>
                                <ActionButton className="small" onClick={() => this.handleIncrease(shield, 25)} disabled={!shield.canIncrease()}>+25</ActionButton>
                                <ActionButton onClick={() => this.handleMax(shield)} disabled={!shield.canIncrease()} title="Raise shield to maximum">Max</ActionButton>
                            </Controls>
                        </Row>
                    ))}
                    {shields.length === 0 && <Row>No Shields Found</Row>}
                </ListContainer>
                {generator && (
                    <EqualiseButton onClick={() => this.handleEqualise(generator)}>
                        Equalise Shields
                    </EqualiseButton>
                )}
            </Container>
        );
    }
}

export default ShieldGeneratorList;
