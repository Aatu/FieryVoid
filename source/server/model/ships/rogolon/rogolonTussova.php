<?php declare(strict_types=1);
class RogolonTussova extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 365;
        $this->faction = "Rogolon Dynasty";
        $this->phpclass = "RogolonTussova";
        $this->imagePath = "img/ships/RogolonSmallWarship.png";
        $this->shipClass = "Tussova Close Combat Frigate";
			$this->variantOf = "Tovin Small Warship";
			$this->occurence = "rare";
 		$this->unofficial = 'S'; //design released after AoG demise

        $this->isd = 1968;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 35;
		
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 10, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 3, 1));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 4));
        
        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(9, new LightPlasma(3, 4, 2, 240, 360));
		$this->addFrontSystem(10, new LightPlasma(3, 4, 2, 240, 360));
		$this->addFrontSystem(11, new LightPlasma(3, 4, 2, 300, 60));
		$this->addFrontSystem(12, new LightPlasma(3, 4, 2, 300, 60));
		$this->addFrontSystem(13, new LightPlasma(3, 4, 2, 0, 120));
		$this->addFrontSystem(14, new LightPlasma(3, 4, 2, 0, 120));
		
        $this->addAftSystem(15, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(18, new Engine(4, 7, 0, 4, 3));
        $this->addAftSystem(19, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(20, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(21, new Thruster(4, 8, 0, 2, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 36));
        $this->addPrimarySystem(24, new Structure( 4, 40));
        $this->addAftSystem(25, new Structure( 4, 36));
        
        $this->hitChart = array(
        	0=> array(
        		9 => "Structure",
        		12 => "Thruster",
        		13 => "Hangar",
        		15 => "Scanner",
        		17 => "Engine",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		6 => "Thruster",
        		10 => "Light Plasma Cannon",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		7 => "Thruster",
        		9 => "Engine",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        );
    }
}
?>
