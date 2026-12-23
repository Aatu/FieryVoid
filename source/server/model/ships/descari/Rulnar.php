<?php declare(strict_types=1);
class Rulnar extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 625;
        $this->faction = "Descari Committees";
        $this->phpclass = "Rulnar";
        $this->imagePath = "img/ships/DescariRulnar.png";
        $this->shipClass = "Rulnar Heavy Destroyer";
	    $this->isd = 2250;
        
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 4));   
        
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new HeavyPlasmaBolter(4, 0, 0, 240, 0));
        $this->addFrontSystem(10, new HeavyPlasmaBolter(4, 0, 0, 0, 120));
        $this->addFrontSystem(11, new MediumLaser(4, 6, 5, 240, 0));
        $this->addFrontSystem(12, new MediumLaser(4, 6, 5, 0, 120));
        $this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addFrontSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 180));        
		
        $this->addAftSystem(17, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(19, new LightPlasmaBolter(3, 6, 2, 180, 300));
        $this->addAftSystem(20, new LightPlasmaBolter(3, 6, 2, 60, 180));       
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));       
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 5, 48));
        $this->addAftSystem(24, new Structure( 4, 40));
        $this->addPrimarySystem(26, new Structure( 4, 34));
		
			
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Thruster",
				13 => "Scanner",
				15 => "Engine",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				3 => "Thruster",
				5 => "Medium Laser",
				7 => "Heavy Plasma Bolter",
				9 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "Light Plasma Bolter",
				10 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>