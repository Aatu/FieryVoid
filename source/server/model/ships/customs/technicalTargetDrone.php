<?php declare(strict_types=1);
class technicalTargetDrone extends VreeCapital
{
/* WARNING: prone to change!*/

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 5;
		$this->faction = "Custom Ships";
		$this->phpclass = "technicalTargetDrone";
		$this->imagePath = "img/ships/triadDemon.png";
		$this->canvasSize = 200;
		$this->shipClass = "Target Drone - DO NOT USE";
		$this->shipSizeClass = 3;
		$this->forwardDefense = 20;
		$this->sideDefense = 20;
        $this->isd = 0;
		
		$this->fighters = array("light"=>12);
		$this->turncost = 0.5;
		$this->turndelaycost = 0.5;
		$this->accelcost = 1;
		$this->rollcost = 1;
		$this->pivotcost = 1;

    	$this->iniativebonus = 0 * 5;
		
        $this->gravitic = true;  

		$this->notes = "DO NOT USE, prone to change!";

   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement

		$this->VreeHitLocations = false;

//		$this->triadOrder = true;	//Important to ensure immunity from Flare Generator!	

/*
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(10); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem($ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 10); //add full load of basic missiles
        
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
	    $this->enhancementOptionsEnabled[] = 'AMMO_S';//add enhancement options for other missiles - Class-S

*/
		$this->addPrimarySystem(0, new Reactor(6, 18, 0, 0));
		$this->addPrimarySystem(1, new Hangar(6, 1));
		$this->addPrimarySystem(2, new CnC(6, 12, 0, 0));
		$this->addPrimarySystem(3, new Scanner(6, 14, 9, 10));
        $this->addPrimarySystem(4, new Engine(6, 16, 0, 16, 2));
		$this->addPrimarySystem(5, new JumpEngine(6, 10, 5, 24));	

		$this->addPrimarySystem(6, new GraviticThruster(5, 16, 0, 9, 3));	
        $this->addPrimarySystem(7, new GraviticThruster(5, 16, 0, 9, 1)); 
        $this->addPrimarySystem(8, new GraviticThruster(5, 16, 0, 9, 2));  
		$this->addPrimarySystem(9, new GraviticThruster(5, 16, 0, 9, 4));	

//        $this->addPrimarySystem(new FlareGenerator(8, 16, 8, 0, 360));	
//        $this->addPrimarySystem(new FlareShielding(8, 9, 6, 4, 0, 360));

        $this->addPrimarySystem(10, new CoopStructureSelfRepair(8, 24, 24)); //armor, structure, output
        $this->addPrimarySystem(11, new SelfRepair(5, 6, 2)); //armor, structure, output
		
		$testHangar = new Hangar(5, 24, 18);
		$testHangar->directions = array(0, 1, 5); //port + starboard launch bays — player picks per launch
		$this->addPrimarySystem(12, $testHangar);
		
/*
        $this->addFrontSystem(new SniperCannon(5, 10, 12, 300, 60));	
        $this->addFrontSystem(new AncientMatterGun(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientPlasmaGun(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientParticleGun(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientParticleCannon(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientAntimatter(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientIonTorpedo(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientBurstBeam(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientMolecularDisruptor(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientShockCannon(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientParticleCutter(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new AncientPlasmaArc(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new HeavyParticleBeam(5, 10, 5, 300, 60));	
        $this->addFrontSystem(new RailGun(4, 9, 6, 0, 360));
        $this->addFrontSystem(new PlasmaWaveTorpedo(4, 7, 4, 300, 60));
        $this->addFrontSystem(new MolecularSlicerBeamL(5, 0, 0, 300, 60));	
*/
/*
        $this->addFrontSystem(new TrekEarlyDisruptor(3, 6, 4, 270, 90));	
        $this->addFrontSystem(new TrekEarlyDisruptor(3, 6, 4, 270, 90));	
        $this->addFrontSystem(new TrekLightDisruptorArray(3, 6, 3, 270, 90));	
        $this->addFrontSystem(new TrekLightDisruptor(3, 6, 3, 270, 90));	
        $this->addFrontSystem(new TrekMedDisruptor(3, 6, 3, 270, 90));	
        $this->addFrontSystem(new TrekMedDisruptor(3, 6, 3, 270, 90));	
        $this->addFrontSystem(new TrekDisruptorCannon(3, 8, 6, 270, 90));	
        $this->addFrontSystem(new TrekDisruptorCannon(3, 8, 6, 270, 90));	
        $this->addFrontSystem(new TrekKlingonLauncher(3, 10, 5, 270, 90));	
        $this->addFrontSystem(new TrekKlingonLauncher(3, 10, 5, 270, 90));	
*/
//        $this->addFrontSystem(new CombatTransporter(3, 4, 1, 270, 90, 5, false));	
//        $this->addFrontSystem(new CombatTransporter(3, 4, 1, 270, 90, 5, false));	

//        $this->addFrontSystem(new PhotonicPrismBeam(3, 24, 8, 270, 90));	
//        $this->addFrontSystem(new PhotonicPrismBeam(3, 24, 8, 270, 90));	
//        $this->addFrontSystem(new PhotonicPrismBeam(3, 24, 8, 270, 90));	
//        $this->addFrontSystem(new PhotonicPrismBeam(3, 24, 8, 270, 90));	

//        $this->addFrontSystem(new HyperplasmaCutter(0, 16, 9, 270, 360));	
//        $this->addFrontSystem(new HyperplasmaCutter(8, 16, 9, 300, 60));	
//        $this->addFrontSystem(new HyperplasmaCutter(0, 16, 9, 0, 90));	

//        $this->addFrontSystem(new NeutronBurst(0, 12, 4, 270, 90));	
//        $this->addFrontSystem(new NeutronBurst(0, 12, 4, 270, 90));	

