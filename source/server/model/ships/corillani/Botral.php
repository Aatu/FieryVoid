<?php declare(strict_types=1);
class Botral extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "Corillani Theocracy";
        $this->phpclass = "Botral";
        $this->imagePath = "img/ships/CorillaniBotral.png";
        $this->shipClass = "Botral Light Cruiser";
	    $this->isd = 2241;
		$this->notes = 'Orillani Space Forces (OSF)';
		$this->canvasSize= 200;
        $this->fighters = array("normal"=>6);			    
        
        
        $this->forwardDefense = 12;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(3, 8));
        $this->addPrimarySystem(5, new Thruster(3, 5, 0, 2, 3));
        $this->addPrimarySystem(6, new Thruster(3, 5, 0, 2, 3));        
        $this->addPrimarySystem(7, new Thruster(3, 5, 0, 2, 4));
        $this->addPrimarySystem(8, new Thruster(3, 5, 0, 2, 4));        
              
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(11, new TwinArray(2, 6, 2, 240, 60));
        $this->addFrontSystem(12, new TwinArray(2, 6, 2, 300, 120));
        $this->addFrontSystem(13, new HeavyPlasma(3, 8, 5, 300, 60));        
        $this->addFrontSystem(14, new PlasmaProjector(4, 8, 5, 240, 0));
        $this->addFrontSystem(15, new PlasmaProjector(4, 8, 5, 0, 120));


        $this->addAftSystem(16, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));        
        $this->addAftSystem(19, new TwinArray(2, 6, 2, 120, 300));
        $this->addAftSystem(20, new TwinArray(2, 6, 2, 60, 240));       
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 54));
        $this->addAftSystem(22, new Structure( 4, 50));
        $this->addPrimarySystem(24, new Structure( 4, 40));
		
			
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				11 => "Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Plasma Projector",
				9 => "Heavy Plasma Cannon",
				11 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				8 => "Thruster",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>
