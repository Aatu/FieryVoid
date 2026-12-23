<?php declare(strict_types=1);
class TalokiOriginalAM extends StarBaseSixSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 3000;
		$this->faction = "Kor-Lyan Kingdoms";
		$this->phpclass = "TalokiOriginalAM";
		$this->shipClass = "Taloki Starbase (2194)";
			$this->occurence = "common";
			$this->variantOf = 'Taloki Starbase (2240)';
		$this->fighters = array("normal"=>24); 

        $this->isd = 2194;
		$this->shipSizeClass = 3; //Enormous is not implemented
        $this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->nonRotating = true; //some bases do not rotate - this attribute is used in combination with $base or $smallBase

		$this->forwardDefense = 21;
		$this->sideDefense = 24;

		$this->imagePath = "img/ships/korlyan_taloki.png";
		$this->canvasSize = 300; //Enormous Starbase

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(560); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 560); //add full load of basic missiles
        
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I
		$this->enhancementOptionsEnabled[] = 'AMMO_J';//add enhancement options for other missiles - Class-J			    
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z   				    	    	    	    
	    //$this->enhancementOptionsEnabled[] = 'AMMO_S';//add enhancement options for other missiles - Class-S
		//Stealth missile removed from Early Kor-Lyan ships, as it's not available until 2252

		$this->locations = array(41, 42, 2, 32, 31, 1);

		$this->addPrimarySystem(1, new Reactor(4, 25, 0, 0));
