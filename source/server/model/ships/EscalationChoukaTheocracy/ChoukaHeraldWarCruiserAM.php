<?php declare(strict_types=1);
class ChoukaHeraldWarCruiserAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 800;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaHeraldWarCruiserAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaApostle.png";
        $this->shipClass = "Herald War Cruiser";
			$this->variantOf = "Apostle Holy Cruiser";
			$this->occurence = "rare";		
			$this->limited = 33;
        $this->shipSizeClass = 3;
		$this->canvasSize = 200; //img has 200px per side
		$this->unofficial = true;

        $this->fighters = array("normal"=>12);

		$this->isd = 1972;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 5;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(24); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 24); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(1, new Reactor(4, 34, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 25, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 20, 7, 7));
        $this->addPrimarySystem(4, new Engine(4, 16, 0, 8, 5));
		$this->addPrimarySystem(5, new Hangar(3, 15, 12));
		$this->addPrimarySystem(6, new JumpEngine(4, 15, 4, 36));
		$this->addPrimarySystem(7, new AmmoMissileRackSO(3, 0, 0, 0, 360, $ammoMagazine, false));
		$this->addPrimarySystem(8, new AmmoMissileRackSO(3, 0, 0, 0, 360, $ammoMagazine, false));
		
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(11, new EWTwinLaserCannon(2, 8, 5, 300, 60));
		$this->addFrontSystem(12, new EWTwinLaserCannon(2, 8, 5, 300, 60));
		$this->addFrontSystem(13, new EWHeavyPointPlasmaGun(2, 7, 3, 240, 60));
		$this->addFrontSystem(14, new EWHeavyPointPlasmaGun(2, 7, 3, 300, 120));
		$this->addFrontSystem(15, new EWHeavyPointPlasmaGun(2, 7, 3, 270, 90));

        $this->addAftSystem(16, new Thruster(3, 24, 0, 8, 2));
		$this->addAftSystem(17, new EWHeavyPointPlasmaGun(2, 7, 3, 180, 360));
		$this->addAftSystem(18, new EWHeavyPointPlasmaGun(2, 7, 3, 180, 360));
		$this->addAftSystem(19, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 180));
		$this->addAftSystem(20, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 180));

		$this->addLeftSystem(21, new MediumPlasma(2, 5, 3, 180, 300));
		$this->addLeftSystem(22, new MediumPlasma(2, 5, 3, 180, 300));
        $this->addLeftSystem(23, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addLeftSystem(24, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addLeftSystem(25, new Thruster(3, 15, 0, 4, 3));

		$this->addRightSystem(26, new MediumPlasma(2, 5, 3, 60, 180));
		$this->addRightSystem(27, new MediumPlasma(2, 5, 3, 60, 180));
        $this->addRightSystem(28, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(29, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(30, new Thruster(3, 15, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure(4, 70));
        $this->addAftSystem(32, new Structure(4, 56));
        $this->addLeftSystem(33, new Structure(4, 70));
        $this->addRightSystem(34, new Structure(4, 70));
        $this->addPrimarySystem(36, new Structure(4, 78));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Jump Engine",
					12 => "Class-SO Missile Rack",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Twin Laser Cannon",
					10 => "Heavy Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Heavy Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					7 => "Heavy Plasma Cannon",
					11 => "Medium Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					7 => "Heavy Plasma Cannon",
					11 => "Medium Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
