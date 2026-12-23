<?php declare(strict_types=1);
class Rulpa extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Descari Committees";
        $this->phpclass = "Rulpa";
        $this->imagePath = "img/ships/DescariRulpa.png";
        $this->shipClass = "Rulpa Destroyer";
	    $this->isd = 2216;
        
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 40;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 4));   
        
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));        
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(12, new LightPlasma(2, 4, 2, 300, 60));
        $this->addFrontSystem(13, new LightPlasma(2, 4, 2, 300, 60));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(17, new LightParticleBeamShip(2, 2, 1, 300, 120));        
		
        $this->addAftSystem(18, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(20, new LightPlasma(2, 4, 2, 120, 300));
        $this->addAftSystem(21, new LightPlasma(2, 4, 2, 60, 240));       
        $this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addAftSystem(23, new LightParticleBeamShip(2, 2, 1, 60, 240));       
        $this->addAftSystem(24, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(25, new Thruster(4, 6, 0, 3, 2));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 50));
        $this->addAftSystem(27, new Structure( 4, 50));
        $this->addPrimarySystem(29, new Structure( 4, 34));
		
			
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				11 => "Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				8 => "Medium Plasma Cannon",
				11 => "Light Particle Beam",
				13 => "Light Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				9 => "Light Particle Beam",
				11 => "Light Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>
