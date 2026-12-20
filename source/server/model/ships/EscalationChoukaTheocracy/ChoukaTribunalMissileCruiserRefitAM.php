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
        $this->addPrimarySystem($ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 48); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        
        $this->addPrimarySystem(new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(new CnC(4, 11, 0, 0));
        $this->addPrimarySystem(new Scanner(3, 13, 5, 5));
        $this->addPrimarySystem(new Engine(3, 13, 0, 9, 4));
		$this->addPrimarySystem(new Hangar(3, 2, 2));
		
        $this->addFrontSystem(new Thruster(3, 10, 0, 6, 1));
		$this->addFrontSystem(new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(new AmmoMissileRackSO(3, 0, 0, 240, 120, $ammoMagazine, false));
		$this->addFrontSystem(new EWPointPlasmaGun(2, 3, 2, 270, 90));
		
		$this->addAftSystem(new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(new Thruster(2, 6, 0, 1, 2));
		$this->addAftSystem(new Thruster(2, 6, 0, 1, 2));
        $this->addAftSystem(new Thruster(3, 12, 0, 5, 2));
		$this->addAftSystem(new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addAftSystem(new EWPointPlasmaGun(2, 3, 2, 0, 180));

        $this->addLeftSystem(new LightPlasma(1, 4, 2, 240, 360));
        $this->addLeftSystem(new LightPlasma(1, 4, 2, 180, 300));
		$this->addLeftSystem(new EWPointPlasmaGun(2, 3, 2, 180, 360));
        $this->addLeftSystem(new Thruster(3, 11, 0, 3, 3));

        $this->addRightSystem(new LightPlasma(1, 4, 2, 0, 120));
        $this->addRightSystem(new LightPlasma(1, 4, 2, 60, 180));
		$this->addRightSystem(new EWPointPlasmaGun(2, 3, 2, 0, 180));
        $this->addRightSystem(new Thruster(3, 11, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure(3, 32));
        $this->addAftSystem(new Structure(3, 30));
        $this->addLeftSystem(new Structure(3, 30));
        $this->addRightSystem(new Structure(3, 30));
        $this->addPrimarySystem(new Structure(4, 30));
		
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
