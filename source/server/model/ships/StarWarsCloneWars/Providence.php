<?php declare(strict_types=1);
class Providence extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1000;
	$this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Providence";
        $this->imagePath = "img/starwars/CloneWars/providence.png";
        $this->shipClass = "Separatist Providence Destroyer";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("normal"=>6, "light"=>36);

//		$this->isd = 2050;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 5;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 24, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 20, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(4, 10));
		$this->addPrimarySystem(5, new JumpEngine(4, 24, 3, 28));

        $this->addFrontSystem(6, new Thruster(3, 12, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(3, 12, 0, 4, 1));
        $this->addFrontSystem(8, new CWProtonTorpedo(3, 5, 3, 240, 360));
        $this->addFrontSystem(9, new CWHeavyIonCannon(3, 8, 4, 300, 60));
        $this->addFrontSystem(10, new CWPointDefenseLaser(2, 4, 1, 240, 60));
        $this->addFrontSystem(11, new CWQuadTurbolaser(3, 8, 4, 300, 60));
        $this->addFrontSystem(12, new CWPointDefenseLaser(2, 4, 1, 300, 120));
        $this->addFrontSystem(13, new CWHeavyIonCannon(3, 8, 4, 300, 60));
        $this->addFrontSystem(14, new CWProtonTorpedo(3, 5, 3, 0, 120));

        $this->addAftSystem(15, new Thruster(3, 9, 0, 9, 2));
        $this->addAftSystem(16, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 9, 0, 9, 2));
		$this->addAftSystem(19, new EMShield(3,6,0,2,180,300)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addAftSystem(20, new CWPointDefenseLaser(2, 4, 1, 120, 300));
        $this->addAftSystem(21, new CWQuadTurbolaser(3, 8, 4, 180, 300));
        $this->addAftSystem(22, new CWQuadTurbolaser(3, 8, 4, 60, 180));
        $this->addAftSystem(23, new CWPointDefenseLaser(2, 4, 1, 60, 240));
		$this->addAftSystem(24, new EMShield(3,6,0,2,60,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc

        $this->addLeftSystem(25, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(26, new EMShield(3,6,0,3,240,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addLeftSystem(27, new Hangar(4, 18));
        $this->addLeftSystem(28, new CWQuadTurbolaser(3, 8, 4, 180, 360));
        $this->addLeftSystem(29, new CWQuadTurbolaser(3, 8, 4, 180, 360));
        $this->addLeftSystem(30, new CWProtonTorpedo(3, 5, 3, 240, 360));
        $this->addLeftSystem(31, new CWProtonTorpedo(3, 5, 3, 240, 360));

        $this->addRightSystem(32, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(33, new EMShield(3,6,0,3,0,120)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addRightSystem(34, new Hangar(4, 18));
        $this->addRightSystem(35, new CWQuadTurbolaser(3, 8, 4, 0, 180));
        $this->addRightSystem(36, new CWQuadTurbolaser(3, 8, 4, 0, 180));
        $this->addRightSystem(37, new CWProtonTorpedo(3, 5, 3, 0, 120));
        $this->addRightSystem(38, new CWProtonTorpedo(3, 5, 3, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(39, new Structure(5, 60));
        $this->addAftSystem(40, new Structure(4, 50));
        $this->addLeftSystem(41, new Structure(4, 70));
        $this->addRightSystem(42, new Structure(4, 70));
        $this->addPrimarySystem(44, new Structure(5, 60));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					14 => "Scanner",
					16 => "Engine",
					18 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Quad Turbolaser",
					7 => "Point Defense Laser",
					9 => "Heavy Ion Cannon",
					11 => "Proton Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Quad Turbolaser",
					10 => "Point Defense Laser",
					11 => "EM Shield",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					5 => "EM Shield",
					7 => "Hangar",
					10 => "Quad Turbolaser",
					12 => "Proton Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					5 => "EM Shield",
					7 => "Hangar",
					10 => "Quad Turbolaser",
					12 => "Proton Torpedo",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
