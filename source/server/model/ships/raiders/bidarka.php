<?php declare(strict_types=1);
class Bidarka extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 495;
        $this->faction = "Raiders";
        $this->phpclass = "Bidarka";
        $this->isd = 2112;        
        $this->imagePath = "img/ships/RaiderBidarka.png"; 
        $this->shipClass = "Bidarka";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 6;
        $this->iniativebonus = -5; 
		$this->fighters = array("cargo shuttles"=>2);   
		$this->fighters = array("normal"=>6);
		
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";	
		$this->unofficial = true;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 8, 6));
        
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new ParticleCannon(4, 8, 7, 300, 60));
		$this->addFrontSystem(8, new ParticleCannon(4, 8, 7, 300, 60));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 0, 120));
        
        $this->addAftSystem(11, new Thruster(3, 13, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(3, 13, 0, 4, 2));
        $this->addAftSystem(13, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(14, new StdParticleBeam(2, 4, 1, 0, 240));
        
		$this->addLeftSystem(15, new StdParticleBeam(2, 4, 1, 180, 60));
        $this->addLeftSystem(16, new Thruster(3, 13, 0, 3, 3));
        
        $this->addRightSystem(17, new StdParticleBeam(2, 4, 1, 300, 180));
        $this->addRightSystem(18, new Thruster(3, 13, 0, 3, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 48));
        $this->addAftSystem(20, new Structure( 4, 40));
        $this->addLeftSystem(21, new Structure( 4, 56));
        $this->addRightSystem(22, new Structure( 4, 56));
        $this->addPrimarySystem(24, new Structure( 4, 40));
    
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
            		10 => "Medium Plasma Cannon",
					11 => "Particle Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
            		10 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
                    7 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    7 => "Standard Particle Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
