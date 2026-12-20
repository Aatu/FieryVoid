<?php declare(strict_types=1);
class SorithianZolorII extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 222;
        $this->faction = "Small Races";
        $this->phpclass = "SorithianZolorII";
        $this->shipClass = "Sorithian Zolor II Fighters";
        $this->imagePath = "img/ships/SorinthianZolorFighter.png";
	    $this->variantOf = 'NONE';    //Replaced with Ammo version  

        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        $this->freethrust = 9;
        $this->offensivebonus = 2;
        $this->jinkinglimit = 8;
        $this->turncost = 0.33;
        
 		$this->unofficial = 'S'; //design released after AoG demise

        $this->isd = 2207;
        
    	$this->iniativebonus = 90;
        $this->populate();        
    }
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){   
            $armour = array(1, 0, 1, 1);
            $fighter = new Fighter("SorithianZolorII", $armour, 7, $this->id);
            $fighter->displayName = "Zolor II";
            $fighter->imagePath = "img/ships/SorinthianZolorFighter.png";
            $fighter->iconPath = "img/ships/SorinthianZolorFighter_large.png";

            $missileRack = new FighterMissileRack(4, 330, 30);
            $missileRack->firingModes = array(
                1 => "FY"
            );
            $missileRack->missileArray = array(
                1 => new MissileFY(330, 30)
            );
            $frontGun = new LightParticleBeam(330, 30, 1, 2);
            $frontGun->displayName = "Ultralight Particle Beam";
            $fighter->addFrontSystem($missileRack);
            $fighter->addFrontSystem($frontGun);
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
            $this->addSystem($fighter);
        }
    }
}
?>
