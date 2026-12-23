<?php declare(strict_types=1);
class StreibIntruder extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 430;
		$this->faction = "Streib";
        $this->phpclass = "StreibIntruder";
        $this->imagePath = "img/ships/intruder.png";
        $this->shipClass = "Intruder";
        $this->canvasSize = 100;
        $this->isd = 2216;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        $this->fighters = array("Breaching Pods" => 2);
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->gravitic = true;	
		$this->unofficial = true;
        
	$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(8, 10, 0, 0));
        $this->addPrimarySystem(1, new Scanner(7, 6, 4, 9));
        $this->addPrimarySystem(2, new JumpEngine(7, 8, 4, 12));
        $this->addPrimarySystem(3, new SurgeLaser(5, 6, 3, 0, 240));
        $this->addPrimarySystem(4, new Hangar(6, 2, 2));
        $this->addPrimarySystem(5, new CargoBay(6, 9));
        $this->addPrimarySystem(6, new CargoBay(7, 6));
        $this->addPrimarySystem(7, new GraviticThruster(7, 8, 0, 4, 3));
        $this->addPrimarySystem(8, new GraviticThruster(7, 8, 0, 4, 4));

        $this->addFrontSystem(9, new GraviticThruster(7, 5, 0, 4, 1));
        $this->addFrontSystem(10, new GraviticThruster(7, 3, 0, 2, 1));
        $this->addFrontSystem(11, new TractorBeam(6, 4, 0, 0));
        $this->addFrontSystem(12, new SurgeLaser(5, 0, 0, 240, 60));
        $this->addFrontSystem(13, new SurgeLaser(5, 0, 0, 300, 120));
        $this->addFrontSystem(14, new EMWaveDisruptor(5, 8, 5, 300, 180));
        $this->addFrontSystem(15, new CnC(8, 9, 0, 0));

        $this->addAftSystem(16, new Engine(7, 10, 0, 9, 2));
        $this->addAftSystem(17, new GraviticThruster(8, 10, 0, 8, 2));
        $this->addAftSystem(18, new SurgeLaser(5, 6, 3, 180, 360));
  
        $this->addPrimarySystem(20, new Structure(8, 46));
		
        $this->hitChart = array(
            0 => array(
                6 => "Thruster",
                8 => "Surge Laser",
                12 => "Cargo Bay",
                15 => "Jump Engine",
                16 => "Hangar",
                18 => "Scanner",
                20 => "Reactor",
            ),
            1 => array(
                3 => "Thruster",
                6 => "Surge Laser",
                8 => "EM-Wave Disruptor",
                9 => "Tractor Beam",
                10 => "C&C",
                17 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                5 => "Thruster",
                6 => "Surge Laser",
                8 => "Engine",
                17 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
