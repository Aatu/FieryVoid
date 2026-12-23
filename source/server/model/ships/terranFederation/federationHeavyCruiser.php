<?php declare(strict_types=1);
class federationHeavyCruiser extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
         
	$this->pointCost = 775;
	$this->faction = "Terran Federation";
        $this->phpclass = "federationHeavyCruiser";
        $this->imagePath = "img/ships/federationHeavyCruiser.png";
        $this->shipClass = "Heavy Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; 
		$this->unofficial = true;

        $this->fighters = array("normal"=>6);

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(20); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 20); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I	    
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z                   				
        
        $this->addPrimarySystem(1, new Reactor(6, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 18, 0, 0));
        $this->addPrimarySystem(3, new Scanner(6, 16, 6, 8));
        $this->addPrimarySystem(4, new Engine(4, 20, 0, 12, 3));
		$this->addPrimarySystem(5, new Hangar(4, 8, 6));
        $this->addPrimarySystem(6, new JumpEngine(5, 15, 4, 30));
        $this->addPrimarySystem(7, new AmmoMissileRackS(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		
        $this->addFrontSystem(8, new Thruster(4, 12, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(4, 12, 0, 4, 1));
		$this->addFrontSystem(10, new HeavyLaser(4, 8, 6, 300, 60));
		$this->addFrontSystem(11, new HeavyLaser(4, 8, 6, 300, 60));
		$this->addFrontSystem(12, new PlasmaBolt(3, 5, 2, 270, 90));
		$this->addFrontSystem(13, new PlasmaBolt(3, 5, 2, 270, 90));

        $this->addAftSystem(14, new Thruster(4, 35, 0, 12, 2));
		$this->addAftSystem(15, new PlasmaBolt(3, 5, 2, 90, 270));
		$this->addAftSystem(16, new PlasmaBolt(3, 5, 2, 90, 270));

		$this->addLeftSystem(17, new HeavyLaser(4, 8, 6, 240, 360));
		$this->addLeftSystem(18, new PlasmaBolt(3, 5, 2, 180, 360));
		$this->addLeftSystem(19, new PlasmaBolt(3, 5, 2, 180, 360));
        $this->addLeftSystem(20, new Thruster(4, 15, 0, 5, 3));

		$this->addRightSystem(21, new HeavyLaser(4, 8, 6, 0, 120));
		$this->addRightSystem(22, new PlasmaBolt(3, 5, 2, 0, 180));
		$this->addRightSystem(23, new PlasmaBolt(3, 5, 2, 0, 180));
        $this->addRightSystem(24, new Thruster(4, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(5, 65));
        $this->addAftSystem(26, new Structure(5, 60));
        $this->addLeftSystem(27, new Structure(5, 70));
        $this->addRightSystem(28, new Structure(5, 70));
        $this->addPrimarySystem(30, new Structure(6, 55));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "Jump Engine",
					13 => "Scanner",
					15 => "Engine",
					16 => "Class-S Missile Rack",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Heavy Laser",
					9 => "Plasma Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					9 => "Plasma Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Heavy Laser",
					9 => "Plasma Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Heavy Laser",
					9 => "Plasma Bolt",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
