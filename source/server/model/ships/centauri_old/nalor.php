<?php declare(strict_types=1);
class Nalor extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Nalor";
        $this->imagePath = "img/ships/nalor.png";
        $this->shipClass = "Nalor Armored Cruiser";
        $this->shipSizeClass = 3;
    //    $this->fighters = array("normal"=>12);
	    
        $this->variantOf = "Celerian Warcruiser";
	    $this->isd = 1975;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->occurence = "uncommon";    
         
        $this->addPrimarySystem(0, new Reactor(6, 16, 0, 4));
        $this->addPrimarySystem(1, new CnC(6, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(4, 2, 2));		
        
        $this->addFrontSystem(5, new Thruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(5, 10, 0, 4, 1));
        $this->addFrontSystem(7, new HeavyPlasma(4, 8, 5, 300, 360));
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(9, new HeavyPlasma(4, 8, 5, 0, 60));
		
        $this->addAftSystem(10, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(11, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(4, 10, 0, 3, 2));
        
	$this->addLeftSystem(13, new Thruster(4, 14, 0, 5, 3));
        $this->addLeftSystem(14, new MediumPlasma(3, 5, 3, 240, 360));
	$this->addLeftSystem(15, new ParticleProjector(2, 6, 1, 180, 360));
        $this->addLeftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 360)); 
        $this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
        
	$this->addRightSystem(18, new Thruster(4, 14, 0, 5, 4));
        $this->addRightSystem(19, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addRightSystem(20, new ParticleProjector(2, 6, 1, 0, 180));
        $this->addRightSystem(21, new LightParticleBeamShip(2, 2, 1, 0, 180)); 
        $this->addRightSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));       
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 5, 38));
        $this->addAftSystem(24, new Structure( 5, 36));
        $this->addLeftSystem(25, new Structure( 5, 40));
        $this->addRightSystem(26, new Structure( 5, 40));
        $this->addPrimarySystem(28, new Structure( 5, 40));
	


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
			7 => "Medium Plasma Cannon",
			10 => "Heavy Plasma Cannon",
			18 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			18 => "Structure",
			20 => "Primary",
		),

		3=> array(
			4 => "Thruster",
			6 => "Medium Plasma Cannon",
			8 => "Particle Projector",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),

		4=> array(
			4 => "Thruster",
			6 => "Medium Plasma Cannon",
			8 => "Particle Projector",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),

	);
	
		
    }
}
?>
