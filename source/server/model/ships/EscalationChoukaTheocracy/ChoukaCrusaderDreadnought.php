<?php declare(strict_types=1);
class ChoukaCrusaderDreadnought extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 850;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaCrusaderDreadnought";
        $this->imagePath = "img/ships/EscalationWars/ChoukaCrusader.png";
        $this->shipClass = "Crusader Dreadnought";
        $this->shipSizeClass = 3;
		$this->canvasSize = 235; //img has 200px per side
		$this->unofficial = true;
        $this->occurence = "unique"; 

		$this->isd = 1972;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;

		$cnc = new CnC(5, 25, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(6, 9, 0, 0); //all-around by default
        $this->addPrimarySystem(1, $cnc);
        
        $this->addPrimarySystem(2, new Reactor(5, 35, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 24, 8, 8));
        $this->addPrimarySystem(4, new Engine(5, 18, 0, 12, 6));
		$crusaderHangar = new Hangar(4, 8, 2);
		$crusaderHangar->directions = array(1, 2, 4, 5); //port + starboard launch bays — player picks per launch
		$this->addPrimarySystem(5, $crusaderHangar);
//		$this->addPrimarySystem(new Hangar(4, 8, 2));
		$this->addPrimarySystem(6, new JumpEngine(5, 15, 4, 32));
		
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(9, new EWTwinLaserCannon(3, 8, 5, 300, 60));
		$this->addFrontSystem(10, new EWTwinLaserCannon(3, 8, 5, 300, 60));
		$this->addFrontSystem(11, new EWHeavyPointPlasmaGun(2, 7, 3, 270, 90));
		$this->addFrontSystem(12, new EWHeavyPointPlasmaGun(2, 7, 3, 270, 90));

        $this->addAftSystem(13, new Thruster(2, 10, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 24, 0, 8, 2));
        $this->addAftSystem(15, new Thruster(2, 10, 0, 2, 2));
		$this->addAftSystem(16, new EWTwinLaserCannon(3, 8, 5, 180, 300));
		$this->addAftSystem(17, new EWTwinLaserCannon(3, 8, 5, 120, 240));
		$this->addAftSystem(18, new EWTwinLaserCannon(3, 8, 5, 60, 180));
		$this->addAftSystem(19, new EWHeavyPointPlasmaGun(2, 7, 3, 90, 270));

        $this->addLeftSystem(20, new Thruster(3, 15, 0, 4, 3));
		$this->addLeftSystem(21, new EWTwinLaserCannon(3, 8, 5, 240, 360));
		$this->addLeftSystem(22, new EWTwinLaserCannon(3, 8, 5, 240, 360));
		$this->addLeftSystem(23, new EWHeavyPointPlasmaGun(2, 7, 3, 180, 360));
		$this->addLeftSystem(24, new LightLaser(2, 4, 3, 180, 360));
		$this->addLeftSystem(25, new LightLaser(2, 4, 3, 180, 360));

        $this->addRightSystem(26, new Thruster(3, 15, 0, 4, 4));
		$this->addRightSystem(27, new EWTwinLaserCannon(3, 8, 5, 0, 120));
		$this->addRightSystem(28, new EWTwinLaserCannon(3, 8, 5, 0, 120));
		$this->addRightSystem(29, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 180));
		$this->addRightSystem(30, new LightLaser(2, 4, 3, 0, 180));
		$this->addRightSystem(31, new LightLaser(2, 4, 3, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure(4, 80));
        $this->addAftSystem(33, new Structure(4, 63));
        $this->addLeftSystem(34, new Structure(4, 90));
        $this->addRightSystem(35, new Structure(4, 90));
        $this->addPrimarySystem(37, new Structure(5, 96));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Jump Engine",
					13 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "TAG:C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Twin Laser Cannon",
					8 => "Heavy Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Twin Laser Cannon",
					11 => "Heavy Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					6 => "Twin Laser Cannon",
					8 => "Heavy Point Plasma Gun",
					10 => "Light Laser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					6 => "Twin Laser Cannon",
					8 => "Heavy Point Plasma Gun",
					10 => "Light Laser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
