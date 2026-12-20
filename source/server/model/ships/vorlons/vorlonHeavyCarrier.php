<?php declare(strict_types=1);
class VorlonHeavyCarrier extends VorlonCapitalShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 3300;
		$this->faction = "Vorlon Empire";
        $this->phpclass = "VorlonHeavyCarrier";
        $this->shipClass = "Heavy Carrier";
        //$this->variantOf = "Heavy Cruiser"; //officially this is NOT a variant, presumably to stack Limited restriction on it	
		$this->limited = 33;//while Cruiser itself is not so restricted; this is not a mistake
        //$this->occurence = "common";
        $this->imagePath = "img/ships/VorlonHeavyCruiser.png";
        $this->canvasSize = 250;
	    $this->isd = 'Ancient';
        $this->shipSizeClass = 3; 
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
				
        $this->gravitic = true;
		$this->advancedArmor = true;   
        
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 1;
        $this->pivotcost = 3;
		$this->iniativebonus = 2 *5;
		
		$this->fighters = array("heavy"=>24);
        
		/*Vorlons use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'VorlonShip');
		
         
        $this->addPrimarySystem(new MagGravReactorTechnical(99, 99, 0, 0));
		$this->addPrimarySystem(new PowerCapacitor( 7, 32, 0, 12, false));//armor, structure, power req, output, has petals 
        $this->addPrimarySystem(new CnC(7, 16, 0, 0));
		$scanner = new Scanner(7, 20, 0, 14);//Vorlon Scanners do not need power - base systems are included in zero hull running costs
		$scanner->markAdvanced();
		$this->addPrimarySystem($scanner);			
		$this->addPrimarySystem(new Hangar(5, 26, 12));
		$this->addPrimarySystem(new Engine(6, 23, 0, 15, 4));
        $this->addPrimarySystem(new SelfRepair(6, 12, 8)); //armor, structure, output
		$AAC = $this->createAdaptiveArmorController(6, 3, 3); //$AAtotal, $AApertype, $AApreallocated
		$this->addPrimarySystem( $AAC );
		
		
        $this->addFrontSystem(new VorlonDischargeGun(5, 0, 0, 240, 120));
        $this->addFrontSystem(new EMShield(4, 6, 0, 4, 240, 60));
        $this->addFrontSystem(new EMShield(4, 6, 0, 4, 300, 120));
        $this->addFrontSystem(new GraviticThruster(5, 15, 0, 5, 1));
        $this->addFrontSystem(new GraviticThruster(5, 15, 0, 5, 1));


        $this->addAftSystem(new EMShield(4, 6, 0, 4, 120, 300));
        $this->addAftSystem(new EMShield(4, 6, 0, 4, 60, 240));
		$this->addAftSystem((new JumpEngine(5, 20, 6, 8, 12))->markCapacitorFed());//HYPERSPACE_IMPROVEMENTS_PLAN.md Stage H3 (user, 2026-09-17): the real Vorlon power requirement, and markCapacitorFed() is what makes it an UPKEEP - the drive pays it again out of the Power Capacitor for every turn it holds its jump point open, and in exchange is exempt from the all-systems-dark Maintain rule and from the four-turn cap (JumpEngine::$vortexUpkeep). 5th argument = jump point projection range: Vorlon Empire hulls reach 12 hexes, not the standard 4 (JUMP_POINTS_PLAN.md section 2.1)
        $this->addAftSystem(new GraviticThruster(5, 15, 0, 4, 2));
		$this->addAftSystem(new GraviticThruster(5, 15, 0, 4, 2));
		$this->addAftSystem(new GraviticThruster(5, 15, 0, 4, 2));
		$this->addAftSystem(new GraviticThruster(5, 15, 0, 4, 2));
		
		
        $this->addLeftFrontSystem(new VorlonLightningCannon(5, 0, 0, 240, 60, 'L'));
        $this->addLeftFrontSystem(new VorlonLightningCannon(5, 0, 0, 240, 60, 'L'));
        $this->addLeftSystem(new GraviticThruster(5, 25, 0, 7, 3));
		
        $this->addRightFrontSystem(new VorlonLightningCannon(5, 0, 0, 300, 120, 'R'));
        $this->addRightFrontSystem(new VorlonLightningCannon(5, 0, 0, 300, 120, 'R'));
        $this->addRightSystem(new GraviticThruster(5, 25, 0, 7, 4));
		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 6, 72));
        $this->addAftSystem(new Structure( 6, 66));
        $this->addLeftSystem(new Structure( 6, 90));
        $this->addRightSystem(new Structure( 6, 90));
        $this->addPrimarySystem(new Structure( 7, 72 ));
		
		
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				9 => "Structure",
				11 => "Self Repair",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Power Capacitor",
				20 => "C&C",
			),
			1=> array( //Fwd
				4 => "Thruster",
				8 => "TAG:Lightning Cannon", 
				10 => "Discharge Gun",
				12 => "EM Shield",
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
				6 => "Thruster",
				10 => "TAG:Lightning Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			42=> array( //Fwd
				6 => "Thruster",
				10 => "TAG:Lightning Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
