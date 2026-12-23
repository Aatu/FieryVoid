<?php declare(strict_types=1);
class wlcCelerian extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 650;
        $this->faction = "Custom Ships";
        $this->phpclass = "wlcCelerian";
        $this->imagePath = "img/ships/celerian.png";
        $this->shipClass = "Celerian House Cruiser";
        $this->shipSizeClass = 3;
        $this->isd = 1850;

        $this->variantOf = "Celerian Warcruiser";
	    $this->unofficial = true;
	    //$this->isd = ;
    //    $this->fighters = array("normal"=>12);
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;     
	    
        $this->iniativebonus = 5;   //+1 Ini!
         
        $this->addPrimarySystem(0, new Reactor(6, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(4, 2));		
        
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(7, new ImperialLaser(3, 8, 5, 300, 360));
        $this->addFrontSystem(8, new AssaultLaser(3, 6, 4, 300, 60));
        $this->addFrontSystem(9, new ImperialLaser(3, 8, 5, 0, 60));
		
        $this->addAftSystem(10, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(11, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(13, new JumpEngine(5, 25, 3, 20));
        
	$this->addLeftSystem(14, new Thruster(4, 14, 0, 5, 3));
        $this->addLeftSystem(15, new AssaultLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360));   
        $this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360)); 
        $this->addLeftSystem(18, new LightParticleBeamShip(2, 2, 1, 180, 360));   
                		
	$this->addRightSystem(19, new Thruster(4, 14, 0, 5, 4));
        $this->addRightSystem(20, new AssaultLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 180));        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 5, 38));
        $this->addAftSystem(25, new Structure( 4, 36));
        $this->addLeftSystem(26, new Structure( 4, 40));
        $this->addRightSystem(27, new Structure( 4, 40));
        $this->addPrimarySystem(29, new Structure( 5, 40));
		
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Structure",
			13 => "Scanner",
			16 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			7 => "Assault Laser",
			10 => "Imperial Laser",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			7 => "Thruster",
			12 => "Jump Engine",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			4 => "Thruster",
			6 => "Assault Laser",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			4 => "Thruster",
			6 => "Assault Laser",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
	);
		
    }
}
?>
