import React, { Component } from 'react';
import styled from 'styled-components';
import type { Ship } from '../../../model/ship';
import type { ShipSystem } from '../../../model/shipSystem';

/** The HyachComputer fields and methods this menu uses (model/system/baseSystems.js; SystemInfoButtons opens it for that class only). */
// TYPE-ODDITY: HyachComputer.prototype.firingMode is a METHOD (the Firing phase's rule), where every other system's firingMode is a mode number.
export interface HyachComputerSystem extends Omit<ShipSystem, 'firingMode'> {
    allocatedBFCP: Record<string, number>; // points per fire-control class
    BFCPtotal_used: number;
    BFCPpertype: number;
    currClass: string;
    setCurrFCType(FCType: string): void;
    getCurrAllocated(): number;
    canIncrease(): boolean;
    doIncrease(): void;
    canDecrease(): boolean;
    doDecrease(): void;
    firingMode(): 'reshuffle' | 'hold' | null;
}

interface HyachComputerListProps {
    ship: Ship;
    system: HyachComputerSystem;
}

const Container = styled.div`
    display: flex;
    flex-direction: column;
    margin-top: 5px;
    width: 100%;
    min-width: 200px;
    opacity: 0.95;
    background-color: rgba(32, 0, 32, 0.9);
    border: 1px solid #5d3564;
`;

const Header = styled.div`
    padding: 3px;
    background-color: #5d3564;
    border: 1px solid #5d3564;
    border-bottom: 1px solid #5d3564;    
    color: #f2f2f2;
    text-align: center;
    font-size: 12px;
    margin-bottom: 2px;
    opacity: 1 !important;     
    font-weight: bold;
`;

const ListContainer = styled.div`
    max-height: 200px;
    overflow-y: auto;
    display: block;
    padding: 0;
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    padding: 3px 5px;
    border-bottom: 1px solid #5d3564;
    font-size: 11px;
    color: #f2f2f2;

    &:hover {
        background-color: rgba(75, 43, 81, 0.6);
    }
`;

const Icon = styled.img`
    width: 20px;
    height: 20px;
    margin-right: 8px;
`;

const Name = styled.div`
    flex: 1;
    font-weight: normal; 
`;

const Controls = styled.div`
    display: flex;
    align-items: center;
    gap: 2px;
`;

const Value = styled.div`
    width: 20px;
    text-align: center;
`;

