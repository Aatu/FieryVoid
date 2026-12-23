<?php declare(strict_types=1);
class SinthonLCV extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Usuuth Coalition";
        $this->phpclass = "SinthonLCV";
        $this->imagePath = "img/ships/UsuuthSerron.png";
		$this->canvasSize = 200;
        $this->shipClass = "Sinthon LCV Carrier";
        $this->isd = 1954;
        $this->occurence = "uncommon";
        $this->variantOf = "Serron Attack Ship";
        $this->fighters = array("LCVs"=>3);
		
	    $this->unofficial = 'S'; //Semi-official - added to Usuuth fleet list to allow tournament-legal fleets with LCVs
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 1.5;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 15, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(5, 1));
        $this->addPrimarySystem(5, new Thruster(4, 9, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(4, 9, 0, 3, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new LightParticleProjector(2, 3, 1, 240, 60));
        $this->addFrontSystem(10, new LightParticleProjector(2, 3, 1, 300, 120));
        $this->addFrontSystem(11, new ParticleProjector(2, 6, 1, 270, 90));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addFrontSystem(12, $LCVRail);
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addFrontSystem(13, $LCVRail);
        
        $this->addAftSystem(14, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(16, new ParticleProjector(2, 6, 1, 240, 60));
        $this->addAftSystem(17, new ParticleProjector(2, 6, 1, 300, 120));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addAftSystem(18, $LCVRail);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 44));
        $this->addAftSystem(20, new Structure( 4, 44));
        $this->addPrimarySystem(22, new Structure( 6, 45));
        $this->hitChart = array(
            0=> array(
                9 => "Structure",
                11 => "Thruster",
                13 => "Scanner",
                15 => "Engine",
                16 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                4 => "Thruster",
                5 => "Particle Projector",
                7 => "LCV Rail",
                9 => "Light Particle Projector",
                18 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                6 => "Thruster",
                8 => "Particle Projector",
                10 => "LCV Rail",
                18 => "Structure",
                20 => "Primary",
            ),
        );
    }
}


?>
