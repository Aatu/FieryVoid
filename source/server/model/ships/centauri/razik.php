<?php declare(strict_types=1);

class Razik extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 180;
	$this->faction = "Centauri Republic";
        $this->phpclass = "Razik";
        $this->shipClass = "Razik Light Fighters";
	$this->imagePath = "img/ships/razik.png";
        
        $this->forwardDefense = 6;
        $this->sideDefense = 5;
        $this->freethrust = 14;
        $this->offensivebonus = 5;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
	    
	$this->isd = 2105;
        
	$this->iniativebonus = 100;
        $this->populate();
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(1, 1, 2, 2);
            $fighter = new Fighter("razik", $armour, 8, $this->id);
            $fighter->displayName = "Razik";
            $fighter->imagePath = "img/ships/razik.png";
            $fighter->iconPath = "img/ships/razik_large.png";

            $fighter->addFrontSystem(new PairedParticleGun(330, 30, 1));
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			

            $this->addSystem($fighter);
        }
    }
}

?>
