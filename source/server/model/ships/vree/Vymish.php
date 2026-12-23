<?php declare(strict_types=1);
class Vymish extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 300;
		$this->faction = "Vree Conglomerate";
        $this->phpclass = "Vymish";
        $this->imagePath = "img/ships/VreeVymish.png";
        $this->shipClass = "Vymish Armed Trader";
  	    $this->canvasSize = 100;
	    //$this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    
	    $this->isd = 2191;

        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 0;
        $this->gravitic = true;             
        
        $this->iniativebonus = 12 *5;

        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 6, 6));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 2));
		$this->addPrimarySystem(4, new Hangar(3, 2, 1));
		$this->addPrimarySystem(5, new CargoBay(3, 20));		
		$thrust = new GraviticThruster(3, 12, 0, 6, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$this->addPrimarySystem(6, $thrust);
        $thrust = new GraviticThruster(3, 12, 0, 6, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addPrimarySystem(7, $thrust); 
        $thrust = new GraviticThruster(3, 12, 0, 6, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addPrimarySystem(8, $thrust);   
        $thrust = new GraviticThruster(3, 12, 0, 6, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$this->addPrimarySystem(9, $thrust);                    
        //These two share a single turret: their fire is linked, so their targets must be within
        //60 degrees of each other (they are 360-degree mounts, so weapon arcs can't express this).
        //The group tag doubles as the turret's display name shown in the system window ("Turret 1").
        //setArcRestriction: every primary-mounted Vree weapon can JAM. Whenever it is damaged it rolls
        //a separate d20 (17+) and locks to the forward 330..30 - and because a turret is one mount,
        //a jam on either linked weapon restricts both. See Weapon::testArcRestriction.
        $turretDefender = new AntiprotonDefender(2, 0, 0, 0, 360);
        $turretDefender->linkedFiringGroup = 'Turret 1';
        $turretDefender->linkedFiringSpread = 60;
        $turretDefender->setArcRestriction(330, 30);
        $this->addPrimarySystem(10, $turretDefender);
        $turretCannon = new AntimatterCannon(2, 0, 0, 0, 360);
        $turretCannon->linkedFiringGroup = 'Turret 1';
        $turretCannon->linkedFiringSpread = 60;
        $turretCannon->setArcRestriction(330, 30);
        $this->addPrimarySystem(11, $turretCannon);
		        
        $this->addFrontSystem(12, new AntiprotonDefender(2, 0, 0, 240, 0));
        $this->addFrontSystem(13, new AntiprotonDefender(2, 0, 0, 0, 120));

        $this->addAftSystem(14, new AntiprotonDefender(2, 0, 0, 180, 300));
        $this->addAftSystem(15, new AntiprotonDefender(2, 0, 0, 60, 180));        
       

		//structures
        $this->addPrimarySystem(17, new Structure(3, 60));
		
		$this->hitChart = array(
			0=> array(
				9 => "Cargo Bay",
				12 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "TAG:Thruster",			
				9 => "TAG:Weapon",			
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "TAG:Thruster",			
				9 => "TAG:Weapon",			
				17 => "Structure",
				20 => "Primary",
			),
		); 
    }
}
