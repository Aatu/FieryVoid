<?php
class VelraxCasrissBFighter extends FighterFlight{
    
    function __construct($id, $userid, $name,  $slot){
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

    public function populate(){

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){            
            $armour = array(1, 1, 0, 0);
            $fighter = new Fighter("VelraxCasrissAFighter", $armour, 7, $this->id);
            $fighter->displayName = "Casriss-A";
            $fighter->imagePath = "img/ships/Nexus/velraxCasriss.png";
            $fighter->iconPath = "img/ships/Nexus/velraxCasriss_large.png";

	        //Two Light Ion Guns (2026-12-20: one gun object was added twice, so both slots were the same weapon)
	        $fighter->addFrontSystem(new NexusLightIonGun(330, 30, 0)); //$startArc, $endArc, $nrOfShots
	        $fighter->addFrontSystem(new NexusLightIonGun(330, 30, 0));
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
