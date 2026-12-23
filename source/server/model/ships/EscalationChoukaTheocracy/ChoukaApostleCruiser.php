<?php declare(strict_types=1);
class ChoukaApostleCruiser extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 625;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaApostleCruiser";
        $this->imagePath = "img/ships/EscalationWars/ChoukaApostle.png";
        $this->shipClass = "Apostle Holy Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 33;

        $this->fighters = array("normal"=>12);

		$this->isd = 1958;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 5;
        $this->iniativebonus = 0;

   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement
        
        $this->addPrimarySystem(0, new Reactor(4, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 20, 7, 7));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 5));
		$this->addPrimarySystem(4, new Hangar(3, 15, 6));
		$this->addPrimarySystem(5, new JumpEngine(4, 15, 4, 36));
		$this->addPrimarySystem(6, new Quarters(3, 16));
		$this->addPrimarySystem(7, new Quarters(3, 16));
		
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(10, new EWTwinLaserCannon(2, 8, 5, 300, 60));
		$this->addFrontSystem(11, new EWTwinLaserCannon(2, 8, 5, 300, 60));
		$this->addFrontSystem(12, new EWGraviticTractingRod(4, 10, 6, 300, 60));
		$this->addFrontSystem(13, new GrapplingClaw(3, 0, 0, 300, 60, 8, false));
		$this->addFrontSystem(14, new GrapplingClaw(3, 0, 0, 300, 60, 8, false));
		$this->addFrontSystem(15, new EWHeavyPointPlasmaGun(2, 7, 3, 240, 60));
		$this->addFrontSystem(16, new EWHeavyPointPlasmaGun(2, 7, 3, 300, 120));

        $this->addAftSystem(17, new Thruster(3, 24, 0, 8, 2));
		$this->addAftSystem(18, new CargoBay(3, 15));
		$this->addAftSystem(19, new CargoBay(3, 15));
		$this->addAftSystem(20, new EWHeavyPointPlasmaGun(2, 7, 3, 180, 360));
		$this->addAftSystem(21, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 180));

        $this->addLeftSystem(22, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addLeftSystem(23, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addLeftSystem(24, new Thruster(3, 15, 0, 4, 3));
		$this->addLeftSystem(25, new CargoBay(2, 25));
		$this->addLeftSystem(26, new CargoBay(2, 25));

        $this->addRightSystem(27, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(28, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(29, new Thruster(3, 15, 0, 4, 4));
		$this->addRightSystem(30, new CargoBay(2, 25));
		$this->addRightSystem(31, new CargoBay(2, 25));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure(4, 70));
        $this->addAftSystem(33, new Structure(4, 56));
        $this->addLeftSystem(34, new Structure(4, 70));
        $this->addRightSystem(35, new Structure(4, 70));
        $this->addPrimarySystem(37, new Structure(4, 78));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					12 => "Quarters",
					14 => "Scanner",
					16 => "Engine",
					18 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Twin Laser Cannon",
					7 => "Gravitic Tracting Rod",
					9 => "Grappling Claw",
					11 => "Heavy Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Heavy Point Plasma Gun",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Heavy Plasma Cannon",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Heavy Plasma Cannon",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
