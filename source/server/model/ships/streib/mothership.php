<?php declare(strict_types=1);
class Mothership extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1400;
	$this->faction = "Streib";
        $this->phpclass = "Mothership";
        $this->imagePath = "img/ships/streibmothership.png";
        $this->shipClass = "Mothership";
        $this->shipSizeClass = 3;
        
        $this->isd = 2205;
		$this->unofficial = true;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        $this->fighters = array("Breaching Pods" => 24); 
       
        $this->turncost = 1.33;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->gravitic = true;	
        
         
        $this->addPrimarySystem(0, new Reactor(9, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(9, 16, 0, 0));        
        $this->addPrimarySystem(2, new DualBurstBeam(5, 8, 5, 0, 360));
        $this->addPrimarySystem(3, new CargoBay(7, 12));

		$this->addFrontSystem(4, new TractorBeam(6, 4, 0, 0));
        $this->addFrontSystem(5, new Hangar(7, 9, 6));
        $this->addFrontSystem(6, new ImprovedBlastLaser(7, 10, 8, 300, 60));
        $this->addFrontSystem(7, new ImprovedBlastLaser(7, 10, 8, 300, 60));	
        $this->addFrontSystem(8, new EMWaveDisruptor(6, 8, 5, 240, 60));
        $this->addFrontSystem(9, new SurgeLaser(5, 0, 0, 240, 60));
        $this->addFrontSystem(10, new SurgeLaser(5, 0, 0, 300, 120));
        $this->addFrontSystem(11, new SurgeLaser(5, 0, 0, 300, 120));
        $this->addFrontSystem(12, new CargoBay(7, 15));
        $this->addFrontSystem(13, new GraviticThruster(8, 8, 0, 5, 1));
        $this->addFrontSystem(14, new GraviticThruster(8, 8, 0, 5, 1));	        
        
        $this->addAftSystem(15, new Engine(8, 13, 0, 10, 3)); 
        $this->addAftSystem(16, new GraviticThruster(8, 6, 0, 4, 2));
        $this->addAftSystem(17, new GraviticThruster(8, 8, 0, 6, 2));
        $this->addAftSystem(18, new DualBurstBeam(5, 8, 5, 90, 270));
        $this->addAftSystem(19, new SurgeLaser(5, 0, 0, 120, 300));
        $this->addAftSystem(20, new SurgeLaser(5, 0, 0, 120, 300));
        $this->addAftSystem(21, new EMWaveDisruptor(6, 8, 5, 0, 240));
        $this->addAftSystem(22, new CargoBay(7, 10));
        $this->addAftSystem(23, new Hangar(7, 7, 0));        

        $this->addLeftSystem(24, new GraviticThruster(8, 13, 0, 5, 4));
		$this->addLeftSystem(25, new TractorBeam(6, 4, 0, 0));
        $this->addLeftSystem(26, new CargoBay(7, 15));
        $this->addLeftSystem(27, new Hangar(7, 8, 0));
        $this->addLeftSystem(28, new EMWaveDisruptor(6, 8, 5, 180, 60));
        $this->addLeftSystem(29, new HeavyBurstBeam(7, 9, 8, 240, 360)); 
	            
        $this->addRightSystem(30, new GraviticThruster(8, 13, 0, 5, 3));
        $this->addRightSystem(31, new Scanner(8, 10, 5, 12));
        $this->addRightSystem(32, new CargoBay(7, 9));
        $this->addRightSystem(33, new CargoBay(7, 9));
        $this->addRightSystem(34, new CargoBay(7, 9));
        $this->addRightSystem(35, new SurgeLaser(5, 0, 0, 60, 180));
        $this->addRightSystem(36, new DualBurstBeam(5, 8, 5, 300, 180));
        $this->addRightSystem(37, new DualBurstBeam(5, 8, 5, 0, 240));	    
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(38, new Structure(8, 54));
        $this->addAftSystem(39, new Structure(8, 51));
        $this->addLeftSystem(40, new Structure(8, 60));
        $this->addRightSystem(41, new Structure(8, 60));
        $this->addPrimarySystem(43, new Structure(8, 40));
	    
        $this->hitChart = array(
            0 => array(
                11 => "Structure",
                12 => "Dual Burst Beam",
                14 => "Cargo Bay",
                17 => "Reactor", 
                20 => "C&C",
            ),
            1 => array(
                3 => "Thruster",
                4 => "Tractor Beam",
                6 => "Improved Blast Laser",
                8 => "Surge Laser",
                9 => "EM-Wave Disruptor",
                10 => "Hangar",
                12 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                4 => "Thruster",
                6 => "Surge Laser",
                7 => "Dual Burst Beam",
                8 => "EM-Wave Disruptor",
                9 => "Hangar",
                10 => "Cargo Bay",
                12 => "Engine",
                18 => "Structure",
                20 => "Primary",
            ),
            3 => array(
                3 => "Thruster",
                4 => "Tractor Beam",
                6 => "Heavy Burst Beam",
                7 => "EM-Wave Disruptor",
                9 => "Hangar",
                11 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
            4 => array(
                3 => "Thruster",
                5 => "Dual Burst Beam",
                6 => "Surge Laser",
                9 => "Cargo Bay",
                11 => "Scanner",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
