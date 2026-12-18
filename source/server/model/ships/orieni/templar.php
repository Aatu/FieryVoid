<?php declare(strict_types=1);

class Templar extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 180;
        $this->faction = "Orieni Imperium";
        $this->phpclass = "Templar";
        $this->shipClass = "Templar Interceptor flight";
        $this->imagePath = "img/ships/templar.png";
        
        $this->isd = 1827;

        $this->forwardDefense = 7;
        $this->sideDefense = 6;
        $this->freethrust = 12;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
        
    	$this->iniativebonus = 100;
        $this->populate();        
    
    	//$this->enhancementOptionsEnabled[] = 'EXT_AMMO'; //To enable extra Ammo for main gun.
    
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){   
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("templar", $armour, 9, $this->id);
            $fighter->displayName = "Templar";
            $fighter->imagePath = "img/ships/templar.png";
            $fighter->iconPath = "img/ships/templar_large.png";

            $fighter->addFrontSystem(new PairedGatlingGun(330, 30));

			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			

            $this->addSystem($fighter);
        }
    }
}

?>
