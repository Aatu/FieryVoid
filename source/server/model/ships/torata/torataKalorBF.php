<?php declare(strict_types=1);
class torataKalorBF extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 150;
        $this->faction = "Civilians";
        $this->phpclass = "torataKalorBF";
        $this->imagePath = "img/ships/torataKalor.png";
        $this->shipClass = "Torata Kalor Bulk Freighter";
        $this->isd = 2224;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup    
        
        $this->forwardDefense = 15;
        $this->sideDefense = 14;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = -30;        
        

        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 3));
        $this->addPrimarySystem(3, new Engine(3, 14, 0, 6, 3));
        $this->addPrimarySystem(4, new Thruster(3, 13, 0, 3, 3));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 3, 4));        

        $cargo1 = new CargoBay(2, 100);
		$cargo1->startArc = 180;
		$cargo1->endArc = 360;
		$this->addLeftSystem(6, $cargo1); 

        $cargo1 = new CargoBay(2, 100);
		$cargo1->startArc = 0;
		$cargo1->endArc = 180;
		$this->addRightSystem(7, $cargo1);       

		
        $this->addFrontSystem(8, new Thruster(3, 12, 0, 4, 1));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 60));        
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 120));        
        
        $this->addAftSystem(11, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(13, new Hangar(2, 4, 1));
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 90, 270));        

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(15, new Structure(3, 40));
        $this->addAftSystem(16, new Structure(3, 30));
        $this->addPrimarySystem(18, new Structure(3, 50));
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
                    12 => "Thruster",
                    14 => "Scanner",
            		17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
            		7 => "Light Particle Beam",
            		12 => "TAG:Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
            		6 => "Light Particle Beam",
            		8 => "Hangar",
            		11 => "TAG:Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
      );
    }
}
?>
