import React, { Component } from 'react';
import styled from 'styled-components';
import type { Ship } from '../../../model/ship';
import type { ShipSystem, Weapon } from '../../../model/shipSystem';

/** A JumpEngine's extra-charging hook (model/system/baseSystems.js), feature-tested below. */
interface PowerSettingsSystem extends ShipSystem {
    getChargeBoostMax?(): number;
}

interface SystemPowerSettingsProps {
    ship: Ship;
    system: PowerSettingsSystem;
}

const Container = styled.div`
    display: flex;
    flex-direction: column;
    margin-top: 0px;
    width: 100%;
    min-width: 160px;
    opacity: 0.95 !important;
    background-color: rgba(24, 20, 6, 0.9);
    border: 1px solid #8d7e40;
`;

const Header = styled.div`
    padding: 3px;
    background-color: #7a6220;
    border: 1px solid #8d7e40;
    border-bottom: 1px solid #8d7e40;
    color: #fff8d6;
    text-align: center;
    font-size: 11px;
    margin-bottom: 2px;
    opacity: 0.95 !important;
    font-weight: bold;
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    padding: 1px 1px;
    border-bottom: 1px solid #917940;
    font-size: 11px;
    color: #fff8d6;
    justify-content: space-between;
    min-width: 120px;

    &:last-child {
        border-bottom: none;
    }

    &:hover {
        background-color: rgba(145, 121, 64, 0.08);
    }
`;

const Label = styled.div`
    flex: 1;
    padding-left: 8px;
    padding-right: 8px;
`;

const Controls = styled.div`
    display: flex;
    align-items: center;     
    gap: 5px;
    padding: 2px;
`;

const Value = styled.div`
    min-width: 20px;
    text-align: center;
    font-size: 11px;
    font-weight: bold;
`;

