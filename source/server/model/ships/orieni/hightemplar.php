<?php declare(strict_types=1);

class HighTemplar extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 40*6;
        $this->faction = "Orieni Imperium";
        $this->phpclass = "HighTemplar";
        $this->shipClass = "High Templar Interceptor flight";
        $this->imagePath = "img/ships/highTemplar.png";
        
        //$this->variantOf = "Templar Interceptor flight";
	        $this->variantOf = 'OBSOLETE'; //awaiting all games it's used in, then is to be removed from active ships list
        $this->occurence = "uncommon";
        $this->isd = 2008;

 		$this->unofficial = 'S'; //design released after AoG demise
		
        $this->forwardDefense = 7;
        $this->sideDefense = 6;
        $this->freethrust = 12;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
        
    	$this->iniativebonus = 100;
        $this->populate();
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(2, 1, 1, 1);
            $fighter = new Fighter("templar", $armour, 9, $this->id);
            $fighter->displayName = "High Templar";
            $fighter->imagePath = "img/ships/highTemplar.png";
            $fighter->iconPath = "img/ships/highTemplar_large.png";

            $fighter->addFrontSystem(new PairedGatlingGun(330, 30));
            $fighter->addFrontSystem(new FighterMissileRack(2, 330, 30));

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
            $this->addSystem($fighter);
        }
    }
}

?>
