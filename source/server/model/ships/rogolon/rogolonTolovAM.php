<?php declare(strict_types=1);
class RogolonTolovAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 575;
        $this->faction = "Rogolon Dynasty";
        $this->phpclass = "RogolonTolovAM";
        $this->imagePath = "img/ships/RogolonTolov.png";
        $this->shipClass = "Tolov Warship";
        $this->occurence = "common";
        $this->fighters = array("normal" => 12, "superheavy" => 1);

        $this->isd = 1975;

        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(48); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 48); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		//Rogolons have ONLY Heavy Missiles available (besides Basic)
		
		
        $this->addPrimarySystem(1, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(4, new Engine(4, 15, 0, 10, 3));
		$this->addPrimarySystem(5, new Hangar(4, 3, 1));
        
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
		$this->addFrontSystem(8, new HeavyPlasma(3, 8, 5, 240, 0));
		$this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addFrontSystem(10, new Catapult(3, 6));

        $this->addAftSystem(11, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(12, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(4, 8, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 8, 0, 2, 2));
       
        $this->addLeftSystem(16, new Thruster(4, 15, 0, 4, 3));
		$this->addLeftSystem(17, new Hangar(4, 6, 3));
		$this->addLeftSystem(18, new HeavyPlasma(3, 8, 5, 240, 0));
		$this->addLeftSystem(19, new AmmoMissileRackSO(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(20, new AmmoMissileRackSO(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addRightSystem(21, new Thruster(4, 15, 0, 4, 4));
		$this->addRightSystem(22, new Hangar(4, 6, 3));
		$this->addRightSystem(23, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addRightSystem(24, new AmmoMissileRackSO(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(25, new AmmoMissileRackSO(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 36));
        $this->addAftSystem(27, new Structure( 4, 36));
        $this->addLeftSystem(28, new Structure( 4, 36));
        $this->addRightSystem(29, new Structure( 4, 36));
        $this->addPrimarySystem(31, new Structure( 4, 40));
        
        $this->hitChart = array(
        	0=> array(
        		12 => "Structure",
        		13 => "Hangar",
        		15 => "Scanner",
        		17 => "Engine",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		6 => "Thruster",
        		7 => "Catapult",
        		10 => "Heavy Plasma Cannon",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		9 => "Thruster",
        		18 => "Structure",
        		20 => "Primary",  
		),
                3=> array(
                        5 => "Thruster",
                        7 => "Hangar",
        		9 => "Heavy Plasma Cannon",
        		11 => "Class-SO Missile Rack",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        5 => "Thruster",
                        7 => "Hangar",
        		9 => "Heavy Plasma Cannon",
        		11 => "Class-SO Missile Rack",
                        18 => "Structure",
                        20 => "Primary",    			
        	),
        );
    }
}

?>
