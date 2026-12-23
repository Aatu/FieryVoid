<?php declare(strict_types=1);
class VorlonLightCruiser extends VorlonCapitalShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 2500;
		$this->faction = "Vorlon Empire";
        $this->phpclass = "VorlonLightCruiser";
        $this->shipClass = "Light Cruiser";
        //$this->variantOf = "Battle Destroyer";
        $this->imagePath = "img/ships/VorlonLightCruiser.png";
        $this->canvasSize = 200;
	    $this->isd = 'Ancient';
        $this->shipSizeClass = 3; 
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
				
        $this->gravitic = true;
		$this->advancedArmor = true;   
        
        $this->forwardDefense = 15;
        $this->sideDefense = 18;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 2 *5;
		
		//$this->fighters = array("heavy"=>6);
        
		/*Vorlons use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'VorlonShip');
		
         
        $this->addPrimarySystem(0, new MagGravReactorTechnical(99, 99, 0, 0));
		$this->addPrimarySystem(1, new PowerCapacitor( 6, 24, 0, 10, false));//armor, structure, power req, output, has petals 
        $this->addPrimarySystem(2, new CnC(6, 16, 0, 0));
		$scanner = new Scanner(6, 18, 0, 13);//Vorlon Scanners do not need power - base systems are included in zero hull running costs
		$scanner->markAdvanced();
		$this->addPrimarySystem(3, $scanner);			
		$this->addPrimarySystem(4, new Hangar(5, 2, 1));
		$this->addPrimarySystem(5, new Engine(6, 21, 0, 12, 4));
        $this->addPrimarySystem(6, new SelfRepair(6, 9, 6)); //armor, structure, output
		$AAC = $this->createAdaptiveArmorController(5, 3, 3); //$AAtotal, $AApertype, $AApreallocated
		$this->addPrimarySystem(7,  $AAC );
		
		
        $this->addFrontSystem(8, new GraviticThruster(5, 25, 0, 8, 1));


        $this->addAftSystem(9, new EMShield(4, 6, 0, 4, 120, 300));
        $this->addAftSystem(10, new EMShield(4, 6, 0, 4, 60, 240));
		$this->addAftSystem(11, (new JumpEngine(5, 16, 5, 10, 12))->markCapacitorFed());//HYPERSPACE_IMPROVEMENTS_PLAN.md Stage H3 (user, 2026-09-17): the real Vorlon power requirement, and markCapacitorFed() is what makes it an UPKEEP - the drive pays it again out of the Power Capacitor for every turn it holds its jump point open, and in exchange is exempt from the all-systems-dark Maintain rule and from the four-turn cap (JumpEngine::$vortexUpkeep). 5th argument = jump point projection range: Vorlon Empire hulls reach 12 hexes, not the standard 4 (JUMP_POINTS_PLAN.md section 2.1)
		$this->addAftSystem(12, new GraviticThruster(5, 13, 0, 3, 2));
		$this->addAftSystem(13, new GraviticThruster(5, 13, 0, 3, 2));
		$this->addAftSystem(14, new GraviticThruster(5, 13, 0, 3, 2));
		$this->addAftSystem(15, new GraviticThruster(5, 13, 0, 3, 2));
		
		
        $lc1 = new VorlonLightningCannon(5, 0, 0, 240, 60, 'L');
        $lc1->overkillArcStructures = array(1, 32);
        $lc1->setStructureHome(array(1, 32));
        $this->addLeftFrontSystem(16, $lc1);
        $lc2 = new VorlonLightningCannon(5, 0, 0, 240, 60, 'L');
        $lc2->overkillArcStructures = array(1, 32);
        $lc2->setStructureHome(array(1, 32));
        $this->addLeftFrontSystem(17, $lc2);
        $this->addLeftSystem(18, new EMShield(4, 6, 0, 4, 240, 60));
        $this->addLeftSystem(19, new GraviticThruster(5, 21, 0, 6, 3));
		
        $lc3 = new VorlonLightningCannon(5, 0, 0, 300, 120, 'R');
        $lc3->overkillArcStructures = array(1, 42);
        $lc3->setStructureHome(array(1, 42));
        $this->addRightFrontSystem(20, $lc3);
        $lc4 = new VorlonLightningCannon(5, 0, 0, 300, 120, 'R');
        $lc4->overkillArcStructures = array(1, 42);
        $lc4->setStructureHome(array(1, 42));
        $this->addRightFrontSystem(21, $lc4);
        $this->addRightSystem(22, new EMShield(4, 6, 0, 4, 300, 120));
        $this->addRightSystem(23, new GraviticThruster(5, 21, 0, 6, 4));
		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 6, 48));
        $this->addAftSystem(25, new Structure( 6, 54));
        $this->addLeftSystem(26, new Structure( 6, 70));
        $this->addRightSystem(27, new Structure( 6, 70));
        $this->addPrimarySystem(29, new Structure( 6, 60 ));
		
		
	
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
				4 => "Thruster",
				10 => "TAG:Lightning Cannon", 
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
			32=> array( //Fwd
				5 => "Thruster",
				7 => "EM Shield",
				11 => "31:Lightning Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			42=> array( //Fwd
				5 => "Thruster",
				7 => "EM Shield",
				11 => "41:Lightning Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
