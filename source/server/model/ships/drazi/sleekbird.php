<?php declare(strict_types=1);
class Sleekbird extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Drazi Freehold";
        $this->phpclass = "Sleekbird";
        $this->imagePath = "img/ships/drazi/DraziWarbird.png";
        $this->shipClass = "Sleekbird Assault Cruiser";
	    $this->variantOf = "Warbird Cruiser";
	    $this->isd = 2052;
        $this->canvasSize = 200;
	    
        $this->fighters = array("assault shuttles" => 3, "Breaching Pods"=> 3); //originally 3 AS and 3 Breaching Pods

        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 6));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 2));
        $this->addPrimarySystem(4, new Hangar(4, 7, 3));
        $this->addAftSystem(5, new Thruster(4, 13, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(5, 19, 0, 8, 2));

        $this->addLeftSystem(7, new StdParticleBeam(3, 4, 1, 240, 60));
        $this->addLeftSystem(8, new StdParticleBeam(3, 4, 1, 240, 60));
        $this->addLeftSystem(9, new Thruster(4, 13, 0, 4, 3));

        $this->addRightSystem(10, new StdParticleBeam(3, 4, 1, 300, 120));
        $this->addRightSystem(11, new StdParticleBeam(3, 4, 1, 300, 120));
        $this->addRightSystem(12, new Thruster(4, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(14, new Structure(5, 32));
        $this->addLeftSystem(15, new Structure(4, 40));
        $this->addRightSystem(16, new Structure(4, 40));
    
                $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
					13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
        				8 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				8 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
