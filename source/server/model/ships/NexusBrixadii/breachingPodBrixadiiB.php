<?php declare(strict_types=1);
class breachingPodBrixadiiB extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 40 * 6;
        $this->faction = "Nexus Brixadii Clans";
        $this->phpclass = "breachingPodBrixadiiB"; //2026-12-20: was "breachingPodBrixadii" (the early faction's class - so the game built that one)
        $this->shipClass = "Zrenix Breaching Pods";
        $this->imagePath = "img/ships/Nexus/brixadiiBP.png";
        $this->isd = 2035;
        
	    $this->notes = 'Atmospheric.';
        
        $this->forwardDefense = 7;
        $this->sideDefense = 8;
        $this->freethrust = 8;
        $this->offensivebonus = 1;
        $this->jinkinglimit = 0;
        $this->pivotcost = 2; //shuttles have pivot cost higher        
        $this->turncost = 0.33;

        $this->maxFlightSize = 2;//this is an unusual type of 'fighter', limit flight size.      
        $this->hangarRequired = 'Breaching Pods'; //for fleet check   
		$this->unitSize = 1; 		
		
    	$this->iniativebonus = 11 * 5;
		$this->notes = "Bonus to attaching to enemy ships.";	
        $this->populate();
    
    	$this->enhancementOptionsEnabled[] = 'ELT_MAR'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MAR'; //To enable extra Marines enhancement
		
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("breachingPodBrixadiiB", $armour, 16, $this->id);
            $fighter->displayName = "Zrenix";
            $fighter->imagePath = "img/ships/Nexus/brixadiiBP.png";
            $fighter->iconPath = "img/ships/Nexus/brixadiiBP_large.png";

			$fighter->addFrontSystem(new Marines(0, 360, 0, false)); //startarc, endarc, damagebonus, elite.

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            $this->addSystem($fighter);
       }
    }
}
?>
