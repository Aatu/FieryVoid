<?php declare(strict_types=1);
class ScorotaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Descari Committees";
        $this->phpclass = "ScorotaAM";
        $this->imagePath = "img/ships/DescariScorota.png";
        $this->shipClass = "Scorota Battleship";
        $this->shipSizeClass = 3;
	    $this->notes = '<br>Unreliable Ship:';
   	    $this->notes .= '<br> - Vulnerable to Criticals';
 	    $this->notes .= '<br> - Sluggish';
	    $this->isd = 2250;
        $this->limited = 33;
	    
	    
		
        $this->forwardDefense = 17;
        $this->sideDefense = 18;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        
        $this->iniativebonus = -7;
		$this->critRollMod += 1;
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';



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
        
        $this->addPrimarySystem(1, new Reactor(5, 27, 0, 0));
        $this->addPrimarySystem(2, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 18, 4, 6));
        $this->addPrimarySystem(4, new Engine(5, 23, 0, 18, 3));
		$this->addPrimarySystem(5, new Hangar(4, 2, 1));
        
        $this->addFrontSystem(6, new MediumLaser(3, 6, 5, 240, 360));
        $this->addFrontSystem(7, new MediumLaser(3, 6, 5, 300, 60));
        $this->addFrontSystem(8, new AmmoMissileRackS(3, 0, 0, 180, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(9, new AmmoMissileRackS(3, 0, 0, 300, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base    
        $this->addFrontSystem(10, new MediumLaser(3, 6, 5, 300, 60));
        $this->addFrontSystem(11, new MediumLaser(3, 6, 5, 0, 120));              
        $this->addFrontSystem(12, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(13, new Thruster(4, 15, 0, 4, 1));        
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 270, 90));
			
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 120, 240));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 120, 240)); 
        $this->addAftSystem(17, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(18, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(19, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(20, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(21, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(22, new Thruster(4, 9, 0, 3, 2));
		
		$this->addLeftSystem(23, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addLeftSystem(24, new LightParticleBeamShip(2, 2, 1, 180, 0));	
		$this->addLeftSystem(25, new HeavyPlasmaBolter(4, 0, 0, 300, 0));
		$this->addLeftSystem(26, new HeavyPlasmaBolter(4, 0, 0, 300, 0));
        $this->addLeftSystem(27, new Thruster(4, 20, 0, 6, 3));
              			  
		$this->addRightSystem(28, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addRightSystem(29, new LightParticleBeamShip(2, 2, 1, 0, 180));	
		$this->addRightSystem(30, new HeavyPlasmaBolter(4, 0, 0, 0, 60));
		$this->addRightSystem(31, new HeavyPlasmaBolter(4, 0, 0, 0, 60));
		$this->addRightSystem(32, new Thruster(4, 20, 0, 6, 4));
        
		
		//structures
        $this->addFrontSystem(33, new Structure(4, 52));
        $this->addAftSystem(34, new Structure(4, 75));
        $this->addLeftSystem(35, new Structure(4, 75));
        $this->addRightSystem(36, new Structure(4, 75));
        $this->addPrimarySystem(38, new Structure(5, 68));
		
		
		$this->hitChart = array(
			0=> array(
				11 => "Structure",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				8 => "Medium Laser",
				10 => "Class-S Missile Rack",
				11 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				9 => "Thruster",
				11 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				8 => "Heavy Plasma Bolter",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				8 => "Heavy Plasma Bolter",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);        
    }	
}



?>
