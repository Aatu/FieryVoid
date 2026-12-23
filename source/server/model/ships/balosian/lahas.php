<?php declare(strict_types=1);
class Lahas extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
		$this->pointCost = 765;
		$this->faction = "Balosian Underdwellers";
        $this->phpclass = "Lahas";
        $this->imagePath = "img/ships/brahassa.png";
        $this->shipClass = "Lahas Command Cruiser";
        $this->shipSizeClass = 3;
        $this->variantOf = "Brahassa Cruiser";
        $this->occurence = "uncommon";
        $this->limited = 33;
        $this->fighters = array("normal"=>12);
		$this->isd = 2250;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 7));
		$this->addPrimarySystem(3, new Engine (5, 15, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(5, 14));
		//$this->addPrimarySystem(new Hangar(5, 14)); SCS shows two hangars, but capacity is listed as for one - it seems that Jump Drive was intended to take place of the second hangar
        $this->addPrimarySystem(5, new JumpEngine(5, 10, 3, 36));

       	$this->addFrontSystem(6, new StdParticleBeam(3, 4, 1, 240, 60));
       	$this->addFrontSystem(7, new StdParticleBeam(3, 4, 1, 300, 120));
       	$this->addFrontSystem(8, new IonCannon(4, 6, 4, 300, 60));
       	$this->addFrontSystem(9, new IonCannon(4, 6, 4, 300, 60));
		$this->addFrontSystem(10, new Thruster(4, 8, 0, 4, 1));
		$this->addFrontSystem(11, new Thruster(4, 8, 0, 4, 1));
		
		$this->addAftSystem(12, new StdParticleBeam(3, 4, 1, 120, 0));
       	$this->addAftSystem(13, new StdParticleBeam(3, 4, 1, 0, 240));
       	$this->addAftSystem(14, new IonCannon(4, 6, 4, 120, 240));
		$this->addAftSystem(15, new Thruster(3, 15, 0, 5, 2));
		$this->addAftSystem(16, new Thruster(3, 15, 0, 5, 2));
	
		$this->addLeftSystem(17, new StdParticleBeam(3, 4, 1, 240, 0));
		$this->addLeftSystem(18, new StdParticleBeam(3, 4, 1, 240, 0));
		$this->addLeftSystem(19, new IonCannon(4, 6, 4, 240, 0));
		$this->addLeftSystem(20, new IonCannon(4, 6, 4, 240, 0));
		$this->addLeftSystem(21, new Thruster(3, 10, 0, 4, 3));

		$this->addRightSystem(22, new StdParticleBeam(3, 4, 1, 0, 120));
		$this->addRightSystem(23, new StdParticleBeam(3, 4, 1, 0, 120));
		$this->addRightSystem(24, new IonCannon(4, 6, 4, 0, 120));
		$this->addRightSystem(25, new IonCannon(4, 6, 4, 0, 120));
		$this->addRightSystem(26, new Thruster(3, 10, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure(5, 60));
        $this->addAftSystem(28, new Structure(4, 52));
        $this->addLeftSystem(29, new Structure(4, 39));
        $this->addRightSystem(30, new Structure(4, 39));
        $this->addPrimarySystem(32, new Structure(5, 60));
		
		$this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "Scanner",
                    13 => "Engine",
					15 => "Jump Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Standard Particle Beam",
					10 => "Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					9 => "Standard Particle Beam",
					11 => "Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
					7 => "Standard Particle Beam",
					10 => "Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
					7 => "Standard Particle Beam",
					10 => "Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
