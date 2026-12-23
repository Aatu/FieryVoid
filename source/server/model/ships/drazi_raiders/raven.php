<?php declare(strict_types=1);
class Raven extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 310;
        $this->faction = "Raiders";
        $this->phpclass = "Raven";
        $this->imagePath = "img/ships/RaiderDraziPrivateerRaven.png";
        $this->shipClass = "Drazi Hunter Raven Light Raider";
        $this->agile = true;
        $this->canvasSize = 100;
        $this->isd = 2042;

		$this->notes = "Used only by the Drazi Hunters";

        $this->forwardDefense = 11;
        $this->sideDefense = 11;

        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 70;

        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 8, 2));
        $this->addPrimarySystem(4, new Hangar(4, 1));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));

        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 240, 0));
        $this->addFrontSystem(9, new RepeaterGun(3, 6, 4, 300, 60));
        $this->addFrontSystem(10, new RepeaterGun(3, 6, 4, 300, 60));
        $this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 0, 120));

        $this->addAftSystem(12, new Thruster(4, 12, 0, 8, 2));

        $this->addPrimarySystem(14, new Structure( 4, 33));
    
            $this->hitChart = array(
        		0=> array(
        				8=> "Thruster",
        				11=> "Scanner",
        				14=> "Engine",
        				15=> "Hangar",
        				18=> "Reactor",
        				20=> "C&C",
        		),
        		1=> array(
        				5=> "Thruster",
        				7=> "Standard Particle Beam",
        				10=> "Repeater Gun",
        				17=> "Structure",
        				20=> "Primary",
        		),
        		2=> array(
        				6=> "Thruster",
        				17=> "Structure",
        				20=> "Primary",
        		),
        );
    
    }
}
?>
