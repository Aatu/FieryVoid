<?php declare(strict_types=1);
class OcaraC extends MineClass{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 60*6;
        $this->faction = "Custom Ships";
        $this->phpclass = "OcaraC";
        $this->shipClass = "Ocara-C Mine";
        $this->imagePath = "img/ships/mine.png";
        
		$this->isd = 1950;
       
        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        $this->freethrust = 0;
        $this->offensivebonus = 6; 
        $this->turncost = 0.33; //actually not all that relevant...
        
		$this->hangarRequired = ""; //they don't require any hangars... although of course cannot be used in pickup battle either!
		$this->unitSize = 6; //number of craft in squadron
		
    	$this->iniativebonus = -20; 
//    	$this->superheavy = true;
        $this->maxFlightSize = 6;//this is a superheavy fighter originally intended as single unit, limit flight size to 3
		
        $this->populate();
		
    }
    
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(2, 2, 2, 2);
            $fighter = new Fighter("Ocara-C", $armour, 12, $this->id);
            $fighter->displayName = "Ocara-C";
            $fighter->imagePath = "img/ships/mine.png";
            $fighter->iconPath = "img/ships/mine_large.png"; 

			$MC = new MCFtr8(0, 360, 1);
			$fighter->addFrontSystem($MC);
			$TA = new TAFtr8(0, 360, 1);
			$fighter->addFrontSystem($TA);
			
        	$this->addSystem($fighter);
       }
    }
    
    
}
?>
