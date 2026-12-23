<?php declare(strict_types=1);
class Swallow extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 325;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Swallow";
        $this->imagePath = "img/ships/shrike.png";
        $this->shipClass = "Swallow Light Carrier";
        
        $this->occurence = 'uncommon'; 
        $this->variantOf = "Shrike Heavy Destroyer";
        $this->isd = 1986;
        $this->canvasSize = 160;
        
        $this->fighters = array("light" => 12);
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 7, 3));
        $this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addFrontSystem(5, new RepeaterGun(3, 6, 4, 300, 60));
        $this->addAftSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addAftSystem(7, new Thruster(4, 16, 0, 7, 2));

        $this->addLeftSystem(8, new Hangar(3, 6));
        $this->addLeftSystem(9, new StdParticleBeam(2, 4, 1, 240, 0));
        $this->addLeftSystem(10, new Thruster(4, 11, 0, 3, 3));

        $this->addRightSystem(11, new Hangar(3, 6));
        $this->addRightSystem(12, new StdParticleBeam(2, 4, 1, 0, 120));
        $this->addRightSystem(13, new Thruster(4, 11, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(15, new Structure(4, 24));
        $this->addLeftSystem(16, new Structure(4, 36));
        $this->addRightSystem(17, new Structure(4, 36));
                    
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
					    12 => "1:Repeater Gun",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				5 => "Thruster",
                    	7 => "Standard Particle Beam",
        				10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
                    	7 => "Standard Particle Beam",
        				10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
