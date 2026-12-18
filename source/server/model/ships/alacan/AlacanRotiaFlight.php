<?php declare(strict_types=1);
class AlacanRotiaFlight extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 78; //for 6
        $this->faction = "Alacan Republic";
        $this->phpclass = "AlacanRotiaFlight";
        $this->shipClass = "Rotia Flight";
        $this->imagePath = "img/ships/AlacanRotia.png";
        $this->forwardDefense = 6;
        $this->sideDefense = 6;
        $this->freethrust = 8;
        $this->offensivebonus = 3;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;

        $this->isd = 2198;
        
       	$this->iniativebonus = 100;
        $this->populate();        
    }
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){   
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("AlacanRotiaFlight", $armour, 6, $this->id);
            $fighter->displayName = "Rotia";
            $fighter->imagePath = "img/ships/AlacanRotia.png";
            $fighter->iconPath = "img/ships/AlacanRotia_Large.png";
            $frontGun = new LightParticleBeam(330, 30, 2, 1);
            $frontGun->displayName = "Light Particle Gun";
            $fighter->addFrontSystem($frontGun);
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
            $this->addSystem($fighter);
        }
    }
}
?>
