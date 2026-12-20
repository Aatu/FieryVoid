<?php declare(strict_types=1);
class HkShiningStar extends FighterFlight{
    /*Orieni Hunter-Killer - remotely controlled suicide fighter*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 45*6;
        $this->faction = "Orieni Imperium";
        $this->phpclass = "HkShiningStar";
        $this->shipClass = "Shining Star Hunter-Killer flight";
        $this->imagePath = "img/ships/OrieniHK.png";
        
        $this->isd = 1998;
        $this->forwardDefense = 8;
        $this->sideDefense = 7;
        $this->freethrust = 10;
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
            $armour = array(2, 2, 2, 2);
            $fighter = new Fighter("HkShiningStar", $armour, 12, $this->id);
            $fighter->displayName = "Shining Star";
            $fighter->imagePath = "img/ships/OrieniHK.png";
            $fighter->iconPath = "img/ships/OrieniHK_large.png";
            
            //$armour, $startArc, $endArc, $designDamage = 0, $fcbonus = 0, $designedToRam = false, $selfDestruct = 0
            //Shining Star should by rules get a penalty of -1 per 3 speed at the moment of ram, and flat +2 bonus;
	    $hitPenalty = 2; //a bonus, actually!
	    $ram = new RammingAttack(0, 0, 360, 80, $hitPenalty, true, 80);
	    $ram->rangePenalty = 0.33; //-1/3 hexes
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
     * and rams it ('seek'). Jinks at its default level (2, fixed — no per-flight settings
     * UI); jinking costs thrust (1/level). AutomatedMovement falls back to drift if no
     * enemy is in play. */
    public function getAutomatedMovementIntent(?TacGamedata $gamedata): array{
        return array('type' => 'seek', 'jink' => 2);
    }

}
?>
