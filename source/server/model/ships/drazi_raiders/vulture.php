<?php declare(strict_types=1);
class Vulture extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 515;
        $this->faction = "Raiders";
        $this->phpclass = "Vulture";
        $this->imagePath = "img/ships/RaiderDraziPrivateerVulture.png";
        $this->shipClass = "Drazi Hunter Vulture Raider";
        $this->fighters = array("light" => 12);
        $this->limited = 33;
        
		$this->notes = "Used only by the Drazi Hunters";

        $this->isd = 2065;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 10;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 1));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 6, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 14));
        $this->addPrimarySystem(5, new JumpEngine(5, 10, 5, 34));
        $this->addPrimarySystem(6, new Thruster(5, 21, 0, 8, 2));

        $this->addFrontSystem(7, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(8, new RepeaterGun(3, 6, 4, 300, 60));
        $this->addFrontSystem(9, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(10, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(4, 10, 0, 3, 1));
        
        $this->addLeftSystem(12, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addLeftSystem(13, new LightParticleCannon(2, 6, 5, 240, 60));
        $this->addLeftSystem(14, new CargoBay(2, 10));
        $this->addLeftSystem(15, new Thruster(4, 16, 0, 4, 3));

        $this->addRightSystem(16, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addRightSystem(17, new LightParticleCannon(2, 6, 5, 300, 120));
        $this->addRightSystem(18, new CargoBay(2, 10));
        $this->addRightSystem(19, new Thruster(4, 16, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(21, new Structure(4, 44));
        $this->addLeftSystem(22, new Structure(4, 40));
        $this->addRightSystem(23, new Structure(4, 40));
        $this->addFrontSystem(24, new Structure(4, 40));
        

        
        $this->hitChart = array(
        		0=> array(
        				8=> "Structure",
                        9=> "Jump Engine",
        				11=> "Thruster",
        				13=> "Scanner",
					    15=> "Engine",
        				17=> "Hangar",
        				19=> "Reactor",
        				20=> "C&C",
        		),
        		1=> array(
        				4=> "Thruster",
        				7=> "Particle Cannon",
        				8=> "Repeater Gun",
        				18=> "Structure",
        				20=> "Primary",
        		),
        		3=> array(
        				4=> "Thruster",
        				5=> "Standard Particle Beam",
        				7=> "Light Particle Cannon",
                        9=> "Cargo Bay",
        				18=> "Structure",
        				20=> "Primary",
        		),
        		4=> array(
        				4=> "Thruster",
        				5=> "Standard Particle Beam",
        				7=> "Light Particle Cannon",
                        9=> "Cargo Bay",
        				18=> "Structure",
        				20=> "Primary",
        		),
        );        
        
        
    }
}
?>
