<?php declare(strict_types=1);
class Xaarix extends VreeCapital{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 475;
		$this->faction = "Vree Conglomerate";
		$this->phpclass = "Xaarix";
		$this->shipClass = "Xaarix Mobile Fighter Garrison";
		$this->isd = 2211;
		$this->locations = array(41, 42, 2, 32, 31, 1);	
        $this->fighters = array("normal"=>12, "ultralight"=>36);	
        
  		$this->occurence = "rare";
    	$this->variantOf = 'Xeecra Trading Post';        	
 		$this->unofficial = 'S'; //design released after AoG demise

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

		$this->imagePath = "img/ships/VreeXeecra.png";
		$this->canvasSize = 200;

		$this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
		$this->addPrimarySystem(1, new Hangar(5, 2, 1, 0, "shuttles"));	        
		$this->addPrimarySystem(2, new Hangar(5, 6, 6, 0, "fighters"));  
		$this->addPrimarySystem(3, new Hangar(5, 6, 6, 0, "fighters"));  					
		$this->addPrimarySystem(4, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(5, new Scanner(5, 12, 6, 6));
        $this->addPrimarySystem(6, new Engine(5, 11, 0, 6, 3));
		$this->addPrimarySystem(7, new Quarters(4, 12));

        $this->addFrontSystem(8, new AntiprotonGun(3, 0, 0, 300, 60));
		$thrust = new GraviticThruster(4, 14, 0, 6, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addFrontSystem(9, $thrust);   
		$this->addFrontSystem(10, new Hangar(3, 3));        
     	
        $this->addAftSystem(11, new AntiprotonGun(3, 0, 0, 120, 240));
		$thrust = new GraviticThruster(4, 14, 0, 6, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addAftSystem(12, $thrust); 
		$this->addAftSystem(13, new Hangar(3, 3));       
     
		$this->addLeftFrontSystem(14, new AntiprotonGun(3, 0, 0, 240, 360));
		$this->addLeftFrontSystem(15, new Hangar(3, 3));	
				
		$thrust = new GraviticThruster(4, 14, 0, 6, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$thrust->overkillArcStructures = array(31, 32); //overkill spills to whichever Port quarter is in arc
		$this->addLeftSystem(16, $thrust);
		$this->addLeftAftSystem(17, new AntiprotonGun(3, 0, 0, 180, 300));
		$this->addLeftAftSystem(18, new Hangar(3, 3));		
		
		$this->addRightFrontSystem(19, new AntiprotonGun(3, 0, 0, 0, 120));
		$this->addRightFrontSystem(20, new Hangar(3, 3));					
	
		$thrust = new GraviticThruster(4, 14, 0, 6, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$thrust->overkillArcStructures = array(41, 42); //overkill spills to whichever Stbd quarter is in arc
		$this->addRightSystem(21, $thrust);	
		$this->addRightAftSystem(22, new AntiprotonGun(3, 0, 0, 60, 180));
		$this->addRightAftSystem(23, new Hangar(3, 3));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		/*remade for Tags!
        $this->addFrontSystem(new Structure( 4, 45, true));
        $this->addAftSystem(new Structure( 4, 45, true));
        $this->addLeftFrontSystem(new Structure( 4, 45, true));
        $this->addLeftAftSystem(new Structure( 4, 45, true));
        $this->addRightFrontSystem(new Structure( 4, 45, true));
        $this->addRightAftSystem(new Structure( 4, 45, true));    
*/		
		$structArmor = 4;
		$structHP = 45;
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 300;
		$struct->endArc = 60;
        $this->addFrontSystem(24, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 120;
		$struct->endArc = 240;
        $this->addAftSystem(25, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 240;
		$struct->endArc = 0;
        $this->addLeftFrontSystem(26, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 180;
		$struct->endArc = 300;
        $this->addLeftAftSystem(27, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 0;
		$struct->endArc = 120;
        $this->addRightFrontSystem(28, $struct);
		
		$struct = new Structure( $structArmor, $structHP, true);
		$struct->addTag("Outer Structure");
		$struct->startArc = 60;
		$struct->endArc = 180;
        $this->addRightAftSystem(29, $struct);  
		
        $this->addPrimarySystem(31, new Structure( 5, 63));
	    
	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    9 => "Quarters",
                    11 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "TAG:Thruster",
                    6 => "Hangar",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "TAG:Thruster",
                    6 => "Hangar",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "TAG:Thruster",
                    6 => "Hangar",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "TAG:Thruster",
                    6 => "Hangar",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "TAG:Thruster",
                    6 => "Hangar",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "TAG:Thruster",
                    6 => "Hangar",
                    7 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
	
	
		/*remade for Tags!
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
                    4 => "Thruster",
                    6 => "Cargo Bay",
                    7 => "Antiproton Gun",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "Thruster",
                    6 => "Cargo Bay",
                    7 => "Antiproton Gun",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "32:Thruster",
                    6 => "Cargo Bay",
                    7 => "Antiproton Gun",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "Thruster",
                    6 => "Cargo Bay",
                    7 => "Antiproton Gun",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "42:Thruster",
                    6 => "Cargo Bay",
                    7 => "Antiproton Gun",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "Thruster",
                    6 => "Cargo Bay",
                    7 => "Antiproton Gun",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
			*/
       		
		}
	}
		
?>		
