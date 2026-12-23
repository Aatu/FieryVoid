<?php declare(strict_types=1);
class LegionGladius extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Raiders";
        $this->phpclass = "LegionGladius";
        $this->imagePath = "img/ships/RaiderLegionGladius.png";
        $this->shipClass = "Legion Gladius Fusion Warship";
        $this->canvasSize = 100;

		$this->notes = "Used only by the Imperial Star Legion";
	    
		$this->isd = 2267;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	    
	    $this->iniativebonus = 12 *5;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 7));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(3, 2, 1));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		        		
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
		$this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(9, new HeavyPulse(4, 6, 4, 300, 60));
		$this->addFrontSystem(10, new FusionCannon(2, 8, 1, 240, 60));
		$this->addFrontSystem(11, new FusionCannon(2, 8, 1, 240, 60));
		$this->addFrontSystem(12, new FusionCannon(2, 8, 1, 300, 120));
		$this->addFrontSystem(13, new FusionCannon(2, 8, 1, 300, 120));

		$this->addAftSystem(14, new Thruster(3, 10, 0, 4, 2));
		$this->addAftSystem(15, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(16, new FusionCannon(2, 8, 1, 90, 270));        
               
        $this->addPrimarySystem(18, new Structure(5, 50));
		
        $this->hitChart = array (
        		0=> array (
        				10=>"Thruster",
        				13=>"Scanner",
        				16=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				5=>"Thruster",
        				7=>"Heavy Pulse Cannon",
						10=>"Fusion Cannon",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				7=>"Thruster",
        				9=>"Fusion Cannon",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }
}
?>
