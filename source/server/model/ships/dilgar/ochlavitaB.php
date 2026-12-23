<?php declare(strict_types=1);
class OchlavitaB extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "Dilgar Imperium";
        $this->phpclass = "OchlavitaB";
        $this->imagePath = "img/ships/ochlavita.png";
        $this->shipClass = "Ochlavita-B Carrier Destroyer";
                $this->isd = 2230;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->occurence = "uncommon";
        $this->variantOf = "Ochlavita Destroyer";
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
        $this->fighters = array("normal"=>12);

	$this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
	$this->addPrimarySystem(1, new CnC(5, 15, 0, 0));
	$this->addPrimarySystem(2, new Scanner(5, 12, 4, 8));
	$this->addPrimarySystem(3, new Engine(5, 13, 0, 6, 2));
	$this->addPrimarySystem(4, new Hangar(3, 14));
	$this->addPrimarySystem(5, new Thruster(3, 11, 0, 4, 3));
	$this->addPrimarySystem(6, new Thruster(3, 11, 0, 4, 4));
	  
	$this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(9, new PointPulsar(2, 6, 3, 240, 360));	
	$this->addFrontSystem(10, new MediumBolter(3, 8, 4, 240, 360));
	$this->addFrontSystem(11, new LightBolter(3, 6, 2, 300, 60));	
	$this->addFrontSystem(12, new LightBolter(3, 6, 2, 300, 60));	
	$this->addFrontSystem(13, new MediumBolter(3, 8, 4, 0, 120));
	$this->addFrontSystem(14, new PointPulsar(2, 6, 3, 0, 120));	

	$this->addAftSystem(15, new ScatterPulsar(1, 4, 2, 120, 300));
	$this->addAftSystem(16, new MediumBolter(3, 8, 4, 120, 240));        
	$this->addAftSystem(17, new Thruster(2, 4, 0, 2, 2));
	$this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));
	$this->addAftSystem(19, new Thruster(3, 8, 0, 3, 2));
	$this->addAftSystem(20, new Thruster(2, 4, 0, 2, 2));
	$this->addAftSystem(21, new Engine(3, 9, 0, 4, 2));
	$this->addAftSystem(22, new MediumBolter(3, 8, 4, 120, 240));        
	$this->addAftSystem(23, new ScatterPulsar(1, 4, 2, 60, 240));
 
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure(5, 40));
        $this->addAftSystem(25, new Structure(5, 40));
        $this->addPrimarySystem(27, new Structure(5, 52));
	$this->hitChart = array(
		0=> array(
			9 => "Structure",
			12 => "Thruster",
			14 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			6 => "Light Bolter",
			8 => "Medium Bolter",
			10 => "Point Pulsar",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Medium Bolter",
			10 => "Scatter Pulsar",
			11 => "Engine",
			18 => "Structure",
			20 => "Primary",
		),
	 );
    }
}
?>
