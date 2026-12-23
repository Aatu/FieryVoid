<?php declare(strict_types=1);
class RultharAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Descari Committees";
        $this->phpclass = "RultharAM";
        $this->imagePath = "img/ships/DescariRulpa.png";
        $this->shipClass = "Rulthar Missile Destroyer";
	    $this->isd = 2237;
        
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
         
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(80); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles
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
        $this->addPrimarySystem(2, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 15, 3, 6));
        $this->addPrimarySystem(4, new Engine(4, 14, 0, 10, 2));
        $this->addPrimarySystem(5, new Hangar(4, 2, 1));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(4, 15, 0, 4, 4));   
        
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(11, new AmmoMissileRackS(3, 0, 0, 180, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(12, new AmmoMissileRackS(3, 0, 0, 240, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(13, new AmmoMissileRackS(3, 0, 0, 0, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(14, new AmmoMissileRackS(3, 0, 0, 300, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 300, 60));
        $this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 300, 60));
	
		$this->addAftSystem(17, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 120, 300));       
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 60, 240));
        $this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 60, 240));       
        $this->addAftSystem(23, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(24, new Thruster(4, 6, 0, 3, 2));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 50));
        $this->addAftSystem(26, new Structure( 4, 50));
        $this->addPrimarySystem(28, new Structure( 4, 34));
		
			
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				11 => "Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				10 => "Class-S Missile Rack",
				12 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				11 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>