const ActionButton = styled.div<{ disabled?: boolean }>`
    width: 16px;
    height: 16px;
    background: #5d3564;
    border: 1px solid #7c4686;
    color: #f2f2f2;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 14px;
    padding: 0;
    opacity: 0.9;

    &:hover {
        background: #5e3666;
        color: #ffffff;
        opacity: 1;
    }

    ${props => props.disabled && `
        opacity: 0.3;
        cursor: not-allowed;
        &:hover { background: #4b2b51; color: #d8b9e6; }
    `}
`;

const Divider = styled.span`
    display: inline-block;
    width: 1px;
    height: 10px;
    background-color: #f2f2f2;
    margin: 0 4px;
    font-weight: bold;     
    vertical-align: middle;
    opacity: 0.7;
`;

class HyachComputerList extends Component<HyachComputerListProps> {
    declare listRef: React.RefObject<HTMLDivElement | null>;

    constructor(props: HyachComputerListProps) {
        super(props);
        this.listRef = React.createRef();
    }

    handleIncrease(className: string) {
        const { system } = this.props;
        system.setCurrFCType(className);

        if (system.canIncrease()) {
            system.doIncrease();
            this.forceUpdate();
        }
    }

    handleDecrease(className: string) {
        const { system } = this.props;
        system.setCurrFCType(className);

        if (system.canDecrease()) {
            system.doDecrease();
            this.forceUpdate();
        }
    }

    handlePropagate(className: string) {
        const { ship, system } = this.props;

        const gamedata = window.gamedata;
        const shipManager = window.shipManager;
        const webglScene = window.webglScene;

        console.log("Propagating BFCP setting for:", className);

        system.setCurrFCType(className);
        const allocated = system.allocatedBFCP[className] as number; // className is one of the rows' keys

        var allOwnBFCP: HyachComputerSystem[] = [];
        for (var i in window.gamedata.ships) {
            var otherUnit = window.gamedata.ships[i] as Ship; // a for...in key: present
            if (otherUnit.userid != ship.userid) continue;
            if (window.shipManager.isDestroyed(otherUnit)) continue;

            if (otherUnit.flight) {
                for (var iFtr = 0; iFtr < (otherUnit.systems as ShipSystem[]).length; iFtr++) { // legacy indexes systems as an array
                    var ftr = (otherUnit.systems as ShipSystem[])[iFtr];
                    if (ftr) for (var iSys = 0; iSys < (ftr.systems as ShipSystem[]).length; iSys++) {
                        var ctrl = (ftr.systems as ShipSystem[])[iSys] as unknown as HyachComputerSystem; // a computer once its displayName matches; the guard below allows a hole
                        if (ctrl) if (ctrl.displayName == "Computer") {
                            allOwnBFCP.push(ctrl);
                            break;
                        }
                    }
                }
            } else {
                for (var iSys = 0; iSys < (otherUnit.systems as ShipSystem[]).length; iSys++) { // legacy indexes systems as an array
                    var ctrl = (otherUnit.systems as ShipSystem[])[iSys] as unknown as HyachComputerSystem; // a computer once its displayName matches (no hole guard here, unlike the craft loop)
                    if (ctrl.displayName == "Computer") {
                        allOwnBFCP.push(ctrl);
                        break;
                    }
                }
            }
        }

        console.log("Found BFCP controllers:", allOwnBFCP.length);

        for (var c = 0; c < allOwnBFCP.length; c++) {
            var ctrl = allOwnBFCP[c] as HyachComputerSystem; // c < length: present
            ctrl.setCurrFCType(className);

            let safety = 0;
            while (
                ctrl.getCurrAllocated() < allocated
                && ctrl.canIncrease()
                && safety < 100
            ) {
                ctrl.doIncrease();
                safety++;
            }

            while (
                ctrl.getCurrAllocated() > allocated
                && ctrl.canDecrease()
                && safety < 100
            ) {
                ctrl.doDecrease();
                safety++;
            }

            if (safety >= 100) console.warn("BFCP Propagation safety break for", ctrl);
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
    }

    override render() {
        const { system } = this.props;

        if (!system || !system.allocatedBFCP) return null;

        const fcTypes = Object.keys(system.allocatedBFCP);
        const allocatedBFCP = system.allocatedBFCP;

        /* The system's own rules (HyachComputer.prototype.canIncrease / canDecrease), asked per row - they carry the Firing phase's
           (OFFICERS_PLAN.md Stage 26: a held point only added, a reshuffle anything), which a local copy would miss. The row asked about
           becomes the current class only for the question. */
        const ask = (type: string, rule: 'canIncrease' | 'canDecrease') => {
            const shown = system.currClass;
            system.setCurrFCType(type);
            const answer = Boolean(system[rule]());
            system.currClass = shown;
            return answer;
        };
        const canIncrease = (type: string) => ask(type, 'canIncrease');
        const canDecrease = (type: string) => ask(type, 'canDecrease');
        const firingMode = (window.gamedata && window.gamedata.gamephase === 3 && typeof system.firingMode === 'function') ? system.firingMode() : null;

        const canPropagate = (type: string) => {
            return ((allocatedBFCP[type] as number) >= 0); // type comes from Object.keys(allocatedBFCP)
        };

        return (
            <Container>
                <Header>
                    Hyach Computer
                </Header>
                <ListContainer ref={this.listRef}>
                    {fcTypes.map(type => (
                        <Row key={type}>
                            <Icon src={`./img/systemicons/BFCPclasses/${type}.png`} alt={type} />
                            <Name>{type}</Name>
                            <Controls>
                                <ActionButton
                                    onClick={() => this.handleDecrease(type)}
                                    disabled={!canDecrease(type)}
                                >
                                    -
                                </ActionButton>
                                <Value>{allocatedBFCP[type]}</Value>
                                <ActionButton
                                    onClick={() => this.handleIncrease(type)}
                                    disabled={!canIncrease(type)}
                                >
                                    +
                                </ActionButton>
                                <ActionButton
                                    title="Propagate to all units"
                                    onClick={() => this.handlePropagate(type)}
                                    disabled={!canPropagate(type)}
                                    style={{ marginLeft: '5px' }}
                                >
                                    <img src="./img/systemicons/BFCPclasses/iconPropagate.png" alt="Propagate" style={{ width: '12px', height: '12px' }} />
                                </ActionButton>
                            </Controls>
                        </Row>
                    ))}
                    {fcTypes.length === 0 && <Row>No FC types available</Row>}
                </ListContainer>
                <div style={{ padding: '5px', textAlign: 'center', fontSize: '10px', color: '#f2f2f2' }}>
                    Total: {system.BFCPtotal_used} / {system.output} <Divider /> Max Per Type: {system.BFCPpertype}
                </div>
                {firingMode && (
                    <div style={{ padding: '0 5px 5px', textAlign: 'center', fontSize: '10px', color: '#c9a6cf' }}>
                        {firingMode === 'reshuffle' ? 'Computer Specialist: any point may be moved' : 'Expert Software Engineer: one held point may be added'}
                    </div>
                )}
            </Container>
        );
    }
}

export default HyachComputerList;
