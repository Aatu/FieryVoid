<?php declare(strict_types=1);
class UtanReev extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
	        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
		$this->pointCost = 90 *6;
		$this->faction = "Yolu Confederation (reevaluated)";
		$this->phpclass = "UtanReev";
		$this->shipClass = "Utan Heavy Fighters";
		$this->imagePath = "img/ships/utan.png";

        $this->isd = 2050;
		
		$this->forwardDefense = 7;
		$this->sideDefense = 9;
		$this->freethrust = 8;
		$this->offensivebonus = 5;
		$this->jinkinglimit = 6;
		$this->turncost = 0.33;
		$this->iniativebonus = 80;
		
		$this->gravitic = true; 
		$this->dropOutBonus = -2; 
        $this->populate();
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(5, 4, 4, 4);
            $fighter = new Fighter("utan", $armour, 15, $this->id);
            $fighter->displayName = "Utan";
            $fighter->imagePath = "img/ships/utan.png";
            $fighter->iconPath = "img/ships/utan_large.png";

            $fighter->addFrontSystem(new LightFusionCannon(330, 30, 4, 2));
            $fighter->addFrontSystem(new LightMolecularDisruptor(330, 30, 0));
		
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack

            $this->addSystem($fighter);

        }
    }
}

?>
