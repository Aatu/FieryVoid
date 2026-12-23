<?php declare(strict_types=1);
class sentryFF extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 420;
	$this->faction = "Deneth Tribes";
        $this->phpclass = "sentryFF";
        $this->imagePath = "img/ships/DenethSentry.png";
        $this->shipClass = "Sentry Frigate";
        $this->canvasSize = 100;
	    
	$this->isd = 2224;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	    
	    $this->iniativebonus = 12 *5;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 2));
	$this->addPrimarySystem(4, new Hangar(3, 2, 1));
	$this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));
		        		
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
	$this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(9, new AssaultLaser(4, 6, 4, 240, 60));
        $this->addFrontSystem(10, new AssaultLaser(4, 6, 4, 300, 120));
	$this->addFrontSystem(11, new TwinArray(2, 6, 2, 240, 60));
	$this->addFrontSystem(12, new TwinArray(2, 6, 2, 270, 90));
	$this->addFrontSystem(13, new TwinArray(2, 6, 2, 300, 120));

	$this->addAftSystem(14, new Thruster(3, 10, 0, 4, 2));
	$this->addAftSystem(15, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(16, new TwinArray(2, 6, 2, 90, 270));        
               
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
        				7=>"Assault Laser",
					10=>"Twin Array",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				7=>"Thruster",
        				9=>"Twin Array",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }
}
?>