        $this->addFrontSystem(13, new SingularityMine(4, 28, 16, 300, 60));	
        $this->addFrontSystem(14, new SingularityMine(4, 28, 16, 300, 60));	
        $this->addFrontSystem(15, new SingularityMine(4, 28, 16, 300, 60));	


//        $this->addFrontSystem(new AsteroidSalvo(8, 30, 10, 270, 90));	
//        $this->addFrontSystem(new AsteroidSalvo(8, 30, 10, 270, 90));	

//        $this->addFrontSystem(new SpatialCutter(7, 22, 8, 270, 90));	
//        $this->addFrontSystem(new SpatialCutter(7, 22, 8, 270, 90));	
//        $this->addFrontSystem(new AmmoMissileRackTriad(7, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
//        $this->addFrontSystem(new AmmoMissileRackTriad(7, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base


/*
        $this->addFrontSystem(new HvyGraviticBolt(3, 8, 3, 270, 90));	
        $this->addFrontSystem(new HvyGraviticBolt(3, 8, 3, 270, 90));	
        $this->addFrontSystem(new HvyGraviticBolt(3, 8, 3, 270, 90));	
        $this->addFrontSystem(new HvyGraviticBolt(3, 8, 3, 270, 90));	

        $this->addFrontSystem(new BoltRailgun(3, 4, 1, 270, 90));	
        $this->addFrontSystem(new EarlyParticleCannon(3, 7, 6, 270, 90));	
        $this->addFrontSystem(new LightParticleGun(3, 2, 1, 270, 90));	
        $this->addFrontSystem(new ChargedParticleGun(3, 4, 1, 270, 90));	
        $this->addFrontSystem(new InterceptorArray(3, 6, 2, 270, 90));	
        $this->addFrontSystem(new FusionGun(3, 5, 1, 270, 90));	
        $this->addFrontSystem(new HeavySlugCannon(3, 4, 1, 270, 90));	
        $this->addFrontSystem(new AttackLaser(3, 2, 1, 270, 90));	
*/

		$structArmor = 0;
		$structHP = 50;
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 300;
		$struct->endArc = 60;
        $this->addFrontSystem(16, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 120;
		$struct->endArc = 240;
        $this->addAftSystem(17, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 240;
		$struct->endArc = 0;
        $this->addLeftFrontSystem(18, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 180;
		$struct->endArc = 300;
        $this->addLeftAftSystem(19, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 0;
		$struct->endArc = 120;
        $this->addRightFrontSystem(20, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 60;
		$struct->endArc = 180;
        $this->addRightAftSystem(21, $struct);  
		
        $this->addPrimarySystem(23, new Structure( 6, 44));
	    
		$this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    10 => "Jump Engine",
                    12 => "Scanner",
                    15 => "Engine",
                    16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
//                    15 => "TAG:Weapon",
                    20 => "Structure",
           		 ),
            2=> array(
                    //15 => "TAG:Weapon",
                    20 => "Structure",
           		 ),
            31=> array(
                    //15 => "TAG:Weapon",
                    20 => "Structure",
           		 ),
            32=> array(
                    //15 => "TAG:Weapon",
                    20 => "Structure",
           		 ),
            41=> array(
                    //15 => "TAG:Weapon",
                    20 => "Structure",
           		 ),
       		42=> array(
                    //15 => "TAG:Weapon",
                    20 => "Structure",
           		 ),
           	);
		}
		
		/*
	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    10 => "Jump Engine",
                    12 => "Scanner",
                    15 => "Engine",
                    16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "TAG:Thruster", 
                    8 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "TAG:Thruster", 
                    8 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "TAG:Thruster", 
                    8 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "TAG:Thruster", 
                    8 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "TAG:Thruster", 
                    8 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "TAG:Thruster", 
                    8 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
		}
*/		
	}
		
?>		
