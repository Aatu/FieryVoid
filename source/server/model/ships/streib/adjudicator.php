<?php declare(strict_types=1);
class Adjudicator extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1250;
	$this->faction = "Streib";
        $this->phpclass = "Adjudicator";
        $this->imagePath = "img/ships/collector.png";
        $this->shipClass = "Adjudicator";
        $this->shipSizeClass = 3;
        
        $this->isd = 2205;
		$this->unofficial = true;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
	    $this->fighters = array("Breaching Pods" => 2); 
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->gravitic = true;	
        
         
        $this->addPrimarySystem(0, new Reactor(9, 18, 0, 0));
        $this->addPrimarySystem(1, new TractorBeam(7, 4, 0, 0));
        $this->addPrimarySystem(2, new Hangar(7, 2, 2));
        
        $this->addFrontSystem(3, new GraviticThruster(9, 7, 0, 6, 1));	
        $this->addFrontSystem(4, new ImprovedBlastLaser(7, 10, 8, 300, 60));
        $this->addFrontSystem(5, new ImprovedBlastLaser(7, 10, 8, 300, 60));	
        $this->addFrontSystem(6, new MediumBurstBeam(6, 7, 6, 300, 60));
        $this->addFrontSystem(7, new MediumBurstBeam(6, 7, 6, 300, 60));
        $this->addLeftSystem(8, new EMWaveDisruptor(6, 8, 5, 180, 60));
        
        
        $this->addAftSystem(9, new Engine(9, 11, 0, 9, 2)); 
        $this->addAftSystem(10, new JumpEngine(9, 10, 4, 10));
        $this->addAftSystem(11, new GraviticThruster(9, 3, 0, 2, 2));
        $this->addAftSystem(12, new GraviticThruster(9, 8, 0, 7, 2));
        $this->addAftSystem(13, new ImprovedBlastLaser(7, 10, 8, 120, 240));
        $this->addAftSystem(14, new DualBurstBeam(6, 8, 5, 90, 270));
        
        $this->addLeftSystem(15, new CnC(9, 12, 0, 0));
        $this->addLeftSystem(16, new Thruster(8, 10, 0, 5, 4));
        $this->addLeftSystem(17, new ImprovedBlastLaser(7, 10, 8, 240, 0));
        $this->addLeftSystem(18, new BurstPulseCannon(6, 6, 7, 180, 360));
        $this->addLeftSystem(19, new SurgeLaser(6, 0, 0, 120, 360));
	            
        $this->addRightSystem(20, new GraviticThruster(8, 10, 0, 5, 3));
        $this->addRightSystem(21, new Scanner(8, 8, 5, 12));
        $this->addRightSystem(22, new ImprovedBlastLaser(7, 10, 8, 120, 240));
        $this->addRightSystem(23, new SurgeLaser(6, 0, 0, 300, 120));
        $this->addRightSystem(24, new SurgeLaser(6, 0, 0, 60, 240));
        $this->addRightSystem(25, new EMWaveDisruptor(6, 8, 5, 0, 180));
	    
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(9, 40));
        $this->addAftSystem(27, new Structure(9, 33));
        $this->addLeftSystem(28, new Structure(9, 40));
        $this->addRightSystem(29, new Structure(9, 40));
        $this->addPrimarySystem(31, new Structure(9, 40));
	    
        $this->hitChart = array(
            0 => array(
                13 => "Structure",
                15 => "Tractor Beam",
                17 => "Hangar",
                20 => "Reactor",
            ),
            1 => array(
                3 => "Thruster",
                7 => "Improved Blast Laser",
                9 => "Medium Burst Beam",
                10 => "TAG:EM-Wave Disruptor",
                18 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                5 => "Thruster",
                7 => "Improved Blast Laser",
                8 => "Dual Burst Beam",
                10 => "Engine",
                12 => "Jump Engine",
                18 => "Structure",
                20 => "Primary",
            ),
            3 => array(
                3 => "Thruster",
                5 => "Improved Blast Laser",
                7 => "Burst Pulse Cannon",
                8 => "Surge Laser",
                9 => "C&C",
                18 => "Structure",
                20 => "Primary",
            ),
            4 => array(
                3 => "Thruster",
                5 => "Improved Blast Laser",
                7 => "Surge Laser",
                9 => "EM-Wave Disruptor",
                10 => "Scanner",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
