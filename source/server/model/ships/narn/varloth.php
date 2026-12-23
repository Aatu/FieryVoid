<?php declare(strict_types=1);
class Varloth extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 520;
        $this->faction = "Narn Regime";
        $this->phpclass = "Varloth";
        $this->imagePath = "img/ships/varnic.png";
        $this->shipClass = "Var'Loth Assault Destroyer";
        $this->shipSizeClass = 3;
        $this->occurence = "uncommon";
        $this->variantOf = "Var'Nic Long Range Destroyer";
        $this->fighters = array("assault shuttles"=>6);
	    $this->isd = 2243;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 10;

        //primary
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 5, 9));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 12, 2));
        $this->addPrimarySystem(4, new JumpEngine(5, 18, 3, 20));
        $this->addPrimarySystem(5, new Hangar(5, 7));
        
        //front
        $this->addFrontSystem(6, new HeavyPlasma(5, 8, 5, 300, 60));
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 4, 1));

        //aft
        $this->addAftSystem(9, new LightPulse(3, 4, 2, 90, 270));
        $this->addAftSystem(10, new LightPulse(3, 4, 2, 90, 270));
        $this->addAftSystem(11, new Thruster(3, 24, 0, 12, 2));
        
        //left
        $this->addLeftSystem(12, new LightPulse(3, 4, 2, 240, 60));
        $this->addLeftSystem(13, new MediumPlasma(3, 5, 3, 240, 60));
        $this->addLeftSystem(14, new MediumPlasma(3, 5, 3, 240, 60));
        $this->addLeftSystem(15, new Thruster(4, 15, 0, 5, 3));

        //right
        $this->addRightSystem(16, new LightPulse(3, 4, 2, 300, 120));
        $this->addRightSystem(17, new IonTorpedo(4, 5, 4, 0, 120));
        $this->addRightSystem(18, new Thruster(4, 13, 0, 4, 4));
        
        //structures
        $this->addFrontSystem(19, new Structure(4, 40));
        $this->addAftSystem(20, new Structure(4, 38));
        $this->addLeftSystem(21, new Structure(5, 60));
        $this->addRightSystem(22, new Structure(4, 39));
        $this->addPrimarySystem(24, new Structure(5, 36));
		
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Jump Engine",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
				),
			1=> array(
				5 => "Thruster",
				8 => "Heavy Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
				),
			2=> array(
				6 => "Thruster",
				9 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
				),
			3=> array(
				4 => "Thruster",
				6 => "Light Pulse Cannon",
				10 => "Medium Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
				),
			4=> array(
				4 => "Thruster",
				7 => "Ion Torpedo",
				9 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);		
    }
}
?>
