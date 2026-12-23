<?php declare(strict_types=1);
class Jia extends VreeCapital{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 425;
		$this->faction = "Raiders";
		$this->phpclass = "Jia";
		$this->shipClass = "Jia Recycling Transport";
		$this->isd = 2175;
		$this->locations = array(41, 42, 2, 32, 31, 1);	
        $this->fighters = array("normal"=>12);
		$this->notes = 'Used only by the Vree Salvage Guild';
   	    $this->notes .= '<br>Sluggish';
 	    $this->notes .= '<br>Vulnerable to Criticals';					
        $this->limited = 33;
        
		$this->shipSizeClass = 3;
		$this->iniativebonus = 0;
				
        $this->turncost = 2;
        $this->turndelaycost = 2;
        $this->accelcost = 6;
        $this->rollcost = 999;
        $this->pivotcost = 0;	
        $this->gravitic = true;        	

		$this->forwardDefense = 17;
		$this->sideDefense = 17;
		
        $this->iniativebonus = -7;
        $this->critRollMod += 1;
       	$this->enhancementOptionsDisabled[] = 'SLUGGISH';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
		$this->enhancementOptionsDisabled[] = 'IMPR_ENG';				

		$this->imagePath = "img/ships/RaiderVSGJia.png";
		$this->canvasSize = 200;

		$this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
		$this->addPrimarySystem(1, new Hangar(5, 6));
		$this->addPrimarySystem(2, new Hangar(5, 6));
		$this->addPrimarySystem(3, new Hangar(5, 2));				
		$this->addPrimarySystem(4, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(5, new Scanner(5, 10, 6, 5));
		$engine = new Engine(5, 11, 0, 6, 6);
			$engine->markEngineFlux();
			$this->addPrimarySystem(6, $engine);
		$this->addPrimarySystem(7, new CargoBay(4, 25));
        $this->addPrimarySystem(8, new JumpEngine(4, 10, 5, 36));		
		$this->addPrimarySystem(9, new TractorBeam(4, 4, 0, 0));
		$this->addPrimarySystem(10, new TractorBeam(4, 4, 0, 0));		

        $this->addFrontSystem(11, new AntiprotonDefender(3, 0, 0, 300, 60));
		$thrust = new GraviticThruster(4, 14, 0, 6, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addFrontSystem(12, $thrust);   
		$this->addFrontSystem(13, new CargoBay(3, 15));        
     	
        $this->addAftSystem(14, new AntiprotonDefender(3, 0, 0, 120, 240));
		$thrust = new GraviticThruster(4, 14, 0, 6, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addAftSystem(15, $thrust); 
		$this->addAftSystem(16, new CargoBay(3, 15));        
     
		$this->addLeftFrontSystem(17, new AntiprotonDefender(3, 0, 0, 240, 360));
		$this->addLeftFrontSystem(18, new CargoBay(3, 15));		
				
		$thrust = new GraviticThruster(4, 14, 0, 6, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$this->addLeftAftSystem(19, $thrust);
		$this->addLeftAftSystem(20, new AntiprotonDefender(3, 0, 0, 180, 300));
		$this->addLeftAftSystem(21, new CargoBay(3, 15));		
		
		$this->addRightFrontSystem(22, new AntiprotonDefender(3, 0, 0, 0, 120));
		$this->addRightFrontSystem(23, new CargoBay(3, 15));					
	
		$thrust = new GraviticThruster(4, 14, 0, 6, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$this->addRightAftSystem(24, $thrust);	
		$this->addRightAftSystem(25, new AntiprotonDefender(3, 0, 0, 60, 180));
		$this->addRightAftSystem(26, new CargoBay(3, 15));
       
		/*
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 4, 45, true));
        $this->addAftSystem(new Structure( 4, 45, true));
        $this->addLeftFrontSystem(new Structure( 4, 45, true));
        $this->addLeftAftSystem(new Structure( 4, 45, true));
        $this->addRightFrontSystem(new Structure( 4, 45, true));
        $this->addRightAftSystem(new Structure( 4, 45, true));      
        $this->addPrimarySystem(new Structure( 5, 63));
		*/
		$structArmor = 4;
		$structHP = 45;
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 300;
		$struct->endArc = 60;
        $this->addFrontSystem(27, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 120;
		$struct->endArc = 240;
        $this->addAftSystem(28, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 240;
		$struct->endArc = 0;
        $this->addLeftFrontSystem(29, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 180;
		$struct->endArc = 300;
        $this->addLeftAftSystem(30, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 0;
		$struct->endArc = 120;
        $this->addRightFrontSystem(31, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 60;
		$struct->endArc = 180;
        $this->addRightAftSystem(32, $struct);  
		
        $this->addPrimarySystem(34, new Structure( 5, 63));		

	//d20 hit chart
        $this->hitChart = array(

            0=> array(
                    7 => "Structure",
                    9 => "Cargo Bay",
                    11 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "TAG:Thruster",
                    6 => "Cargo Bay",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "TAG:Thruster",
                    6 => "Cargo Bay",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "TAG:Thruster",
                    6 => "Cargo Bay",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "TAG:Thruster",
                    6 => "Cargo Bay",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "TAG:Thruster",
                    6 => "Cargo Bay",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "TAG:Thruster",
                    6 => "Cargo Bay",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
       		
		}
	}
		
?>		
