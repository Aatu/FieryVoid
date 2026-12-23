<?php declare(strict_types=1);
class Lucrehulk extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1000;
	$this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Lucrehulk";
        $this->imagePath = "img/starwars/CloneWars/Lucrehulk.png";
        $this->shipClass = "Separatist Lucrehulk Battleship";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("normal"=>96);

//		$this->isd = 2050;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 18;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 20, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 9, 5));
		$this->addPrimarySystem(4, new Hangar(4, 52));
		$this->addPrimarySystem(5, new JumpEngine(4, 20, 3, 30));
        $this->addPrimarySystem(6, new CWPointDefenseLaser(2, 4, 1, 0, 360));
        $this->addPrimarySystem(7, new CWPointDefenseLaser(2, 4, 1, 0, 360));

        $this->addFrontSystem(8, new Thruster(3, 12, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 12, 0, 4, 1));
		$this->addFrontSystem(10, new EMShield(3,6,0,2,300,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addFrontSystem(11, new CWQuadTurbolaser(3, 8, 4, 240, 360));
        $this->addFrontSystem(12, new CWPointDefenseLaser(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new CWPointDefenseLaser(2, 4, 1, 270, 90));
        $this->addFrontSystem(14, new CWPointDefenseLaser(2, 4, 1, 270, 90));
        $this->addFrontSystem(15, new CWPointDefenseLaser(2, 4, 1, 270, 90));
        $this->addFrontSystem(16, new CWQuadTurbolaser(3, 8, 4, 0, 120));
		$this->addFrontSystem(17, new EMShield(3,6,0,2,0,60)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc

        $this->addAftSystem(18, new Thruster(3, 15, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(3, 15, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(3, 15, 0, 3, 2));
		$this->addAftSystem(21, new EMShield(3,6,0,2,180,240)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addAftSystem(22, new CWQuadTurbolaser(3, 8, 4, 180, 300));
        $this->addAftSystem(23, new CWPointDefenseLaser(2, 4, 1, 90, 270));
        $this->addAftSystem(24, new CWPointDefenseLaser(2, 4, 1, 90, 270));
        $this->addAftSystem(25, new CWPointDefenseLaser(2, 4, 1, 90, 270));
        $this->addAftSystem(26, new CWPointDefenseLaser(2, 4, 1, 90, 270));
        $this->addAftSystem(27, new CWQuadTurbolaser(3, 8, 4, 60, 180));
		$this->addAftSystem(28, new EMShield(3,6,0,2,120,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc

        $this->addLeftSystem(29, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(30, new EMShield(3,6,0,2,240,300)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addLeftSystem(31, new Hangar(3, 12));
		$this->addLeftSystem(32, new Hangar(3, 12));
        $this->addLeftSystem(33, new CWQuadTurbolaser(3, 8, 4, 240, 360));
        $this->addLeftSystem(34, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addLeftSystem(35, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addLeftSystem(36, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addLeftSystem(37, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addLeftSystem(38, new CWQuadTurbolaser(3, 8, 4, 180, 300));

        $this->addRightSystem(39, new Thruster(3, 15, 0, 6, 4));
		$this->addRightSystem(40, new EMShield(3,6,0,2,60,120)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addRightSystem(41, new Hangar(3, 12));
		$this->addRightSystem(42, new Hangar(3, 12));
		$this->addRightSystem(43, new CWTwinTurbolaser(3, 6, 3, 0, 120));
        $this->addRightSystem(44, new CWPointDefenseLaser(2, 4, 1, 0, 180));
        $this->addRightSystem(45, new CWPointDefenseLaser(2, 4, 1, 0, 180));
        $this->addRightSystem(46, new CWPointDefenseLaser(2, 4, 1, 0, 180));
        $this->addRightSystem(47, new CWPointDefenseLaser(2, 4, 1, 0, 180));
		$this->addRightSystem(48, new CWQuadTurbolaser(3, 8, 4, 60, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(49, new Structure(3, 70));
        $this->addAftSystem(50, new Structure(3, 80));
        $this->addLeftSystem(51, new Structure(3, 90));
        $this->addRightSystem(52, new Structure(3, 90));
        $this->addPrimarySystem(54, new Structure(4, 60));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					8 => "Point Defense Laser",
					10 => "Jump Engine",
					14 => "Scanner",
					16 => "Engine",
					18 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					6 => "EM Shield",
					9 => "Point Defense Laser",
					11 => "Quad Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					7 => "EM Shield",
					9 => "Point Defense Laser",
					11 => "Quad Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					5 => "EM Shield",
					7 => "Hangar",
					9 => "Point Defense Laser",
					11 => "Quad Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					5 => "EM Shield",
					7 => "Hangar",
					9 => "Point Defense Laser",
					11 => "Quad Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
