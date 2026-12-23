<?php declare(strict_types=1);
class StreibMonitor extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 675;
	$this->faction = "Streib";
        $this->phpclass = "StreibMonitor";
        $this->imagePath = "img/ships/streibmonitor.png";
        $this->shipClass = "Monitor";
        $this->shipSizeClass = 2;
        
        $this->isd = 2216;
		$this->unofficial = true;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        $this->fighters = array("Breaching Pods" => 2); 
       
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->gravitic = true;	

	    
	$this->iniativebonus = 30;
	    
        $this->addPrimarySystem(0, new Thruster(8, 8, 0, 5, 3)); 
        $this->addPrimarySystem(1, new Thruster(8, 8, 0, 5, 4));         
        $this->addPrimarySystem(2, new DualBurstBeam(5, 8, 5, 120, 360));
        $this->addPrimarySystem(3, new SurgeLaser(5, 0, 0, 0, 240));
        $this->addPrimarySystem(4, new Engine(8, 10, 0, 9, 2));          
        $this->addPrimarySystem(5, new Reactor(8, 13, 0, 0));
        $this->addPrimarySystem(6, new CnC(9, 10, 0, 0));        

        $this->addFrontSystem(7, new Scanner(7, 10, 5, 10));
        $this->addFrontSystem(8, new Hangar(6, 2, 2));
        $this->addFrontSystem(9, new ImprovedBlastLaser(7, 10, 8, 300, 60));
        $this->addFrontSystem(10, new EMWaveDisruptor(6, 8, 5, 270, 90));
        $this->addFrontSystem(11, new SurgeLaser(5, 0, 0, 240, 60));
        $this->addFrontSystem(12, new SurgeLaser(5, 0, 0, 240, 60));
        $this->addFrontSystem(13, new BurstPulseCannon(7, 6, 6, 300, 60));
        $this->addFrontSystem(14, new GraviticThruster(7, 5, 0, 4, 1));
        $this->addFrontSystem(15, new GraviticThruster(7, 5, 0, 4, 1));	        
        
        $this->addAftSystem(16, new GraviticThruster(8, 4, 0, 3, 2));
        $this->addAftSystem(17, new GraviticThruster(8, 8, 0, 6, 2));
		$this->addAftSystem(18, new TractorBeam(6, 4, 0, 0));
        $this->addAftSystem(19, new CargoBay(7, 50));
 

        //0:primary, 1:front, 2:rear,
        $this->addFrontSystem(20, new Structure(8, 36));
        $this->addAftSystem(21, new Structure(8, 32));
        $this->addPrimarySystem(23, new Structure(8, 36));
	    
        $this->hitChart = array(
            0 => array(
                8 => "Structure",
                12 => "Thruster",
                13 => "Dual Burst Beam",
                14 => "Surge Laser",
                16 => "Engine",
                18 => "Reactor", 
                20 => "C&C",
            ),
            1 => array(
                3 => "Thruster",
                5 => "Improved Blast Laser",
                6 => "Burst Pulse Cannon",
                8 => "Surge Laser",
                9 => "EM-Wave Disruptor",
                11 => "Scanner",
                12 => "Hangar",
                18 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                6 => "Thruster",
                7 => "Tractor Beam",
                10 => "Cargo Bay",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>
