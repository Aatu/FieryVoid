<?php declare(strict_types=1);
class Acclamator extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 700;
	$this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Acclamator";
        $this->imagePath = "img/starwars/CloneWars/Acclamator.png";
        $this->shipClass = "Republic Acclamator Assault Ship";
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; 
		$this->unofficial = true;
//        $this->limited = 33;

        $this->fighters = array("assault shuttles"=>12);

//		$this->isd = 2050;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 14, 5, 6));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 8, 4));
		$this->addPrimarySystem(4, new Hangar(4, 12));
		$this->addPrimarySystem(5, new JumpEngine(4, 16, 3, 24));

        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new CWQuadTurbolaser(3, 8, 4, 240, 360));
        $this->addFrontSystem(9, new CWPointDefenseLaser(2, 4, 1, 240, 60));
        $this->addFrontSystem(10, new CWPointDefenseLaser(2, 4, 1, 300, 120));
        $this->addFrontSystem(11, new CWQuadTurbolaser(3, 8, 4, 0, 120));

        $this->addAftSystem(12, new Thruster(3, 4, 0, 1, 2));
        $this->addAftSystem(13, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(3, 4, 0, 1, 2));
        $this->addAftSystem(16, new CWPointDefenseLaser(2, 4, 1, 90, 270));
		$this->addAftSystem(17, new EMShield(4,6,0,2,180,300)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addAftSystem(18, new EMShield(4,6,0,2,60,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addAftSystem(19, new CWPointDefenseLaser(2, 4, 1, 90, 270));

        $this->addLeftSystem(20, new Thruster(3, 13, 0, 5, 3));
		$this->addLeftSystem(21, new EMShield(4,6,0,3,240,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addLeftSystem(22, new CWConcussionMissile(4, 6, 0, 240, 360));
		$this->addLeftSystem(23, new CWQuadTurbolaser(3, 8, 4, 180, 360));
		$this->addLeftSystem(24, new CWQuadTurbolaser(3, 8, 4, 180, 360));

        $this->addRightSystem(25, new Thruster(3, 13, 0, 5, 4));
		$this->addRightSystem(26, new EMShield(4,6,0,3,0,120)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addRightSystem(27, new CWConcussionMissile(4, 6, 0, 0, 120));
		$this->addRightSystem(28, new CWQuadTurbolaser(3, 8, 4, 0, 180));
		$this->addRightSystem(29, new CWQuadTurbolaser(3, 8, 4, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure(4, 40));
        $this->addAftSystem(31, new Structure(4, 40));
        $this->addLeftSystem(32, new Structure(4, 50));
        $this->addRightSystem(33, new Structure(4, 50));
        $this->addPrimarySystem(35, new Structure(5, 40));
		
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
					6 => "Thruster",
					8 => "Quad Turbolaser",
					10 => "Point Defense Laser",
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
					5 => "Thruster",
					6 => "EM Shield",
					7 => "Concussion Missile",
					11 => "Quad Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					6 => "EM Shield",
					7 => "Concussion Missile",
					11 => "Quad Turbolaser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
