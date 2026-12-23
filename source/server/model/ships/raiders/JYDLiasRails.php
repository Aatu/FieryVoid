<?php declare(strict_types=1);
class JYDLiasRails extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = 'Raiders';
		$this->phpclass = "JYDLiasRails";
		$this->imagePath = "img/ships/RaiderJYDLias.png";
		$this->shipClass = "JYD Converted Lias Supply Ship";
		$this->shipSizeClass = 3;
			$this->occurence = "unique";

        $this->fighters = array("light"=>12, "cargo shuttles"=>3);
	    
		$this->notes = 'Used only by the Junkyard Dogs';
		$this->notes .= '<br>Only one exists';
        $this->isd = 2259;

		$this->forwardDefense = 14;
		$this->sideDefense = 15;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 4;
		$this->pivotcost = 4;

		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 12, 5, 7));
		$this->addPrimarySystem(3, new Engine(5, 23, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(5, 3, 1));

		$this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
		$this->addFrontSystem(7, new MediumPulse(5, 6, 3, 300, 60));
		$this->addFrontSystem(8, new TwinArray(3, 6, 2, 180, 60));
		$this->addFrontSystem(9, new TwinArray(3, 6, 2, 300, 180));
		$this->addFrontSystem(10, new CargoBay(4, 28));
		$this->addFrontSystem(11, new CargoBay(4, 28));

		$this->addAftSystem(12, new Thruster(4, 13, 0, 5, 2));
		$this->addAftSystem(13, new Thruster(4, 13, 0, 5, 2));
		$this->addAftSystem(14, new TwinArray(3, 6, 2, 120, 360));
		$this->addAftSystem(15, new TwinArray(3, 6, 2, 0, 240));
		$this->addAftSystem(16, new JumpEngine(4, 20, 5, 48));

		$this->addLeftSystem(17, new Thruster(4, 15, 0, 5, 3));
		$this->addLeftSystem(18, new LightParticleCannon(4, 6, 5, 240, 60));
		$this->addLeftSystem(19, new FighterRail(5, 3, 3, 0, 'light'));
		$this->addLeftSystem(20, new FighterRail(5, 3, 3, 0, 'light'));		

		$this->addRightSystem(21, new Thruster(4, 15, 0, 5, 4));
		$this->addRightSystem(22, new LightParticleCannon(4, 6, 5, 300, 120));
		$this->addRightSystem(23, new FighterRail(5, 3, 3, 0, 'light'));
		$this->addRightSystem(24, new FighterRail(5, 3, 3, 0, 'light'));			
        
        $this->addFrontSystem(25, new Structure( 5, 44));
        $this->addAftSystem(26, new Structure( 5, 44));
        $this->addLeftSystem(27, new Structure( 5, 54));
        $this->addRightSystem(28, new Structure( 5, 54));
        $this->addPrimarySystem(30, new Structure( 5, 44));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        12 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        5 => "Twin Array",
						6 => "Medium Pulse Cannon",
						10 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        7 => "Thruster",
                        9 => "Jump Engine",
						11 => "Twin Array",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
						6 => "Light Particle Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
						6 => "Light Particle Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
