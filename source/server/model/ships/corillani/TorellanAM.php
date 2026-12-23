<?php declare(strict_types=1);
class TorellanAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 775;
		$this->faction = "Corillani Theocracy";
        $this->phpclass = "TorellanAM";
        $this->imagePath = "img/ships/CorillaniMollanta.png";
        $this->shipClass = "Torellan Technology Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);
	    $this->isd = 2230;
		$this->notes = "Corillani People's Navy (CPN)";
			$this->occurence = "rare";
			$this->variantOf = "Mollanta Heavy Cruiser";	    
		$this->unofficial = true;
		
        $this->forwardDefense = 13;
        $this->sideDefense = 18;
        
        $this->turncost = 1.66;
        $this->turndelaycost = 1.66;
        $this->accelcost = 6;
        $this->rollcost = 2;
        $this->pivotcost = 4;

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
        
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 16, 4, 8));
        $this->addPrimarySystem(4, new Engine(4, 20, 0, 16, 4));
        $this->addPrimarySystem(5, new JumpEngine(4, 15, 4, 36));
        $this->addPrimarySystem(6, new Hangar(2, 2));
            
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));      
        $this->addFrontSystem(9, new ParticleCannon(3, 8, 7, 300, 60)); 
        $this->addFrontSystem(10, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(11, new PlasmaProjector(3, 8, 5, 300, 60));
		
        $this->addAftSystem(12, new AmmoMissileRackS(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(13, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(14, new ParticleCannon(3, 8, 7, 120, 240));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(4, 10, 0, 4, 2));       
        
 		$this->addLeftSystem(19, new PlasmaProjector(3, 8, 5, 300, 60));
        $this->addLeftSystem(20, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(21, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(22, new TwinArray(2, 6, 2, 180, 360));        
        $this->addLeftSystem(23, new Thruster(4, 10, 0, 3, 3));
        $this->addLeftSystem(24, new Thruster(4, 10, 0, 3, 3));
        $this->addLeftSystem(25, new Hangar(2, 6));
		
 		$this->addRightSystem(26, new PlasmaProjector(3, 8, 5, 300, 60));
        $this->addRightSystem(27, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(28, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(29, new TwinArray(2, 6, 2, 0, 180));        
        $this->addRightSystem(30, new Thruster(4, 10, 0, 3, 4));
        $this->addRightSystem(31, new Thruster(4, 10, 0, 3, 4));
        $this->addRightSystem(32, new Hangar(2, 6));        
		
        $this->addFrontSystem(33, new Structure(4, 48));
        $this->addAftSystem(34, new Structure(4, 40));
        $this->addLeftSystem(35, new Structure(4, 60));
        $this->addRightSystem(36, new Structure(4, 60));
        $this->addPrimarySystem(38, new Structure(4, 60));
		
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
				8 => "Particle Cannon",
				10 => "Plasma Projector",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				9 => "Class-S Missile Rack",
				10 => "Particle Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				7 => "Thruster",
				9 => "Plasma Projector",
				12 => "Twin Array",
				13 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				7 => "Thruster",
				9 => "Plasma Projector",
				12 => "Twin Array",
				13 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