//		$this->addPrimarySystem(new CnC(4, 32, 0, 0)); 

		$cnc = new CnC(4, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(2, $cnc);
		$cnc = new SecondaryCnC(4, 16, 0, 0);//all-around by default
        $this->addPrimarySystem(3, $cnc);
        
		$this->addPrimarySystem(4, new Scanner(4, 16, 4, 6));
		$this->addPrimarySystem(5, new Scanner(4, 16, 4, 6));
		$this->addPrimarySystem(6, new CargoBay(4, 75));
		$this->addPrimarySystem(7, new CargoBay(4, 75));
		$this->addPrimarySystem(8, new ReloadRack(4, 9));
		$this->addPrimarySystem(9, new ReloadRack(4, 9));
		$this->addPrimarySystem(10, new ReloadRack(4, 9));
        $this->addPrimarySystem(11, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(12, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(13, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(14, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

		//$this->addFrontSystem(new Hangar(4, 14));
		//$this->addFrontSystem(new SubReactorUniversal(4, 20, 0, 0));
		$this->addFrontSystem(15, new ParticleCannon(4, 8, 7, 270, 90));
		$this->addFrontSystem(16, new ParticleCannon(4, 8, 7, 270, 90));

			$hangar = new Hangar(4, 14);
			$hangar->startArc = 300;
			$hangar->endArc = 60;
			$this->addFrontSystem(17, $hangar);		
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 300;
			$subReactor->endArc = 60;
			$this->addFrontSystem(18, $subReactor);	
		
		//$this->addAftSystem(new Hangar(4, 14));
		//$this->addAftSystem(new SubReactorUniversal(4, 20, 0, 0));
		$this->addAftSystem(19, new ParticleCannon(4, 8, 7, 90, 270));
		$this->addAftSystem(20, new ParticleCannon(4, 8, 7, 90, 270));

			$hangar = new Hangar(4, 14);
			$hangar->startArc = 120;
			$hangar->endArc = 240;
			$this->addAftSystem(21, $hangar);		
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = 120;
			$subReactor->endArc = 240;
			$this->addAftSystem(22, $subReactor);	
		
		//$this->addLeftFrontSystem(new SubReactorUniversal(4, 18, 0, 0));
        $this->addLeftFrontSystem(23, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftFrontSystem(24, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftFrontSystem(25, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftFrontSystem(26, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftFrontSystem(27, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftFrontSystem(28, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftFrontSystem(29, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftFrontSystem(30, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftFrontSystem(31, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftFrontSystem(32, new AmmoMissileRackS(4, 0, 0, 240, 60, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
	
			$subReactor = new SubReactorUniversal(4, 18, 0, 0);
			$subReactor->startArc = 240;
			$subReactor->endArc = 360;
			$this->addLeftFrontSystem(33, $subReactor);	

		//$this->addLeftAftSystem(new SubReactorUniversal(4, 18, 0, 0));
        $this->addLeftAftSystem(34, new StdParticleBeam(4, 4, 1, 120, 300));
        $this->addLeftAftSystem(35, new StdParticleBeam(4, 4, 1, 120, 300));
        $this->addLeftAftSystem(36, new StdParticleBeam(4, 4, 1, 120, 300));
        $this->addLeftAftSystem(37, new StdParticleBeam(4, 4, 1, 120, 300));
        $this->addLeftAftSystem(38, new StdParticleBeam(4, 4, 1, 120, 300));
        $this->addLeftAftSystem(39, new StdParticleBeam(4, 4, 1, 120, 300));
        $this->addLeftAftSystem(40, new AmmoMissileRackS(4, 0, 0, 120, 300, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftAftSystem(41, new AmmoMissileRackS(4, 0, 0, 120, 300, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftAftSystem(42, new AmmoMissileRackS(4, 0, 0, 120, 300, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftAftSystem(43, new AmmoMissileRackS(4, 0, 0, 120, 300, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

			$subReactor = new SubReactorUniversal(4, 18, 0, 0);
			$subReactor->startArc = 180;
			$subReactor->endArc = 300;
			$this->addLeftAftSystem(44, $subReactor);	

		//$this->addRightFrontSystem(new SubReactorUniversal(4, 18, 0, 0));
        $this->addRightFrontSystem(45, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightFrontSystem(46, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightFrontSystem(47, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightFrontSystem(48, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightFrontSystem(49, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightFrontSystem(50, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightFrontSystem(51, new AmmoMissileRackS(4, 0, 0, 300, 120, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightFrontSystem(52, new AmmoMissileRackS(4, 0, 0, 300, 120, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightFrontSystem(53, new AmmoMissileRackS(4, 0, 0, 300, 120, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightFrontSystem(54, new AmmoMissileRackS(4, 0, 0, 300, 120, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

			$subReactor = new SubReactorUniversal(4, 18, 0, 0);
			$subReactor->startArc = 0;
			$subReactor->endArc = 120;
			$this->addRightFrontSystem(55, $subReactor);

		//$this->addRightAftSystem(new SubReactorUniversal(4, 18, 0, 0));
        $this->addRightAftSystem(56, new StdParticleBeam(4, 4, 1, 60, 240));
        $this->addRightAftSystem(57, new StdParticleBeam(4, 4, 1, 60, 240));
        $this->addRightAftSystem(58, new StdParticleBeam(4, 4, 1, 60, 240));
        $this->addRightAftSystem(59, new StdParticleBeam(4, 4, 1, 60, 240));
        $this->addRightAftSystem(60, new StdParticleBeam(4, 4, 1, 60, 240));
        $this->addRightAftSystem(61, new StdParticleBeam(4, 4, 1, 60, 240));
        $this->addRightAftSystem(62, new AmmoMissileRackS(4, 0, 0, 60, 240, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightAftSystem(63, new AmmoMissileRackS(4, 0, 0, 60, 240, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightAftSystem(64, new AmmoMissileRackS(4, 0, 0, 60, 240, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightAftSystem(65, new AmmoMissileRackS(4, 0, 0, 60, 240, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

			$subReactor = new SubReactorUniversal(4, 18, 0, 0);
			$subReactor->startArc = 60;
			$subReactor->endArc = 180;
			$this->addRightAftSystem(66, $subReactor);

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		/*replaced by TAGed versions!	
        $this->addFrontSystem(new Structure( 4, 150));
        $this->addAftSystem(new Structure( 4, 136));
        $this->addLeftFrontSystem(new Structure( 4, 180));
        $this->addLeftAftSystem(new Structure( 4, 180));
        $this->addRightFrontSystem(new Structure( 4, 180));
        $this->addRightAftSystem(new Structure( 4, 180));        
		$this->addPrimarySystem(new Structure( 4, 182));
		*/
		$this->addPrimarySystem(68, new Structure( 4, 182));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(69, Structure::createAsOuter(4, 150, 300, 60));
		$this->addAftSystem(70, Structure::createAsOuter(4, 136, 120, 240));
		$this->addLeftFrontSystem(71, Structure::createAsOuter(4, 180, 240, 360));
		$this->addLeftAftSystem(72, Structure::createAsOuter(4, 180, 180, 300));
		$this->addRightFrontSystem(73, Structure::createAsOuter(4, 180, 0, 120));
		$this->addRightAftSystem(74, Structure::createAsOuter(4, 180, 60, 180));

	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
					11 => "Reload Rack",
					12 => "Class-S Missile Rack",
                    14 => "Scanner",
					18 => "Cargo Bay",
                    19 => "Reactor",
                    20 => "TAG:C&C",
           		 ),
            1=> array(
					5 => "TAG:Particle Cannon",
					7 => "TAG:Hangar",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
					5 => "TAG:Particle Cannon",
					7 => "TAG:Hangar",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    3 => "TAG:Standard Particle Beam",
                    7 => "TAG:Class-S Missile Rack",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    3 => "TAG:Standard Particle Beam",
                    7 => "TAG:Class-S Missile Rack",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    3 => "TAG:Standard Particle Beam",
                    7 => "TAG:Class-S Missile Rack",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    3 => "TAG:Standard Particle Beam",
                    7 => "TAG:Class-S Missile Rack",
					8 => "TAG:Sub Reactor",
                    18 => "Structure",
                    20 => "Primary",
            	),
           	);

    }
}
