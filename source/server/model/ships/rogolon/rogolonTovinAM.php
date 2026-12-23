<?php declare(strict_types=1);
class RogolonTovinAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Rogolon Dynasty";
        $this->phpclass = "RogolonTovinAM";
        $this->imagePath = "img/ships/RogolonSmallWarship.png";
        $this->shipClass = "Tovin Small Warship";
        $this->occurence = "common";

        $this->isd = 1966;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 25;
        
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(36); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 36); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		//Rogolons have ONLY Heavy Missiles available (besides Basic)
		
        $this->addPrimarySystem(1, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(4, new Engine(4, 10, 0, 8, 3));
		$this->addPrimarySystem(5, new Hangar(4, 3, 1));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(4, 15, 0, 4, 4));
        
        $this->addFrontSystem(8, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(10, new HeavyPlasma(3, 8, 5, 240, 0));
		$this->addFrontSystem(11, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addFrontSystem(12, new AmmoMissileRackSO(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addAftSystem(13, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(4, 8, 0, 2, 2));
		$this->addAftSystem(17, new AmmoMissileRackSO(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(18, new AmmoMissileRackSO(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure( 4, 36));
        $this->addPrimarySystem(21, new Structure( 4, 40));
        $this->addAftSystem(22, new Structure( 4, 36));
        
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
        		8 => "Heavy Plasma Cannon",
        		10 => "Class-SO Missile Rack",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		7 => "Thruster",
        		9 => "Class-SO Missile Rack",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        );
    }
}
?>
