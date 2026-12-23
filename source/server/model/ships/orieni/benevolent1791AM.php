<?php declare(strict_types=1);
class Benevolent1791AM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Orieni Imperium";
        $this->phpclass = "Benevolent1791AM";
        $this->imagePath = "img/ships/benevolent.png";
        $this->shipClass = "Benevolent Heavy Scout (early)";
        $this->variantOf = "Benevolent Heavy Scout";
	    $this->isd = 1791;
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>6, "Hunter-Killers"=>6);
        $this->canvasSize = 200;
		
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->limited = 33;
	    
		
		        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(12); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 12); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
  //      $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_KK';               
  //      $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//By the Book Orieni should have access to missie types: KK, B, A, H, L, C, but L and C not available until 2005 so disabled on these older ships.

		
		
        $this->addPrimarySystem(1, new Reactor(5, 24, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 25, 0, 0));
        $this->addPrimarySystem(3, new ElintScanner(5, 25, 8, 8));
        $this->addPrimarySystem(4, new Engine(5, 25, 0, 9, 4));
        $this->addPrimarySystem(5, new Hangar(4, 15, 12));
        $this->addPrimarySystem(6, new JumpEngine(5, 30, 6, 25));
		$this->addPrimarySystem(7, new AmmoMissileRackSO(5, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        $this->addFrontSystem(8, new LaserLance(2, 6, 4, 240, 60));
        $this->addFrontSystem(9, new LaserLance(2, 6, 4, 300, 120));
        $this->addFrontSystem(10, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(11, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(12, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(13, new Thruster(3, 12, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(3, 12, 0, 3, 1));
	    
        $this->addAftSystem(15, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(16, new OrieniGatlingRG(1, 4, 1, 60, 300));
        $this->addAftSystem(17, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(2, 15, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(2, 15, 0, 3, 2));
        
        
        $this->addLeftSystem(20, new OrieniGatlingRG(1, 4, 1, 180, 360));
        $this->addLeftSystem(21, new OrieniGatlingRG(1, 4, 1, 180, 360));
		$this->addLeftSystem(22, new Thruster(4, 20, 0, 6, 3));
	    
        $this->addRightSystem(23, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(24, new OrieniGatlingRG(1, 4, 1, 0, 180));
        $this->addRightSystem(25, new Thruster(4, 20, 0, 6, 4));
	    
		//structures
        $this->addFrontSystem(26, new Structure(4, 48));
        $this->addAftSystem(27, new Structure(4, 44));
        $this->addLeftSystem(28, new Structure(4, 45));
        $this->addRightSystem(29, new Structure(4, 45));
        $this->addPrimarySystem(31, new Structure(5, 56));
	    
	    
	$this->hitChart = array(
                0=> array(
                        7 => "Structure",
						9 => "Jump Engine",
                        12 => "ELINT Scanner",
                        14 => "Engine",
						16 => "Hangar",
						17 => "Class-SO Missile Rack",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
						8 => "Laser Lance",
						12 => "Gatling Railgun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
						6 => "Thruster",
                        9 => "Gatling Railgun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        5 => "Thruster",
						9 => "Gatling Railgun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
						9 => "Gatling Railgun",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
        
    }
}
?>
