<?php declare(strict_types=1);
class VorlonStrikeCruiser extends VorlonCapitalShip{
    //NOTE: Still in development
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 2950;
		$this->faction = "Vorlon Empire";
        $this->phpclass = "VorlonStrikeCruiser";
        $this->shipClass = "Strike Cruiser";
//				$this->variantOf = "UNDER CONSTRUCTION";
		$this->variantOf = "NONE"; //Retired 2026-09-19 for VorlonStrikeCruiserNew (single-system Lightning Guns); kept loadable for games already in progress
        $this->imagePath = "img/ships/VorlonStrikeCruiser.png";
        $this->canvasSize = 250;
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 3; 
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
				
        $this->gravitic = true;
		$this->advancedArmor = true;   
        
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 1;
        $this->pivotcost = 3;
		$this->iniativebonus = 2*5;
		
		/*Vorlons use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'VorlonShip');
         
        $this->addPrimarySystem(new MagGravReactorTechnical(99, 99, 0, 0));
		$this->addPrimarySystem(new PowerCapacitor( 7, 40, 0, 10, true));//armor, structure, power req, output, has petals 
        $this->addPrimarySystem(new CnC(7, 16, 0, 0));
		$scanner = new Scanner(7, 20, 0, 12);//Vorlon Scanners do not need power - base systems are included in zero hull running costs
		$scanner->markAdvanced();
		$this->addPrimarySystem($scanner);			
		$this->addPrimarySystem(new Engine(6, 20, 0, 14, 4));
        $this->addPrimarySystem(new SelfRepair(6, 16, 10)); //armor, structure, output
		$AAC = $this->createAdaptiveArmorController(5, 2, 2); //$AAtotal, $AApertype, $AApreallocated
		$this->addPrimarySystem( $AAC );
		
        $this->addFrontSystem(new VorlonDischargePulsar(5, 0, 0, 240, 120));
        $this->addFrontSystem(new EMShield(4, 6, 0, 3, 240, 60));
        $this->addFrontSystem(new EMShield(4, 6, 0, 3, 300, 120));
        $this->addFrontSystem(new GraviticThruster(5, 13, 0, 5, 1));
        $this->addFrontSystem(new GraviticThruster(5, 13, 0, 5, 1));

        $this->addAftSystem(new EMShield(4, 6, 0, 3, 120, 300));
        $this->addAftSystem(new EMShield(4, 6, 0, 3, 60, 240));
		$this->addAftSystem((new JumpEngine(5, 20, 6, 12, 12))->markCapacitorFed());//HYPERSPACE_IMPROVEMENTS_PLAN.md Stage H3 (user, 2026-09-17): the real Vorlon power requirement, and markCapacitorFed() is what makes it an UPKEEP - the drive pays it again out of the Power Capacitor for every turn it holds its jump point open, and in exchange is exempt from the all-systems-dark Maintain rule and from the four-turn cap (JumpEngine::$vortexUpkeep). 5th argument = jump point projection range: Vorlon Empire hulls reach 12 hexes, not the standard 4 (JUMP_POINTS_PLAN.md section 2.1)
        $this->addAftSystem(new GraviticThruster(5, 20, 0, 7, 2));
		$this->addAftSystem(new GraviticThruster(5, 20, 0, 7, 2));
		
		$GunA = new VorlonLightningGun(5, 0, 0, 240, 60, 'L', 'A');
		$GunA->overkillArcStructures = array(1, 32);
		$GunA->setStructureHome(array(1, 32));
		$GunA2 = new VorlonLightningGun2(5, 0, 0, 240, 60, 'L', 'A');
		$GunA2->overkillArcStructures = array(1, 32);
		$GunA2->setStructureHome(array(1, 32)); 
		$GunA->addMirror($GunA2);
		$this->addLeftFrontSystem($GunA);
		$this->addLeftFrontSystem($GunA2);
		$GunB = new VorlonLightningGun(5, 0, 0, 240, 60, 'L', 'B');
		$GunB->overkillArcStructures = array(1, 32);
		$GunB->setStructureHome(array(1, 32));
		$GunB2 = new VorlonLightningGun2(5, 0, 0, 240, 60, 'L', 'B'); 
		$GunB2->overkillArcStructures = array(1, 32);
		$GunB2->setStructureHome(array(1, 32));
		$GunB->addMirror($GunB2);
		$this->addLeftFrontSystem($GunB);
		$this->addLeftFrontSystem($GunB2);
//        $this->addLeftFrontSystem(new VorlonLightningGun(5, 0, 0, 240, 60, 'L'));
//        $this->addLeftFrontSystem(new VorlonLightningGun(5, 0, 0, 240, 60, 'L'));
        $this->addLeftSystem(new GraviticThruster(5, 20, 0, 6, 3));
		
		$GunC = new VorlonLightningGun(5, 0, 0, 300, 120, 'R', 'C');
		$GunC->overkillArcStructures = array(1, 42);
		$GunC->setStructureHome(array(1, 42));
		$GunC2 = new VorlonLightningGun2(5, 0, 0, 300, 120, 'R', 'C'); 
		$GunC2->overkillArcStructures = array(1, 42);
		$GunC2->setStructureHome(array(1, 42));
		$GunC->addMirror($GunC2);
		$this->addRightFrontSystem($GunC);
		$this->addRightFrontSystem($GunC2);
		$GunD = new VorlonLightningGun(5, 0, 0, 300, 120, 'R', 'D');
		$GunD->overkillArcStructures = array(1, 42);
		$GunD->setStructureHome(array(1, 42));
		$GunD2 = new VorlonLightningGun2(5, 0, 0, 300, 120, 'R', 'D'); 
		$GunD2->overkillArcStructures = array(1, 42);
		$GunD2->setStructureHome(array(1, 42));
		$GunD->addMirror($GunD2);
		$this->addRightFrontSystem($GunD);
		$this->addRightFrontSystem($GunD2);
//        $this->addRightFrontSystem(new VorlonLightningGun(5, 0, 0, 300, 120, 'R'));
//        $this->addRightFrontSystem(new VorlonLightningGun(5, 0, 0, 300, 120, 'R'));
        $this->addRightSystem(new GraviticThruster(5, 20, 0, 6, 4));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 6, 72));
        $this->addAftSystem(new Structure( 6, 66));
        $this->addLeftSystem(new Structure( 6, 72));
        $this->addRightSystem(new Structure( 6, 72));
        $this->addPrimarySystem(new Structure( 6, 72 ));
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				10 => "Structure",
				12 => "Self Repair",
				14 => "Scanner",
				16 => "Engine",
				19 => "Power Capacitor",
				20 => "C&C",
			),
			1=> array( //Fwd
				4 => "Thruster",
				8 => "TAG:Lightning Gun", 
				10 => "Discharge Pulsar",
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
				10 => "31:Lightning Gun",
				18 => "Structure",
				20 => "Primary",
			),
			42=> array( //Fwd
				6 => "Thruster",
				10 => "41:Lightning Gun",
				18 => "Structure",
				20 => "Primary",
			),
		);
		
    }
}



?>
