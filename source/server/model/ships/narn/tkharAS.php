<?php declare(strict_types=1);
class tkharas extends FighterFlight{
    /*T'Khar Narn Assault Shuttle*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		    $this->pointCost = 30*6;
		    $this->faction = "Narn Regime";
        $this->phpclass = "tkharas";
        $this->shipClass = "T'Khar Assault Shuttles";
		    $this->imagePath = "img/ships/NarnTGhor.png";
        $this->isd = 2241;
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        $this->freethrust = 7;
        $this->offensivebonus = 2;
        $this->jinkinglimit = 0;
        $this->pivotcost = 2; //shuttles have pivot cost higher
        $this->turncost = 0.33;
        
		$this->hangarRequired = 'assault shuttles'; //for fleet check
		    $this->iniativebonus = 9*5;
      
        $this->populate();
    }
    
    
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
			
			$armour = array(2, 2, 2, 2);
			$fighter = new Fighter("tkharas", $armour, 8, $this->id);
			$fighter->displayName = "T'Khar";
			$fighter->imagePath = "img/ships/NarnTGhor.png";
			$fighter->iconPath = "img/ships/NarnTGhor_Large.png";
			
			
			$fighter->addFrontSystem(new PairedParticleGun(330, 30, 5, 1)); //1 gun d6+5
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
			
			$this->addSystem($fighter);
			
		}
		
		
    }
}
?>
