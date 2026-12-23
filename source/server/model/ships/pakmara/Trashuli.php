<?php declare(strict_types=1);
class Trashuli extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 315;
		$this->faction = "Pak'ma'ra Confederacy";
        $this->phpclass = "Trashuli";
        $this->imagePath = "img/ships/PakmaraTrashuli.png";
        $this->shipClass = "Tra'shu'li Armed Liner";
        $this->canvasSize = 100;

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
        $this->addPrimarySystem(5, new Hangar(2, 4, 2));
		$this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(7, new Thruster(4, 10, 0, 4, 4));
		$this->addPrimarySystem(8, new Quarters(2, 9));
		$this->addPrimarySystem(9, new Quarters(2, 9));	
		$this->addPrimarySystem(10, new CargoBay(2, 8));			
		
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(13, new PlasmaBattery(2, 2, 0, 2));
		$this->addFrontSystem(14, new HeavyPlasma(3, 8, 5, 300, 60));	                
		$this->addFrontSystem(15, new MediumPlasma(2, 5, 3, 240, 60));
		$this->addFrontSystem(16, new MediumPlasma(2, 5, 3, 300, 120));		
		
        $this->addAftSystem(17, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(18, new Thruster(2, 10, 0, 5, 2));
		$this->addAftSystem(19, new PakmaraPlasmaWeb(2, 4, 2, 0, 360));   
		$this->addAftSystem(20, new MediumPlasma(2, 5, 3, 90, 270));				
       
        $this->addPrimarySystem(22, new Structure( 3, 54));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
						9 => "Cargo Bay",
						12 => "Quarters",
						14 => "Scanner",
						16 => "Engine",
        				17 => "Hangar",
						19 => "Reactor",
        				20 => "TAG:C&C",
        		),
        		1=> array(
        				5 => "Thruster",
                        6 => "Plasma Battery",
        				7 => "Heavy Plasma Cannon",                      		
        				9 => "Medium Plasma Cannon",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				7 => "Medium Plasma Cannon",
                        8 => "Plasma Web",        				        		
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
