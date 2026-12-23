<?php declare(strict_types=1);
class ChoukaRetributionRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaRetributionRefit";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRetribution.png";
        $this->shipClass = "Retribution Battlecruiser (1962)";
			$this->variantOf = "Retribution Battlecruiser";
			$this->occurence = "common";			
        $this->limited = 33;
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1962;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 12, 5));
		$this->addPrimarySystem(4, new Hangar(3, 4, 4));
		
        $this->addFrontSystem(5, new Thruster(3, 16, 0, 6, 1));
		$this->addFrontSystem(6, new EWHeavyPointPlasmaGun(2, 7, 3, 240, 120));
		$this->addFrontSystem(7, new EWTwinLaserCannon(2, 8, 5, 300, 60));
		$this->addFrontSystem(8, new EWTwinLaserCannon(2, 8, 5, 300, 60));
		$this->addFrontSystem(9, new LightLaser(2, 4, 3, 240, 360));
		$this->addFrontSystem(10, new LightLaser(2, 4, 3, 0, 120));

        $this->addAftSystem(11, new Thruster(2, 7, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(2, 7, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(3, 18, 0, 6, 2));
		$this->addAftSystem(14, new EWTwinLaserCannon(2, 8, 5, 120, 240));
		$this->addAftSystem(15, new EWTwinLaserCannon(2, 8, 5, 120, 240));
		$this->addAftSystem(16, new LightLaser(2, 4, 3, 180, 300));
		$this->addAftSystem(17, new LightLaser(2, 4, 3, 60, 180));
		$this->addAftSystem(18, new JumpEngine(3, 16, 4, 40));

        $this->addLeftSystem(19, new MediumPlasma(2, 5, 3, 240, 360));
		$this->addLeftSystem(20, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addLeftSystem(21, new EWPointPlasmaGun(2, 3, 2, 180, 360));
        $this->addLeftSystem(22, new Thruster(3, 13, 0, 6, 3));

        $this->addRightSystem(23, new MediumPlasma(2, 5, 3, 0, 120));
		$this->addRightSystem(24, new EWPointPlasmaGun(2, 3, 2, 0, 180));
		$this->addRightSystem(25, new EWPointPlasmaGun(2, 3, 2, 0, 180));
        $this->addRightSystem(26, new Thruster(3, 13, 0, 6, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(4, 44));
        $this->addAftSystem(28, new Structure(3, 44));
        $this->addLeftSystem(29, new Structure(3, 36));
        $this->addRightSystem(30, new Structure(3, 36));
        $this->addPrimarySystem(32, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Twin Laser Cannon",
					9 => "Heavy Point Plasma Gun",
					11 => "Light Laser",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Jump Engine",
					10 => "Twin Laser Cannon",
					12 => "Light Laser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Medium Plasma Cannon",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Medium Plasma Cannon",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
