<?php declare(strict_types=1);
class KestrelCommon extends MediumShip{
/*Kestrel Leader became Kestrel class, so this has to be differentiated somehow ;)*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 350;
    	$this->faction = "Drazi Freehold";
        $this->phpclass = "kestrelcommon";
        $this->imagePath = "img/ships/drazi/DraziKestrel.png";
        $this->shipClass = "Kestrel Corvette";
        $this->agile = true;
        $this->canvasSize = 128;
        $this->forwardDefense = 12;
        $this->sideDefense = 11;
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 70;
        
        $this->isd = 2144;
        
        $this->addPrimarySystem(new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(new Scanner(4, 10, 4, 6));
        $this->addPrimarySystem(new Engine(4, 9, 0, 6, 2));
        $this->addPrimarySystem(new Hangar(3, 1, 1));
        $this->addPrimarySystem(new Thruster(3, 11, 0, 3, 3));
        $this->addPrimarySystem(new Thruster(3, 11, 0, 3, 4));
        
        $this->addFrontSystem(new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(new ParticleCannon(3, 8, 7, 240, 0));
        $this->addFrontSystem(new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addFrontSystem(new ParticleCannon(3, 8, 7, 0, 120));
        
        $this->addAftSystem(new Thruster(4, 13, 0, 6, 2));
        
        $this->addPrimarySystem(new Structure( 4, 48));
        
        $this->hitChart = array(
        		0=> array(
        				8=> "Thruster",
        				11=> "Scanner",
        				14=> "Engine",
        				16=> "Hangar",
        				19=> "Reactor",
        				20=> "C&C",
        		),
        		1=> array(
        				5=> "Thruster",
        				8=> "Particle Cannon",
        				10=> "Standard Particle Beam",
        				17=> "Structure",
        				20=> "Primary",
        		),
        		2=> array(
        				9=> "Thruster",
        				17=> "Structure",
        				20=> "Primary",
        		),
        );
        
    }
}
?>
