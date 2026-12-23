<?php declare(strict_types=1);
class EarlyWarbird extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 430;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "EarlyWarbird";
        $this->imagePath = "img/ships/drazi/DraziWarbird.png";
        $this->shipClass = "Warbird Cruiser";
        $this->isd = 2002;
        $this->canvasSize = 160;

        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 7, 2));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
        $this->addFrontSystem(5, new StdParticleBeam(3, 4, 1, 240, 60));
        $this->addFrontSystem(6, new StdParticleBeam(3, 4, 1, 300, 120));
        $this->addAftSystem(7, new Thruster(4, 13, 0, 4, 1));
        $this->addAftSystem(8, new Thruster(4, 19, 0, 7, 2));

        $this->addLeftSystem(9, new ParticleCannon(3, 8, 7, 240, 0));
        $this->addLeftSystem(10, new ParticleCannon(3, 8, 7, 240, 0));
        $this->addLeftSystem(11, new Thruster(4, 13, 0, 4, 3));

        $this->addRightSystem(12, new ParticleCannon(3, 8, 7, 0, 120));
        $this->addRightSystem(13, new ParticleCannon(3, 8, 7, 0, 120));
        $this->addRightSystem(14, new Thruster(4, 13, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(16, new Structure(5, 32));
        $this->addLeftSystem(17, new Structure(4, 40));
        $this->addRightSystem(18, new Structure(4, 40));
    
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
					    12 => "1:Standard Particle Beam",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
        				9 => "Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				9 => "Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
