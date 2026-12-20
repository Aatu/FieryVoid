<?php declare(strict_types=1);
class BloodSwordChariotBP extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 50 * 6;
        $this->faction = "Escalation Wars Blood Sword Raiders";
        $this->phpclass = "BloodSwordChariotBP";
        $this->shipClass = "Chariot Breaching Sled";
        $this->imagePath = "img/ships/EscalationWars/BloodSwordChariot.png";
        $this->isd = 1902;
        
//	    $this->notes = 'Non-atmospheric.';
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        $this->freethrust = 8;
        $this->offensivebonus = 0;
        $this->jinkinglimit = 0;
        $this->pivotcost = 2; //shuttles have pivot cost higher        
        $this->turncost = 0.33;

        $this->maxFlightSize = 2;//this is an unusual type of 'fighter', limit flight size.      
        $this->hangarRequired = 'Breaching Pods'; //for fleet check   
		$this->unitSize = 1; 		
		
    	$this->iniativebonus = 9 * 5;
        $this->populate();
    
    	$this->enhancementOptionsEnabled[] = 'ELT_MAR'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MAR'; //To enable extra Marines enhancement
		
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(4, 4, 4, 4);
            $fighter = new Fighter("BloodSwordChariotBP", $armour, 13, $this->id);
            $fighter->displayName = "Chariot";
            $fighter->imagePath = "img/ships/EscalationWars/BloodSwordChariot.png";
            $fighter->iconPath = "img/ships/EscalationWars/BloodSwordChariot_large.png";

			$fighter->addFrontSystem(new Marines(0, 360, 0, false)); //startarc, endarc, damagebonus, elite.

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            $this->addSystem($fighter);
       }
    }
}
?>
