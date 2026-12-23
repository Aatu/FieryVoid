<?php declare(strict_types=1);
class HephaestusAM extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1000;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Earth Alliance (defenses)";
		$this->phpclass = "HephaestusAM";
		$this->shipClass = "Hephaestus Small Base (Zeta)";
		$this->imagePath = "img/ships/orion.png";
		$this->canvasSize = 140; 
		$this->fighters = array("heavy"=>24); 
		$this->isd = 2190;

		$this->unofficial = true;

		$this->shipSizeClass = 3; 
		$this->Enormous = false;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 18;
		$this->sideDefense = 18;


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(80); //pass magazine capacity - 20 per launcher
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

		$this->addPrimarySystem(1, new Reactor(5, 9, 0, 0));
		$this->addPrimarySystem(2, new CnC(5, 15, 0, 0));
		$this->addPrimarySystem(3, new Scanner(5, 14, 3, 5));
		$this->addPrimarySystem(4, new Scanner(5, 14, 3, 5));
		$this->addPrimarySystem(5, new CargoBay(5, 36));
		
		$this->addFrontSystem(6, new Hangar(4, 7));
		$this->addFrontSystem(7, new CargoBay(4, 18));
		$this->addFrontSystem(8, new SubReactorUniversal(4, 12, 0, 0));
		$this->addFrontSystem(9, new ParticleCannon(4, 8, 7, 270, 90));
        $this->addFrontSystem(10, new AmmoMissileRackS(4, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(11, new StdParticleBeam(4, 4, 1, 270, 90));
		$this->addFrontSystem(12, new StdParticleBeam(4, 4, 1, 270, 90));
        $this->addFrontSystem(13, new InterceptorMkI(4, 4, 1, 270, 90));        
        $this->addFrontSystem(14, new InterceptorMkI(4, 4, 1, 270, 90));        

		$this->addAftSystem(15, new Hangar(4, 7));
		$this->addAftSystem(16, new CargoBay(4, 18));
		$this->addAftSystem(17, new SubReactorUniversal(4, 12, 0, 0));
		$this->addAftSystem(18, new ParticleCannon(4, 8, 7, 90, 270));
        $this->addAftSystem(19, new AmmoMissileRackS(4, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(20, new StdParticleBeam(4, 4, 1, 90, 270));
		$this->addAftSystem(21, new StdParticleBeam(4, 4, 1, 90, 270));
        $this->addAftSystem(22, new InterceptorMkI(4, 4, 1, 90, 270));        
        $this->addAftSystem(23, new InterceptorMkI(4, 4, 1, 90, 270));        
			
		$this->addLeftSystem(24, new Hangar(4, 7));
		$this->addLeftSystem(25, new CargoBay(4, 18));
		$this->addLeftSystem(26, new SubReactorUniversal(4, 12, 0, 0));
		$this->addLeftSystem(27, new ParticleCannon(4, 8, 7, 180, 360));
        $this->addLeftSystem(28, new AmmoMissileRackS(4, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(29, new StdParticleBeam(4, 4, 1, 180, 360));
		$this->addLeftSystem(30, new StdParticleBeam(4, 4, 1, 180, 360));
        $this->addLeftSystem(31, new InterceptorMkI(4, 4, 1, 180, 360));        
        $this->addLeftSystem(32, new InterceptorMkI(4, 4, 1, 180, 360));        

		$this->addRightSystem(33, new Hangar(4, 7));
		$this->addRightSystem(34, new CargoBay(4, 18));
		$this->addRightSystem(35, new SubReactorUniversal(4, 12, 0, 0));
		$this->addRightSystem(36, new ParticleCannon(4, 8, 7, 0, 180));
        $this->addRightSystem(37, new AmmoMissileRackS(4, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(38, new StdParticleBeam(4, 4, 1, 0, 180));
		$this->addRightSystem(39, new StdParticleBeam(4, 4, 1, 0, 180));
        $this->addRightSystem(40, new InterceptorMkI(4, 4, 1, 0, 180));        
        $this->addRightSystem(41, new InterceptorMkI(4, 4, 1, 0, 180));        

		$this->addFrontSystem(42, new Structure( 4, 80));
		$this->addAftSystem(43, new Structure( 4, 80));
		$this->addLeftSystem(44, new Structure( 4, 80));
		$this->addRightSystem(45, new Structure( 4, 80));
		$this->addPrimarySystem(47, new Structure( 5, 80));
		
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				14 => "Cargo Bay",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				1 => "Standard Particle Beam",
				2 => "Interceptor I",
				3 => "Class-S Missile Rack",
				4 => "Particle Cannon",
				8 => "Cargo Bay",
				9 => "Hangar",
				10 => "Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				1 => "Standard Particle Beam",
				2 => "Interceptor I",
				3 => "Class-S Missile Rack",
				4 => "Particle Cannon",
				8 => "Cargo Bay",
				9 => "Hangar",
				10 => "Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				1 => "Standard Particle Beam",
				2 => "Interceptor I",
				3 => "Class-S Missile Rack",
				4 => "Particle Cannon",
				8 => "Cargo Bay",
				9 => "Hangar",
				10 => "Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				1 => "Standard Particle Beam",
				2 => "Interceptor I",
				3 => "Class-S Missile Rack",
				4 => "Particle Cannon",
				8 => "Cargo Bay",
				9 => "Hangar",
				10 => "Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			),
		);

    	}
   	}
?>