<?php declare(strict_types=1);
class VorlonDreadnought extends VorlonCapitalShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 5000;
		$this->faction = "Vorlon Empire";
        $this->phpclass = "VorlonDreadnought";
        $this->shipClass = "Dreadnought";
        //$this->variantOf = "Battle Destroyer";		
		$this->limited = 33;
		
        $this->imagePath = "img/ships/VorlonDreadnought.png";
        $this->canvasSize = 300;
	    $this->isd = 'Ancient';
        $this->shipSizeClass = 3; 
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
				
				
				
        $this->gravitic = true;
		$this->advancedArmor = true;   
        
        $this->forwardDefense = 18;
        $this->sideDefense = 21;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 2;
        $this->pivotcost = 5;
		$this->iniativebonus = 2 *5;
		
		$this->fighters = array("heavy"=>12);
        
		/*Vorlons use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'VorlonShip');
		
         
        $this->addPrimarySystem(0, new MagGravReactorTechnical(99, 99, 0, 0));
		$this->addPrimarySystem(1, new PowerCapacitor( 8, 64, 0, 22, false));//armor, structure, power req, output, has petals 
        $this->addPrimarySystem(2, new CnC(8, 16, 0, 0));
		$scanner = new Scanner(7, 24, 0, 14);//Vorlon Scanners do not need power - base systems are included in zero hull running costs
		$scanner->markAdvanced();
		$this->addPrimarySystem(3, $scanner);			
		$this->addPrimarySystem(4, new Hangar(6, 14, 12));
		$this->addPrimarySystem(5, new Engine(7, 36, 0, 24, 6));
        $this->addPrimarySystem(6, new SelfRepair(7, 20, 12)); //armor, structure, output
		$AAC = $this->createAdaptiveArmorController(6, 3, 3); //$AAtotal, $AApertype, $AApreallocated
		$this->addPrimarySystem(7,  $AAC );
		
		
        $this->addFrontSystem(8, new VorlonDischargeGun(6, 0, 0, 270, 90));
        $this->addFrontSystem(9, new EMShield(4, 6, 0, 5, 240, 60));
        $this->addFrontSystem(10, new EMShield(4, 6, 0, 5, 270, 90));
        $this->addFrontSystem(11, new EMShield(4, 6, 0, 5, 300, 120));
        $this->addFrontSystem(12, new GraviticThruster(6, 20, 0, 8, 1));
        $this->addFrontSystem(13, new GraviticThruster(6, 20, 0, 8, 1));


        $this->addAftSystem(14, new VorlonDischargeGun(6, 0, 0, 90, 270));
        $this->addAftSystem(15, new EMShield(4, 6, 0, 5, 120, 300));
        $this->addAftSystem(16, new EMShield(4, 6, 0, 5, 90, 270));
        $this->addAftSystem(17, new EMShield(4, 6, 0, 5, 60, 240));
		$this->addAftSystem(18, (new JumpEngine(6, 25, 5, 6, 12))->markCapacitorFed());//HYPERSPACE_IMPROVEMENTS_PLAN.md Stage H3 (user, 2026-09-17): the real Vorlon power requirement, and markCapacitorFed() is what makes it an UPKEEP - the drive pays it again out of the Power Capacitor for every turn it holds its jump point open, and in exchange is exempt from the all-systems-dark Maintain rule and from the four-turn cap (JumpEngine::$vortexUpkeep). 5th argument = jump point projection range: Vorlon Empire hulls reach 12 hexes, not the standard 4 (JUMP_POINTS_PLAN.md section 2.1)
        $this->addAftSystem(19, new GraviticThruster(6, 20, 0, 6, 2));
        $this->addAftSystem(20, new GraviticThruster(6, 20, 0, 6, 2));
        $this->addAftSystem(21, new GraviticThruster(6, 20, 0, 6, 2));
        $this->addAftSystem(22, new GraviticThruster(6, 20, 0, 6, 2));
		
		
        $lc1 = new VorlonLightningCannon(6, 0, 0, 240, 60, 'L');
        $lc1->overkillArcStructures = array(1, 32);
        $lc1->setStructureHome(array(1, 32));
        $this->addLeftFrontSystem(23, $lc1);
        $lc2 = new VorlonLightningCannon(6, 0, 0, 240, 60, 'L');
        $lc2->overkillArcStructures = array(1, 32);
        $lc2->setStructureHome(array(1, 32));
        $this->addLeftFrontSystem(24, $lc2);
        $lc3 = new VorlonLightningCannon(6, 0, 0, 240, 60, 'L');
        $lc3->overkillArcStructures = array(1, 32);
        $lc3->setStructureHome(array(1, 32));
        $this->addLeftFrontSystem(25, $lc3);
        $lc4 = new VorlonLightningCannon(6, 0, 0, 240, 60, 'L');
        $lc4->overkillArcStructures = array(1, 32);
        $lc4->setStructureHome(array(1, 32));
        $this->addLeftFrontSystem(26, $lc4);
        $this->addLeftSystem(27, new GraviticThruster(6, 35, 0, 9, 3));
		
        $lc5 = new VorlonLightningCannon(6, 0, 0, 300, 120, 'R');
        $lc5->overkillArcStructures = array(1, 42);
        $lc5->setStructureHome(array(1, 42));
        $this->addRightFrontSystem(28, $lc5);
        $lc6 = new VorlonLightningCannon(6, 0, 0, 300, 120, 'R');
        $lc6->overkillArcStructures = array(1, 42);
        $lc6->setStructureHome(array(1, 42));
        $this->addRightFrontSystem(29, $lc6);
        $lc7 = new VorlonLightningCannon(6, 0, 0, 300, 120, 'R');
        $lc7->overkillArcStructures = array(1, 42);
        $lc7->setStructureHome(array(1, 42));
        $this->addRightFrontSystem(30, $lc7);
        $lc8 = new VorlonLightningCannon(6, 0, 0, 300, 120, 'R');
        $lc8->overkillArcStructures = array(1, 42);
        $lc8->setStructureHome(array(1, 42));
        $this->addRightFrontSystem(31, $lc8);
        $this->addRightSystem(32, new GraviticThruster(6, 35, 0, 9, 4));
		
		
		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(33, new Structure( 6, 96));
        $this->addAftSystem(34, new Structure( 6, 106));
        $this->addLeftSystem(35, new Structure( 6, 108));
        $this->addRightSystem(36, new Structure( 6, 108));
        $this->addPrimarySystem(38, new Structure( 8, 96 ));
		
		
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				10 => "Structure",
				12 => "Self Repair",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Power Capacitor",
				20 => "C&C",
			),
			1=> array( //Fwd
				3 => "Thruster",
				9 => "TAG:Lightning Cannon", 
				10 => "Discharge Gun",
				13 => "EM Shield",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				6 => "Thruster",
				8 => "Jump Engine",
				9 => "Discharge Gun",
				12 => "EM Shield",
				18 => "Structure",
				20 => "Primary",
			),
			32=> array( //actual Port
				4 => "Thruster",
				10 => "31:Lightning Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			42=> array( //actual Stbd
				4 => "Thruster",
				10 => "41:Lightning Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
