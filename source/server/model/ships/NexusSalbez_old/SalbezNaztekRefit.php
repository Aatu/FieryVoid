<?php declare(strict_types=1);
class SalbezNaztekRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 110;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "SalbezNaztekRefit";
        $this->imagePath = "img/ships/Nexus/salbez_zefjem3.png";
			$this->canvasSize = 115; //img has 200px per side
        $this->shipClass = "Sal-bez Naz-tek Heavy Freighter (2092)";
			$this->variantOf = "Sal-bez Naz-tek Heavy Freighter";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->isd = 2092;
		
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
         
        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 14, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(3, 14, 0, 3, 4));
      
        $this->addFrontSystem(7, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(9, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(10, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(11, new Hangar(2, 4, 4));
		$this->addFrontSystem(12, new CargoBay(2, 24));
                
        $this->addAftSystem(13, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 12, 0, 3, 2));
 		$this->addAftSystem(15, new CargoBay(2, 42));
        $this->addAftSystem(16, new LightParticleBeamShip(1, 2, 1, 120, 300));
        $this->addAftSystem(17, new LightParticleBeamShip(1, 2, 1, 60, 240));
 		$this->addAftSystem(18, new CargoBay(2, 42));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 3, 33));
        $this->addAftSystem(20, new Structure( 2, 33));
        $this->addPrimarySystem(22, new Structure( 3, 32));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Cargo Bay",
                    9 => "Light Particle Beam",
					10 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
                    7 => "Light Particle Beam",
					12 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
