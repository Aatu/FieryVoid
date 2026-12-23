<?php declare(strict_types=1);
class Leevan extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 340;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Leevan";
        $this->imagePath = "img/ships/navask.png";
        $this->shipClass = "Leevan Mine Sweeper";        
		$this->isd = 1970;
		$this->fighters = array("minesweeping shuttles"=>2);        

        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        $this->minesweeperbonus = 3;

        $this->occurence = "uncommon";
        $this->variantOf = "Navask Escort Destroyer";
         
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 3, 6));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 9, 2));
        $this->addPrimarySystem(4, new Hangar(4, 5, 2));
        $this->addPrimarySystem(5, new Thruster(4, 10, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 5, 4));        
        
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));        
        

        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 120));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 120));
        $this->addFrontSystem(11, new ParticleProjector(2, 6, 1, 240, 60));
        $this->addFrontSystem(12, new ParticleProjector(2, 6, 1, 270, 90));
        $this->addFrontSystem(13, new ParticleProjector(2, 6, 1, 300, 120));
        
        $this->addAftSystem(14, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 120, 360));
        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 0, 240));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 60));
        $this->addAftSystem(20, new Structure( 4, 60));
        $this->addPrimarySystem(22, new Structure( 6, 40));
        
		
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
                    8 => "Particle Projector",
                    10 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
                    9 => "Light Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
        
    }

}



?>
