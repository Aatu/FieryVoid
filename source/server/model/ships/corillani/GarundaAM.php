<?php declare(strict_types=1);
class GarundaAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 525;
        $this->faction = "Corillani Theocracy";
        $this->phpclass = "GarundaAM";
        $this->imagePath = "img/ships/CorillaniGarunda.png";
        $this->shipClass = "Garunda Destroyer";
	    $this->isd = 2227;
		$this->notes = "Corillani People's Navy (CPN)";
		$this->canvasSize= 200;
        $this->fighters = array("normal"=>6);			    
  		$this->unofficial = 'S'; //design released after AoG demise       
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
         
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

        $this->addPrimarySystem(1, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 8, 3, 5));
        $this->addPrimarySystem(4, new Engine(4, 18, 0, 12, 3));
        $this->addPrimarySystem(5, new Hangar(2, 7));
        $this->addPrimarySystem(6, new Thruster(4, 8, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(3, 5, 0, 2, 3));        
        $this->addPrimarySystem(8, new Thruster(3, 5, 0, 2, 4)); 
        $this->addPrimarySystem(9, new Thruster(4, 8, 0, 3, 4));
        $this->addPrimarySystem(10, new AmmoMissileRackS(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(11, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(14, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(15, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(16, new TwinArray(2, 6, 2, 240, 60));
        $this->addFrontSystem(17, new TwinArray(2, 6, 2, 300, 120));

        $this->addAftSystem(18, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(19, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(3, 10, 0, 4, 2));        
        $this->addAftSystem(21, new TwinArray(2, 6, 2, 120, 300));
        $this->addAftSystem(22, new TwinArray(2, 6, 2, 60, 240));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 37));
        $this->addAftSystem(24, new Structure( 4, 39));
        $this->addPrimarySystem(26, new Structure( 4, 40));
		
			
		
		$this->hitChart = array(
			0=> array(
				6 => "Structure",
				10 => "Thruster",
				12 => "Class-S Missile Rack",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				9 => "Particle Cannon",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>
