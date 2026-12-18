<?php declare(strict_types=1);

class DroftaN extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 46*6;
        $this->faction = "Markab Theocracy";
        $this->phpclass = "DroftaN";
        $this->shipClass = "Drofta Medium Fighters";
        $this->imagePath = "img/ships/MarkabDrofta.png";
		$this->isd = 2000;
        
        $this->forwardDefense = 6;
        $this->sideDefense = 8;
        $this->freethrust = 7;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 8;
        $this->turncost = 0.33;
        
    	$this->iniativebonus = 18 *5;
  	
    	
        $this->populate();        

		$this->enhancementOptionsEnabled[] = 'FTR_FERV'; //To activate Religious Fervor attributes.  
    }



    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){        
            $armour = array(3, 1, 2, 2);
            $fighter = new Fighter("DroftaN", $armour, 10, $this->id);
            $fighter->displayName = "Drofta";
            $fighter->imagePath = "img/ships/MarkabDrofta.png";
            $fighter->iconPath = "img/ships/MarkabDroftaLARGE.png";

            $frontGun = new LightScattergun(330, 30); //always a single mount for this weapon
            $fighter->addFrontSystem($frontGun);
		
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
            $this->addSystem($fighter);
	   }
    }
}

?>
