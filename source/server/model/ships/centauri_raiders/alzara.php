<?php declare(strict_types=1);
class Alzara extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 440;
        $this->faction = "Raiders";
        $this->phpclass = "Alzara";
        $this->imagePath = "img/ships/CentauriPrivateerAlzara.png";
        $this->shipClass = "Centauri Privateer Alzara Destroyer";
        $this->fighters = array("medium"=>6);
		$this->isd = 2167;
        
		$this->notes = "Used only by Centauri Privateers";

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 13, 6, 6));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(5, 7));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));

		$this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(9, new CargoBay(4, 10));
		$this->addFrontSystem(10, new TwinArray(3, 6, 2, 180, 60));
		$this->addFrontSystem(11, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(12, new MatterCannon(4, 7, 4, 300, 60));
		
		$this->addAftSystem(13, new Thruster(4, 14, 0, 5, 2));
		$this->addAftSystem(14, new Thruster(4, 14, 0, 5, 2));
		$this->addAftSystem(15, new TwinArray(3, 6, 2, 0, 240));
		$this->addAftSystem(16, new TwinArray(3, 6, 2, 60, 300));
		$this->addAftSystem(17, new TwinArray(3, 6, 2, 120, 0));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;
		$this->addFrontSystem(18, new Structure( 4, 60));
		$this->addAftSystem(19, new Structure( 4, 60));
		$this->addPrimarySystem(21, new Structure( 6, 46 ));


		//d20 hit chart
		$this->hitChart = array(
			0=> array(
			6 => "Structure",
			9 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
			),

			1=> array(
			3 => "Thruster",
			6 => "Matter Cannon",
			8 => "Twin Array",
			9 => "Cargo Bay",
			18 => "Structure",
			20 => "Primary",
			),

			2=> array(
			5 => "Thruster",
			8 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
			),
		);
	}
}
?>