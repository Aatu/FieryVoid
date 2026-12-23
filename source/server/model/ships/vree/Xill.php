<?php declare(strict_types=1);
class Xill extends VreeCapital{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 700;
		$this->faction = "Vree Conglomerate";
		$this->phpclass = "Xill";
		$this->shipClass = "Xill Battle Saucer";
		$this->isd = 2258;
		  

		$this->shipSizeClass = 3;
		$this->iniativebonus = 0;
		
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 4;
        $this->rollcost = 5;
        $this->pivotcost = 0;	
        $this->gravitic = true;        	

		$this->forwardDefense = 15;
		$this->sideDefense = 15;

		$this->imagePath = "img/ships/VreeXill.png";
		$this->canvasSize = 200;

		$this->addPrimarySystem(0, new Reactor(6, 18, 0, 0));
		$this->addPrimarySystem(1, new Hangar(6, 1, 1));
		$this->addPrimarySystem(2, new CnC(6, 12, 0, 0));
		$this->addPrimarySystem(3, new Scanner(6, 14, 9, 10));
        $this->addPrimarySystem(4, new Engine(6, 16, 0, 9, 2));
		$this->addPrimarySystem(5, new JumpEngine(6, 10, 5, 24));         			
		//setArcRestriction: every primary-mounted Vree weapon can JAM. Whenever it is damaged it rolls
		//a separate d20 (17+) and locks to the forward 330..30. See Weapon::testArcRestriction.
		$shredder = new AntimatterShredder(4, 0, 0, 0, 360);
		$shredder->setArcRestriction(330, 30);
		$this->addPrimarySystem(6, $shredder);
		$shredder = new AntimatterShredder(4, 0, 0, 0, 360);
		$shredder->setArcRestriction(330, 30);
		$this->addPrimarySystem(7, $shredder);
		

        //$this->addFrontSystem(new GraviticThruster(5, 16, 0, 9, 1)); 
		$thrust = new GraviticThruster(5, 16, 0, 9, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
        $this->addFrontSystem(8, $thrust);          
        $this->addFrontSystem(9, new AntiprotonGun(3, 0, 0, 300, 60));

        //$this->addAftSystem(new GraviticThruster(5, 16, 0, 9, 2)); 
		$thrust = new GraviticThruster(5, 16, 0, 9, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
        $this->addAftSystem(10, $thrust);            		
        $this->addAftSystem(11, new AntiprotonGun(3, 0, 0, 120, 240));
        
		$this->addLeftFrontSystem(12, new AntiprotonGun(3, 0, 0, 240, 360));

		//$this->addLeftAftSystem(new GraviticThruster(5, 16, 0, 9, 3));
		$thrust = new GraviticThruster(5, 16, 0, 9, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$thrust->overkillArcStructures = array(31, 32); //overkill spills to whichever Port quarter (Fwd/Aft) is in arc
        $this->addLeftSystem(13, $thrust);
        
		$this->addLeftAftSystem(14, new AntiprotonGun(3, 0, 0, 180, 300));
		
		$this->addRightFrontSystem(15, new AntiprotonGun(3, 0, 0, 0, 120));
			
		//$this->addRightAftSystem(new GraviticThruster(5, 16, 0, 9, 4));
		$thrust = new GraviticThruster(5, 16, 0, 9, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$thrust->overkillArcStructures = array(41, 42); //overkill spills to whichever Stbd quarter (Fwd/Aft) is in arc
        $this->addRightSystem(16, $thrust);
		$this->addRightAftSystem(17, new AntiprotonGun(3, 0, 0, 60, 180));
	
		
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		/*remade for Tags!
        $this->addFrontSystem(new Structure( 5, 30, true));
        $this->addAftSystem(new Structure( 5, 30, true));
        $this->addLeftFrontSystem(new Structure( 5, 30, true));
        $this->addLeftAftSystem(new Structure( 5, 30, true));
        $this->addRightFrontSystem(new Structure( 5, 30, true));
        $this->addRightAftSystem(new Structure( 5, 30, true));  
*/
		$structArmor = 5;
		$structHP = 30;
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 300;
		$struct->endArc = 60;
        $this->addFrontSystem(18, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 120;
		$struct->endArc = 240;
        $this->addAftSystem(19, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 240;
		$struct->endArc = 0;
        $this->addLeftFrontSystem(20, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 180;
		$struct->endArc = 300;
        $this->addLeftAftSystem(21, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 0;
		$struct->endArc = 120;
        $this->addRightFrontSystem(22, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 60;
		$struct->endArc = 180;
        $this->addRightAftSystem(23, $struct);  
		
        $this->addPrimarySystem(25, new Structure( 6, 44));
	    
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
	
	
	
		/*remade for Tags!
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
                    4 => "Thruster", 
                    6 => "Antiproton Gun",
                    8 => "0:Antimatter Shredder",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "Thruster", 
                    6 => "Antiproton Gun",
                    8 => "0:Antimatter Shredder",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "32:Thruster", 
                    6 => "Antiproton Gun",
                    8 => "0:Antimatter Shredder",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "Thruster", 
                    6 => "Antiproton Gun",
                    8 => "0:Antimatter Shredder",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "42:Thruster", 
                    6 => "Antiproton Gun",
                    8 => "0:Antimatter Shredder",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "Thruster", 
                    6 => "Antiproton Gun",
                    8 => "0:Antimatter Shredder",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
			*/
			
       		
		}
	}
		
?>		
