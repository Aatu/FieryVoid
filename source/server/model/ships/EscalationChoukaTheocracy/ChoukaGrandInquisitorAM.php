<?php declare(strict_types=1);
class ChoukaGrandInquisitorAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 400;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaGrandInquisitorAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaInquisitor.png";
        $this->shipClass = "Grand Inquisitor Command Cruiser";
			$this->variantOf = "Inquisitor Light Cruiser";
			$this->occurence = "rare";			
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;

	$this->isd = 1927;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(16); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 16); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(1, new Reactor(3, 13, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 15, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 16, 6, 6));
        $this->addPrimarySystem(4, new Engine(3, 15, 0, 12, 4));
		$this->addPrimarySystem(5, new Hangar(3, 4, 4));
		$this->addPrimarySystem(6, new Quarters(3, 8));
		$this->addPrimarySystem(7, new Quarters(3, 8));
		
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 6, 1));
		$this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(11, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(12, new MediumPlasma(3, 5, 3, 300, 60));
		$this->addFrontSystem(13, new EWPointPlasmaGun(2, 3, 2, 270, 90));
		
		$this->addAftSystem(14, new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(15, new Thruster(2, 8, 0, 2, 2));
		$this->addAftSystem(16, new Thruster(2, 8, 0, 2, 2));
		$this->addAftSystem(17, new Thruster(2, 6, 0, 1, 2));
        $this->addAftSystem(18, new Thruster(3, 12, 0, 6, 2));
		$this->addAftSystem(19, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addAftSystem(20, new EWPointPlasmaGun(2, 3, 2, 0, 180));

        $this->addLeftSystem(21, new LightPlasma(1, 4, 2, 240, 360));
		$this->addLeftSystem(22, new AmmoMissileRackO(2, 0, 0, 180, 360, $ammoMagazine, false));
		$this->addLeftSystem(23, new CargoBay(2, 15));
        $this->addLeftSystem(24, new Thruster(3, 13, 0, 4, 3));

        $this->addRightSystem(25, new LightPlasma(1, 4, 2, 0, 120));
		$this->addRightSystem(26, new AmmoMissileRackO(2, 0, 0, 0, 180, $ammoMagazine, false));
		$this->addRightSystem(27, new CargoBay(2, 15));
        $this->addRightSystem(28, new Thruster(3, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(4, 32));
        $this->addAftSystem(30, new Structure(4, 30));
        $this->addLeftSystem(31, new Structure(4, 30));
        $this->addRightSystem(32, new Structure(4, 30));
        $this->addPrimarySystem(34, new Structure(4, 30));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Quarters",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					8 => "Medium Plasma Cannon",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					8 => "Thruster",
					11 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Light Plasma Cannon",
					9 => "Class-O Missile Rack",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Light Plasma Cannon",
					9 => "Class-O Missile Rack",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
