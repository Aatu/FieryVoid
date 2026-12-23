<?php declare(strict_types=1);
class VorlonHeavyDestroyer extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1500;
		$this->faction = "Vorlon Empire";
        $this->phpclass = "VorlonHeavyDestroyer";
        $this->shipClass = "Heavy Destroyer";
        $this->variantOf = "Battle Destroyer";
        $this->occurence = "common";		
		
        $this->imagePath = "img/ships/VorlonBattleDestroyer.png";
        $this->canvasSize = 190;
	    $this->isd = 'Ancient';
        $this->shipSizeClass = 2; 
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
				
        $this->gravitic = true;
		$this->advancedArmor = true;   
        
        $this->forwardDefense = 14;
        $this->sideDefense = 18;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 8 *5;
		
		//$this->fighters = array("heavy"=>12);
        
		/*Vorlons use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'VorlonShip');
		
         
        $this->addPrimarySystem(0, new MagGravReactorTechnical(99, 99, 0, 0));
		$this->addPrimarySystem(1, new PowerCapacitor( 6, 26, 0, 13, true));//armor, structure, power req, output, has petals 
        $this->addPrimarySystem(2, new CnC(6, 16, 0, 0));
		$scanner = new Scanner(6, 16, 0, 12);//Vorlon Scanners do not need power - base systems are included in zero hull running costs
		$scanner->markAdvanced();
		$this->addPrimarySystem(3, $scanner);			
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
		$this->addPrimarySystem(5, new Engine(6, 17, 0, 12, 3));
        $this->addPrimarySystem(6, new SelfRepair(5, 6, 4)); //armor, structure, output
		$AAC = $this->createAdaptiveArmorController(5, 2, 2); //$AAtotal, $AApertype, $AApreallocated
		$this->addPrimarySystem(7,  $AAC );
        $this->addPrimarySystem(8, new GraviticThruster(5, 20, 0, 6, 3));
        $this->addPrimarySystem(9, new GraviticThruster(5, 20, 0, 6, 4));
		
		
        $this->addFrontSystem(10, new VorlonDischargeCannon(4, 0, 0, 240, 120));
        $this->addFrontSystem(11, new VorlonLightningCannon(5, 0, 0, 240, 60, 'L'));
        $this->addFrontSystem(12, new VorlonLightningCannon(5, 0, 0, 300, 120, 'R'));
        $this->addFrontSystem(13, new EMShield(4, 6, 0, 4, 240, 60));
        $this->addFrontSystem(14, new EMShield(4, 6, 0, 4, 300, 120));
        $this->addFrontSystem(15, new GraviticThruster(5, 11, 0, 5, 1));
        $this->addFrontSystem(16, new GraviticThruster(5, 11, 0, 5, 1));

        $this->addAftSystem(17, new EMShield(4, 6, 0, 4, 120, 300));
        $this->addAftSystem(18, new EMShield(4, 6, 0, 4, 60, 240));
		$this->addAftSystem(19, (new JumpEngine(5, 16, 5, 12, 12))->markCapacitorFed());//HYPERSPACE_IMPROVEMENTS_PLAN.md Stage H3 (user, 2026-09-17): the real Vorlon power requirement, and markCapacitorFed() is what makes it an UPKEEP - the drive pays it again out of the Power Capacitor for every turn it holds its jump point open, and in exchange is exempt from the all-systems-dark Maintain rule and from the four-turn cap (JumpEngine::$vortexUpkeep). 5th argument = jump point projection range: Vorlon Empire hulls reach 12 hexes, not the standard 4 (JUMP_POINTS_PLAN.md section 2.1)
        $this->addAftSystem(20, new GraviticThruster(5, 11, 0, 3, 2));
        $this->addAftSystem(21, new GraviticThruster(5, 11, 0, 3, 2));
        $this->addAftSystem(22, new GraviticThruster(5, 11, 0, 3, 2));
        $this->addAftSystem(23, new GraviticThruster(5, 11, 0, 3, 2));
		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 5, 90));
        $this->addAftSystem(25, new Structure( 5, 66));
        $this->addPrimarySystem(27, new Structure( 6, 70 ));
		
		
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				8 => "Structure",
				11 => "Thruster",
				12 => "Self Repair",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Power Capacitor",
				20 => "C&C",
			),
			1=> array( //Fwd
				5 => "Thruster",
				7 => "Lightning Cannon",
				8 => "Discharge Cannon",
				10 => "EM Shield",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				8 => "Jump Engine",
				10 => "EM Shield",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
