<?php declare(strict_types=1);
class asteroidMNew  extends Terrain{
    
    function __construct(?int $id, int $userid, string $name,  ?int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 3;
		$this->faction = "Terrain";      
		$this->factionAge = 1;        
        $this->phpclass = "asteroidMNew";
        $this->imagePath = "img/ships/asteroidField2.png";
        $this->canvasSize = 200;
        $this->shipClass = "Asteroids (Medium)";
        $this->Enormous = true; 
		$this->iniativebonus = -200; //no voluntary movement anyway
        $this->notes = "Blocks line of sight";          
        $this->notes .= "<br>Units passing through this hex take collision damage";
        $this->isd = 0;       

		$this->base = true;
		$this->smallBase = true;
		$this->nonRotating = true;  //completely immobile, doesn't even rotate
		
        $this->forwardDefense = 22;
        $this->sideDefense = 22;
        
        //No engine/thrusters!!
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
	    
        //Block all enhancements for Terrain units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Terrain');
                 
        $this->addPrimarySystem(0, new OSATCnC(10, 1, 0, 0)); //Required for some checks.
        //$this->addPrimarySystem(new MagGravReactorTechnical(10, 1000, 0, 0)); //Required for some checks.

        $this->addPrimarySystem(2, new Structure(8,  600));

        $this->hitChart = array(
                0=> array(
                		20 => "Structure",
                ),
                1=> array(
                        20 => "Primary",
                ),
                2=> array(
                        20 => "Primary",
                ),
        );
    }
}
?>
