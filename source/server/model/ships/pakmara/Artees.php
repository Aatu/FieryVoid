<?php declare(strict_types=1);
class Artees extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 400;
		$this->faction = "Pak'ma'ra Confederacy";
        $this->phpclass = "Artees";
        $this->imagePath = "img/ships/PakmaraTrashuli.png";
        $this->shipClass = "Ar'tees Battle Transport";
        $this->canvasSize = 100;
			$this->variantOf = "Tra'shu'li Armed Liner";
			$this->occurence = "uncommon";
			
		$this->fighters = array("normal"=>6);				
			
        $this->isd = 2195;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 11*5;
		
		/* let's replace this with appropriate two C&Cs!
		$this->addPrimarySystem(new PakmaraCnC(4, 8, 0, 0));
		*/		
		$cnc = new PakmaraCnC(3, 4, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(3, 4, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		
        $this->addPrimarySystem(2, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 6, 4, 5));
        $this->addPrimarySystem(4, new Engine(3, 11, 0, 10, 2));
        $this->addPrimarySystem(5, new Hangar(2, 7));
		$this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(7, new Thruster(4, 10, 0, 4, 4));	
		$this->addPrimarySystem(8, new CargoBay(2, 16));			
		
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(11, new PlasmaBattery(2, 2, 0, 2));
		$this->addFrontSystem(12, new PakmaraPlasmaWeb(2, 4, 2, 270, 90));	                
		$this->addFrontSystem(13, new PlasmaAccelerator(2, 10, 5, 240, 60));
		$this->addFrontSystem(14, new PlasmaAccelerator(2, 10, 5, 300, 120));		
		
        $this->addAftSystem(15, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(2, 10, 0, 5, 2));
		$this->addAftSystem(17, new PakmaraPlasmaWeb(2, 4, 2, 0, 360));   
		$this->addAftSystem(18, new PakmaraPlasmaWeb(2, 4, 2, 90, 270));				
       
        $this->addPrimarySystem(20, new Structure( 3, 54));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
						12 => "Cargo Bay",
						14 => "Scanner",
						16 => "Engine",
        				17 => "Hangar",
						19 => "Reactor",
        				20 => "TAG:C&C",
        		),
        		1=> array(
        				5 => "Thruster",
                        6 => "Plasma Battery",
        				7 => "Plasma Web",                      		
        				10 => "Plasma Accelerator",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
                        8 => "Plasma Web",        				        		
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
