<?php declare(strict_types=1);
class RulnatoAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 485;
        $this->faction = "Descari Committees";
        $this->phpclass = "RulnatoAM";
        $this->imagePath = "img/ships/DescariRulnata.png";
        $this->shipClass = "Rulnato Jump Scout";
	    $this->isd = 2245;
        $this->limited = 33;
        
		$this->unofficial = true;        	    
        $this->variantOf = "Rulnata Scout";
		$this->occurence = "rare";        
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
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
		
        $this->addPrimarySystem(1, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(3, new ElintScanner(5, 18, 9, 4));
        $this->addPrimarySystem(4, new Engine(5, 16, 0, 8, 3));
        $this->addPrimarySystem(5, new Hangar(5, 2, 1));
		$this->addPrimarySystem(6, new JumpEngine(4, 16, 5, 32));        
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(8, new Thruster(3, 13, 0, 4, 4));
        $this->addPrimarySystem(9, new AmmoMissileRackS(3, 0, 0, 180, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $
        $this->addPrimarySystem(10, new AmmoMissileRackS(3, 0, 0, 300, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(13, new ElintScanner(4, 8, 4, 2));
        $this->addFrontSystem(14, new ElintScanner(4, 8, 4, 2));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 300, 60));
        $this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 300, 60));        
		
        $this->addAftSystem(17, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180)); 
        $this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));       
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 5, 36));
        $this->addAftSystem(24, new Structure( 4, 36));
        $this->addPrimarySystem(26, new Structure( 5, 48));
		
			
		
		$this->hitChart = array(
			0=> array(
				6 => "Structure",
				9 => "Thruster",
				10 => "Jump Engine",
				12 => "Class-S Missile Rack",
				14 => "ELINT Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				8 => "ELINT Scanner",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>