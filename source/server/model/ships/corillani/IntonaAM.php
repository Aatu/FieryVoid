<?php declare(strict_types=1);
class IntonaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Corillani Theocracy";
        $this->phpclass = "IntonaAM";
        $this->imagePath = "img/ships/CorillaniIntona.png";
        $this->shipClass = "Intona Strike Cruiser";
        $this->shipSizeClass = 3;
	    $this->isd = 2239;
		$this->notes = 'Orillani Space Forces (OSF)';	    
		
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;

        
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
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
		
        $this->addPrimarySystem(1, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 4, 7));
        $this->addPrimarySystem(4, new Engine(4, 15, 0, 12, 3));
        $this->addPrimarySystem(5, new JumpEngine(4, 15, 4, 36));
        $this->addPrimarySystem(6, new Hangar(2, 2, 1));
        
      
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $
        $this->addFrontSystem(10, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(11, new TwinArray(2, 6, 2, 270, 90));                
        $this->addFrontSystem(12, new PlasmaProjector(4, 8, 5, 300, 60));
        $this->addFrontSystem(13, new PlasmaProjector(4, 8, 5, 300, 60));

        $this->addAftSystem(14, new TwinArray(2, 6, 2, 90, 270));
        $this->addAftSystem(15, new Thruster(3, 5, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(3, 5, 0, 2, 2));       
		
		$this->addLeftSystem(19, new PlasmaProjector(3, 8, 5, 240, 0));
        $this->addLeftSystem(20, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(21, new Thruster(4, 10, 0, 3, 3));
        $this->addLeftSystem(22, new Thruster(3, 5, 0, 2, 3));
		
 		$this->addRightSystem(23, new PlasmaProjector(3, 8, 5, 0, 120));
        $this->addRightSystem(24, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(25, new Thruster(4, 10, 0, 3, 4));
        $this->addRightSystem(26, new Thruster(3, 5, 0, 2, 4));
        
		
        $this->addFrontSystem(27, new Structure(4, 36));
        $this->addAftSystem(28, new Structure(4, 30));
        $this->addLeftSystem(29, new Structure(4, 44));
        $this->addRightSystem(30, new Structure(4, 44));
        $this->addPrimarySystem(32, new Structure(4, 36));
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Jump Engine",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Plasma Projector",
				10 => "Class-S Missile Rack",
				11 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				9 => "Thruster",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				9 => "Thruster",
				11 => "Plasma Projector",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				9 => "Thruster",
				11 => "Plasma Projector",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
