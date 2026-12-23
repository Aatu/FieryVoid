<?php declare(strict_types=1);
class Strikehawk extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 485;
        $this->faction = "Drazi Freehold";
        $this->phpclass = "Strikehawk";
        $this->imagePath = "img/ships/drazi/DraziWarbird.png";
        $this->shipClass = "Strikehawk Battle Carrier";
        $this->fighters = array("superheavy" => 1);
	    $this->isd = 2220;
	    $this->variantOf = "Warbird Cruiser"; //not noted on sheet, but fluff says so and it's consistent with name and silhouette

        $this->canvasSize = 200;
        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 40;

        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 6));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 2));
        $this->addPrimarySystem(4, new Catapult(4, 6,1));
        $this->addPrimarySystem(5, new Hangar(4, 1, 1));
        $this->addAftSystem(6, new Thruster(4, 13, 0, 4, 1));
        $this->addAftSystem(7, new Thruster(5, 19, 0, 8, 2));

        $this->addLeftSystem(8, new ParticleCannon(4, 8, 7, 240, 0));
        $this->addLeftSystem(9, new ParticleBlaster(4, 8, 5, 240, 0));
        $this->addLeftSystem(10, new Thruster(4, 13, 0, 4, 3));
        $this->addLeftSystem(11, new StdParticleBeam(3, 4, 1, 240, 60));

        $this->addRightSystem(12, new ParticleCannon(4, 8, 7, 0, 120));
        $this->addRightSystem(13, new ParticleBlaster(4, 8, 5, 0, 120));
        $this->addRightSystem(14, new Thruster(4, 13, 0, 4, 4));
        $this->addRightSystem(15, new StdParticleBeam(3, 4, 1, 300, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(17, new Structure(5, 32));
        $this->addLeftSystem(18, new Structure(4, 40));
        $this->addRightSystem(19, new Structure(4, 40));
    
            $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
					12 => "Catapult",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				3 => "Thruster",
        				5 => "Particle Blaster",
        				7 => "Particle Cannon",
					9 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				3 => "Thruster",
        				5 => "Particle Blaster",
        				7 => "Particle Cannon",
					9 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
