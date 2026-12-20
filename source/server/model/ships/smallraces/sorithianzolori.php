<?php declare(strict_types=1);
class SorithianZolorI extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 180;
        $this->faction = "Small Races";
        $this->phpclass = "SorithianZolorI";
        $this->shipClass = "Sorithian Zolor I Fighters";
        $this->imagePath = "img/ships/SorinthianZolorFighter.png";
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        $this->freethrust = 12;
        $this->offensivebonus = 2;
        $this->jinkinglimit = 8;
        $this->turncost = 0.33;
        
 		$this->unofficial = 'S'; //design released after AoG demise

        $this->isd = 2204;
        
    	$this->iniativebonus = 90;
        $this->populate();        
    }
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){   
            $armour = array(1, 0, 1, 1);
            $fighter = new Fighter("SorithianZolorI", $armour, 7, $this->id);
            $fighter->displayName = "Zolor I";
            $fighter->imagePath = "img/ships/SorinthianZolorFighter.png";
            $fighter->iconPath = "img/ships/SorinthianZolorFighter_large.png";

            $frontGun = new LightParticleBeam(330, 30, 1, 2);
            $frontGun->displayName = "Ultralight Particle Beam";
            $fighter->addFrontSystem($frontGun);
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
            $this->addSystem($fighter);
        }
    }
}
?>
