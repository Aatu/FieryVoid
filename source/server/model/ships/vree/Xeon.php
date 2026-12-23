<?php declare(strict_types=1);
class Xeon extends VreeCapital{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 340;
		$this->faction = "Vree Conglomerate";
		$this->phpclass = "Xeon";
		$this->shipClass = "Xeon Assault Saucer";
		$this->isd = 2225;
		$this->locations = array(41, 42, 2, 32, 31, 1);
        $this->fighters = array("assault shuttles"=>7, "Breaching Pods"=>5);
  		$this->occurence = "uncommon";
    	$this->variantOf = 'Xeel War Carrier';	        				

		$this->shipSizeClass = 3; 
		$this->iniativebonus = 0;
		
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 0;	
        $this->gravitic = true;        	

		$this->forwardDefense = 14;
		$this->sideDefense = 14;

		$this->imagePath = "img/ships/VreeXeel.png";
		$this->canvasSize = 200;

		$this->addPrimarySystem(0, new Reactor(5, 13, 0, 0));
		$this->addPrimarySystem(1, new Hangar(5, 14));
		$this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
		$this->addPrimarySystem(3, new Scanner(5, 10, 7, 7));
        $this->addPrimarySystem(4, new Engine(5, 11, 0, 7, 2));

        $thrust = new GraviticThruster(4, 12, 0, 7, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addFrontSystem(5, $thrust);
        $this->addFrontSystem(6, new AntiprotonDefender(3, 0, 0, 300, 60));
		
        $thrust = new GraviticThruster(4, 12, 0, 7, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addAftSystem(7, $thrust);
        $this->addAftSystem(8, new AntiprotonDefender(3, 0, 0, 120, 240));
        
		$this->addLeftFrontSystem(9, new AntiprotonDefender(3, 0, 0, 240, 360));
				
		$thrust = new GraviticThruster(4, 12, 0, 7, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$thrust->overkillArcStructures = array(31, 32); //overkill spills to whichever Port quarter is in arc
		$this->addLeftSystem(10, $thrust);
		$this->addLeftAftSystem(11, new AntiprotonDefender(3, 0, 0, 180, 300));
		
		$this->addRightFrontSystem(12, new AntiprotonDefender(3, 0, 0, 0, 120));			

		$thrust = new GraviticThruster(4, 12, 0, 7, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$thrust->overkillArcStructures = array(41, 42); //overkill spills to whichever Stbd quarter is in arc
		$this->addRightSystem(13, $thrust);  
		$this->addRightAftSystem(14, new AntiprotonDefender(3, 0, 0, 60, 180));	
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		/*remade for Tags!
        $this->addFrontSystem(new Structure( 4, 21, true));
        $this->addAftSystem(new Structure( 4, 21, true));
        $this->addLeftFrontSystem(new Structure( 4, 21, true));
        $this->addLeftAftSystem(new Structure( 4, 21, true));
        $this->addRightFrontSystem(new Structure( 4, 21, true));
        $this->addRightAftSystem(new Structure( 4, 21, true));  
*/
		$structArmor = 4;
		$structHP = 21;
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 300;
		$struct->endArc = 60;
        $this->addFrontSystem(15, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 120;
		$struct->endArc = 240;
        $this->addAftSystem(16, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 240;
		$struct->endArc = 0;
        $this->addLeftFrontSystem(17, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 180;
		$struct->endArc = 300;
        $this->addLeftAftSystem(18, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 0;
		$struct->endArc = 120;
        $this->addRightFrontSystem(19, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 60;
		$struct->endArc = 180;
        $this->addRightAftSystem(20, $struct);  

		
        $this->addPrimarySystem(22, new Structure( 5, 36));
	    
	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    11 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "TAG:Thruster",
                    6 => "TAG:Weapon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "TAG:Thruster",
                    6 => "TAG:Weapon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "TAG:Thruster",
                    6 => "TAG:Weapon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "TAG:Thruster",
                    6 => "TAG:Weapon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "TAG:Thruster",
                    6 => "TAG:Weapon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "TAG:Thruster",
                    6 => "TAG:Weapon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
	
	
	
		/*remade for Tags!
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    11 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "Thruster",
                    6 => "Antiproton Defender",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "Thruster",
                    6 => "Antiproton Defender",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "32:Thruster", 
                    6 => "Antiproton Defender",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "Thruster", 
                    6 => "Antiproton Defender",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "42:Thruster",
                    6 => "Antiproton Defender",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "Thruster",
                    6 => "Antiproton Defender",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
			*/
       		
		}
	}
		
?>		
