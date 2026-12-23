<?php declare(strict_types=1);
class Egret extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 525;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Egret";
        $this->imagePath = "img/ships/shrike.png";
        $this->shipClass = "Egret Combat Scout";
        
        $this->occurence = 'uncommon'; 
        $this->variantOf = "Shrike Heavy Destroyer";
        $this->isd = 1986;
        $this->canvasSize = 160;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(5, 12, 0, 4));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 20, 6, 7));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 7, 3));
        $this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addFrontSystem(5, new RepeaterGun(3, 6, 4, 300, 60));
        $this->addAftSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addAftSystem(7, new Thruster(4, 16, 0, 7, 2));

        $this->addLeftSystem(8, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addLeftSystem(9, new Thruster(4, 11, 0, 3, 3));

        $this->addRightSystem(10, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addRightSystem(11, new Thruster(4, 11, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(13, new Structure(4, 24));
        $this->addLeftSystem(14, new Structure(4, 36));
        $this->addRightSystem(15, new Structure(4, 36));
    
            
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
					    12 => "1:Repeater Gun",
        				14 => "ELINT Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				6 => "Thruster",
                    	8 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
                    	8 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