const ActionButton = styled.div<{ $narrow?: boolean; $active?: boolean; $variant?: string; disabled?: boolean }>`
    width: ${props => props.$narrow ? '18px' : '30px'};
    height: 18px;
    background: #3d2e107c;
    border: 1px solid #8d7e40be;
    color: #e0e7ef;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 10px;
    padding: 0;
    opacity: 0.9;
    user-select: none;

    &:hover {
        background: #917940;
        border: 1px solid #8d7e40;
        color: #ffffff;
        opacity: 1;
    }

    ${props => props.disabled && `
        opacity: 0.3;
        cursor: not-allowed;
        &:hover { background: #3d2e10; color: #fff8d6; }
    `}

    ${props => props.$active && props.$variant === 'activate' && `
        background: #1b5e20; 
        color: white;
        border: 1px solid #4caf50;
        opacity: 1;

        &:hover {
            background: #2e7d32; 
            border: 1px solid #66bb6a;      
            color: #ffffff;
            opacity: 1;
        }
    `}

    ${props => props.$active && props.$variant === 'deactivate' && `
        background: #7f1d1d; 
        color: white;
        border: 1px solid #ef4444;
        opacity: 1;

        &:hover {
            background: #991b1b; 
            border: 1px solid #f87171;      
            color: #ffffff;
            opacity: 1;
        }
    `}

    ${props => props.$active && props.$variant === 'warning' && `
        background: #806c00; 
        color: white;
        border: 1px solid #e6c300;
        opacity: 1;

        &:hover {
            background: #998100; 
            border: 1px solid #ffda00;      
            color: #ffffff;
            opacity: 1;
        }
    `}

    ${props => props.$active && props.$variant === 'risk' && `
        background: #a65d00; 
        color: white;
        border: 1px solid #ff9800;
        opacity: 1;

        &:hover {
            background: #cc7a00; 
            border: 1px solid #ffb74d;      
            color: #ffffff;
            opacity: 1;
        }
    `}

    ${props => props.$active && props.$variant === 'info' && `
        background: #7a6220;
        color: white;
        border: 1px solid #8d7e40;
        opacity: 1;

        &:hover {
            background: #7a5720;
            border: 1px solid #edcf6d;
            color: #ffffff;
            opacity: 1;
        }
    `}
`;


class SystemPowerSettings extends Component<SystemPowerSettingsProps> {

    handleOnline() {
        if (this.canOnline()) {
            window.shipManager.power.onOnlineClicked(this.props.ship, this.props.system);
            this.handleUpdate();
        }
    }

    handleOnlineAll(e: React.MouseEvent) {
        e.preventDefault();
        if (this.canOnline()) {
            window.shipManager.power.onlineAll(this.props.ship, this.props.system);
            this.handleUpdate();
        }
    }

    handleOffline() {
        if (this.canOffline()) {
            const { ship, system } = this.props;

            // Clear all boost levels before offlining
            while (window.shipManager.power.getBoost(system) > 0) {
                window.shipManager.power.clickMinus(ship, system);
            }

            window.shipManager.power.onOfflineClicked(ship, system);
            this.handleUpdate();
        }
    }

    handleOfflineAll(e: React.MouseEvent) {
        e.preventDefault();
        if (this.canOffline()) {
            const { ship, system } = this.props;

            // Clear boost for current system first
            while (window.shipManager.power.getBoost(system) > 0) {
                window.shipManager.power.clickMinus(ship, system);
            }

            window.shipManager.power.offlineAll(ship, system);
            this.handleUpdate();
        }
    }

    handleBoost() {
        if (this.canBoost()) {
            window.shipManager.power.clickPlus(this.props.ship, this.props.system);
            this.handleUpdate();
        }
    }

    handleDeBoost() {
        if (this.canDeBoost()) {
            window.shipManager.power.clickMinus(this.props.ship, this.props.system);
            this.handleUpdate();
        }
    }

    handleOverload() {
        if (this.canOverload()) {
            window.shipManager.power.onOverloadClicked(this.props.ship, this.props.system);
            this.handleUpdate();
        }
    }

    handleStopOverload() {
        if (this.canStopOverload()) {
            window.shipManager.power.onStopOverloadClicked(this.props.ship, this.props.system);
            this.handleUpdate();
        }
    }

    handleUpdate() {
        this.forceUpdate();
        window.webglScene.customEvent('SystemDataChanged', { ship: this.props.ship, system: this.props.system });
    }

    canOffline() {
        const { ship, system } = this.props;
        //powerLocked: system may not be voluntarily powered down right now (Antigravity Beam while its Kirishiac Orbital is deployed)
        //OFFICERS_PLAN.md Stage 36: and a flight's weapon an Expert Electrician may shunt (officers.mayShunt)
        return window.gamedata.gamephase === 1 && (system.canOffLine || system.powerReq > 0 || (window.officers && window.officers.mayShunt(ship, system))) && !system.powerLocked && !window.shipManager.power.isOffline(ship, system) && !window.weaponManager.hasFiringOrder(ship, system);
    }

    canOnline() {
        const { ship, system } = this.props;
        // A system forced offline by a cooldown / forced-shutdown crit cannot be
        // powered back on by the player (it auto-recovers when the crit expires).
        // JUMP_POINTS_PLAN.md Stage 5: nor can one shut down to hold a jump point open, until
        // Maintain is switched off again on the Jump Engine.
        return window.gamedata.gamephase === 1 && window.shipManager.power.isOffline(ship, system) && !window.shipManager.power.isForcedOffline(ship, system) && !window.shipManager.power.isVortexLockedOffline(ship, system);
    }

    canBoost() {
        const { ship, system } = this.props;
        return system.boostable && window.gamedata.gamephase === 1 && window.shipManager.power.canBoost(ship, system) && (!system.isScanner() || system.id == window.shipManager.power.getHighestSensorsId(ship)) && system.name !== 'ThirdspaceShieldGenerator' && system.name !== 'powerCapacitor' && system.name !== 'PowerCapacitor';
    }

    canDeBoost() {
        const { ship, system } = this.props;
        return window.gamedata.gamephase === 1 && Boolean(window.shipManager.power.getBoost(system)) && system.name !== 'ThirdspaceShieldGenerator' && system.name !== 'powerCapacitor' && system.name !== 'PowerCapacitor';
    }

    canOverload() {
        const { ship, system } = this.props;
        return window.gamedata.gamephase === 1 && !window.shipManager.power.isOffline(ship, system) && system.weapon && system.overloadable && !window.shipManager.power.isOverloading(ship, system);
    }

    canStopOverload() {
        const { ship, system } = this.props;
        return window.gamedata.gamephase === 1 && system.weapon && system.overloadable && window.shipManager.power.isOverloading(ship, system) && ((system as Weapon).overloadshots >= (system as Weapon).extraoverloadshots || (system as Weapon).overloadshots == 0); // a weapon here (system.weapon checked first)
    }

    override render() {
        const { ship, system } = this.props;

        const showOffline = this.canOffline() || this.canOnline();
        const showBoost = system.boostable && (this.canBoost() || this.canDeBoost());
        const showOverload = system.overloadable && (this.canOverload() || this.canStopOverload());

        if (!showOffline && !showBoost && !showOverload) return null;

        const isOffline = window.shipManager.power.isOffline(ship, system);
        const boostLevel = window.shipManager.power.getBoost(system);
        const isOverloading = window.shipManager.power.isOverloading(ship, system);

        const isReactor = system.name === 'reactor';
        const isJumpEngine = system.name === 'jumpEngine';
        /* HYPERSPACE_IMPROVEMENTS_PLAN.md §5 (Stage H4) - while an Ancient-charging drive RECHARGES, its
           boost is EXTRA CHARGING (up to JumpEngine.getChargeBoostMax levels, set per turn by the server),
           so it gets the ordinary - 0 + stepper instead of the one-click Jump to Hyperspace Yes/No. */
        const isChargeBoost = isJumpEngine && typeof system.getChargeBoostMax === 'function' && system.getChargeBoostMax() > 0;

        let boostLabel = "Boost Level";
        if (isReactor) boostLabel = "Self-Destruct";
        if (isJumpEngine) boostLabel = isChargeBoost ? "Extra Charging" : "Jump to Hyperspace";

        return (
            <Container>
                <Header>Power Settings</Header>

                {showOffline && (
                    <Row>
                        <Label>Power</Label>
                        <Controls>
                            <ActionButton onClick={() => this.handleOnline()} onContextMenu={(e) => this.handleOnlineAll(e)} disabled={!this.canOnline()} $active={!isOffline} $variant="activate">On</ActionButton>
                            <ActionButton onClick={() => this.handleOffline()} onContextMenu={(e) => this.handleOfflineAll(e)} disabled={!this.canOffline()} $active={isOffline} $variant="deactivate">Off</ActionButton>
                        </Controls>
                    </Row>
                )}

                {showBoost && (
                    <Row>
                        <Label>{boostLabel}</Label>
                        {(isReactor || (isJumpEngine && !isChargeBoost)) ? (
                            <Controls>
                                <ActionButton
                                    onClick={() => this.handleBoost()}
                                    disabled={boostLevel > 0 || !this.canBoost()}
                                    $active={boostLevel > 0}
                                    $variant={isReactor ? "deactivate" : "risk"}
                                >
                                    Yes
                                </ActionButton>
                                <ActionButton
                                    onClick={() => this.handleDeBoost()}
                                    disabled={boostLevel === 0 || !this.canDeBoost()}
                                    $active={boostLevel === 0}
                                    $variant="activate"
                                >
                                    No
                                </ActionButton>
                            </Controls>
                        ) : (
                            <Controls>
                                <ActionButton onClick={() => this.handleDeBoost()} $narrow={true}>-</ActionButton>
                                <Value>{boostLevel}</Value>
                                <ActionButton onClick={() => this.handleBoost()} $narrow={true}>+</ActionButton>
                            </Controls>
                        )
                        }
                    </Row>
                )}

                {showOverload && (
                    <Row>
                        <Label>Overcharge</Label>
                        <Controls>
                            <ActionButton onClick={() => this.handleOverload()} disabled={!this.canOverload()} $active={isOverloading} $variant="warning">Yes</ActionButton>
                            <ActionButton onClick={() => this.handleStopOverload()} disabled={!this.canStopOverload()} $active={!isOverloading} $variant="deactivate">No</ActionButton>
                        </Controls>
                    </Row>
                )}
            </Container>
        );
    }
}

export default SystemPowerSettings;
