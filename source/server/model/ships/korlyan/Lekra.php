<?php declare(strict_types=1);
class Lekra extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 400;
		$this->faction = "Kor-Lyan Kingdoms";
        $this->phpclass = "Lekra";
        $this->imagePath = "img/ships/korlyan_cokra2.png";
        $this->shipClass = "Lekra Torpedo Frigate";
			$this->occurence = "rare";
			$this->variantOf = 'Cokra Blockade Runner';
        $this->canvasSize = 70;
	    
	    $this->isd = 2245;
        //$this->fighters = array("assault shuttles"=>1);

	    $this->notes = 'Atmospheric Capable.';
        $this->agile = true;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 65;

	//ammo magazine itself (AND its missile options)
	$ammoMagazine = new AmmoMagazine(40); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileI(), 40); //add full load of basic missiles  	      

	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	             
        $this->addPrimarySystem(1, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(2, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 10, 5, 6));
        $this->addPrimarySystem(4, new Engine(3, 11, 0, 5, 1));
		$this->addPrimarySystem(5, new Hangar(3, 1, 1));
		$this->addPrimarySystem(6, new Thruster(3, 11, 0, 3, 3));
		$this->addPrimarySystem(7, new Thruster(3, 11, 0, 3, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new StdParticleBeam(1, 4, 1, 240, 60));
		$this->addFrontSystem(10, new LimpetBoreTorpedo(2, 0, 0, 240, 60));
        $this->addFrontSystem(11, new AmmoMissileRackD(2, 0, 0, 270, 90, $ammoMagazine, false));
		$this->addFrontSystem(12, new LimpetBoreTorpedo(2, 0, 0, 300, 120));
        $this->addFrontSystem(13, new StdParticleBeam(1, 4, 1, 300, 120));
		
        $this->addAftSystem(14, new Thruster(3, 14, 0, 5, 2));
		$this->addAftSystem(15, new LimpetBoreTorpedo(2, 0, 0, 240, 60));
        $this->addAftSystem(16, new AmmoMissileRackD(2, 0, 0, 90, 270, $ammoMagazine, false));
		$this->addAftSystem(17, new LimpetBoreTorpedo(2, 0, 0, 300, 120));
	
        $this->addPrimarySystem(19, new Structure( 3, 48));
        
		$this->hitChart = array(
                0=> array(
                        7 => "Thruster",
                        10 => "Scanner",
                        13 => "Engine",
						15 => "Hangar",
                        18 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
						7 => "Standard Particle Beam",
                        8 => "Class-D Missile Rack",
						11 => "Limpet Bore Torpedo",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        7 => "Class-D Missile Rack",
						10 => "Limpet Bore Torpedo",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
