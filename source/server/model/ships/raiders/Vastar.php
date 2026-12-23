<?php declare(strict_types=1);
class Vastar extends VreeHCV{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 460;
		$this->faction = "Raiders";
		$this->phpclass = "Vastar";
		$this->shipClass = "Vastar Saucer";
		$this->isd = 2180;		
		$this->notes = 'Used only by the Vree Salvage Guild';
		
		$this->iniativebonus = 6 *5; 
		
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 0;	
        $this->gravitic = true;        	

		$this->forwardDefense = 13;
		$this->sideDefense = 13;

		$this->imagePath = "img/ships/RaiderVSGVastar.png";
		$this->canvasSize = 200;

		$this->addPrimarySystem(0, new Reactor(4, 14, 0, 0));
		$this->addPrimarySystem(1, new Hangar(4, 2));
		$this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
		$this->addPrimarySystem(3, new Scanner(4, 12, 5, 6));
        $this->addPrimarySystem(4, new Engine(4, 11, 0, 7, 4));
		$this->addPrimarySystem(5, new CargoBay(3, 20));            			
		$this->addPrimarySystem(6, new HeavyPlasma(2, 8, 5, 0, 360));
		$this->addPrimarySystem(7, new HeavyPlasma(2, 8, 5, 0, 360));				
		$thrust = new GraviticThruster(3, 12, 0, 7, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$this->addPrimarySystem(8, $thrust);
		$thrust = new GraviticThruster(3, 12, 0, 7, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addPrimarySystem(9, $thrust);		
        $thrust = new GraviticThruster(3, 12, 0, 7, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addPrimarySystem(10, $thrust);	
		$thrust = new GraviticThruster(3, 12, 0, 7, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$this->addPrimarySystem(11, $thrust);							

		$this->addFrontSystem(12, new AntiprotonDefender(2, 0, 0, 240, 0));
		$this->addFrontSystem(13, new AntiprotonDefender(2, 0, 0, 300, 60)); 
		$this->addFrontSystem(14, new AntiprotonDefender(2, 0, 0, 300, 60)); 
		$this->addFrontSystem(15, new AntiprotonDefender(2, 0, 0, 0, 120)); 

		$this->addAftSystem(16, new AntiprotonDefender(2, 0, 0, 180, 300));  
		$this->addAftSystem(17, new AntiprotonDefender(2, 0, 0, 120, 240)); 		
 		$this->addAftSystem(18, new AntiprotonDefender(2, 0, 0, 120, 240));
		$this->addAftSystem(19, new AntiprotonDefender(2, 0, 0, 60, 180));	      
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 4, 50, true));
        $this->addAftSystem(21, new Structure( 4, 50, true));
        $this->addPrimarySystem(23, new Structure( 4, 50));
	    
	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    12 => "Cargo Bay",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "0:Thruster",                        
                    7 => "Antiproton Defender",
                    8 => "0:Heavy Plasma Cannon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "0:Thruster",   
                    7 => "Antiproton Defender",
                    8 => "0:Heavy Plasma Cannon",
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
       		
		}
	}
		
?>		
