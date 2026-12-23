<?php declare(strict_types=1);
class Tetrana extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 330;
	$this->faction = "Abbai Matriarchate (WotCR)";
        $this->phpclass = "Tetrana";
        $this->imagePath = "img/ships/AbbaiTetrav.png";
        $this->shipClass = "Tetrana Escort Frigate";

        $this->occurence = "rare";
        $this->variantOf = 'Tetrav Heavy Frigate';
        $this->isd = 1958;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 3));
        $this->addPrimarySystem(1, new CnC(5, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 10, 3, 4));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 3));
 	$this->addPrimarySystem(4, new Hangar(5, 1, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(5, 12, 4, 2));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 4));
   
        $this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 240, 0));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 0));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 240, 120));
        $this->addFrontSystem(13, new LightParticleBeamShip(2, 2, 1, 240, 120));
	$this->addFrontSystem(14, new GraviticShield(0, 6, 0, 1, 240, 0));
        $this->addFrontSystem(15, new GraviticShield(0, 6, 0, 1, 0, 120));
        $this->addFrontSystem(16, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(17, new Thruster(3, 8, 0, 3, 1));

        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 1, 120, 240));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(21, new Thruster(3, 18, 0, 8, 2));


        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(4, 39));
        $this->addAftSystem(23, new Structure(4, 39));
        $this->addPrimarySystem(25, new Structure(5, 24));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					9 => "Thruster",
					11 => "Scanner",
					13 => "Shield Generator",
					14 => "Hangar",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					8 => "Light Particle Beam",
					10 => "Gravitic Shield",	
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					7 => "Gravitic Shield",	
					9 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
