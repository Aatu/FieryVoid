<?php declare(strict_types=1);
class Venator extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Venator";
        $this->imagePath = "img/starwars/CloneWars/Venator.png";
        $this->shipClass = "Republic Venator Attack Destroyer";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("normal"=>72);

//		$this->isd = 2050;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 20, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(3, 44));
		$this->addPrimarySystem(5, new JumpEngine(4, 20, 3, 24));

        $this->addFrontSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new CWTwinTurbolaser(3, 6, 3, 240, 360));
        $this->addFrontSystem(9, new CWPointDefenseLaser(2, 4, 1, 240, 60));
        $this->addFrontSystem(10, new CWPointDefenseLaser(2, 4, 1, 270, 90));
        $this->addFrontSystem(11, new CWPointDefenseLaser(2, 4, 1, 300, 120));
        $this->addFrontSystem(12, new CWTwinTurbolaser(3, 6, 3, 0, 120));
		$this->addFrontSystem(13, new Hangar(3, 36));

        $this->addAftSystem(14, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(3, 9, 0, 2, 2));
        $this->addAftSystem(18, new CWPointDefenseLaser(2, 4, 1, 90, 270));
		$this->addAftSystem(19, new EMShield(4,6,0,3,180,300)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addAftSystem(20, new EMShield(4,6,0,3,60,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addAftSystem(21, new CWPointDefenseLaser(2, 4, 1, 90, 270));

        $this->addLeftSystem(22, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(23, new EMShield(4,6,0,3,240,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addLeftSystem(24, new CWProtonTorpedo(4, 5, 3, 240, 360));
		$this->addLeftSystem(25, new CWTwinHeavyTurbolaser(4, 8, 5, 180, 360));
		$this->addLeftSystem(26, new CWTwinHeavyTurbolaser(4, 8, 5, 180, 360));
        $this->addLeftSystem(27, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addLeftSystem(28, new CWPointDefenseLaser(2, 4, 1, 180, 360));

        $this->addRightSystem(29, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(30, new EMShield(4,6,0,3,0,120)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addRightSystem(31, new CWProtonTorpedo(4, 5, 3, 0, 120));
		$this->addRightSystem(32, new CWTwinHeavyTurbolaser(4, 8, 5, 0, 180));
		$this->addRightSystem(33, new CWTwinHeavyTurbolaser(4, 8, 5, 0, 180));
        $this->addRightSystem(34, new CWPointDefenseLaser(2, 4, 1, 0, 180));
        $this->addRightSystem(35, new CWPointDefenseLaser(2, 4, 1, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(36, new Structure(4, 60));
        $this->addAftSystem(37, new Structure(4, 50));
        $this->addLeftSystem(38, new Structure(4, 70));
        $this->addRightSystem(39, new Structure(4, 70));
        $this->addPrimarySystem(41, new Structure(5, 60));
		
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
					6 => "Twin Turbolaser",
					8 => "Point Defense Laser",
					10 => "Hangar",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "EM Shield",
					10 => "Point Defense Laser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					5 => "EM Shield",
					6 => "Proton Torpedo",
					8 => "Point Defense Laser",
					11 => "Twin Heavy Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					5 => "EM Shield",
					6 => "Proton Torpedo",
					8 => "Point Defense Laser",
					11 => "Twin Heavy Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
