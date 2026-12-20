<?php declare(strict_types=1);
class VreeSalvageZorth extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 35*6;
		$this->faction = "Raiders";
		$this->phpclass = "VreeSalvageZorth";
        $this->shipClass = "Zorth Light Fighters";
        $this->imagePath = "img/ships/VreeSalvageZorth.png";
        
	    $this->isd = 2162;
        $this->notes = 'Used only by the Vree Salvage Guild';	         
        $this->notes .= 'Each hangar space on a ship can stack two Zorth fighters.';	    

        $this->forwardDefense = 6;
        $this->sideDefense = 6;
        $this->freethrust = 12;
        $this->gravitic = true;
        $this->offensivebonus = 6;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
        $this->iniativebonus = 100;
		$this->unitSize = 2; 
        $this->pivotcost = 0;		       

        
        $this->populate();
    }

    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("Zorth", $armour, 9, $this->id);
            $fighter->displayName = "Zorth";
            $fighter->imagePath = "img/ships/VreeSalvageZorth.png";
            $fighter->iconPath = "img/ships/VreeSalvageZorth_Large.png";
            $fighter->addFrontSystem(new LightAntiprotonGun(300, 60, 1));
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
            $this->addSystem($fighter);
        }
    }
}
?>
