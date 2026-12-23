<?php declare(strict_types=1);
class Xvell extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Vree Conglomerate";
        $this->phpclass = "Xvell";
        $this->imagePath = "img/ships/VreeXvell.png";
        $this->shipClass = "Xvell Escort Saucer";
  		$this->canvasSize = 100;        
	    
	    $this->isd = 2215;

        $this->forwardDefense = 11;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 0;
        
        $this->iniativebonus = 12 *5;
        $this->agile = true;
        $this->gravitic = true;           

        
        $this->addPrimarySystem(0, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 6, 6));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 2));
		$this->addPrimarySystem(4, new Hangar(3, 1, 1));	
		$thrust = new GraviticThruster(3, 10, 0, 6, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$this->addPrimarySystem(5, $thrust);      
        $thrust = new GraviticThruster(3, 10, 0, 6, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addPrimarySystem(6, $thrust);
        $thrust = new GraviticThruster(3, 10, 0, 6, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addPrimarySystem(7, $thrust); 
        $thrust = new GraviticThruster(3, 10, 0, 6, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$this->addPrimarySystem(8, $thrust);  
        		        
        $this->addFrontSystem(9, new AntiprotonGun(3, 0, 0, 240, 0));
        $this->addFrontSystem(10, new AntiprotonGun(3, 0, 0, 0, 120));

        $this->addAftSystem(11, new AntiprotonGun(3, 0, 0, 180, 300));
        $this->addAftSystem(12, new AntiprotonGun(3, 0, 0, 60, 180));        
       

		//structures
        $this->addPrimarySystem(14, new Structure(3, 40));
		
		$this->hitChart = array(
			0=> array(
				5 => "Scanner",
				10 => "Engine",
				13 => "Hangar",
				18 => "Reactor",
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
