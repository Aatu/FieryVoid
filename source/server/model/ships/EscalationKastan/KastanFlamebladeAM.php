<?php declare(strict_types=1);
class KastanFlamebladeAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "Escalation Wars Kastan Monarchy";
        $this->phpclass = "KastanFlamebladeAM";
        $this->imagePath = "img/ships/EscalationWars/KastanIronblade.png";
        $this->shipClass = "Flameblade Assault Cruiser";
			$this->variantOf = "Ironblade Heavy Cruiser";
			$this->occurence = "uncommon";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;

        $this->fighters = array("assault shuttles"=>12, "Breaching Pods"=> 2);

		$this->isd = 1908;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 10;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(12); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 12); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-L
        
        $this->addPrimarySystem(1, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 15, 3, 6));
        $this->addPrimarySystem(4, new Engine(4, 18, 0, 10, 3));
		$this->addPrimarySystem(5, new AmmoMissileRackSO(4, 0, 0, 0, 360, $ammoMagazine, false));
		$this->addPrimarySystem(6, new Hangar(4, 16, 12));
		$this->addPrimarySystem(7, new JumpEngine(4, 15, 4, 24));
		
        $this->addFrontSystem(8, new Thruster(3, 13, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 13, 0, 4, 1));
		$this->addFrontSystem(10, new EWDualLaserBolt(2, 6, 4, 240, 60));
		$this->addFrontSystem(11, new HeavyPlasma(4, 8, 5, 300, 60));
		$this->addFrontSystem(12, new EWDualLaserBolt(2, 6, 4, 300, 120));

        $this->addAftSystem(13, new Thruster(3, 15, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(3, 15, 0, 5, 2));
        $this->addAftSystem(15, new EWDualLaserBolt(2, 6, 4, 90, 270));
        $this->addAftSystem(16, new MediumPlasma(2, 5, 3, 90, 270));
        $this->addAftSystem(17, new EWDualLaserBolt(2, 6, 4, 90, 270));

        $this->addLeftSystem(18, new HeavyPlasma(3, 8, 5, 240, 360));
        $this->addLeftSystem(19, new MediumPlasma(2, 5, 3, 180, 360));
        $this->addLeftSystem(20, new MediumPlasma(2, 5, 3, 180, 360));
        $this->addLeftSystem(21, new Thruster(3, 15, 0, 5, 3));
		
        $this->addRightSystem(22, new HeavyPlasma(3, 8, 5, 0, 120));
        $this->addRightSystem(23, new MediumPlasma(2, 5, 3, 0, 180));
        $this->addRightSystem(24, new MediumPlasma(2, 5, 3, 0, 180));
        $this->addRightSystem(25, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(4, 48));
        $this->addAftSystem(27, new Structure(3, 48));
        $this->addLeftSystem(28, new Structure(3, 44));
        $this->addRightSystem(29, new Structure(3, 44));
        $this->addPrimarySystem(31, new Structure(4, 50));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					11 => "Jump Engine",
                    12 => "Class-SO Missile Rack",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Heavy Plasma Cannon",
					9 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Medium Plasma Cannon",
					10 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Heavy Plasma Cannon",
					10 => "Medium Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Heavy Plasma Cannon",
					10 => "Medium Plasma Cannon",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
