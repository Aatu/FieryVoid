<?php declare(strict_types=1);
class SorithianTyanCarrierRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 475;
        $this->faction = "Small Races";
        $this->phpclass = "SorithianTyanCarrierRefit";
        $this->imagePath = "img/ships/SorinthianTyanCarrier.png";
        $this->shipClass = "Sorithian Tyan Carrier (Refit)";
			$this->variantOf = "Sorithian Tyan Carrier";
			$this->occurence = "common";
			$this->shipSizeClass = 3;
        $this->fighters = array("medium"=>24);
	    
        $this->isd = 2225;
 		$this->unofficial = 'S'; //design released after AoG demise

	    $this->notes = 'Uses Basic missiles.';
	
        $this->forwardDefense = 15;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
 	$this->iniativebonus = -20;
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(3, 14));

        $this->addFrontSystem(5, new Hangar(2, 12));
        $this->addFrontSystem(6, new Thruster(2, 20, 0, 6, 1));
        $this->addFrontSystem(7, new LightLaser(2, 4, 3, 300, 60));
        $this->addFrontSystem(8, new LightLaser(2, 4, 3, 300, 60));
	$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 360));
	$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addFrontSystem(11, new CargoBay(1, 10));
        $this->addFrontSystem(12, new CargoBay(1, 10));

        $this->addAftSystem(13, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 120, 360));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 240));

        $this->addLeftSystem(17, new Thruster(2, 13, 0, 5, 3));
        $this->addLeftSystem(18, new SoMissileRack(3, 6, 0, 240, 360));
        $this->addLeftSystem(19, new CargoBay(2, 24));
        $this->addLeftSystem(20, new CargoBay(2, 24));

        $this->addRightSystem(21, new Thruster(2, 13, 0, 5, 4));
        $this->addRightSystem(22, new SoMissileRack(3, 6, 0, 0, 120));
        $this->addRightSystem(23, new CargoBay(2, 24));
        $this->addRightSystem(24, new CargoBay(2, 24));


        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 32));
        $this->addAftSystem(26, new Structure( 4, 32));
        $this->addLeftSystem(27, new Structure( 4, 40));
        $this->addRightSystem(28, new Structure( 4, 40));
        $this->addPrimarySystem(30, new Structure( 4, 32));
        $this->hitChart = array(
                0=> array(
                        7 => "Structure",
                        10 => "Hangar",
                        12 => "Scanner",
                        15 => "Engine",
                        18 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Light Laser",
                        8 => "Cargo Bay",
                        10 => "Hangar",
                        12 => "Light Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Light Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Cargo Bay",
			10 => "Class-SO Missile Rack",
                        17 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Cargo Bay",
			10 => "Class-SO Missile Rack",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>
