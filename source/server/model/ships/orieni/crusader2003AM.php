<?php declare(strict_types=1);
class Crusader2003AM extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Orieni Imperium";
        $this->phpclass = "Crusader2003AM";
        $this->imagePath = "img/ships/commune.png";
        $this->shipClass = "Crusader Heavy Frigate (early)";
        $this->variantOf = "Commune Battle Leader";
            $this->isd = 2003; 
        $this->canvasSize = 100;
        
 		$this->unofficial = 'S'; //design released after AoG demise
		
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 65;
        
        $this->occurence = "rare";
        $this->limited = 33; //not present on SCS, but for Commune it isn't either - and it's a Limited hull by WotCR book...
         
        
		        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(12); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 12); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_KK';//add enhancement options for other missiles - Class-KK               
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//By the Book Orieni should have access to missie types: KK, B, A, H, L, C
		
        $this->addPrimarySystem(1, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(4, new Engine(4, 18, 0, 12, 3));
        $this->addPrimarySystem(5, new Hangar(4, 2));		
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 5, 3));
        $this->addPrimarySystem(7, new Thruster(3, 10, 0, 5, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new HeavyGaussCannon(2, 10, 4, 240, 60));
        $this->addFrontSystem(11, new HeavyGaussCannon(2, 10, 4, 300, 120));
        $this->addFrontSystem(12, new OrieniGatlingRG(1, 4, 1, 240, 120));
        $this->addFrontSystem(13, new OrieniGatlingRG(1, 4, 1, 240, 120));
		$this->addFrontSystem(14, new AmmoMissileRackSO(3, 0, 0, 270, 90, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        $this->addAftSystem(15, new OrieniGatlingRG(1, 4, 1, 120, 360)); 
        $this->addAftSystem(16, new OrieniGatlingRG(1, 4, 1, 0, 240)); 
        $this->addAftSystem(17, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(2, 6, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(2, 6, 0, 3, 2));        
        
        $this->addPrimarySystem(22, new Structure(5, 56));
        
        //d20 hit chart
        $this->hitChart = array(
            0=> array(
                8 => "Thruster",
                11 => "Scanner",
                15 => "Engine",
                17 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                5 => "Thruster",
                8 => "Heavy Gauss Cannon",
                10 => "Gatling Railgun",
                12 => "Class-SO Missile Rack",
                17 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                7 => "Thruster",
                9 => "Gatling Railgun",
                17 => "Structure",
                20 => "Primary",
            ),
        );                
            
        }
    }
?>
