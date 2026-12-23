<?php declare(strict_types=1);
class Uriktal extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Pak'ma'ra Confederacy";
        $this->phpclass = "Uriktal";
        $this->imagePath = "img/ships/PakmaraUrikhal.png";
        $this->shipClass = "Urik'tal Fast Escort";
        $this->canvasSize = 100;
        
			$this->variantOf = "Urik'hal Fast Destroyer";
			$this->occurence = "uncommon";	        

        $this->isd = 2255;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		$this->iniativebonus = 11*5;
		
		/* let's replace this with appropriate two C&Cs!
		$this->addPrimarySystem(new PakmaraCnC(5, 8, 0, 0));
		*/
		$cnc = new PakmaraCnC(4, 4, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(4, 4, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		
        $this->addPrimarySystem(2, new Reactor(4, 15, 0, 4));
        $this->addPrimarySystem(3, new Scanner(4, 10, 5, 6));
        $this->addPrimarySystem(4, new Engine(4, 14, 0, 14, 2));
        $this->addPrimarySystem(5, new Hangar(2, 2, 1));
		$this->addPrimarySystem(6, new Thruster(4, 13, 0, 7, 3));
		$this->addPrimarySystem(7, new Thruster(4, 13, 0, 7, 4));	
		$this->addPrimarySystem(8, new CargoBay(2, 8));			
		
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(11, new PlasmaBattery(2, 4, 0, 4));
		$this->addFrontSystem(12, new PlasmaAccelerator(4, 10, 5, 300, 60));	                
		$this->addFrontSystem(13, new MediumPlasma(3, 5, 3, 240, 60));
		$this->addFrontSystem(14, new MediumPlasma(3, 5, 3, 300, 120));	
		$this->addFrontSystem(15, new PakmaraPlasmaWeb(2, 4, 2, 240, 60));
		$this->addFrontSystem(16, new PakmaraPlasmaWeb(2, 4, 2, 300, 120));			
		
        $this->addAftSystem(17, new Thruster(2, 11, 0, 7, 2));
        $this->addAftSystem(18, new Thruster(2, 11, 0, 7, 2));
		$this->addAftSystem(19, new PlasmaBattery(2, 2, 0, 2));        
		$this->addAftSystem(20, new PakmaraPlasmaWeb(2, 4, 2, 0, 360));   
		$this->addAftSystem(21, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));
		$this->addAftSystem(22, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));						
       
        $this->addPrimarySystem(24, new Structure( 4, 60));
        
        $this->hitChart = array(
        		0=> array(
        				9 => "Thruster",
						12 => "Cargo Bay",
						14 => "Scanner",
						16 => "Engine",
        				17 => "Hangar",
						19 => "Reactor",
        				20 => "TAG:C&C",
        		),
        		1=> array(
        				4 => "Thruster",
                        5 => "Plasma Battery",
        				7 => "Plasma Web",                      		
        				9 => "Medium Plasma Cannon",
        				10 => "Plasma Accelerator",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				5 => "Thruster",
        				7 => "Plasma Web",
                        8 => "Plasma Battery",        				        				        		
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
