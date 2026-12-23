<?php declare(strict_types=1);
class OrestesAlphaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
        $this->faction = "Earth Alliance (Early)";
		$this->phpclass = "OrestesAlphaAM";
		$this->imagePath = "img/ships/orestes.png";
		$this->shipClass = "Orestes System Monitor (Alpha)";
//	        $this->variantOf = "Orestes System Monitor (Epsilon)";
//			$this->occurence = "common";
 		$this->unofficial = 'S'; //HRT design released after AoG demise
        $this->shipSizeClass = 3;
        $this->limited = 10;

		$this->fighters = array("normal"=>6);
	    
	    $this->isd = 2130;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 4;
		$this->rollcost = 3;
		$this->pivotcost = 4;

		$this->iniativebonus = -10;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(32); //pass magazine capacity - 12 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 32); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L

		$this->addPrimarySystem(1, new Reactor(4, 16, 0, 0));
		$this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
		$this->addPrimarySystem(3, new Scanner(4, 14, 2, 4));
		$this->addPrimarySystem(4, new Engine(4, 11, 0, 4, 4));
		$this->addPrimarySystem(5, new Hangar(4, 8));
		$this->addPrimarySystem(6, new LtBlastCannon(3, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new LtBlastCannon(3, 4, 1, 0, 360));

		$this->addFrontSystem(8, new Thruster(3, 15, 0, 4, 1));
		$this->addFrontSystem(9, new AmmoMissileRackO(3, 0, 0, 240, 60, $ammoMagazine, false));
		$this->addFrontSystem(10, new LightLaser(3, 4, 3, 300, 60));
		$this->addFrontSystem(11, new LightPlasma(2, 4, 2, 270, 90));
		$this->addFrontSystem(12, new LightLaser(3, 4, 3, 300, 60));
		$this->addFrontSystem(13, new AmmoMissileRackO(2, 0, 0, 300, 120, $ammoMagazine, false));

		$this->addAftSystem(14, new Thruster(4, 16, 0, 4, 2));
		$this->addAftSystem(15, new AmmoMissileRackO(2, 0, 0, 120, 300, $ammoMagazine, false));
		$this->addAftSystem(16, new LightPlasma(2, 4, 2, 90, 270));
		$this->addAftSystem(17, new AmmoMissileRackO(2, 0, 0, 60, 240, $ammoMagazine, false));

		$this->addLeftSystem(18, new Thruster(3, 15, 0, 3, 3));
		$this->addLeftSystem(19, new MedBlastCannon(3, 5, 2, 180, 360));
		$this->addLeftSystem(20, new MedBlastCannon(3, 5, 2, 180, 360));

		$this->addRightSystem(21, new Thruster(3, 15, 0, 3, 4));
		$this->addRightSystem(22, new MedBlastCannon(3, 5, 2, 0, 180));
		$this->addRightSystem(23, new MedBlastCannon(3, 5, 2, 0, 180));
        
        $this->addFrontSystem(24, new Structure( 4, 42));
        $this->addAftSystem(25, new Structure( 3, 40));
        $this->addLeftSystem(26, new Structure( 3, 60));
        $this->addRightSystem(27, new Structure( 3, 60));
        $this->addPrimarySystem(29, new Structure( 4, 60));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "Light Blast Cannon",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Light Laser",
                        9 => "Class-O Missile Rack",
                        11 => "Light Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Class-O Missile Rack",
                        10 => "Light Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Medium Blast Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Medium Blast Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
