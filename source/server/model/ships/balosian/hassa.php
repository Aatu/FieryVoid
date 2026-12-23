<?php declare(strict_types=1);
class Hassa extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 130;
		$this->faction = "Civilians";
        $this->phpclass = "Hassa";
        $this->imagePath = "img/ships/Hassa.png";
        $this->shipClass = "Balosian Hassa Freighter";
        $this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>4);         
        
        $this->forwardDefense = 12;
        $this->sideDefense = 17;
        //$this->fighters = array("shuttles" => 4);
       	$this->isd = 2238; 
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 0;
        $this->pivotcost = 0;
        
		$this->iniativebonus = -10 *5;
         
        $this->addPrimarySystem(0, new Reactor(3, 6, 0, 0));
        $this->addPrimarySystem(1, new Scanner(3, 8, 2, 2));
 	    $this->addPrimarySystem(2, new Engine(3, 6, 0, 6, 4));
        $this->addPrimarySystem(3, new Hangar(3, 4, 1));
        $this->addPrimarySystem(4, new CargoBay(3, 20));
        $this->addPrimarySystem(5, new CargoBay(3, 20));
        $this->addPrimarySystem(6, new CargoBay(3, 20));
        $this->addPrimarySystem(7, new CargoBay(3, 20));                        	
		$this->addPrimarySystem(8, new CargoBay(3, 20));    
        $this->addPrimarySystem(9, new CargoBay(3, 20));
        $this->addPrimarySystem(10, new Thruster(2, 10, 0, 2, 3));
        $this->addPrimarySystem(11, new Thruster(2, 10, 0, 2, 4));

        $this->addFrontSystem(12, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addFrontSystem(15, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addFrontSystem(16, new CnC(3, 5, 0, 0));

        $this->addAftSystem(17, new Thruster(2, 8, 0, 2, 2));
		$this->addAftSystem(18, new Thruster(2, 8, 0, 2, 2));
		$this->addAftSystem(19, new Thruster(2, 8, 0, 2, 2));
  
        $this->addPrimarySystem(21, new Structure(3, 53));
		
        $this->hitChart = array(
            0 => array(
                10 => "Thruster",
                13 => "Scanner",
                16 => "Engine",
                18 => "Hangar",
                20 => "Reactor",
            ),
            1 => array(
                4 => "Thruster",
                7 => "Standard Particle Beam",
                9 => "C&C",                
                14 => "0:Cargo Bay",
                17 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                3 => "Thruster",
				11 => "0:Cargo Bay",
                17 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
