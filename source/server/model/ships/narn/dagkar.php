<?php declare(strict_types=1);
class Dagkar extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $movement){
        parent::__construct($id, $userid, $name,  $movement);
        
        $this->pointCost = 750;
        $this->faction = "Narn Regime";
        $this->phpclass = "Dagkar";
        $this->imagePath = "img/ships/dagkar.png";
        $this->shipClass = "Dag'Kar Missile Frigate";
        $this->limited = 33;
	    $this->isd = 2240;

        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        
        $this->iniativebonus = 60;

		//$this->messageOP = array(2 => 'Taking more than 6 Energy Mines moves a fleet into Superior Tier.');           
		$this->outOfTier = array('EMINE'=>6);
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new Thruster(4, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 4, 4));
        

        
        //front
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));

        $this->addFrontSystem(9, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(10, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(11, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(12, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(13, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(14, new EnergyMine(4, 5, 4, 300, 60));
        $this->addFrontSystem(15, new IonTorpedo(4, 5, 4, 300, 60));
        $this->addFrontSystem(16, new IonTorpedo(4, 5, 4, 300, 60));
        $this->addFrontSystem(17, new IonTorpedo(4, 5, 4, 300, 60));
        $this->addFrontSystem(18, new IonTorpedo(4, 5, 4, 300, 60));
        $this->addFrontSystem(19, new IonTorpedo(4, 5, 4, 300, 60));
        $this->addFrontSystem(20, new IonTorpedo(4, 5, 4, 300, 60));
        
        //aft

        $this->addAftSystem(21, new Thruster(4, 10, 0, 5, 2));
        $this->addAftSystem(22, new Thruster(4, 10, 0, 5, 2));
        

        //structures
        $this->addPrimarySystem(24, new Structure(4, 55));
        
		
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
				8 => "Energy Mine",
				12 => "Ion Torpedo",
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
