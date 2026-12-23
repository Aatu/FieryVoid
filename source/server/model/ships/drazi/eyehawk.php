<?php declare(strict_types=1);
class Eyehawk extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "Drazi Freehold";
        $this->phpclass = "Eyehawk";
        $this->imagePath = "img/ships/drazi/DraziEyehawk.png";
        $this->shipClass = "Eyehawk Scout Cruiser";
        $this->occurence = "rare";
	    $this->variantOf = "Sunhawk Battlecruiser";
	    $this->isd = 2228;
        $this->canvasSize = 200;

        $this->forwardDefense = 14;
        $this->sideDefense = 13;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(4, 13, 4, 8));
        $this->addFrontSystem(3, new ElintScanner(4, 6, 2, 4));
        $this->addPrimarySystem(4, new Engine(5, 11, 0, 10, 2));
        $this->addPrimarySystem(5, new Hangar(4, 2, 1));
        $this->addAftSystem(6, new JumpEngine(4, 16, 4, 36));
        $this->addAftSystem(7, new Thruster(4, 15, 0, 5, 1));
        $this->addAftSystem(8, new Thruster(5, 21, 0, 10, 2));

        $this->addLeftSystem(9, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(10, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftSystem(11, new StdParticleBeam(4, 4, 1, 240, 60));

        $this->addRightSystem(12, new Thruster(4, 15, 0, 5, 4));
        $this->addRightSystem(13, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightSystem(14, new StdParticleBeam(4, 4, 1, 300, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(16, new Structure(6, 36));
        $this->addLeftSystem(17, new Structure(5, 44));
        $this->addRightSystem(18, new Structure(5, 44));
    
            $this->hitChart = array(
        		0=> array(
        				6 => "Structure",
        				9 => "2:Thruster",
					11 => "2:Jump Engine",
        				14 => "ELINT Scanner",
        				16 => "Engine",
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
