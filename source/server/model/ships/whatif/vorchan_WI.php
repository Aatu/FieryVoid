<?php declare(strict_types=1);
class Vorchan_WI extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "What If";
        $this->phpclass = "Vorchan_WI";
        $this->imagePath = "img/ships/vorchan.png";
        $this->shipClass = "Centauri Vorchan Warship";
	    $this->isd = 2160;

		$this->fighters = array("medium"=>6);

        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

        $this->addPrimarySystem(0, new Reactor(7, 12, 0, 4));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
        $this->addPrimarySystem(3, new Engine(7, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(6, 8));
		$this->addFrontSystem(5, new PlasmaAccelerator(4, 10, 5, 300, 60));
		$this->addAftSystem(6, new JumpEngine(6, 16, 3, 16));

        $this->addLeftSystem(7, new HeavyArray(3, 8, 4, 240, 120));
		$this->addLeftSystem(8, new Thruster(5, 10, 0, 3, 1));
		$this->addLeftSystem(9, new Thruster(5, 12, 0, 5, 2));
		$this->addLeftSystem(10, new Thruster(5, 15, 0, 5, 3));

        $this->addRightSystem(11, new HeavyArray(3, 8, 4, 240, 120));
		$this->addRightSystem(12, new Thruster(5, 10, 0, 3, 1));
		$this->addRightSystem(13, new Thruster(5, 12, 0, 5, 2));
		$this->addRightSystem(14, new Thruster(5, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(16, new Structure( 6, 28));
        $this->addLeftSystem(17, new Structure(5, 48));
        $this->addRightSystem(18, new Structure(5, 48));
    
            $this->hitChart = array(
        		0=> array(
                    7 => "Structure",
					9 => "2:Jump Engine",
					10 => "1:Plasma Accelerator",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
        		),
        		3=> array(
        				6 => "Thruster",
        				9 => "Heavy Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				9 => "Heavy Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
