<?php declare(strict_types=1);
class Pinnace extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 240;
		$this->faction = "Raiders";
        $this->phpclass = "Pinnace";
//        $this->imagePath = "img/ships/pinnace.png";
        $this->imagePath = "img/ships/RaiderPinnace.png";
        $this->shipClass = "Pinnace";
        $this->canvasSize = 85;

		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2182;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 2, 4));
        $this->addPrimarySystem(3, new Engine(4, 6, 0, 4, 2));
		$this->addPrimarySystem(4, new Hangar(2, 4, 1));
		$this->addPrimarySystem(5, new TwinArray(2, 6, 2, 0, 360));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 2, 3));
		$this->addPrimarySystem(7, new Thruster(3, 10, 0, 2, 4));
		        		
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 360));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 0, 60));
		
        $this->addAftSystem(11, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(12, new CargoBay(2, 16));
		$this->addAftSystem(13, new TwinArray(2, 6, 2, 180, 360));
        $this->addAftSystem(14, new TwinArray(2, 6, 2, 0, 180));        
               
        $this->addPrimarySystem(16, new Structure(4, 52));
		
        $this->hitChart = array (
        		0=> array (
        				7=>"Thruster",
        				9=>"Twin Array",
        				12=>"Scanner",
        				15=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				5=>"Thruster",
        				9=>"Medium Plasma Cannon",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				6=>"Thruster",
        				9=>"Twin Array",
        				11=>"Cargo Bay",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }

}



?>
