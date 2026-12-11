import React, { Component } from 'react';
import styled from 'styled-components';
import type { Ship } from '../../../model/ship';
import type { ShipSystem } from '../../../model/shipSystem';

/** The proximity mine fields and methods this menu uses (model/weapon/aoe.js; SystemInfoButtons opens it for those classes only). */
export interface ProximityMineSystem extends ShipSystem {
    allocatedShipTypes: Record<string, boolean>; // target type -> on (the constructor copies it into an object)
    setCurrShipType(type: string): void;
    canSet(): boolean;
    doSet(): void;
    canUnset(): boolean;
    doUnset(): void;
}

interface ProximityMineSettingsListProps {
    ship: Ship;
    system: ProximityMineSystem;
}

const Container = styled.div`
    display: flex;
    flex-direction: column;
    margin-top: 5px;
    width: 100%;
    min-width: 200px;
    opacity: 0.95;
    background-color: rgba(32, 0, 32, 0.9);
    border: 1px solid #b43131;
`;

const Header = styled.div`
    padding: 3px;
    background-color: #180606;
    border: 1px solid #b43131;
    border-bottom: 1px solid #b43131;    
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
    border-bottom: 1px solid #b43131;
    font-size: 11px;
    color: #f2f2f2;

    &:hover {
        background-color: rgba(32, 0, 32, 0.6);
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
    margin-right: 25px;     
`;

const Controls = styled.div`
    display: flex;
    align-items: center;
    gap: 2px;
`;

const Value = styled.div<{ $active?: boolean }>`
    width: 30px;
    text-align: center;
    font-weight: bold;
    color: ${props => props.$active ? '#4CAF50' : '#F44336'};
`;

const ActionButton = styled.div<{ disabled?: boolean }>`
    height: 16px;
    background: #683333;
    border: 1px solid #641b1b;
    color: #f2f2f2;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 11px;
    padding: 0 4px;
    opacity: 0.9;

    &:hover {
        background: #854242;
        color: #ffffff;
        opacity: 1;
    }

    ${props => props.disabled && `
        opacity: 0.3;
        cursor: not-allowed;
        &:hover { background: #4b2b51; color: #d8b9e6; }
    `}
`;

class ProximityMineSettingsList extends Component<ProximityMineSettingsListProps> {
    declare listRef: React.RefObject<HTMLDivElement | null>;

    constructor(props: ProximityMineSettingsListProps) {
        super(props);
        this.listRef = React.createRef();
    }

    handleToggle(className: string) {
        const { system } = this.props;
        system.setCurrShipType(className);

        if (system.canSet()) {
            system.doSet();
            this.forceUpdate();
        } else if (system.canUnset()) {
            system.doUnset();
            this.forceUpdate();
        }
    }

    handlePropagate(className: string) {
        const { ship, system } = this.props;

        const gamedata = window.gamedata;
        const shipManager = window.shipManager;
        const webglScene = window.webglScene;

        console.log("Propagating Mine settings for:", className);

        system.setCurrShipType(className);
        const targetValue = system.allocatedShipTypes[className];

        var allOwnMines: ProximityMineSystem[] = [];
        for (var i in window.gamedata.ships) {
            var otherUnit = window.gamedata.ships[i] as Ship; // a for...in key: present
            if (otherUnit.userid != ship.userid) continue;
            if (window.shipManager.isDestroyed(otherUnit)) continue;

            for (var iSys = 0; iSys < (otherUnit.systems as ShipSystem[]).length; iSys++) { // legacy indexes systems as an array
                var ctrl = (otherUnit.systems as ShipSystem[])[iSys] as ProximityMineSystem; // a mine once its name matches
                if (otherUnit.shipClass == ship.shipClass && ctrl.name === system.name) {
                    allOwnMines.push(ctrl);
                    break;
                }
            }
        }

        console.log("Found Mine Weapons of same type:", allOwnMines.length);

        for (var c = 0; c < allOwnMines.length; c++) {
            var ctrl = allOwnMines[c] as ProximityMineSystem; // c < length: present
            ctrl.setCurrShipType(className);

            let safety = 0;

            while (
                (ctrl.allocatedShipTypes[className] !== targetValue)
                && (targetValue ? ctrl.canSet() : ctrl.canUnset())
                && safety < 10
            ) {
                if (targetValue) {
                    ctrl.doSet();
                } else {
                    ctrl.doUnset();
                }
                safety++;
            }

            if (safety >= 10) console.warn("Mine Settings Propagation safety break for", ctrl);
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
    }

    override render() {
        const { system } = this.props;

        if (!system) return null;

        const allocatedShipTypesMap = system.allocatedShipTypes || {};
        const shipTypes = Object.keys(allocatedShipTypesMap);

        const getVisibleValue = (type: string) => {
            return allocatedShipTypesMap[type] ? "YES" : "NO";
        };

        const canToggle = (type: string) => {
            const spawned = Number(this.props.ship.spawned);
            const deploymentTurn = (spawned === -1) ? 1 : spawned + 1;
            return window.gamedata.turn === deploymentTurn;
        };

        const canPropagate = (type: string) => {
            return true; // Can always propagate current setting
        };

        return (
            <Container>
                <Header>
                    Set Target Types
                </Header>
                <ListContainer ref={this.listRef}>
                    {shipTypes.map(type => (
                        <Row key={type}>
                            <Icon src={`./img/systemicons/BFCPclasses/${type}.png`} alt={type} />
                            <Name>{type}</Name>
                            <Controls>
                                <Value $active={allocatedShipTypesMap[type]}>{getVisibleValue(type)}</Value>
                                <ActionButton
                                    onClick={() => this.handleToggle(type)}
                                    disabled={!canToggle(type)}
                                    style={{ marginLeft: '5px' }}
                                >
                                    Toggle
                                </ActionButton>
                                <ActionButton
                                    title="Propagate to all mines of same type"
                                    onClick={() => this.handlePropagate(type)}
                                    disabled={!canPropagate(type)}
                                    style={{ marginLeft: '5px', width: '16px', padding: '0' }}
                                >
                                    <img src="./img/systemicons/BFCPclasses/minePropagate.png" alt="Propagate" style={{ width: '12px', height: '12px' }} />
                                </ActionButton>
                            </Controls>
                        </Row>
                    ))}
                    {shipTypes.length === 0 && <Row>No ship types available</Row>}
                </ListContainer>

            </Container>
        );
    }
}

export default ProximityMineSettingsList;
