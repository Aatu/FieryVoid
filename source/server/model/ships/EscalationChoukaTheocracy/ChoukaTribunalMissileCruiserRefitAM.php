<?php declare(strict_types=1);
class ChoukaTribunalMissileCruiserRefitAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 400;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaTribunalMissileCruiserRefitAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaInquisitor.png";
        $this->shipClass = "Tribunal Missile Cruiser (1948)";
			$this->variantOf = "Inquisitor Light Cruiser";
			$this->occurence = "uncommon";			
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;

	$this->isd = 1948;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(48); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 48); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(1, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 11, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 13, 5, 5));
        $this->addPrimarySystem(4, new Engine(3, 13, 0, 9, 4));
		$this->addPrimarySystem(5, new Hangar(3, 2, 2));
		
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 6, 1));
		$this->addFrontSystem(7, new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(8, new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(9, new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(10, new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(11, new EWPointPlasmaGun(2, 3, 2, 270, 90));
		
		$this->addAftSystem(12, new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(13, new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(14, new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(15, new Thruster(2, 6, 0, 1, 2));
        $this->addAftSystem(16, new Thruster(3, 12, 0, 5, 2));
		$this->addAftSystem(17, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addAftSystem(18, new EWPointPlasmaGun(2, 3, 2, 0, 180));

        $this->addLeftSystem(19, new LightPlasma(1, 4, 2, 240, 360));
        $this->addLeftSystem(20, new LightPlasma(1, 4, 2, 180, 300));
		$this->addLeftSystem(21, new EWPointPlasmaGun(2, 3, 2, 180, 360));
        $this->addLeftSystem(22, new Thruster(3, 11, 0, 3, 3));

        $this->addRightSystem(23, new LightPlasma(1, 4, 2, 0, 120));
        $this->addRightSystem(24, new LightPlasma(1, 4, 2, 60, 180));
		$this->addRightSystem(25, new EWPointPlasmaGun(2, 3, 2, 0, 180));
        $this->addRightSystem(26, new Thruster(3, 11, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(3, 32));
        $this->addAftSystem(28, new Structure(3, 30));
        $this->addLeftSystem(29, new Structure(3, 30));
        $this->addRightSystem(30, new Structure(3, 30));
        $this->addPrimarySystem(32, new Structure(4, 30));
		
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
					8 => "Class-SO Missile Rack",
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
					8 => "Light Plasma Cannon",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Light Plasma Cannon",
					10 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
