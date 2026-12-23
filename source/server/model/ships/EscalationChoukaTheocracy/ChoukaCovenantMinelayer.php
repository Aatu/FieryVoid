<?php declare(strict_types=1);
class ChoukaCovenantMinelayer extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaCovenantMinelayer";
        $this->imagePath = "img/ships/EscalationWars/ChoukaCovenant.png";
        $this->shipClass = "Covenant Minelayer";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 10;
		$this->variantOf = 'OBSOLETE';		

		$this->isd = 1957;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 6, 6));
        $this->addPrimarySystem(3, new Engine(3, 15, 0, 9, 4));
		$this->addPrimarySystem(4, new Hangar(3, 12, 4));
   
        $this->addFrontSystem(5, new Thruster(2, 11, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(2, 11, 0, 4, 1));
		$this->addFrontSystem(7, new EWPointPlasmaGun(2, 3, 2, 270, 90));
		$this->addFrontSystem(8, new EWPointPlasmaGun(2, 3, 2, 270, 90));
		$this->addFrontSystem(9, new LightEnergyMine(2, 3, 2, 300, 60));
		$this->addFrontSystem(10, new LightEnergyMine(2, 3, 2, 300, 60));
		$this->addFrontSystem(11, new LightEnergyMine(2, 3, 2, 300, 60));

        $this->addAftSystem(12, new Thruster(2, 21, 0, 9, 2));
		$this->addAftSystem(13, new LightEnergyMine(2, 3, 2, 120, 240));
		$this->addAftSystem(14, new EWPointPlasmaGun(2, 3, 2, 90, 270));
		$this->addAftSystem(15, new EWPointPlasmaGun(2, 3, 2, 90, 270));
		$this->addAftSystem(16, new CargoBay(2, 24));
		$this->addAftSystem(17, new CargoBay(2, 24));

        $this->addLeftSystem(18, new HeavyPlasma(3, 8, 5, 240, 360));
		$this->addLeftSystem(19, new LightEnergyMine(2, 3, 2, 240, 360));
		$this->addLeftSystem(20, new LightEnergyMine(2, 3, 2, 240, 360));
        $this->addLeftSystem(21, new Thruster(2, 15, 0, 3, 3));
		$this->addLeftSystem(22, new CargoBay(2, 30));
		
        $this->addRightSystem(23, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addRightSystem(24, new LightEnergyMine(2, 3, 2, 0, 120));
		$this->addRightSystem(25, new LightEnergyMine(2, 3, 2, 0, 120));
        $this->addRightSystem(26, new Thruster(2, 15, 0, 3, 4));
		$this->addRightSystem(27, new CargoBay(2, 30));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(3, 60));
        $this->addAftSystem(29, new Structure(3, 60));
        $this->addLeftSystem(30, new Structure(3, 64));
        $this->addRightSystem(31, new Structure(3, 64));
        $this->addPrimarySystem(33, new Structure(3, 68));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Light Energy Mine",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					7 => "Light Energy Mine",
					10 => "Cargo Bay",
					12 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					5 => "Heavy Plasma Cannon",
					8 => "Light Energy Mine",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					5 => "Heavy Plasma Cannon",
					8 => "Light Energy Mine",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
