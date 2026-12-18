<?php declare(strict_types=1);
class FlyerAssault extends FighterFlight{
	/*Minbari Assault Flyers*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 40*6;
    	$this->faction = "Minbari Federation";
        $this->phpclass = "FlyerAssault";
        $this->shipClass = "Assault Flyers";
    	$this->imagePath = "img/ships/MinbariFlyer.png"; //need Minbari Flyer image!
        $this->isd = 1750;
		Enhancements::nonstandardEnhancementSet($this, 'Shuttles');        
		
		
        $this->forwardDefense = 9;
        $this->sideDefense = 7;
        $this->freethrust = 8;
        $this->offensivebonus = 3;
        $this->jinkinglimit = 0;
		$this->pivotcost = 2; //shuttles have pivot cost higher
        $this->turncost = 0.33;
		
		$this->hangarRequired = 'flyers'; //for fleet check
        $this->iniativebonus = 10*5;
        
        $this->gravitic = true;
        $this->populate();
    }


    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("FlyerAssault", $armour, 16, $this->id);
            $fighter->displayName = "Assault Flyer";
            $fighter->imagePath = "img/ships/MinbariFlyer.png";
            $fighter->iconPath = "img/ships/MinbariFlyer_Large.png";
			
            $fighter->addFrontSystem(new LightFusionCannon(330, 30, 4, 1));
            $fighter->addAftSystem(new Jammer(0, 1, 0));	
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
            $this->addSystem($fighter);
        }
    }
}
?>
