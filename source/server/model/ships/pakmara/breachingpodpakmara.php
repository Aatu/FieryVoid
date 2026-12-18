<?php declare(strict_types=1);
class breachingpodpakmara extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 40*6;
        $this->faction = "Pak'ma'ra Confederacy";
        $this->phpclass = "breachingpodpakmara";
        $this->shipClass = "Or'Ti'Nam Breaching Pods";
        $this->imagePath = "img/ships/PakmaraOrshilti.png";
		
        $this->isd = 2195;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        $this->freethrust = 8;
        $this->offensivebonus = 0;
        $this->jinkinglimit = 0;
        $this->turncost = 0.33;
		$this->turndelay = 0;
        
        $this->maxFlightSize = 2;//this is an unusual type of 'fighter', limit flight size.      
        $this->hangarRequired = 'Breaching Pods'; //for fleet check   
		$this->unitSize = 1; 
		
        $this->iniativebonus = 6*5;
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
            $fighter = new Fighter("breachingpodpakmara", $armour, 20, $this->id);
            $fighter->displayName = "Or'Ti'Nam";
            $fighter->imagePath = "img/ships/PakmaraOrshilti.png";
            $fighter->iconPath = "img/ships/PakmaraOrshilti_Large.png";

			$fighter->addFrontSystem(new Marines(0, 360, 0, false)); //startarc, endarc, damagebonus, elite.
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            
            $this->addSystem($fighter);
        }
    }
}
?>
