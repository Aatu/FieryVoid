<?php declare(strict_types=1);
class triadWraith extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 4300;
		$this->faction = "The Triad";
        $this->phpclass = "triadWraith";
        $this->shipClass = "Neutrality: Wraith";
        $this->imagePath = "img/ships/triadWraith.png";
        $this->canvasSize = 200;
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 3; 
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

        $this->gravitic = true;
		$this->advancedArmor = true;  
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 4;
		$this->iniativebonus = 2 *5;

		$this->notes .= 'Triad Capital Ship'; 

		$this->fighters = array("Triad Fighter"=>12);

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(10); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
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
//		$this->enhancementOptionsEnabled[] = 'AMMO_HM';//add enhancement options for other missiles - Class-HM

		/*Triad use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TriadShip');

		$this->addPrimarySystem(1, new Reactor(8, 30, 0, 0));//armor, structure, power req, output
        $cnc = new CnC(8, 16, 0, 0);
			$cnc->addTriad(); //Triad Command Node
			$this->addPrimarySystem(2, $cnc);
//		$scanner = new Scanner(8, 24, 0, 15);
//			$scanner->markAdvanced();
//			$this->addPrimarySystem($scanner);			
        $scanner = new ElintScanner(8, 24, 0, 14);
			$scanner->markAdvanced();
			$scanner->markJealous(); //Jealous ELINT
			$this->addPrimarySystem(3, $scanner);	        
		$this->addPrimarySystem(4, new Engine(8, 30, 0, 18, 3));
        $this->addPrimarySystem(5, new CoopStructureSelfRepair(8, 18, 18)); //armor, structure, output
		
        $this->addFrontSystem(6, new GraviticThruster(7, 13, 0, 5, 1));		
        $this->addFrontSystem(7, new GraviticThruster(7, 13, 0, 5, 1));		
        $this->addFrontSystem(8, new GraviticThruster(7, 13, 0, 5, 1));		
        $this->addFrontSystem(9, new NeutronBurst(6, 12, 4, 300, 60));	
        $this->addFrontSystem(10, new FuserArray(3, 24, 4, 300, 60));	
        $this->addFrontSystem(11, new NeutronBurst(6, 12, 4, 300, 60));	

		$this->addAftSystem(12, new GraviticThruster(7, 20, 0, 6, 2));
		$this->addAftSystem(13, new GraviticThruster(7, 20, 0, 6, 2));
		$this->addAftSystem(14, new GraviticThruster(7, 20, 0, 6, 2));
		$this->addAftSystem(15, (new JumpEngine(8, 25, 6, 8))->markAncient());        
        $this->addAftSystem(16, new SelfRepair(8, 15, 6)); //armor, structure, output

        $this->addLeftSystem(17, new GraviticThruster(8, 25, 0, 8, 3)); 		
        $this->addLeftSystem(18, new AsteroidSalvo(8, 30, 10, 270, 90));	
        $this->addLeftSystem(19, new NeutronBurst(6, 12, 4, 240, 360));	
        $this->addLeftSystem(20, new AmmoMissileRackTriad(3, 6, 0, 240, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addRightSystem(21, new GraviticThruster(8, 25, 0, 8, 4)); 				
        $this->addRightSystem(22, new AsteroidSalvo(8, 30, 10, 270, 90));	
        $this->addRightSystem(23, new NeutronBurst(6, 12, 4, 0, 120));	
        $this->addRightSystem(24, new AmmoMissileRackTriad(3, 6, 0, 240, 120, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 7, 45));
        $this->addAftSystem(26, new Structure( 8, 90));
        $this->addLeftSystem(27, new Structure( 7, 80));
        $this->addRightSystem(28, new Structure( 7, 80));
        $this->addPrimarySystem(30, new Structure( 8, 60 ));
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				12 => "Structure",
				13 => "Cooperative Structure Self Repair",
				15 => "ELINT Scanner",                
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				6 => "Thruster",
				9 => "Fuser Array", 
				11 => "Neutron Burst",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				8 => "Self Repair",
				10 => "Jump Engine",
				18 => "Structure",  				
				20 => "Primary",
			),
			3=> array( //Port
				4 => "Thruster",
				6 => "Triad Missile Rack", 
				9 => "Asteroid Salvo",
				10 => "Neutron Burst",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array( //Stbd
				4 => "Thruster",
				6 => "Triad Missile Rack", 
				9 => "Asteroid Salvo",
				10 => "Neutron Burst",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
