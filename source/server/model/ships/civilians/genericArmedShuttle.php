<?php declare(strict_types=1);
class genericArmedShuttle extends FighterFlight{
    /*generic armed shuttles*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 20*6;
		$this->faction = "Civilians";
        $this->phpclass = "genericArmedShuttle";
        $this->shipClass = "Armed Shuttles";
		$this->imagePath = "img/ships/shuttle.png"; //more appropriate image needed
        $this->isd = 2160;
        
		//$this->notes = "Usually housed in common shuttle bays (not mentioned in FV). Most ships can take a pair if they have to.";
		Enhancements::nonstandardEnhancementSet($this, 'Shuttles');        
		
        $this->forwardDefense = 8;
        $this->sideDefense = 10;
        $this->freethrust = 4;
        $this->offensivebonus = 3;
        $this->jinkinglimit = 0;
        $this->pivotcost = 2; //shuttles have pivot cost higher
        $this->turncost = 0.33;
        
		$this->hangarRequired = 'shuttles'; //for fleet check - draws from the default-shuttle pool
		$this->iniativebonus = 9*5;
		$this->dropOutBonus = 2;         
      
        $this->populate();
    }
    
    
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
			
			$armour = array(1, 1, 1, 1);
			$fighter = new Fighter("genericArmedShuttle", $armour, 10, $this->id);
			$fighter->displayName = "Armed Shuttle";
			$fighter->imagePath = "img/ships/shuttle.png";
			$fighter->iconPath = "img/ships/shuttle_large.png";
			
			
			$fighter->addFrontSystem(new PairedParticleGun(330, 30, 2, 1)); //1 gun d6+2
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
			
			$this->addSystem($fighter);
			
		}
		
		
    }
}
?>
