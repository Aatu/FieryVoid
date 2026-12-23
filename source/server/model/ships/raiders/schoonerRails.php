<?php declare(strict_types=1);
class SchoonerRails extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 200;
	$this->faction = "Raiders";
        $this->phpclass = "SchoonerRails";
        $this->imagePath = "img/ships/schooner.png";
        $this->shipClass = "Schooner";
        $this->canvasSize = 100;
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->isd = 2183;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = 20;
        $this->fighters = array("light"=>12);        
         
        $this->addPrimarySystem(0, new Reactor(4, 8, 0, 0));
        $this->addPrimarySystem(1, new Scanner(4, 8, 3, 4));
		$this->addPrimarySystem(2, new Thruster(2, 10, 0, 3, 3));
		$this->addPrimarySystem(3, new Thruster(2, 10, 0, 3, 4));
		$this->addPrimarySystem(4, new FighterRail(4, 3, 3, 0, 'light'));
		$this->addPrimarySystem(5, new FighterRail(4, 3, 3, 0, 'light'));		
		
		
		$temp1 = new CargoBay(3, 16);
		$temp2 = new CargoBay(3, 16);
		$temp3 = new CargoBay(3, 16);
		$temp4 = new CargoBay(3, 16);
		$temp5 = new CargoBay(3, 16);
		$temp6 = new CargoBay(3, 16);
		$temp1->displayName = "cargoBayA";
		$temp2->displayName = "cargoBayB";
		$temp3->displayName = "cargoBayC";
		$temp4->displayName = "cargoBayD";
		$temp5->displayName = "cargoBayE";
		$temp6->displayName = "cargoBayF";
		$this->addFrontSystem(6, $temp1);
		$this->addFrontSystem(7, $temp2);
		$this->addFrontSystem(8, $temp3);
		$this->addAftSystem(9, $temp4);
		$this->addAftSystem(10, $temp5);
		$this->addAftSystem(11, $temp6);
		
        $this->addFrontSystem(12, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(2, 6, 0, 2, 1));
		$this->addFrontSystem(14, new CnC(4, 9, 0, 0));
		$this->addFrontSystem(15, new StdParticleBeam(2, 4, 1, 240, 120));
		$this->addFrontSystem(16, new LightLaser(2, 4, 3, 180, 0));
		$this->addFrontSystem(17, new LightLaser(2, 4, 3, 0, 180));

		$this->addAftSystem(18, new Hangar(3, 4, 1));
		$this->addAftSystem(19, new Engine(3, 9, 0, 6, 4));
		$this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 60, 300));
		$this->addAftSystem(21, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(22, new Thruster(2, 8, 0, 3, 2));
	
        $this->addPrimarySystem(24, new Structure( 4, 64));
        
        $this->hitChart = array(
        		0=> array(
        				14 => "Thruster",
        				17 => "Scanner",
        				20 => "Reactor",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "cargoBayA",
        				8 => "cargoBayB",
        				10 => "cargoBayC",
        				11 => "Standard Particle Beam",
        				12 => "C&C",
        				14 => "Light Laser",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				6 => "cargoBayD",
        				8 => "cargoBayE",
        				10 => "cargoBayF",
        				11 => "Standard Particle Beam",
        				12 => "Engine",
        				13 => "Hangar",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
