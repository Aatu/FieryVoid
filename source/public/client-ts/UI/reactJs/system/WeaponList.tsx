import * as React from "react";
import styled from "styled-components"
import SystemIcon from "./SystemIcon"
import EwBox, { hasEwBox } from "./EwBox"
import type { Ship } from "../../../model/ship";
import type { Fighter, ShipSystem } from "../../../model/shipSystem";

interface WeaponListProps {
    ship: Ship | null | undefined;
    gamePhase?: number; // passed to getWeapons, which no longer reads it
}


/* The bottom of the screen right of the log panel: the EW box, then the icons; on a narrower screen the box stands on them. */
const BottomBar = styled.div`
    display: flex;
    align-items: flex-end;
    gap: 6px;
    z-index: 2;
    position: fixed;
    left: 805px;
    width: calc(100% - 810px);
    bottom: 0;
    pointer-events: none; /* the empty part beside the box is map */

    @media (max-width: 1500px) {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
    }

    @media (max-width: 1024px) {
        left: 0;
        width: calc(100% - 50px);
    }
`;

const Icons = styled.div`
    display: flex;
    flex: 0 1 auto;
    flex-wrap: wrap-reverse;
    pointer-events: auto;
    && > * { margin: 2px; }
`;

class WeaponList extends React.Component<WeaponListProps> {

    constructor(props: WeaponListProps) {
        super(props);
    }

    getWeapons(ship: Ship, gamePhase: number | undefined): ShipSystem[] {

        if (ship.flight) {
            return (ship.systems as ShipSystem[]) //an array once SystemFactory has built the ship
                .map(fighter => (fighter as Fighter).systems) //a flight's systems are its craft
                .reduce((all: ShipSystem[], weapons) => all.concat(weapons), [])
                .filter(system => system.weapon);
        } 
        
        return (ship.systems as ShipSystem[]) //an array once SystemFactory has built the ship
            .filter(system => system.weapon || system.outputType === "thrust" || system.outputType === "EW" || system.outputType === "power" || system.outputType === "settings");
            //.filter(weapon => (gamePhase === 1 && weapon.ballistic) || (gamePhase === 3 && !weapon.ballistic))
    }

    override render(){
        const {ship, gamePhase} = this.props;

        if (!ship) {
            return null;
        }

        const weapons = this.getWeapons(ship, gamePhase)

        return (
            <BottomBar>
                {hasEwBox(ship) && <EwBox ship={ship} />}
                <Icons>{
                    weapons.map((weapon, index) => (<SystemIcon noSquare fighter={ship.flight} key={`system-${index}`} system={weapon} ship={ship}/>))
                }</Icons>
            </BottomBar>
        )
    }
}

export default WeaponList;
