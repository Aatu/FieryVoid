<?php declare(strict_types=1);
class zzunoffRongor extends HeavyCombatVessel{
	/*Narn Rongor Bolt Destroyer, Showdowns-10 (unofficial)*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 475;
        $this->faction = "Narn Regime";
        $this->phpclass = "zzunoffRongor";
        $this->imagePath = "img/ships/rongoth.png";
        $this->shipClass = "Rongor Bolt Destroyer";
	    
        
        //$this->limited = 33;
	    $this->variantOf = "Rongoth Destroyer";
	$this->occurence = "uncommon";
	$this->isd = 2233;
 		$this->unofficial = 'S'; //design released after AoG demise

        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 40;
                 
        $this->addPrimarySystem(0, new Reactor(5, 13, 0, -2));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 3, 7));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 2));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(10, new TwinArray(3, 6, 2, 240, 60));
        $this->addFrontSystem(11, new TwinArray(3, 6, 2, 300, 120));
        $this->addFrontSystem(12, new HeavyBolter(5, 10, 6, 300, 60));
        $this->addFrontSystem(13, new HeavyBolter(5, 10, 6, 300, 60));
        
        $this->addAftSystem(14, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(16, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 6, 0, 3, 2));
        $this->addAftSystem(18, new LightBolter(3, 6, 2, 120, 300));
        $this->addAftSystem(19, new LightBolter(3, 6, 2, 60, 240));
        $this->addAftSystem(20, new TwinArray(3, 6, 2, 120, 300));
        $this->addAftSystem(21, new TwinArray(3, 6, 2, 60, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 50));
        $this->addAftSystem(23, new Structure( 4, 50));
        $this->addPrimarySystem(25, new Structure( 5, 34));
		


		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				11 => "Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				9 => "Heavy Bolter",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				9 => "Twin Array",
				11 => "Light Bolter",
				18 => "Structure",
				20 => "Primary",
			),
		); 


    }
}
?>
