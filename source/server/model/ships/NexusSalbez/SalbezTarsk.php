<?php declare(strict_types=1);
class SalbezTarsk extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 410;
        $this->faction = "Nexus Sal-bez Coalition";
        $this->phpclass = "SalbezTarsk";
        $this->imagePath = "img/ships/Nexus/salbez_tarsk3.png";
			$this->canvasSize = 115; //img has 200px per side
        $this->shipClass = "Ta'rsk Light Carrier";
			$this->variantOf = "Vas-ren Destroyer";
			$this->occurence = "uncommon";
			$this->unofficial = true;
       $this->isd = 2121;

        $this->fighters = array("heavy"=>6);
		
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 6*5;
         
        $this->addPrimarySystem(0, new Reactor(5, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 5, 4));
      
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
        $this->addFrontSystem(10, new NexusImprovedParticleBeam(2, 3, 1, 240, 60));
        $this->addFrontSystem(11, new NexusImprovedParticleBeam(2, 3, 1, 270, 90));
		$this->addFrontSystem(12, new Hangar(3, 6, 6));
        $this->addFrontSystem(13, new NexusImprovedParticleBeam(2, 3, 1, 270, 90));
        $this->addFrontSystem(14, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
        $this->addFrontSystem(15, new NexusImprovedParticleBeam(2, 3, 1, 300, 120));
                
        $this->addAftSystem(16, new Thruster(4, 28, 0, 10, 2));
        $this->addAftSystem(17, new MediumLaser(3, 6, 5, 300, 360));
        $this->addAftSystem(18, new LightLaser(2, 4, 3, 180, 360));
        $this->addAftSystem(19, new NexusImprovedParticleBeam(2, 3, 1, 90, 270));
        $this->addAftSystem(20, new NexusImprovedParticleBeam(2, 3, 1, 90, 270));
        $this->addAftSystem(21, new LightLaser(2, 4, 3, 0, 180));
        $this->addAftSystem(22, new MediumLaser(3, 6, 5, 0, 60));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 35));
        $this->addAftSystem(24, new Structure( 4, 34));
        $this->addPrimarySystem(26, new Structure( 5, 36));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
                    13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    8 => "Hangar",
					10 => "Improved Particle Beam",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Medium Laser",
					10 => "Light Laser",
					12 => "Improved Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
