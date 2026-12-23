<?php declare(strict_types=1);
class Soladon extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 475;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Soladon";
        $this->imagePath = "img/ships/nalor.png";
        $this->shipClass = "Soladon Escort Cruiser";
        $this->shipSizeClass = 3;
        $this->occurence = "uncommon";
        $this->variantOf = "Celerian Warcruiser";
	    $this->isd = 2002;
	    
	    $this->notes = "Availability dropped to Rare during late stages of the war.";
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;   
	    
        $this->iniativebonus = 5;   //+1 Ini!
         
        $this->addPrimarySystem(0, new Reactor(6, 14, 0, 5));
        $this->addPrimarySystem(1, new CnC(6, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(4, 2, 2));		
        
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(7, new ParticleProjector(3, 6, 1, 240, 60));
        $this->addFrontSystem(8, new ParticleProjector(3, 6, 1, 240, 60));
        $this->addFrontSystem(9, new ParticleProjector(3, 6, 1, 300, 120));
        $this->addFrontSystem(10, new ParticleProjector(3, 6, 1, 300, 120));
        $this->addFrontSystem(11, new ParticleProjector(3, 6, 1, 300, 60));
		
        $this->addAftSystem(12, new Thruster(2, 10, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(2, 10, 0, 3, 2));
        $this->addAftSystem(15, new ParticleProjector(3, 6, 1, 60, 240));
        $this->addAftSystem(16, new ParticleProjector(3, 6, 1, 90, 270));
        $this->addAftSystem(17, new ParticleProjector(3, 6, 1, 120, 300));

	$this->addLeftSystem(18, new Thruster(4, 14, 0, 5, 3));
        $this->addLeftSystem(19, new ParticleProjector(3, 6, 1, 240, 360));
        $this->addLeftSystem(20, new ParticleProjector(2, 6, 1, 180, 360));
        $this->addLeftSystem(21, new ParticleProjector(2, 6, 1, 180, 360));        
        		
	$this->addRightSystem(22, new Thruster(4, 14, 0, 5, 4));
        $this->addRightSystem(23, new ParticleProjector(3, 6, 1, 0, 120));  
        $this->addRightSystem(24, new ParticleProjector(2, 6, 1, 0, 180));
        $this->addRightSystem(25, new ParticleProjector(2, 6, 1, 0, 180));
      
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 38));
        $this->addAftSystem(27, new Structure( 4, 36));
        $this->addLeftSystem(28, new Structure( 4, 40));
        $this->addRightSystem(29, new Structure( 4, 40));
        $this->addPrimarySystem(31, new Structure( 5, 40));
		
	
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
			10 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			12 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),

		3=> array(
			4 => "Thruster",
			10 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),

		4=> array(
			4 => "Thruster",
			10 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),

	);

	
    }
}
?>
