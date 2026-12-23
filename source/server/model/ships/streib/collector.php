<?php declare(strict_types=1);
class Collector extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1100;
		$this->faction = "Streib";
        $this->phpclass = "Collector";
        $this->imagePath = "img/ships/collector.png";
        $this->shipClass = "Collector";
        $this->shipSizeClass = 3;
        $this->isd = 2259;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
	    $this->fighters = array("Breaching Pods" => 6); 
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->gravitic = true;	
		
		//$this->unofficial = true; //actrually this is an official ship
        
         
        $this->addPrimarySystem(0, new Reactor(9, 16, 0, 0));
        $this->addPrimarySystem(1, new Engine(9, 12, 0, 10, 2));
        $this->addPrimarySystem(2, new TractorBeam(8, 4, 0, 0));

        $this->addFrontSystem(3, new GraviticThruster(8, 6, 0, 5, 1));
        $this->addFrontSystem(4, new GraviticThruster(8, 6, 0, 5, 1));
        $this->addFrontSystem(5, new MediumBurstBeam(6, 7, 6, 240, 60));
        $this->addFrontSystem(6, new BurstPulseCannon(7, 6, 6, 300, 60));
        $this->addFrontSystem(7, new MediumBurstBeam(6, 7, 6, 300, 120));

        $this->addAftSystem(8, new GraviticThruster(9, 5, 0, 3, 2)); //reduced size to match engine thrust
        $this->addAftSystem(9, new GraviticThruster(9, 8, 0, 7, 2));
        $this->addAftSystem(10, new MediumBurstBeam(6, 7, 6, 60, 240));
        $this->addAftSystem(11, new ImprovedBlastLaser(7, 10, 8, 120, 240));
        $this->addAftSystem(12, new MediumBurstBeam(6, 7, 6, 120, 300));

        $this->addLeftSystem(13, new GraviticThruster(9, 10, 0, 5, 3));//changed 3-13 to more Streib-like 8-10
        $this->addLeftSystem(14, new JumpEngine(9, 10, 4, 10));
        $this->addLeftSystem(15, new CargoBay(9, 9));
        $this->addLeftSystem(16, new ImprovedBlastLaser(7, 10, 8, 300, 60));
        $this->addLeftSystem(17, new HeavyBurstBeam(7, 9, 8, 300, 60));
        $this->addLeftSystem(18, new DualBurstBeam(5, 8, 5, 180, 60));
        $this->addLeftSystem(19, new EMWaveDisruptor(6, 8, 5, 180, 60));

        $this->addRightSystem(20, new GraviticThruster(9, 10, 0, 5, 4));  
        $this->addRightSystem(21, new Hangar(8, 6, 2, 1));
        $this->addRightSystem(22, new CnC(9, 12, 0, 0));
        $this->addRightSystem(23, new Scanner(9, 8, 5, 12));
        $this->addRightSystem(24, new CargoBay(9, 9));
        $this->addRightSystem(25, new DualBurstBeam(5, 8, 5, 300, 180));
        $this->addRightSystem(26, new EMWaveDisruptor(6, 8, 4, 300, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(9, 40));
        $this->addAftSystem(28, new Structure(9, 33));
        $this->addLeftSystem(29, new Structure(9, 40));
        $this->addRightSystem(30, new Structure(9, 40));
        $this->addPrimarySystem(32, new Structure(9, 40));


        $this->hitChart = array(
            0 => array(
                12 => "Structure",
                14 => "Tractor Beam",
                17 => "Engine",
                20 => "Reactor",
            ),
            1 => array(
                3 => "Thruster",
                7 => "Medium Burst Beam",
                9 => "Burst Pulse Cannon",
                18 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                6 => "Thruster",
                8 => "Improved Blast Laser",
                10 => "Medium Burst Beam",
                18 => "Structure",
                20 => "Primary",
            ),
            3 => array(
                3 => "Thruster",
                5 => "Improved Blast Laser",
                7 => "Heavy Burst Beam",
                9 => "Dual Burst Beam",
                10 => "EM-Wave Disruptor",
                11 => "Cargo Bay",
                13 => "Jump Engine",
                18 => "Structure",
                20 => "Primary",
            ),
            4 => array(
                3 => "Thruster",
                5 => "Dual Burst Beam",
                7 => "EM-Wave Disruptor",
                9 => "Scanner",
                10 => "C&C",
                11 => "Hangar",
                12 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
