<?php declare(strict_types=1);
class VelraxCasrissBFighter extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 28*6;
        $this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxCasrissBFighter";
        $this->shipClass = "Casriss-B Interceptor flight";
			$this->variantOf = "Casriss-A Interceptor flight";
			$this->occurence = "common";
        $this->imagePath = "img/ships/Nexus/velraxCasriss.png";
		$this->unofficial = true;

        $this->isd = 2059;
        
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        $this->freethrust = 9;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
		$this->turndelay = 0;
        
        $this->iniativebonus = 100;
        $this->populate();       

    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){            
            $armour = array(1, 1, 0, 0);
            $fighter = new Fighter("VelraxCasrissBFighter", $armour, 7, $this->id);
            $fighter->displayName = "Casriss-B";
            $fighter->imagePath = "img/ships/Nexus/velraxCasriss.png";
            $fighter->iconPath = "img/ships/Nexus/velraxCasriss_large.png";

	        //one linked pair of Light Ion Guns: NexusLightIonGun is already a pair (2 shots) by default
	        $fighter->addFrontSystem(new NexusLightIonGun(330, 30, 0)); //$startArc, $endArc, $damageBonus
            	$missileRack = new FighterMissileRack(1, 330, 30);
            	$missileRack->firingModes = array( 1 => "FY" );
            	$missileRack->missileArray = array( 1 => new MissileFY(330, 30) );
			$fighter->addFrontSystem($missileRack);	

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            
            $this->addSystem($fighter);
        }
    }
}
?>
