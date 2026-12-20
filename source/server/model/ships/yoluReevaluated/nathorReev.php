<?php declare(strict_types=1);
class NathorReev extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
	        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
		$this->pointCost = 75*6;
		$this->faction = "Yolu Confederation (reevaluated)";
		$this->phpclass = "NathorReev";
		$this->shipClass = "Nathor Assault Shuttles";
		$this->imagePath = "img/ships/Nathor.png";

        $this->isd = 2096;
		
		$this->forwardDefense = 10;
		$this->sideDefense = 10;
		$this->freethrust = 8;
		$this->offensivebonus = 3;
		$this->jinkinglimit = 0;
		$this->turncost = 0.33;
		$this->iniativebonus = 9*5;

		$this->hangarRequired = 'assault shuttles'; //for fleet check        
		
		$this->gravitic = true; //not 100% clear from SCS if these ships are gravitic, but every other Yolu ship is so seems safe to assume.
		$this->dropOutBonus = -2; //Less easy to argue they should get the same bonus to dropout rolls that the Utan gets - but I am adding it to custom version
		 
        $this->populate();
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(5, 5, 5, 5);
            $fighter = new Fighter("Nathor", $armour, 21, $this->id);
            $fighter->displayName = "Nathor";
            $fighter->imagePath = "img/ships/Nathor.png";
            $fighter->iconPath = "img/ships/Nathor_large.png";

            $fighter->addFrontSystem(new LightFusionCannon(330, 30, 4, 1));
		
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack

            $this->addSystem($fighter);

        }
    }
}

?>
