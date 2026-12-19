<?php declare(strict_types=1);
class HkShiningLight extends FighterFlight{
    /*Orieni Hunter-Killer - remotely controlled suicide fighter*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 32*6;
        $this->faction = "Orieni Imperium";
        $this->phpclass = "HkShiningLight";
        $this->shipClass = "Shining Light Hunter-Killer flight";
        $this->imagePath = "img/ships/OrieniHK.png";
        
        $this->isd = 1778;
        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        $this->freethrust = 9;
        $this->offensivebonus = 0;
        $this->jinkinglimit = 4;
        $this->turncost = 0.33;
        $this->maxFlightSize = 6; //To match HK nodes only controlling up to 6 craft per flight.
        
		$this->hangarRequired = 'Hunter-Killers'; 
        $this->deploysInHangar = true;          
        $this->remoteControl = true; //remotely controlled via HK Control Unit; can be disrupted by ELINT Jamming.        
    	$this->iniativebonus = 6 *5;//no mistake, this is semi-autonomous unit without pilot - so its Ini is really low!
        $this->populate();     
        
        HkControlNodeOrieni::addHKFlight($this);
    }
    
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){   
            $armour = array(0, 0, 0, 0);
            $fighter = new Fighter("HkShiningLight", $armour, 9, $this->id);
            $fighter->displayName = "Shining Light";
            $fighter->imagePath = "img/ships/OrieniHK.png";
            $fighter->iconPath = "img/ships/OrieniHK_large.png";
            
            //$armour, $startArc, $endArc, $designDamage = 0, $fcbonus = 0, $designedToRam = false, $selfDestruct = 0
            //Shining Light should by rules get a penalty of -1 per 2 speed at the moment of ram, and flat +1 bonus
	    //...and I do it so
	    $hitPenalty = 1; //a bonus, actually!
	    $ram = new RammingAttack(0, 0, 360, 60, $hitPenalty, true, 60);
	    $ram->rangePenalty = 0.5; //-1/2 hexes
            $fighter->addFrontSystem($ram);
            
            $this->addSystem($fighter);
        }
    }//endof function populate
    
    
    public function getInitiativebonus(?TacGamedata $gamedata): int|float{
        $iniBonus = parent::getInitiativebonus($gamedata);
	    $iniBonus += HkControlNodeOrieni::getIniMod($this->userid,$gamedata, $this); //Applies -50 on Turn 1 if deployed outside hangar.
        return $iniBonus;
    }

    /* When jamming severs control (Uncontrolled), the HK pursues the nearest enemy ship
     * and rams it ('seek') — same as the Shining Star. Without this override the flight
     * inherited BaseShip's 'drift' default and just coasted straight past the target.
     * Jinks at its default level (2); jinking costs thrust (1/level). */
    public function getAutomatedMovementIntent(?TacGamedata $gamedata): array{
        return array('type' => 'seek', 'jink' => 2);
    }

}
?>
