<?php declare(strict_types=1);
class zzunoffDagkur extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 580;
        $this->faction = "Narn Regime";
        $this->phpclass = "zzunoffDagkur";
        $this->imagePath = "img/ships/dagkar.png";
        $this->shipClass = "Dag'Kur Bombardment Frigate";
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
	    $this->variantOf = "Dag'Kar Missile Frigate";
        $this->limited = 33;
	$this->isd = 2218;
 		$this->unofficial = 'S'; //design released after AoG demise

        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        
        $this->iniativebonus = 60;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(64); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileD(), 64); //add full load of basic missiles
        
        $this->addPrimarySystem(1, new Reactor(4, 8, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 2, 5));
        $this->addPrimarySystem(4, new Engine(4, 12, 0, 9, 3));
        $this->addPrimarySystem(5, new Hangar(4, 2, 2));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(4, 13, 0, 4, 4));
        
        
        //front
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(10, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(11, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(12, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(13, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(14, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(15, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(16, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        $this->addFrontSystem(17, new AmmoBombRack(4, 6, 0, 300, 60, $ammoMagazine, false));
        
        //aft
        $this->addAftSystem(18, new Thruster(4, 10, 0, 5, 2));
        $this->addAftSystem(19, new Thruster(4, 10, 0, 5, 2));
        
        //structures
        $this->addPrimarySystem(21, new Structure(4, 55));
        
		
		$this->hitChart = array(
			0=> array(
				8 => "Thruster",
				11 => "Scanner",
				14 => "Engine",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				12 => "Bomb Rack",
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				8 => "Thruster",
				14 => "Structure",
				20 => "Primary",
			),
		);
	
    }
	
}
