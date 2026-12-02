import * as React from "react";
import styled from "styled-components"
import FighterIcon from './FighterIcon';
import type { Ship } from "../../../model/ship";
import type { Fighter } from "../../../model/shipSystem";


const FighterListContainer = styled.div`
    display: flex;
    flex-wrap: wrap;
    width: 100%;
    justify-content: space-around;
`;

interface FighterListProps {
    ship: Ship;
}

class FighterList extends React.Component<FighterListProps> {

    override render() {
        const {ship} = this.props;

        return (
            <FighterListContainer>
                {getFighters(ship)}
            </FighterListContainer>
        );
    }

}

//a flight's systems are its craft
const getFighters = (ship: Ship) => {
    return (ship.systems as Fighter[]).map((fighter, i) => {
        return (
            <FighterIcon key={`flight-${ship.id}-${i}`} fighter={fighter} ship={ship}/>
        );
    })
}

export default FighterList;
