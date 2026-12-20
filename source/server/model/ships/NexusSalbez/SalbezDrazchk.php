<?php declare(strict_types=1);
class SalbezDrazchk extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 52*6;
        $this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezDrazchk";
        $this->shipClass = "Draz-chk Heavy Flight";
        $this->imagePath = "img/ships/Nexus/salbez_drazchk3.png";
		$this->unofficial = true;

        $this->isd = 2120;
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        $this->freethrust = 10;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 6;
        $this->turncost = 0.33;
		$this->turndelay = 0;
        
        $this->iniativebonus = 80;
        $this->populate();       

    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){            
            $armour = array(3, 3, 2, 2);
            $fighter = new Fighter("SalbezDrazchk", $armour, 12, $this->id);
            $fighter->displayName = "Draz-chk";
            $fighter->imagePath = "img/ships/Nexus/salbez_drazchk3.png";
            $fighter->iconPath = "img/ships/Nexus/salbez_drazchk_large3.png";

	        $light = new HvyParticleGunFtr(300, 60, 1); //$startArc, $endArc, $nrOfShots
	        $fighter->addFrontSystem($light);

			$aft = new PairedParticleGun(150, 210, 1, 1);
			$aft->setTailGun(); //tail gun (Weapon::getTailGunMod)
			$fighter->addAftSystem($aft);
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            
            $this->addSystem($fighter);
        }
    }
}
?>
