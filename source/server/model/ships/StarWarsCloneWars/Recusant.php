<?php declare(strict_types=1);
class Recusant extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 850;
	$this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Recusant";
        $this->imagePath = "img/starwars/CloneWars/Recusant.png";
        $this->shipClass = "Separatist Recusant Light Destroyer";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("normal"=>24);

//		$this->isd = 2050;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 17, 5, 7));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 9, 5));
		$this->addPrimarySystem(4, new Hangar(4, 28));
		$this->addPrimarySystem(5, new JumpEngine(4, 16, 3, 24));

        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(8, new EMShield(4,6,0,3,240,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addFrontSystem(9, new CWTwinHeavyTurbolaser(3, 8, 5, 270, 90));
        $this->addFrontSystem(10, new CWPointDefenseLaser(2, 4, 1, 240, 60));
        $this->addFrontSystem(11, new CWPointDefenseLaser(2, 4, 1, 300, 120));
        $this->addFrontSystem(12, new CWHeavyTurbolaser(4, 6, 6, 240, 360));
        $this->addFrontSystem(13, new CWHeavyTurbolaser(4, 6, 6, 300, 60));
        $this->addFrontSystem(14, new CWHeavyTurbolaser(4, 6, 6, 0, 120));
		$this->addFrontSystem(15, new EMShield(4,6,0,3,0,120)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc

        $this->addAftSystem(16, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(19, new CWTwinLaserCannon(2, 4, 2, 180, 360));
        $this->addAftSystem(20, new CWPointDefenseLaser(2, 4, 1, 120, 300));
        $this->addAftSystem(21, new CWTwinHeavyTurbolaser(3, 8, 5, 120, 240));
        $this->addAftSystem(22, new CWPointDefenseLaser(2, 4, 1, 60, 240));
        $this->addAftSystem(23, new CWTwinLaserCannon(2, 4, 2, 0, 180));

        $this->addLeftSystem(24, new Thruster(3, 15, 0, 6, 3));
		$this->addLeftSystem(25, new EMShield(4,6,0,3,180,300)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addLeftSystem(26, new CWTwinTurbolaser(3, 6, 3, 180, 360));
		$this->addLeftSystem(27, new CWTwinLaserCannon(2, 4, 2, 180, 360));
        $this->addLeftSystem(28, new CWPointDefenseLaser(2, 4, 1, 180, 360));

        $this->addRightSystem(29, new Thruster(3, 15, 0, 6, 4));
		$this->addRightSystem(30, new EMShield(4,6,0,3,60,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addRightSystem(31, new CWTwinTurbolaser(3, 6, 3, 0, 180));
		$this->addRightSystem(32, new CWTwinLaserCannon(2, 4, 2, 0, 180));
        $this->addRightSystem(33, new CWPointDefenseLaser(2, 4, 1, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(34, new Structure(5, 50));
        $this->addAftSystem(35, new Structure(4, 45));
        $this->addLeftSystem(36, new Structure(4, 65));
        $this->addRightSystem(37, new Structure(4, 65));
        $this->addPrimarySystem(39, new Structure(5, 50));
		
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
					5 => "EM Shield",
					6 => "Point Defense Laser",
					8 => "Heavy Turbolaser",
					10 => "Twin Heavy Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Twin Heavy Turbolaser",
					9 => "Point Defense Laser",
					11 => "Twin Laser Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					6 => "EM Shield",
					8 => "Twin Laser Cannon",
					10 => "Twin Turbolaser",
					11 => "Point Defense Laser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					6 => "EM Shield",
					8 => "Twin Laser Cannon",
					10 => "Twin Turbolaser",
					11 => "Point Defense Laser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
