<?php declare(strict_types=1);
class ChoukaRaiderJumpcruiser extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
	$this->faction = "Escalation Wars Chouka Raider";
        $this->phpclass = "ChoukaRaiderJumpcruiser";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRaiderCruiser.png";
        $this->shipClass = "Hand of God Raiding Jumpcruiser";
			$this->variantOf = "Hand of God Raiding Cruiser";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;

        $this->fighters = array("normal"=>24);

	$this->isd = 1943;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 13, 4, 6));
        $this->addPrimarySystem(3, new Engine(3, 14, 0, 9, 5));
		$this->addPrimarySystem(4, new Hangar(3, 14, 12));
   
        $this->addFrontSystem(5, new Thruster(2, 15, 0, 4, 1));
		$this->addFrontSystem(6, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(7, new EWPointPlasmaGun(2, 3, 2, 240, 60));
		$this->addFrontSystem(8, new EWPointPlasmaGun(2, 3, 2, 300, 120));

        $this->addAftSystem(9, new Thruster(1, 3, 0, 2, 2));
        $this->addAftSystem(10, new Thruster(1, 3, 0, 2, 2));
        $this->addAftSystem(11, new Thruster(1, 18, 0, 6, 2));
		$this->addAftSystem(12, new JumpEngine(2, 10, 4, 36));
		$this->addAftSystem(13, new Hangar(2, 6, 6, 4));
		$this->addAftSystem(14, new Hangar(2, 6, 6, 2));
		$this->addAftSystem(15, new EWPointPlasmaGun(2, 3, 2, 120, 300));
		$this->addAftSystem(16, new EWPointPlasmaGun(2, 3, 2, 60, 240));

        $this->addLeftSystem(17, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addLeftSystem(18, new LightPlasma(1, 4, 2, 240, 60));
        $this->addLeftSystem(19, new Thruster(2, 11, 0, 4, 3));
		$this->addLeftSystem(20, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addLeftSystem(21, new CargoBay(1, 24));
		
        $this->addRightSystem(22, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addRightSystem(23, new LightPlasma(1, 4, 2, 300, 120));
        $this->addRightSystem(24, new Thruster(2, 11, 0, 4, 4));
		$this->addRightSystem(25, new EWPointPlasmaGun(2, 3, 2, 0, 180));
		$this->addRightSystem(26, new CargoBay(1, 24));		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(4, 40));
        $this->addAftSystem(28, new Structure(3, 35));
        $this->addLeftSystem(29, new Structure(3, 44));
        $this->addRightSystem(30, new Structure(3, 44));
        $this->addPrimarySystem(32, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "Scanner",
					13 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Medium Plasma Cannon",
					9 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					8 => "Jump Engine",
					10 => "Hangar",
					11 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					5 => "Medium Plasma Cannon",
					6 => "Light Plasma Cannon",
					7 => "Point Plasma Gun",
					9 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					5 => "Medium Plasma Cannon",
					6 => "Light Plasma Cannon",
					7 => "Point Plasma Gun",
					9 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
