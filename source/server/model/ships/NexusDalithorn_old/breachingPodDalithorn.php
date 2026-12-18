<?php declare(strict_types=1);
class breachingPodDalithorn extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 40 * 6;
        $this->faction = "Nexus Dalithorn Commonwealth (early)";
        $this->phpclass = "breachingPodDalithorn";
        $this->shipClass = "Havedrin Breaching Pods";
        $this->imagePath = "img/ships/Nexus/DalithornBP.png";
        $this->isd = 1912;
        
	    $this->notes = 'Atmospheric.';
        
        $this->forwardDefense = 8;
        $this->sideDefense = 9;
        $this->freethrust = 5;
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
            $armour = array(2, 2, 2, 2);
            $fighter = new Fighter("breachingPodDalithorn", $armour, 19, $this->id);
            $fighter->displayName = "Havedrin";
            $fighter->imagePath = "img/ships/Nexus/DalithornBP.png";
            $fighter->iconPath = "img/ships/Nexus/DalithornBP_large.png";

			$fighter->addFrontSystem(new Marines(0, 360, 0, false)); //startarc, endarc, damagebonus, elite.

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            $this->addSystem($fighter);
       }
    }
}
?>
