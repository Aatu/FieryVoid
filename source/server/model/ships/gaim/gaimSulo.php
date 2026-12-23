<?php declare(strict_types=1);
class gaimSulo extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimSulo";
		$this->imagePath = "img/ships/GaimSulo.png";
		$this->shipClass = "Sulo Fleet Carrier";
		$this->shipSizeClass = 3;
		$this->fighters = array("medium"=>36);
			$this->limited = 33;
	    
        $this->isd = 2254;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 3;

		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(7, 20, 0, 1));
		$this->addPrimarySystem(1, new CnC(7, 20, 0, 0));
		$this->addPrimarySystem(2, new Scanner(7, 16, 5, 8));
		$this->addPrimarySystem(3, new Engine(6, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(7, 14));
		$this->addPrimarySystem(5, new JumpEngine(7, 18, 3, 16));

		$this->addFrontSystem(6, new Thruster(6, 8, 0, 2, 1));
		$this->addFrontSystem(7, new ScatterGun(3, 8, 3, 180, 60));
		$this->addFrontSystem(8, new ScatterGun(3, 8, 3, 300, 180));
		$this->addFrontSystem(9, new Bulkhead(0, 3));
		$this->addFrontSystem(10, new Bulkhead(0, 3));
		$this->addFrontSystem(11, new Bulkhead(0, 4));

		$this->addAftSystem(12, new Thruster(5, 15, 0, 5, 2));
		$this->addAftSystem(13, new Thruster(5, 15, 0, 5, 2));
		$this->addAftSystem(14, new ScatterGun(3, 8, 3, 90, 270));
		$this->addAftSystem(15, new Bulkhead(0, 2));
		$this->addAftSystem(16, new Bulkhead(0, 2));

		$this->addLeftSystem(17, new Thruster(5, 8, 0, 3, 1));
		$this->addLeftSystem(18, new Thruster(5, 15, 0, 5, 3));
		$this->addLeftSystem(19, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(20, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(21, new Hangar(5, 12));
		$this->addLeftSystem(22, new Bulkhead(0, 3));
		$this->addLeftSystem(23, new Bulkhead(0, 3));

		$this->addRightSystem(24, new Thruster(5, 8, 0, 3, 1));
		$this->addRightSystem(25, new Thruster(5, 15, 0, 5, 4));
		$this->addRightSystem(26, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(27, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(28, new Hangar(5, 12));
		$this->addRightSystem(29, new Bulkhead(0, 3));
		$this->addRightSystem(30, new Bulkhead(0, 3));
        
        $this->addFrontSystem(31, new Structure( 6, 40));
        $this->addAftSystem(32, new Structure( 5, 40));
        $this->addLeftSystem(33, new Structure( 5, 60));
        $this->addRightSystem(34, new Structure( 5, 60));
        $this->addPrimarySystem(36, new Structure( 7, 39));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Scanner",
                        13 => "Engine",
						15 => "Jump Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        2 => "Thruster",
						8 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        7 => "Thruster",
						9 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        8 => "Twin Array",
						11 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        8 => "Twin Array",
						11 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
