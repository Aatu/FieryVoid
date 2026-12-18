<?php declare(strict_types=1);
class VelraxCasrissAFighter extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 25*6;
        $this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxCasrissAFighter";
        $this->shipClass = "Casriss-A Interceptor flight";
        $this->imagePath = "img/ships/Nexus/velraxCasriss.png";
		$this->unofficial = true;

        $this->isd = 2017;
        
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        $this->freethrust = 8;
        $this->offensivebonus = 3;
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
            $fighter = new Fighter("VelraxCasrissAFighter", $armour, 7, $this->id);
            $fighter->displayName = "Casriss-A";
            $fighter->imagePath = "img/ships/Nexus/velraxCasriss.png";
            $fighter->iconPath = "img/ships/Nexus/velraxCasriss_large.png";

	        $light = new NexusLightIonGun(330, 30, 0); //$startArc, $endArc, $nrOfShots
	        $fighter->addFrontSystem($light);
			
//			$missile = new NexusDartFtr(2, 330, 30);
//			$missile->firingModes = array(1="DI");
//			$missile->iconPath = "NexusDartInterceptor.png";
//			$missile->displayName = "Dart Interceptor";
//			$missile->missileArray = array(1=> new 
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            
            $this->addSystem($fighter);
        }
    }
}
?>
